import { db, LocalPatient, LocalScreening, LocalRiskAssessment, calculateOfflineRisk } from './db';

const API_BASE = '/api';

export function getAuthToken(): string | null {
  return localStorage.getItem('swasthya_token');
}

export function setAuthToken(token: string, user: any) {
  localStorage.setItem('swasthya_token', token);
  localStorage.setItem('swasthya_user', JSON.stringify(user));
}

export function clearAuthToken() {
  localStorage.removeItem('swasthya_token');
  localStorage.removeItem('swasthya_user');
}

export function getCurrentUser() {
  const u = localStorage.getItem('swasthya_user');
  return u ? JSON.parse(u) : null;
}

export function isOnline(): boolean {
  return navigator.onLine;
}

async function authFetch(url: string, options: RequestInit = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
  return fetch(url, { ...options, headers });
}

// Patients API
export async function fetchPatients(): Promise<LocalPatient[]> {
  if (isOnline()) {
    try {
      const res = await authFetch(`${API_BASE}/patients`);
      if (res.ok) {
        const data = await res.json();
        // Update local cache
        for (const p of data) {
          await db.patients.put({
            id: p.id,
            patient_code: p.patient_code,
            name: p.name,
            age: p.age,
            sex: p.sex,
            village: p.village,
            district: p.district,
            phone: p.phone,
            emergency_contact: p.emergency_contact,
            language: p.language || 'hi',
            consent_given: p.consent_given,
            sync_status: 'SYNCED',
            created_at: p.created_at,
          });
        }
        return data;
      }
    } catch (e) {
      console.warn('Network request failed, falling back to local DB', e);
    }
  }
  return db.patients.toArray();
}

export async function createPatient(patientData: Partial<LocalPatient>): Promise<LocalPatient> {
  const newPatient: LocalPatient = {
    id: patientData.id || crypto.randomUUID(),
    patient_code: patientData.patient_code || `P-${Math.floor(1000 + Math.random() * 9000)}`,
    name: patientData.name || 'Unnamed',
    age: Number(patientData.age) || 30,
    sex: patientData.sex || 'FEMALE',
    village: patientData.village || 'Rampur',
    district: patientData.district || 'Varanasi',
    phone: patientData.phone || '',
    emergency_contact: patientData.emergency_contact || '',
    language: patientData.language || 'hi',
    consent_given: true,
    sync_status: isOnline() ? 'SYNCED' : 'PENDING_PUSH',
    created_at: new Date().toISOString(),
  };

  await db.patients.add(newPatient);

  if (isOnline()) {
    try {
      const res = await authFetch(`${API_BASE}/patients`, {
        method: 'POST',
        body: JSON.stringify({
          name: newPatient.name,
          age: newPatient.age,
          sex: newPatient.sex,
          village: newPatient.village,
          district: newPatient.district,
          phone: newPatient.phone,
          emergency_contact: newPatient.emergency_contact,
          language: newPatient.language,
          consent_given: true,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        await db.patients.update(newPatient.id, { id: created.id, sync_status: 'SYNCED' });
        return created;
      }
    } catch (e) {
      console.warn('API call failed, stored locally for sync');
    }
  }

  // Store in sync queue if offline or failed
  await db.syncQueue.add({
    entity_type: 'Patient',
    entity_id: newPatient.id,
    operation: 'CREATE',
    payload: newPatient,
    created_at: new Date().toISOString(),
  });

  return newPatient;
}

// Screenings API
export async function createScreening(
  patientId: string,
  vitals: any,
  symptoms: string[],
  labValues: any,
  lifestyle: any,
  familyHistory: any,
  notes: string = ''
) {
  const localScreening: LocalScreening = {
    id: crypto.randomUUID(),
    patient_id: patientId,
    screened_by: getCurrentUser()?.id || 'offline-asha-001',
    vitals,
    symptoms,
    lab_values: labValues,
    lifestyle,
    family_history: familyHistory,
    screening_mode: 'ROUTINE',
    is_offline: !isOnline(),
    notes,
    sync_status: isOnline() ? 'SYNCED' : 'PENDING_PUSH',
    created_at: new Date().toISOString(),
  };

  await db.screenings.add(localScreening);

  if (isOnline()) {
    try {
      const res = await authFetch(`${API_BASE}/screenings`, {
        method: 'POST',
        body: JSON.stringify({
          patient_id: patientId,
          vitals,
          symptoms,
          lab_values: labValues,
          lifestyle,
          family_history: familyHistory,
          screening_mode: 'ROUTINE',
          notes,
        }),
      });
      if (res.ok) {
        const createdScreening = await res.json();
        // Trigger server ML risk assessment
        const riskRes = await authFetch(`${API_BASE}/risk-assessment`, {
          method: 'POST',
          body: JSON.stringify({ screening_id: createdScreening.id }),
        });
        const riskData = riskRes.ok ? await riskRes.json() : [];
        return { screening: createdScreening, riskAssessments: riskData };
      }
    } catch (e) {
      console.warn('API error, falling back to offline risk engine');
    }
  }

  // Queue for offline sync & calculate local offline risk
  await db.syncQueue.add({
    entity_type: 'Screening',
    entity_id: localScreening.id,
    operation: 'CREATE',
    payload: localScreening,
    created_at: new Date().toISOString(),
  });

  const offlineRisks = calculateOfflineRisk(vitals, labValues, symptoms);
  for (const r of offlineRisks) {
    r.screening_id = localScreening.id;
    r.patient_id = patientId;
    await db.riskAssessments.add(r);
  }

  return { screening: localScreening, riskAssessments: offlineRisks };
}

// Background Sync Engine
export async function syncOfflineData() {
  if (!isOnline()) return { synced: 0, failed: 0 };
  const queue = await db.syncQueue.toArray();
  let synced = 0;
  let failed = 0;

  for (const item of queue) {
    try {
      if (item.entity_type === 'Patient') {
        const res = await authFetch(`${API_BASE}/patients`, {
          method: 'POST',
          body: JSON.stringify(item.payload),
        });
        if (res.ok) {
          await db.syncQueue.delete(item.id!);
          synced++;
        } else {
          failed++;
        }
      } else if (item.entity_type === 'Screening') {
        const res = await authFetch(`${API_BASE}/screenings`, {
          method: 'POST',
          body: JSON.stringify(item.payload),
        });
        if (res.ok) {
          await db.syncQueue.delete(item.id!);
          synced++;
        } else {
          failed++;
        }
      }
    } catch (e) {
      failed++;
    }
  }

  return { synced, failed };
}

// Referrals API
export async function fetchReferrals(): Promise<any[]> {
  if (isOnline()) {
    try {
      const res = await authFetch(`${API_BASE}/referrals`);
      if (res.ok) {
        return res.json();
      }
    } catch (e) {
      console.warn('Failed to fetch referrals from API, falling back to local simulation', e);
    }
  }

  // Fallback/offline representation:
  try {
    const ris = await db.riskAssessments.toArray();
    const pts = await db.patients.toArray();
    const mockReferrals = [];

    const highRisks = ris.filter((r) => r.risk_level === 'HIGH' || r.recommended_action === 'PHC_EVALUATION');
    for (const r of highRisks) {
      const patient = pts.find((p) => p.id === r.patient_id);
      if (patient) {
        mockReferrals.push({
          id: `sim-${r.id}`,
          patient_id: patient.id,
          screening_id: r.screening_id,
          referred_by: 'offline-asha-001',
          phc_id: 'Rampur PHC',
          status: 'CREATED',
          reason: `High risk for ${r.condition}. Risk Score: ${r.risk_score}%.`,
          priority: 'urgent',
          created_at: r.created_at,
          patient_name: patient.name,
          patient_code: patient.patient_code,
          village: patient.village,
        });
      }
    }
    return mockReferrals;
  } catch (err) {
    return [];
  }
}

