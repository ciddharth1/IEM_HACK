import React, { useState, useEffect } from 'react';
import { Activity, ArrowRight, ArrowLeft, Check, AlertTriangle, Thermometer, Heart, Scale, Droplet, Sparkles } from 'lucide-react';
import { fetchPatients, createScreening } from '../api';
import { LocalPatient } from '../db';
import { RiskResultCard } from './RiskResultCard';
import { VoiceInput } from './VoiceInput';


interface ScreeningFlowProps {
  initialPatientId?: string;
  onFinish: () => void;
  language: 'en' | 'hi';
}

export const ScreeningFlow: React.FC<ScreeningFlowProps> = ({ initialPatientId, onFinish, language }) => {
  const [step, setStep] = useState<number>(1);
  const [patients, setPatients] = useState<LocalPatient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>(initialPatientId || '');

  // Screening Data State
  const [vitals, setVitals] = useState({
    systolic_bp: 138,
    diastolic_bp: 88,
    heart_rate: 82,
    spo2: 97,
    temperature: 98.4,
    height: 155,
    weight: 62,
    bmi: 25.8,
  });

  const [labValues, setLabValues] = useState({
    hemoglobin: 9.8,
    fasting_blood_sugar: 135,
    hba1c: 6.8,
    cholesterol: 210,
  });

  const [symptoms, setSymptoms] = useState<string[]>([
    'Fatigue',
    'Frequent Urination',
    'Mild Dizziness',
  ]);

  const [lifestyle, setLifestyle] = useState({
    diet_type: 'VEGETARIAN',
    physical_activity: 'LOW',
    tobacco_use: false,
    alcohol_use: false,
  });

  const [familyHistory, setFamilyHistory] = useState({
    diabetes: true,
    hypertension: true,
    cvd: false,
    anemia: false,
  });

  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [riskResults, setRiskResults] = useState<any[] | null>(null);

  useEffect(() => {
    fetchPatients().then((p) => {
      setPatients(p);
      if (initialPatientId) {
        const match = p.find((pat) => pat.id === initialPatientId);
        if (match) {
          setSelectedPatientId(match.id);
        } else if (p.length > 0) {
          setSelectedPatientId(p[0].id);
        } else {
          setSelectedPatientId(initialPatientId);
        }
      } else if (p.length > 0) {
        const gita = p.find((pat) => pat.name.toLowerCase().includes('gita')) || p[0];
        setSelectedPatientId(gita.id);
      }
    });
  }, [initialPatientId]);

  // Compute BMI dynamically
  useEffect(() => {
    if (vitals.height > 0 && vitals.weight > 0) {
      const hM = vitals.height / 100;
      const computedBmi = Number((vitals.weight / (hM * hM)).toFixed(1));
      setVitals((prev) => ({ ...prev, bmi: computedBmi }));
    }
  }, [vitals.height, vitals.weight]);

  const availableSymptoms = [
    { id: 'Fatigue', label: language === 'hi' ? 'थकावट / कमजोरी (Fatigue)' : 'Fatigue / Weakness' },
    { id: 'Frequent Urination', label: language === 'hi' ? 'बार-बार पेशाब (Polyuria)' : 'Frequent Urination' },
    { id: 'Excessive Thirst', label: language === 'hi' ? 'अत्यधिक प्यास (Polydipsia)' : 'Excessive Thirst' },
    { id: 'Mild Dizziness', label: language === 'hi' ? 'चक्कर आना (Dizziness)' : 'Mild Dizziness' },
    { id: 'Chest Pain', label: language === 'hi' ? 'छाती में दर्द (Chest Pain - Alert!)' : 'Chest Pain / Pressure' },
    { id: 'Shortness of Breath', label: language === 'hi' ? 'सांस लेने में तकलीफ' : 'Shortness of Breath' },
    { id: 'Palpitations', label: language === 'hi' ? 'घबराहट / दिल की धड़कन' : 'Palpitations' },
    { id: 'Blurred Vision', label: language === 'hi' ? 'धुंधली दृष्टि' : 'Blurred Vision' },
    { id: 'Pale Skin', label: language === 'hi' ? 'त्वचा या नाखूनों का पीलापन (Pale Skin)' : 'Pale Skin / Conjunctiva' },
  ];

  const toggleSymptom = (symId: string) => {
    if (symptoms.includes(symId)) {
      setSymptoms(symptoms.filter((s) => s !== symId));
    } else {
      setSymptoms([...symptoms, symId]);
    }
  };

  const handleRunAssessment = async () => {
    if (!selectedPatientId) {
      alert('Please select a patient first.');
      return;
    }
    setSubmitting(true);

    try {
      const res = await createScreening(
        selectedPatientId,
        vitals,
        symptoms,
        labValues,
        lifestyle,
        familyHistory,
        notes
      );
      setRiskResults(res.riskAssessments);
    } catch (e) {
      alert('Failed to evaluate risk screening.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedPatient = patients.find((p) => p.id === selectedPatientId);

  if (riskResults) {
    return (
      <RiskResultCard
        patient={selectedPatient}
        riskAssessments={riskResults}
        onReset={() => {
          setRiskResults(null);
          setStep(1);
        }}
        language={language}
      />
    );
  }

  return (
    <div style={{ padding: '20px 16px', maxWidth: '720px', margin: '0 auto' }}>
      {/* Wizard Progress Bar */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          <span>Step {step} of 4</span>
          <span style={{ fontWeight: 700, color: '#14b8a6' }}>
            {step === 1 && (language === 'hi' ? '1. मरीज एवं विटाइल्स' : '1. Patient & Vitals')}
            {step === 2 && (language === 'hi' ? '2. लैब परीक्षण मान' : '2. Lab Metrics')}
            {step === 3 && (language === 'hi' ? '3. लक्षण एवं जीवनशैली' : '3. Symptoms & Lifestyle')}
            {step === 4 && (language === 'hi' ? '4. समीक्षा एवं AI विश्लेषण' : '4. Review & AI Run')}
          </span>
        </div>
        <div style={{ height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '99px', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${(step / 4) * 100}%`, background: 'linear-gradient(90deg, #0d9488, #14b8a6)', transition: 'width 0.3s ease' }} />
        </div>
      </div>

      <div className="glass-card" style={{ padding: '24px' }}>
        {step < 4 && (
          <VoiceInput
            language={language}
            onExtracted={(data) => {
              if (data.vitals) {
                setVitals((prev) => ({ ...prev, ...data.vitals }));
              }
              if (data.labValues) {
                setLabValues((prev) => ({ ...prev, ...data.labValues }));
              }
              if (data.symptoms) {
                setSymptoms((prev) => Array.from(new Set([...prev, ...(data.symptoms || [])])));
              }
              if (data.familyHistory) {
                setFamilyHistory((prev) => ({ ...prev, ...data.familyHistory }));
              }
            }}
          />
        )}

        {/* STEP 1: PATIENT & VITALS */}

        {step === 1 && (
          <div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Heart style={{ color: '#14b8a6' }} />
              <span>{language === 'hi' ? 'मरीज का चयन एवं विटाइल्स' : 'Select Patient & Physical Vitals'}</span>
            </h2>

            <div style={{ marginBottom: '20px' }}>
              <label className="form-label">{language === 'hi' ? 'स्क्रीनिंग के लिए मरीज चुनें *' : 'Target Patient *'}</label>
              <select
                className="form-input"
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
              >
                {patients.length === 0 && (
                  <option value={selectedPatientId || 'p-gita-demo'}>
                    Gita Devi (52Y, FEMALE) — 📍 Kalyani (Demo Case Scenario)
                  </option>
                )}
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.age}Y, {p.sex}) — 📍 {p.village}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
              <div>
                <label className="form-label">{language === 'hi' ? 'सिस्टोलिक BP (mmHg)' : 'Systolic BP (mmHg)'}</label>
                <input
                  type="number"
                  className="form-input"
                  value={vitals.systolic_bp}
                  onChange={(e) => setVitals({ ...vitals, systolic_bp: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="form-label">{language === 'hi' ? 'डायस्टोलिक BP (mmHg)' : 'Diastolic BP (mmHg)'}</label>
                <input
                  type="number"
                  className="form-input"
                  value={vitals.diastolic_bp}
                  onChange={(e) => setVitals({ ...vitals, diastolic_bp: Number(e.target.value) })}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px', marginBottom: '14px' }}>
              <div>
                <label className="form-label">{language === 'hi' ? 'पल्स रेट (bpm)' : 'Heart Rate (bpm)'}</label>
                <input
                  type="number"
                  className="form-input"
                  value={vitals.heart_rate}
                  onChange={(e) => setVitals({ ...vitals, heart_rate: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="form-label">{language === 'hi' ? 'ऑक्सीजन SpO2 (%)' : 'SpO2 (%)'}</label>
                <input
                  type="number"
                  className="form-input"
                  value={vitals.spo2}
                  onChange={(e) => setVitals({ ...vitals, spo2: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="form-label">{language === 'hi' ? 'तापमान (°F)' : 'Temp (°F)'}</label>
                <input
                  type="number"
                  step="0.1"
                  className="form-input"
                  value={vitals.temperature}
                  onChange={(e) => setVitals({ ...vitals, temperature: Number(e.target.value) })}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px', marginBottom: '20px' }}>
              <div>
                <label className="form-label">{language === 'hi' ? 'ऊंचाई (cm)' : 'Height (cm)'}</label>
                <input
                  type="number"
                  className="form-input"
                  value={vitals.height}
                  onChange={(e) => setVitals({ ...vitals, height: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="form-label">{language === 'hi' ? 'वजन (kg)' : 'Weight (kg)'}</label>
                <input
                  type="number"
                  className="form-input"
                  value={vitals.weight}
                  onChange={(e) => setVitals({ ...vitals, weight: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="form-label">{language === 'hi' ? 'गणित BMI' : 'Computed BMI'}</label>
                <div className="form-input" style={{ background: 'rgba(255,255,255,0.05)', fontWeight: 700, color: vitals.bmi >= 25 ? '#fde047' : '#5eead4', display: 'flex', alignItems: 'center' }}>
                  {vitals.bmi} {vitals.bmi >= 25 ? '(Overweight)' : ''}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: LAB VALUES */}
        {step === 2 && (
          <div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Droplet style={{ color: '#ef4444' }} />
              <span>{language === 'hi' ? 'रक्त एवं प्रयोगशाला परीक्षण मान' : 'Point-of-Care Lab Values'}</span>
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
              <div>
                <label className="form-label">{language === 'hi' ? 'हीमोग्लोबिन Hemoglobin (g/dL)' : 'Hemoglobin (g/dL)'}</label>
                <input
                  type="number"
                  step="0.1"
                  className="form-input"
                  value={labValues.hemoglobin}
                  onChange={(e) => setLabValues({ ...labValues, hemoglobin: Number(e.target.value) })}
                />
                <span style={{ fontSize: '0.75rem', color: labValues.hemoglobin < 11 ? '#ef4444' : 'var(--text-muted)' }}>
                  {labValues.hemoglobin < 11 ? '⚠️ Anemia threshold (<11 g/dL)' : 'Normal range: 12-15 g/dL'}
                </span>
              </div>
              <div>
                <label className="form-label">{language === 'hi' ? 'फास्टिंग शुगर FBS (mg/dL)' : 'Fasting Sugar (mg/dL)'}</label>
                <input
                  type="number"
                  className="form-input"
                  value={labValues.fasting_blood_sugar}
                  onChange={(e) => setLabValues({ ...labValues, fasting_blood_sugar: Number(e.target.value) })}
                />
                <span style={{ fontSize: '0.75rem', color: labValues.fasting_blood_sugar >= 126 ? '#ef4444' : 'var(--text-muted)' }}>
                  {labValues.fasting_blood_sugar >= 126 ? '⚠️ Diabetic threshold (≥126 mg/dL)' : 'Normal: <100 mg/dL'}
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
              <div>
                <label className="form-label">{language === 'hi' ? 'HbA1c (%)' : 'HbA1c (%)'}</label>
                <input
                  type="number"
                  step="0.1"
                  className="form-input"
                  value={labValues.hba1c}
                  onChange={(e) => setLabValues({ ...labValues, hba1c: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="form-label">{language === 'hi' ? 'कुल कोलेस्ट्रॉल Cholesterol (mg/dL)' : 'Total Cholesterol (mg/dL)'}</label>
                <input
                  type="number"
                  className="form-input"
                  value={labValues.cholesterol}
                  onChange={(e) => setLabValues({ ...labValues, cholesterol: Number(e.target.value) })}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: SYMPTOMS & LIFESTYLE */}
        {step === 3 && (
          <div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity style={{ color: '#f59e0b' }} />
              <span>{language === 'hi' ? 'लक्षण एवं जीवनशैली चेकलिस्ट' : 'Reported Symptoms & Risk Factors'}</span>
            </h2>

            <label className="form-label" style={{ marginBottom: '10px' }}>
              {language === 'hi' ? 'मरीज द्वारा बताए गए लक्षण चुनें:' : 'Select Patient Symptoms:'}
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '10px', marginBottom: '24px' }}>
              {availableSymptoms.map((sym) => {
                const isSelected = symptoms.includes(sym.id);
                return (
                  <button
                    key={sym.id}
                    type="button"
                    onClick={() => toggleSymptom(sym.id)}
                    className="glass-card"
                    style={{
                      padding: '12px',
                      fontSize: '0.85rem',
                      textAlign: 'left',
                      cursor: 'pointer',
                      borderColor: isSelected ? '#14b8a6' : undefined,
                      background: isSelected ? 'rgba(13,148,136,0.25)' : undefined,
                      color: isSelected ? '#5eead4' : 'var(--text-main)',
                      fontWeight: isSelected ? 700 : 500,
                    }}
                  >
                    {isSelected ? '✓ ' : '+ '}
                    {sym.label}
                  </button>
                );
              })}
            </div>

            {/* Family History */}
            <label className="form-label" style={{ marginBottom: '10px' }}>
              {language === 'hi' ? 'पारिवारिक स्वास्थ्य इतिहास:' : 'Family Medical History:'}
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.875rem' }}>
                <input
                  type="checkbox"
                  checked={familyHistory.diabetes}
                  onChange={(e) => setFamilyHistory({ ...familyHistory, diabetes: e.target.checked })}
                  style={{ accentColor: '#0d9488' }}
                />
                <span>{language === 'hi' ? 'मधुमेह (Diabetes in family)' : 'Diabetes in family'}</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.875rem' }}>
                <input
                  type="checkbox"
                  checked={familyHistory.hypertension}
                  onChange={(e) => setFamilyHistory({ ...familyHistory, hypertension: e.target.checked })}
                  style={{ accentColor: '#0d9488' }}
                />
                <span>{language === 'hi' ? 'उच्च रक्तचाप (Hypertension in family)' : 'Hypertension in family'}</span>
              </label>
            </div>
          </div>
        )}

        {/* STEP 4: REVIEW & SUBMIT */}
        {step === 4 && (
          <div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles style={{ color: '#14b8a6' }} />
              <span>{language === 'hi' ? 'AI रोग जोखिम मॉडल चलाएं' : 'Execute AI Multi-Disease Model'}</span>
            </h2>

            <div style={{ background: 'rgba(15,23,42,0.6)', padding: '16px', borderRadius: '12px', marginBottom: '20px', fontSize: '0.9rem' }}>
              <div style={{ fontWeight: 700, color: 'white', marginBottom: '8px' }}>
                👤 Patient: {selectedPatient?.name} ({selectedPatient?.age}Y, {selectedPatient?.sex})
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                <div>🩸 BP: {vitals.systolic_bp}/{vitals.diastolic_bp} mmHg</div>
                <div>🩸 Fasting Sugar: {labValues.fasting_blood_sugar} mg/dL</div>
                <div>🩺 Hemoglobin: {labValues.hemoglobin} g/dL</div>
                <div>⚖️ BMI: {vitals.bmi}</div>
              </div>
              <div style={{ marginTop: '10px', fontSize: '0.85rem', color: '#fde047' }}>
                Symptoms: {symptoms.join(', ') || 'None'}
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label className="form-label">{language === 'hi' ? 'ASHA कार्यकर्ता नोट्स' : 'ASHA Health Worker Observations'}</label>
              <textarea
                className="form-input"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Patient complains of weakness during farm labor..."
              />
            </div>

            <button
              onClick={handleRunAssessment}
              disabled={submitting}
              className="btn-primary"
              style={{ width: '100%', background: 'linear-gradient(135deg, #0d9488 0%, #3b82f6 100%)' }}
            >
              <Sparkles size={20} />
              <span>
                {submitting
                  ? (language === 'hi' ? 'XGBoost मॉडल विश्लेषण कर रहा है...' : 'Evaluating 4 XGBoost Models...')
                  : (language === 'hi' ? 'AI रोग जोखिम का विश्लेषण करें' : 'Run AI Explainable Risk Engine')}
              </span>
            </button>
          </div>
        )}

        {/* Wizard Controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
          {step > 1 && (
            <button onClick={() => setStep(step - 1)} className="btn-secondary">
              <ArrowLeft size={16} />
              <span>{language === 'hi' ? 'पिछला' : 'Previous'}</span>
            </button>
          )}

          {step < 4 && (
            <button onClick={() => setStep(step + 1)} className="btn-primary" style={{ marginLeft: 'auto' }}>
              <span>{language === 'hi' ? 'आगे बढ़ें' : 'Next Step'}</span>
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
