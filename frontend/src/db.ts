import Dexie, { Table } from 'dexie';

export interface LocalPatient {
  id: string; // UUID
  patient_code: string;
  name: string;
  age: number;
  sex: 'MALE' | 'FEMALE' | 'OTHER';
  village: string;
  district: string;
  phone?: string;
  emergency_contact?: string;
  language: string;
  family_history?: Record<string, boolean>;
  lifestyle?: Record<string, any>;
  consent_given: boolean;
  sync_status: 'SYNCED' | 'PENDING_PUSH';
  created_at: string;
}

export interface LocalScreening {
  id: string;
  patient_id: string;
  screened_by: string;
  vitals: {
    systolic_bp?: number;
    diastolic_bp?: number;
    heart_rate?: number;
    spo2?: number;
    temperature?: number;
    weight?: number;
    height?: number;
    bmi?: number;
  };
  symptoms: string[];
  lab_values: {
    fasting_blood_sugar?: number;
    random_blood_sugar?: number;
    hba1c?: number;
    hemoglobin?: number;
    cholesterol?: number;
  };
  lifestyle: Record<string, any>;
  family_history: Record<string, boolean>;
  screening_mode: string;
  is_offline: boolean;
  notes?: string;
  sync_status: 'SYNCED' | 'PENDING_PUSH';
  created_at: string;
}

export interface LocalRiskAssessment {
  id: string;
  screening_id: string;
  patient_id: string;
  condition: string;
  risk_level: 'LOW' | 'MODERATE' | 'HIGH';
  risk_score: number;
  top_factors: Array<{ factor: string; value: string; impact: string }>;
  recommended_action: string;
  confidence_note: string;
  is_emergency: boolean;
  created_at: string;
}

export interface LocalSyncQueue {
  id?: number;
  entity_type: 'Patient' | 'Screening' | 'Referral';
  entity_id: string;
  operation: 'CREATE' | 'UPDATE';
  payload: any;
  created_at: string;
}

export interface LocalReferral {
  id: string;
  patient_id: string;
  screening_id: string;
  patient_name?: string;
  patient_age?: number;
  patient_gender?: string;
  referred_by: string;
  referred_by_name?: string;
  phc_id: string;
  urgency?: 'LOW' | 'MODERATE' | 'HIGH' | 'EMERGENCY';
  reason?: string;
  clinical_notes?: string;
  status: 'PENDING' | 'ACKNOWLEDGED' | 'SCHEDULED' | 'COMPLETED';
  notes: string;
  created_at: string;
  updated_at?: string;
}

class SwasthyaSetuDB extends Dexie {
  patients!: Table<LocalPatient>;
  screenings!: Table<LocalScreening>;
  riskAssessments!: Table<LocalRiskAssessment>;
  syncQueue!: Table<LocalSyncQueue>;
  referrals!: Table<LocalReferral>;

  constructor() {
    super('SwasthyaSetuOfflineDB');
    this.version(2).stores({
      patients: 'id, patient_code, village, sync_status, created_at',
      screenings: 'id, patient_id, screened_by, sync_status, created_at',
      riskAssessments: 'id, screening_id, patient_id, risk_level, created_at',
      syncQueue: '++id, entity_type, entity_id, created_at',
      referrals: 'id, patient_id, phc_id, status, created_at',
    });
  }
}

export const db = new SwasthyaSetuDB();

// Offline Clinical Risk Engine (runs in browser when internet is down)
export function calculateOfflineRisk(
  vitals: LocalScreening['vitals'],
  lab_values: LocalScreening['lab_values'],
  symptoms: string[],
  age: number = 40,
  sex: string = 'FEMALE'
): LocalRiskAssessment[] {
  const results: LocalRiskAssessment[] = [];
  const now = new Date().toISOString();
  
  // Diabetes
  let dia_score = 0;
  const dia_factors = [];
  const sugar = lab_values.fasting_blood_sugar || lab_values.random_blood_sugar;
  if (sugar && sugar >= 126) {
    dia_score += 45;
    dia_factors.push({ factor: 'Fasting Sugar', value: `${sugar} mg/dL`, impact: '+45% high risk' });
  } else if (sugar && sugar >= 100) {
    dia_score += 20;
    dia_factors.push({ factor: 'Fasting Sugar', value: `${sugar} mg/dL`, impact: '+20% pre-diabetic' });
  }
  if (lab_values.hba1c && lab_values.hba1c >= 6.5) {
    dia_score += 40;
    dia_factors.push({ factor: 'HbA1c', value: `${lab_values.hba1c}%`, impact: '+40% high risk' });
  }
  if (vitals.bmi && vitals.bmi >= 25) {
    dia_score += 15;
    dia_factors.push({ factor: 'BMI', value: `${vitals.bmi}`, impact: '+15% overweight' });
  }
  
  const dia_lvl = dia_score >= 60 ? 'HIGH' : dia_score >= 30 ? 'MODERATE' : 'LOW';
  results.push({
    id: `off-dia-${Date.now()}`,
    screening_id: '',
    patient_id: '',
    condition: 'DIABETES',
    risk_level: dia_lvl,
    risk_score: Math.min(dia_score, 99),
    top_factors: dia_factors.length ? dia_factors : [{ factor: 'General vitals', value: 'Normal', impact: 'Low risk' }],
    recommended_action: dia_lvl === 'HIGH' ? 'PHC_EVALUATION' : 'ROUTINE_MONITORING',
    confidence_note: 'Offline clinical threshold model. Sync to server for full ML analysis.',
    is_emergency: sugar ? sugar >= 300 : false,
    created_at: now,
  });

  // Hypertension
  let htn_score = 0;
  const htn_factors = [];
  const sbp = vitals.systolic_bp || 120;
  const dbp = vitals.diastolic_bp || 80;
  if (sbp >= 140) {
    htn_score += 45;
    htn_factors.push({ factor: 'Systolic BP', value: `${sbp} mmHg`, impact: '+45% elevated' });
  }
  if (dbp >= 90) {
    htn_score += 35;
    htn_factors.push({ factor: 'Diastolic BP', value: `${dbp} mmHg`, impact: '+35% elevated' });
  }
  const htn_lvl = htn_score >= 50 ? 'HIGH' : htn_score >= 25 ? 'MODERATE' : 'LOW';
  results.push({
    id: `off-htn-${Date.now()}`,
    screening_id: '',
    patient_id: '',
    condition: 'HYPERTENSION',
    risk_level: htn_lvl,
    risk_score: Math.min(htn_score, 99),
    top_factors: htn_factors.length ? htn_factors : [{ factor: 'Blood Pressure', value: `${sbp}/${dbp}`, impact: 'Normal' }],
    recommended_action: htn_lvl === 'HIGH' ? 'PHC_EVALUATION' : 'ROUTINE_MONITORING',
    confidence_note: 'Offline clinical threshold model.',
    is_emergency: sbp >= 180 || dbp >= 120,
    created_at: now,
  });

  // Anemia
  let hb = lab_values.hemoglobin;
  let ane_score = 0;
  const ane_factors = [];
  const normal_hb = sex === 'FEMALE' ? 12 : 13;
  if (hb && hb < normal_hb - 3) {
    ane_score += 65;
    ane_factors.push({ factor: 'Hemoglobin', value: `${hb} g/dL`, impact: '+65% severe/moderate anemia' });
  } else if (hb && hb < normal_hb) {
    ane_score += 30;
    ane_factors.push({ factor: 'Hemoglobin', value: `${hb} g/dL`, impact: '+30% mild anemia' });
  }
  const ane_lvl = ane_score >= 50 ? 'HIGH' : ane_score >= 25 ? 'MODERATE' : 'LOW';
  results.push({
    id: `off-ane-${Date.now()}`,
    screening_id: '',
    patient_id: '',
    condition: 'ANEMIA',
    risk_level: ane_lvl,
    risk_score: Math.min(ane_score, 99),
    top_factors: ane_factors.length ? ane_factors : [{ factor: 'Hemoglobin', value: hb ? `${hb} g/dL` : 'Not recorded', impact: 'Normal' }],
    recommended_action: ane_lvl === 'HIGH' ? 'PHC_EVALUATION' : 'ROUTINE_MONITORING',
    confidence_note: 'Offline clinical threshold model.',
    is_emergency: hb ? hb < 7.0 : false,
    created_at: now,
  });

  return results;
}
