import React, { useState, useEffect } from 'react';
import {
  Stethoscope,
  Activity,
  Heart,
  Thermometer,
  Scale,
  Zap,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  User,
  Shield,
  FileSpreadsheet,
} from 'lucide-react';
import { createScreening, getPatients } from '../api';
import { GlassCard } from './ui/GlassCard';
import { GlowButton } from './ui/GlowButton';
import { Stepper } from './ui/Stepper';
import { GlassInput } from './ui/GlassInput';
import { VoiceInput } from './VoiceInput';
import { RiskResultCard } from './RiskResultCard';
import { DocumentOCR, ExtractedVitals } from './DocumentOCR';

interface ScreeningFlowProps {
  initialPatient?: any;
  language: 'en' | 'hi' | 'bn';
  onCompleted?: () => void;
}

export const ScreeningFlow: React.FC<ScreeningFlowProps> = ({
  initialPatient,
  language,
  onCompleted,
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any>(initialPatient || null);
  const [showOcrModal, setShowOcrModal] = useState(false);

  // Form State
  const [vitals, setVitals] = useState({
    systolic_bp: 120,
    diastolic_bp: 80,
    heart_rate: 72,
    spo2: 98,
    temperature: 98.6,
    height: 165,
    weight: 65,
    bmi: 23.9,
  });

  const [labValues, setLabValues] = useState({
    fasting_blood_sugar: 95,
    hemoglobin: 12.5,
    urine_protein: 'Negative',
    serum_creatinine: 0.9,
    platelets: 250000,
  });

  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [lifestyle, setLifestyle] = useState({
    smoking: false,
    alcohol: false,
    physical_activity: 'Moderate',
  });

  const [familyHistory, setFamilyHistory] = useState({
    diabetes: false,
    hypertension: false,
    cvd: false,
    anemia: false,
  });

  const [loading, setLoading] = useState(false);
  const [assessmentResult, setAssessmentResult] = useState<any>(null);

  useEffect(() => {
    loadPatients();
  }, []);

  useEffect(() => {
    if (initialPatient) {
      setSelectedPatient(initialPatient);
    }
  }, [initialPatient]);

  // Recalculate BMI on height/weight change
  useEffect(() => {
    if (vitals.height > 0 && vitals.weight > 0) {
      const hMeter = vitals.height / 100;
      const bmiVal = Number((vitals.weight / (hMeter * hMeter)).toFixed(1));
      setVitals((prev) => ({ ...prev, bmi: bmiVal }));
    }
  }, [vitals.height, vitals.weight]);

  const loadPatients = async () => {
    try {
      const list = await getPatients();
      setPatients(list);
      if (!selectedPatient && list.length > 0) {
        setSelectedPatient(list[0]);
      }
    } catch (e) {
      console.error('Error fetching patients for screening:', e);
    }
  };

  const handleVoiceExtracted = (extracted: any) => {
    if (extracted.vitals) {
      setVitals((prev) => ({ ...prev, ...extracted.vitals }));
    }
    if (extracted.labValues) {
      setLabValues((prev) => ({ ...prev, ...extracted.labValues }));
    }
    if (extracted.symptoms) {
      setSymptoms((prev) => Array.from(new Set([...prev, ...extracted.symptoms])));
    }
    if (extracted.familyHistory) {
      setFamilyHistory((prev) => ({ ...prev, ...extracted.familyHistory }));
    }
  };

  const handleOcrExtracted = (data: ExtractedVitals) => {
    setVitals((prev) => ({
      ...prev,
      systolic_bp: data.sysBP || prev.systolic_bp,
      diastolic_bp: data.diaBP || prev.diastolic_bp,
      weight: data.weight || prev.weight,
      height: data.height || prev.height,
    }));
    setLabValues((prev) => ({
      ...prev,
      fasting_blood_sugar: data.bloodGlucose || prev.fasting_blood_sugar,
      hemoglobin: data.hemoglobin || prev.hemoglobin,
    }));
    if (data.symptoms && data.symptoms.length > 0) {
      setSymptoms((prev) => Array.from(new Set([...prev, ...data.symptoms!])));
    }
    setShowOcrModal(false);
  };

  const toggleSymptom = (sym: string) => {
    setSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]
    );
  };

  const handleRunAssessment = async () => {
    setLoading(true);
    try {
      const payload = {
        patient_id: selectedPatient?.id || 'P-GITA-001',
        patient_name: selectedPatient?.name || 'Gita Devi',
        patient_age: selectedPatient?.age || 48,
        patient_gender: selectedPatient?.gender || 'Female',
        village: selectedPatient?.village || 'Rampur',
        vitals,
        lab_values: labValues,
        symptoms,
        lifestyle,
        family_history: familyHistory,
      };

      const result = await createScreening(payload);
      setAssessmentResult(result);
    } catch (e) {
      console.error('Error creating screening assessment:', e);
    } finally {
      setLoading(false);
    }
  };

  if (assessmentResult) {
    return (
      <div style={{ paddingBottom: '5rem' }}>
        <RiskResultCard
          result={assessmentResult}
          patient={selectedPatient}
          language={language}
          onReset={() => {
            setAssessmentResult(null);
            setCurrentStep(1);
            if (onCompleted) onCompleted();
          }}
        />
      </div>
    );
  }

  const steps = [
    { id: 1, label: 'Patient & Vitals', sublabel: 'Basic measurements' },
    { id: 2, label: 'Lab Values', sublabel: 'Blood & urine markers' },
    { id: 3, label: 'Symptoms & History', sublabel: 'Voice Copilot' },
    { id: 4, label: 'AI Risk Engine', sublabel: 'Review & Run' },
  ];

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', paddingBottom: '5rem' }}>
      {/* Step Header */}
      <GlassCard style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(0, 220, 230, 0.15)', color: '#00F2FE', padding: '4px 14px', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.5rem' }}>
          <Zap size={14} /> MULTI-DISEASE EARLY DETECTION WIZARD
        </div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#FFFFFF' }}>
          AI Clinical Screening Assessment
        </h2>
        <p style={{ fontSize: '0.875rem', color: '#B9CACB', marginTop: '4px' }}>
          Real-time risk scoring for Diabetes, Hypertension, Anemia & CVD
        </p>

        <Stepper
          steps={steps}
          currentStep={currentStep}
          onStepClick={(sId) => setCurrentStep(sId)}
        />
      </GlassCard>

      {/* Voice Assistant Integration */}
      <VoiceInput language={language} onExtracted={handleVoiceExtracted} />

      {/* STEP 1: Patient Selection & Vitals */}
      {currentStep === 1 && (
        <GlassCard>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={20} color="#00DCE6" /> Step 1: Patient Selection & Baseline Vitals
            </h3>
            <button
              type="button"
              onClick={() => setShowOcrModal(!showOcrModal)}
              style={{
                background: 'linear-gradient(135deg, rgba(0, 220, 230, 0.2), rgba(123, 97, 255, 0.2))',
                border: '1px solid rgba(0, 220, 230, 0.4)',
                color: '#00F2FE',
                padding: '6px 14px',
                borderRadius: '10px',
                fontSize: '0.8125rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 4px 16px rgba(0, 220, 230, 0.2)',
              }}
            >
              <span>📄 Scan Lab Report / Prescription</span>
            </button>
          </div>

          {/* OCR Scanner Modal */}
          {showOcrModal && (
            <div style={{ marginBottom: '1.5rem' }}>
              <DocumentOCR
                language={language as any}
                onExtracted={handleOcrExtracted}
                onClose={() => setShowOcrModal(false)}
              />
            </div>
          )}

          {/* Patient Selector */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label className="form-label">Selected Patient</label>
            <select
              className="form-select"
              value={selectedPatient?.id || ''}
              onChange={(e) => {
                const found = patients.find((p) => p.id === e.target.value);
                if (found) setSelectedPatient(found);
              }}
              style={{
                width: '100%',
                color: '#FFFFFF',
                background: 'rgba(19, 27, 28, 0.95)',
                border: '1px solid rgba(0, 220, 230, 0.3)',
                borderRadius: '8px',
                padding: '0.75rem 1rem',
                fontSize: '0.9375rem',
                cursor: 'pointer',
              }}
            >
              {patients.length === 0 ? (
                <option value="" disabled style={{ background: '#131B1C', color: '#8E9D9D' }}>
                  Loading patient records...
                </option>
              ) : (
                patients.map((p) => (
                  <option key={p.id} value={p.id} style={{ background: '#131B1C', color: '#FFFFFF', padding: '8px' }}>
                    {p.name} ({p.age}y, {p.sex || p.gender || 'Female'}) — {p.village} [{p.patient_code || p.id}]
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Vitals Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <GlassInput
              label="Systolic BP"
              type="number"
              fontMono
              unit="mmHg"
              hint="Normal: 90 - 120"
              value={vitals.systolic_bp}
              onChange={(e) => setVitals({ ...vitals, systolic_bp: Number(e.target.value) })}
            />
            <GlassInput
              label="Diastolic BP"
              type="number"
              fontMono
              unit="mmHg"
              hint="Normal: 60 - 80"
              value={vitals.diastolic_bp}
              onChange={(e) => setVitals({ ...vitals, diastolic_bp: Number(e.target.value) })}
            />
            <GlassInput
              label="Pulse / Heart Rate"
              type="number"
              fontMono
              unit="bpm"
              hint="Normal: 60 - 100"
              value={vitals.heart_rate}
              onChange={(e) => setVitals({ ...vitals, heart_rate: Number(e.target.value) })}
            />
            <GlassInput
              label="SpO2 Oxygen Saturation"
              type="number"
              fontMono
              unit="%"
              hint="Normal: 95 - 100%"
              value={vitals.spo2}
              onChange={(e) => setVitals({ ...vitals, spo2: Number(e.target.value) })}
            />
            <GlassInput
              label="Body Temperature"
              type="number"
              step="0.1"
              fontMono
              unit="°F"
              hint="Normal: 97.8 - 99.1"
              value={vitals.temperature}
              onChange={(e) => setVitals({ ...vitals, temperature: Number(e.target.value) })}
            />
            <GlassInput
              label="Height"
              type="number"
              fontMono
              unit="cm"
              value={vitals.height}
              onChange={(e) => setVitals({ ...vitals, height: Number(e.target.value) })}
            />
            <GlassInput
              label="Weight"
              type="number"
              fontMono
              unit="kg"
              value={vitals.weight}
              onChange={(e) => setVitals({ ...vitals, weight: Number(e.target.value) })}
            />
            <GlassInput
              label="Calculated BMI"
              type="number"
              fontMono
              unit="kg/m²"
              disabled
              value={vitals.bmi}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
            <GlowButton variant="cyan" icon={<ArrowRight size={18} />} onClick={() => setCurrentStep(2)}>
              Next: Lab Values
            </GlowButton>
          </div>
        </GlassCard>
      )}

      {/* STEP 2: Lab Values */}
      {currentStep === 2 && (
        <GlassCard>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileSpreadsheet size={20} color="#00DCE6" /> Step 2: Diagnostic Lab Values
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <GlassInput
              label="Fasting Blood Sugar"
              type="number"
              fontMono
              unit="mg/dL"
              hint="Normal: 70 - 100 mg/dL"
              value={labValues.fasting_blood_sugar}
              onChange={(e) => setLabValues({ ...labValues, fasting_blood_sugar: Number(e.target.value) })}
            />
            <GlassInput
              label="Hemoglobin (Hb)"
              type="number"
              step="0.1"
              fontMono
              unit="g/dL"
              hint="Normal: 12 - 16 g/dL"
              value={labValues.hemoglobin}
              onChange={(e) => setLabValues({ ...labValues, hemoglobin: Number(e.target.value) })}
            />
            <div>
              <label className="form-label">Urine Protein Dipstick</label>
              <select
                className="form-select"
                value={labValues.urine_protein}
                onChange={(e) => setLabValues({ ...labValues, urine_protein: e.target.value })}
              >
                <option value="Negative">Negative (Normal)</option>
                <option value="Trace">Trace (+)</option>
                <option value="Positive (+1)">Positive (+1)</option>
                <option value="Positive (+2)">Positive (+2)</option>
                <option value="Positive (+3)">Positive (+3)</option>
              </select>
            </div>
            <GlassInput
              label="Serum Creatinine"
              type="number"
              step="0.1"
              fontMono
              unit="mg/dL"
              hint="Normal: 0.6 - 1.2"
              value={labValues.serum_creatinine}
              onChange={(e) => setLabValues({ ...labValues, serum_creatinine: Number(e.target.value) })}
            />
            <GlassInput
              label="Platelet Count"
              type="number"
              fontMono
              unit="/µL"
              hint="Normal: 150k - 450k"
              value={labValues.platelets}
              onChange={(e) => setLabValues({ ...labValues, platelets: Number(e.target.value) })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem' }}>
            <GlowButton variant="secondary" icon={<ArrowLeft size={18} />} onClick={() => setCurrentStep(1)}>
              Back
            </GlowButton>
            <GlowButton variant="cyan" icon={<ArrowRight size={18} />} onClick={() => setCurrentStep(3)}>
              Next: Symptoms
            </GlowButton>
          </div>
        </GlassCard>
      )}

      {/* STEP 3: Symptoms & History */}
      {currentStep === 3 && (
        <GlassCard>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Activity size={20} color="#00DCE6" /> Step 3: Reported Symptoms & Medical History
          </h3>

          {/* Symptoms Checklist */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label className="form-label" style={{ marginBottom: '0.75rem' }}>Observed Clinical Symptoms</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
              {[
                'Fatigue',
                'Excessive Thirst',
                'Frequent Urination',
                'Chest Pain',
                'Shortness of Breath',
                'Mild Dizziness',
                'Palpitations',
                'Blurred Vision',
                'Pedal Edema (Leg Swelling)',
                'Pale Skin',
              ].map((sym) => {
                const isSelected = symptoms.includes(sym);
                return (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => toggleSymptom(sym)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.625rem',
                      padding: '0.75rem 1rem',
                      borderRadius: '10px',
                      border: isSelected
                        ? '1px solid #00DCE6'
                        : '1px solid rgba(255, 255, 255, 0.08)',
                      background: isSelected
                        ? 'rgba(0, 220, 230, 0.15)'
                        : 'rgba(13, 21, 21, 0.6)',
                      color: isSelected ? '#00F2FE' : '#B9CACB',
                      fontWeight: isSelected ? 700 : 500,
                      fontSize: '0.875rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <span style={{ fontSize: '1rem' }}>{isSelected ? '☑' : '☐'}</span>
                    <span>{sym}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Family History */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label className="form-label" style={{ marginBottom: '0.75rem' }}>Family Medical History</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
              {Object.entries({
                diabetes: 'Diabetes Mellitus',
                hypertension: 'Hypertension',
                cvd: 'Cardiovascular Disease',
                anemia: 'Severe Anemia',
              }).map(([key, label]) => {
                const isChecked = (familyHistory as any)[key];
                return (
                  <label
                    key={key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      fontSize: '0.875rem',
                      color: isChecked ? '#00F2FE' : '#B9CACB',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) =>
                        setFamilyHistory({ ...familyHistory, [key]: e.target.checked })
                      }
                      style={{ accentColor: '#00DCE6' }}
                    />
                    <span>{label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem' }}>
            <GlowButton variant="secondary" icon={<ArrowLeft size={18} />} onClick={() => setCurrentStep(2)}>
              Back
            </GlowButton>
            <GlowButton variant="cyan" icon={<ArrowRight size={18} />} onClick={() => setCurrentStep(4)}>
              Next: Review & AI Run
            </GlowButton>
          </div>
        </GlassCard>
      )}

      {/* STEP 4: Review & AI Trigger */}
      {currentStep === 4 && (
        <GlassCard glow style={{ borderColor: 'rgba(0, 220, 230, 0.4)' }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Zap size={20} color="#00DCE6" /> Step 4: Final Clinical Summary & AI Assessment
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: 'rgba(13, 21, 21, 0.6)', padding: '1rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
              <div style={{ fontSize: '0.75rem', color: '#798A8B', fontWeight: 700 }}>PATIENT</div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: '#FFFFFF' }}>{selectedPatient?.name || 'Gita Devi'}</div>
              <div style={{ fontSize: '0.8125rem', color: '#B9CACB' }}>{selectedPatient?.age || 48} yrs, {selectedPatient?.gender || 'Female'} | {selectedPatient?.village || 'Rampur'}</div>
            </div>

            <div style={{ background: 'rgba(13, 21, 21, 0.6)', padding: '1rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
              <div style={{ fontSize: '0.75rem', color: '#798A8B', fontWeight: 700 }}>VITALS SUMMARY</div>
              <div className="font-mono" style={{ fontSize: '0.875rem', color: '#FFFFFF' }}>
                BP: {vitals.systolic_bp}/{vitals.diastolic_bp} mmHg | HR: {vitals.heart_rate} bpm | SpO2: {vitals.spo2}%
              </div>
            </div>

            <div style={{ background: 'rgba(13, 21, 21, 0.6)', padding: '1rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
              <div style={{ fontSize: '0.75rem', color: '#798A8B', fontWeight: 700 }}>LAB MARKERS</div>
              <div className="font-mono" style={{ fontSize: '0.875rem', color: '#FFFFFF' }}>
                FBS: {labValues.fasting_blood_sugar} mg/dL | Hb: {labValues.hemoglobin} g/dL
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
            <GlowButton variant="secondary" icon={<ArrowLeft size={18} />} onClick={() => setCurrentStep(3)}>
              Back
            </GlowButton>

            <GlowButton
              variant="cyan"
              loading={loading}
              onClick={handleRunAssessment}
              icon={<Zap size={20} />}
              style={{ padding: '0.875rem 2rem', fontSize: '1rem' }}
            >
              Execute AI Risk Assessment
            </GlowButton>
          </div>
        </GlassCard>
      )}
    </div>
  );
};
