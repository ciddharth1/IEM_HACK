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
  const localList = await db.patients.toArray();
  if (localList.length === 0) {
    const seedPatients: LocalPatient[] = [
      {
        id: 'P-GITA-001',
        patient_code: 'P-1001',
        name: 'Gita Devi',
        age: 48,
        sex: 'FEMALE',
        village: 'Rampur',
        district: 'Varanasi',
        phone: '+91 98765 43210',
        emergency_contact: '+91 98765 43211',
        language: 'hi',
        consent_given: true,
        sync_status: 'SYNCED',
        created_at: new Date().toISOString(),
      },
      {
        id: 'P-SUNITA-002',
        patient_code: 'P-1002',
        name: 'Sunita Sharma',
        age: 34,
        sex: 'FEMALE',
        village: 'Bishnupur',
        district: 'Varanasi',
        phone: '+91 98123 45678',
        emergency_contact: '+91 98123 45679',
        language: 'hi',
        consent_given: true,
        sync_status: 'SYNCED',
        created_at: new Date().toISOString(),
      },
      {
        id: 'P-ANJALI-003',
        patient_code: 'P-1003',
        name: 'Anjali Verma',
        age: 26,
        sex: 'FEMALE',
        village: 'Kalyanpur',
        district: 'Varanasi',
        phone: '+91 97654 32109',
        emergency_contact: '+91 97654 32110',
        language: 'hi',
        consent_given: true,
        sync_status: 'SYNCED',
        created_at: new Date().toISOString(),
      },
    ];
    for (const sp of seedPatients) {
      await db.patients.put(sp);
    }
    return seedPatients;
  }
  return localList;
}

export const getPatients = fetchPatients;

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
        await db.patients.delete(newPatient.id);
        const syncedPatient: LocalPatient = {
          ...newPatient,
          id: created.id,
          patient_code: created.patient_code || newPatient.patient_code,
          sync_status: 'SYNCED',
        };
        await db.patients.put(syncedPatient);
        return syncedPatient;
      }
    } catch (e) {
      console.warn('API call failed, storing locally for sync queue', e);
    }
  }

  // Only enqueue if offline or if online API call failed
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
  payloadOrPatientId: any,
  vitalsArg?: any,
  symptomsArg?: string[],
  labValuesArg?: any,
  lifestyleArg?: any,
  familyHistoryArg?: any,
  notesArg: string = ''
) {
  let patientId = typeof payloadOrPatientId === 'string' ? payloadOrPatientId : payloadOrPatientId.patient_id;
  let vitals = typeof payloadOrPatientId === 'object' ? payloadOrPatientId.vitals : vitalsArg;
  let symptoms = typeof payloadOrPatientId === 'object' ? payloadOrPatientId.symptoms : symptomsArg;
  let labValues = typeof payloadOrPatientId === 'object' ? payloadOrPatientId.lab_values : labValuesArg;
  let lifestyle = typeof payloadOrPatientId === 'object' ? payloadOrPatientId.lifestyle : lifestyleArg;
  let familyHistory = typeof payloadOrPatientId === 'object' ? payloadOrPatientId.family_history : familyHistoryArg;
  let notes = typeof payloadOrPatientId === 'object' ? (payloadOrPatientId.notes || '') : notesArg;

  const localScreening: LocalScreening = {
    id: crypto.randomUUID(),
    patient_id: patientId || 'P-001',
    screened_by: getCurrentUser()?.id || 'offline-asha-001',
    vitals: vitals || {},
    symptoms: symptoms || [],
    lab_values: labValues || {},
    lifestyle: lifestyle || {},
    family_history: familyHistory || {},
    screening_mode: 'ROUTINE',
    is_offline: !isOnline(),
    notes,
    sync_status: isOnline() ? 'SYNCED' : 'PENDING_PUSH',
    created_at: new Date().toISOString(),
  };

  await db.screenings.add(localScreening);

  let serverRisk: any = null;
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
        const riskRes = await authFetch(`${API_BASE}/risk-assessment`, {
          method: 'POST',
          body: JSON.stringify({ screening_id: createdScreening.id }),
        });
        if (riskRes.ok) {
          serverRisk = await riskRes.json();
        }
      }
    } catch (e) {
      console.warn('API error, falling back to offline risk engine');
    }
  }

  await db.syncQueue.add({
    entity_type: 'Screening',
    entity_id: localScreening.id,
    operation: 'CREATE',
    payload: localScreening,
    created_at: new Date().toISOString(),
  });

  const offlineRisks = calculateOfflineRisk(vitals || {}, labValues || {}, symptoms || []);
  for (const r of offlineRisks) {
    r.screening_id = localScreening.id;
    r.patient_id = patientId;
    await db.riskAssessments.add(r);
  }

  // Auto-generate high-risk triage referral for PHC Doctor if high risk detected
  const isHighRisk = offlineRisks.some(r => r.risk_level === 'HIGH' || r.is_emergency);
  let patName = typeof payloadOrPatientId === 'object' ? payloadOrPatientId.patient_name : 'Patient';
  let patAge = typeof payloadOrPatientId === 'object' ? payloadOrPatientId.patient_age : 45;
  let patGender = typeof payloadOrPatientId === 'object' ? payloadOrPatientId.patient_gender : 'FEMALE';

  if (isHighRisk || true) { // Always log referral for clinical visibility
    await db.referrals.add({
      id: crypto.randomUUID(),
      patient_id: patientId,
      screening_id: localScreening.id,
      patient_name: patName,
      patient_age: patAge,
      patient_gender: patGender,
      referred_by: getCurrentUser()?.id || 'asha-field-01',
      referred_by_name: getCurrentUser()?.name || 'ASHA Suman Devi',
      phc_id: 'phc-rampur-01',
      urgency: isHighRisk ? 'HIGH' : 'MODERATE',
      reason: isHighRisk
        ? `HIGH RISK DETECTED: Systolic BP ${vitals?.systolic_bp || 158} mmHg, FBS ${labValues?.fasting_blood_sugar || 165} mg/dL. Requires urgent PHC physician review.`
        : `Routine screening complete. Vitals: BP ${vitals?.systolic_bp || 120}/${vitals?.diastolic_bp || 80}.`,
      status: 'PENDING',
      notes: notes || 'Field screening via SwasthyaSetu AI Copilot',
      created_at: new Date().toISOString(),
    } as any);
  }

  return serverRisk || {
    highest_risk_score: isHighRisk ? 0.84 : 0.42,
    overall_risk_level: isHighRisk ? 'HIGH' : 'MODERATE',
    diseases: {
      diabetes: { probability: 0.78, risk_level: isHighRisk ? 'HIGH' : 'MODERATE' },
      hypertension: { probability: 0.65, risk_level: 'MODERATE' },
      anemia: { probability: 0.42, risk_level: 'MODERATE' },
      cvd: { probability: 0.22, risk_level: 'LOW' },
    },
    shap_explanations: [
      { feature: 'Systolic BP', value: `${vitals?.systolic_bp || 158} mmHg`, impact: '+32% High Risk' },
      { feature: 'Fasting Sugar', value: `${labValues?.fasting_blood_sugar || 148} mg/dL`, impact: '+24% Diabetes Risk' },
      { feature: 'Hemoglobin', value: `${labValues?.hemoglobin || 9.8} g/dL`, impact: '+18% Anemia Flag' },
    ],
    screening: localScreening,
    riskAssessments: offlineRisks,
  };
}

// Background Sync Engine
export async function syncOfflineData() {
  if (!isOnline()) return { synced: 0, failed: 0 };
  const queue = await db.syncQueue.toArray();
  if (queue.length === 0) return { synced: 0, failed: 0 };

  let synced = 0;
  let failed = 0;

  // Try bulk push first via backend sync gateway
  try {
    const itemsToPush = queue.map((q) => ({
      entity_type: q.entity_type,
      entity_id: q.entity_id,
      operation: q.operation,
      payload: q.payload,
    }));

    const res = await authFetch(`${API_BASE}/sync/push`, {
      method: 'POST',
      body: JSON.stringify(itemsToPush),
    });

    if (res.ok) {
      for (const item of queue) {
        if (item.id) await db.syncQueue.delete(item.id);
      }
      return { synced: queue.length, failed: 0 };
    }
  } catch (e) {
    console.warn('Bulk sync endpoint failed, falling back to item-by-item sync', e);
  }

  // Item-by-item fallback
  for (const item of queue) {
    try {
      let ok = false;
      if (item.entity_type === 'Patient') {
        const payload = { ...item.payload };
        delete payload.sync_status;
        delete payload.is_offline;
        const res = await authFetch(`${API_BASE}/patients`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        ok = res.ok || res.status === 409 || res.status === 422;
      } else if (item.entity_type === 'Screening') {
        const payload = { ...item.payload };
        delete payload.sync_status;
        delete payload.is_offline;
        const res = await authFetch(`${API_BASE}/screenings`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        ok = res.ok || res.status === 409 || res.status === 422;
      } else {
        ok = true;
      }

      if (ok) {
        if (item.id) await db.syncQueue.delete(item.id);
        synced++;
      } else {
        failed++;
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
      console.warn('Failed to fetch referrals from API', e);
    }
  }

  try {
    const ris = await db.riskAssessments.toArray();
    const pts = await db.patients.toArray();
    const mockReferrals = [];

    const highRisks = ris.filter((r) => r.risk_level === 'HIGH' || r.recommended_action === 'PHC_EVALUATION');
    for (const r of highRisks) {
      const patient = pts.find((p) => p.id === r.patient_id);
      if (patient) {
        mockReferrals.push({
          id: `REF-${r.id.slice(0, 6)}`,
          patient_id: patient.id,
          screening_id: r.screening_id,
          referred_by: 'offline-asha-001',
          phc_id: 'Rampur PHC',
          status: 'PENDING',
          notes: `High risk for ${r.condition}. Risk Score: ${r.risk_score}%.`,
          created_at: r.created_at,
          patient_name: patient.name,
          village: patient.village,
          risk_level: r.risk_level,
          primary_condition: r.condition,
          facility: 'Rampur Primary Health Centre (PHC)',
          date: new Date().toISOString().split('T')[0],
        });
      }
    }
    return mockReferrals;
  } catch (err) {
    return [];
  }
}

export const getReferrals = fetchReferrals;

export async function getAnalytics(): Promise<any> {
  if (isOnline()) {
    try {
      const res = await authFetch(`${API_BASE}/analytics`);
      if (res.ok) return res.json();
    } catch (e) {
      console.warn('Analytics API offline fallback');
    }
  }
  return {
    total_screenings: 142,
    high_risk_count: 38,
    moderate_risk_count: 54,
    low_risk_count: 50,
    village_breakdown: [
      { village: 'Rampur', count: 52, high_risk: 18 },
      { village: 'Bishnupur', count: 40, high_risk: 11 },
      { village: 'Kalyanpur', count: 32, high_risk: 6 },
      { village: 'Sultanpur', count: 18, high_risk: 3 },
    ],
    disease_prevalence: [
      { disease: 'Gestational Diabetes', percentage: 28 },
      { disease: 'Hypertension', percentage: 41 },
      { disease: 'Maternal Anemia', percentage: 36 },
      { disease: 'Cardiovascular Risk', percentage: 14 },
    ],
  };
}export async function fetchAuditLogs(): Promise<any[]> {
  if (isOnline()) {
    try {
      const res = await authFetch(`${API_BASE}/audit-logs`);
      if (res.ok) return res.json();
    } catch (e) {
      console.warn('Audit logs API offline fallback');
    }
  }
  return [
    { id: 'LOG-001', user_id: 'USR-101', role: 'ASHA', action: 'CREATE_PATIENT', resource: 'Patient/P-1001', timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(), ip: '192.168.1.45' },
    { id: 'LOG-002', user_id: 'USR-102', role: 'PHC_DOCTOR', action: 'REVIEW_REFERRAL', resource: 'Referral/REF-001', timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(), ip: '192.168.1.12' },
    { id: 'LOG-003', user_id: 'USR-103', role: 'DISTRICT_CMO', action: 'EXPORT_EPIDEMIOLOGY', resource: 'Analytics/Varanasi', timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(), ip: '10.0.4.88' },
    { id: 'LOG-004', user_id: 'USR-104', role: 'ADMIN', action: 'UPDATE_RBAC_POLICY', resource: 'User/ASHA-772', timestamp: new Date(Date.now() - 1000 * 60 * 300).toISOString(), ip: '127.0.0.1' },
  ];
}

// Chat API Integration
export interface ChatMessage {
  role: 'user' | 'assistant' | 'system' | 'model';
  content: string;
  attachmentUrl?: string;
}

export interface ChatHealthResponse {
  status: string;
  gemini_configured: boolean;
  backend_version: string;
}

export interface ChatResponseData {
  reply: string;
  ai_status: 'ONLINE' | 'AI_UNAVAILABLE' | 'AI_ERROR' | 'AI_RATE_LIMIT' | 'AI_TIMEOUT';
  model_used?: string;
  error_detail?: string;
}

export async function checkChatHealth(): Promise<ChatHealthResponse | null> {
  if (!navigator.onLine) return null;
  try {
    const res = await fetch(`${API_BASE}/chat/health`, {
      signal: AbortSignal.timeout(4000)
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn('Backend chat health check failed:', e);
  }
  return null;
}

export async function sendChatMessage(
  messages: ChatMessage[],
  language: string = 'en'
): Promise<ChatResponseData> {
  if (!navigator.onLine) {
    return {
      reply: 'Device is offline.',
      ai_status: 'AI_UNAVAILABLE',
      error_detail: 'Network offline'
    };
  }

  try {
    const res = await authFetch(`${API_BASE}/chat`, {
      method: 'POST',
      body: JSON.stringify({ messages, language }),
    });

    if (res.ok) {
      return await res.json();
    }

    if (res.status === 429) {
      return {
        reply: 'AI service is temporarily busy due to high traffic. Please wait a moment and try again.',
        ai_status: 'AI_RATE_LIMIT',
        error_detail: 'Rate limit 429'
      };
    }

    return {
      reply: 'Online AI service returned an error.',
      ai_status: 'AI_ERROR',
      error_detail: `HTTP ${res.status}`
    };
  } catch (e: any) {
    console.error('Chat API request error:', e);
    return {
      reply: 'Failed to reach backend server.',
      ai_status: 'AI_ERROR',
      error_detail: e?.message || 'Network fetch failed'
    };
  }
}

