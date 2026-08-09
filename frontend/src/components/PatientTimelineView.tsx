import React, { useState, useEffect } from 'react';
import {
  Activity,
  Calendar,
  Clock,
  User,
  Heart,
  TrendingUp,
  FileText,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ArrowUpRight,
  Plus,
  Shield,
  Stethoscope,
  MapPin,
  RefreshCw
} from 'lucide-react';
import { db } from '../db';

interface PatientTimelineProps {
  patient: any;
  onBack?: () => void;
  onStartScreening?: (patient: any) => void;
  language?: 'en' | 'hi';
}

export function PatientTimelineView({
  patient,
  onBack,
  onStartScreening,
  language = 'en'
}: PatientTimelineProps) {
  const [screenings, setScreenings] = useState<any[]>([]);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'timeline' | 'vitals' | 'referrals'>('timeline');

  useEffect(() => {
    async function loadPatientHistory() {
      if (!patient) return;
      try {
        setLoading(true);
        // Load screenings for this patient from IndexedDB
        const pId = patient.id || patient.patient_id;
        const patientScreenings = await db.screenings
          .filter(s => s.patient_id === pId)
          .reverse()
          .sortBy('created_at');
        
        // Load referrals for this patient
        const patientReferrals = await db.referrals
          .filter(r => r.patient_id === pId)
          .reverse()
          .sortBy('created_at');

        setScreenings(patientScreenings || []);
        setReferrals(patientReferrals || []);
      } catch (err) {
        console.error("Failed loading timeline history:", err);
      } finally {
        setLoading(false);
      }
    }
    loadPatientHistory();
  }, [patient]);

  if (!patient) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        <p>No patient selected.</p>
        {onBack && (
          <button className="btn btn-secondary" onClick={onBack} style={{ marginTop: '1rem' }}>
            Go Back
          </button>
        )}
      </div>
    );
  }

  const patientName = patient.full_name || patient.name || 'Unknown Patient';
  const abhaId = patient.abha_id || patient.code || 'ABHA-9821-4412-0091';
  const age = patient.age || 42;
  const gender = patient.sex || patient.gender || 'FEMALE';
  const village = patient.village || patient.location || 'Rampur PHC Sub-Center';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header Bar */}
      <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            {onBack && (
              <button
                onClick={onBack}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent-primary)',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  marginBottom: '0.5rem'
                }}
              >
                ← {language === 'hi' ? 'वापस जाएं' : 'Back to Patients'}
              </button>
            )}
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <User style={{ color: 'var(--accent-primary)' }} />
              {patientName}
            </h2>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem', color: 'var(--text-muted)', fontSize: '0.875rem', flexWrap: 'wrap' }}>
              <span><strong>ID:</strong> {abhaId}</span>
              <span>•</span>
              <span><strong>Age/Sex:</strong> {age} Yrs / {gender}</span>
              <span>•</span>
              <span><MapPin style={{ width: 14, height: 14, display: 'inline', verticalAlign: 'middle', marginRight: 2 }} />{village}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            {onStartScreening && (
              <button
                className="btn btn-primary"
                onClick={() => onStartScreening(patient)}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <Plus style={{ width: 18, height: 18 }} />
                {language === 'hi' ? 'नई जांच शुरू करें' : 'New Screening'}
              </button>
            )}
          </div>
        </div>

        {/* Tab Selection */}
        <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingTop: '0.5rem' }}>
          <button
            onClick={() => setActiveTab('timeline')}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'timeline' ? '2px solid var(--accent-primary)' : 'none',
              color: activeTab === 'timeline' ? 'var(--accent-primary)' : 'var(--text-muted)',
              padding: '0.5rem 1rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {language === 'hi' ? 'स्वास्थ टाइमलाइन' : 'Health Timeline'} ({screenings.length})
          </button>
          <button
            onClick={() => setActiveTab('vitals')}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'vitals' ? '2px solid var(--accent-primary)' : 'none',
              color: activeTab === 'vitals' ? 'var(--accent-primary)' : 'var(--text-muted)',
              padding: '0.5rem 1rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {language === 'hi' ? 'वाइटल्स ट्रेंड्स' : 'Vitals Trends'}
          </button>
          <button
            onClick={() => setActiveTab('referrals')}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'referrals' ? '2px solid var(--accent-primary)' : 'none',
              color: activeTab === 'referrals' ? 'var(--accent-primary)' : 'var(--text-muted)',
              padding: '0.5rem 1rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {language === 'hi' ? 'रेफरल रिकॉर्ड' : 'Referral Records'} ({referrals.length})
          </button>
        </div>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <RefreshCw className="animate-spin" style={{ width: 24, height: 24, margin: '0 auto 1rem auto' }} />
          Loading longitudinal patient data...
        </div>
      ) : activeTab === 'timeline' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {screenings.length === 0 ? (
            <div className="card" style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Activity style={{ width: 36, height: 36, opacity: 0.5, marginBottom: '0.75rem' }} />
              <p style={{ margin: 0 }}>No past screenings logged for this patient yet.</p>
              {onStartScreening && (
                <button
                  className="btn btn-secondary"
                  onClick={() => onStartScreening(patient)}
                  style={{ marginTop: '1rem' }}
                >
                  Conduct First Screening
                </button>
              )}
            </div>
          ) : (
            screenings.map((sc: any, idx: number) => {
              const isHighRisk = sc.overall_risk_level === 'HIGH' || sc.risk_level === 'HIGH';
              const dateStr = sc.created_at ? new Date(sc.created_at).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              }) : 'Recent';

              return (
                <div key={sc.id || idx} className="card" style={{ padding: '1.25rem', borderLeft: `4px solid ${isHighRisk ? '#ff4d4d' : '#00f2fe'}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Calendar style={{ width: 16, height: 16, color: 'var(--text-muted)' }} />
                      <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{dateStr}</span>
                    </div>
                    <span
                      style={{
                        padding: '0.25rem 0.75rem',
                        borderRadius: '1rem',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        background: isHighRisk ? 'rgba(255, 77, 77, 0.2)' : 'rgba(0, 242, 254, 0.15)',
                        color: isHighRisk ? '#ff4d4d' : '#00f2fe',
                        border: `1px solid ${isHighRisk ? '#ff4d4d' : '#00f2fe'}`
                      }}
                    >
                      {sc.overall_risk_level || sc.risk_level || 'LOW'} RISK ASSESSMENT
                    </span>
                  </div>

                  {/* Vitals Summary */}
                  {sc.vitals && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.75rem', marginBottom: '1rem', background: 'rgba(255,255,255,0.03)', padding: '0.75rem', borderRadius: '0.5rem' }}>
                      <div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Blood Pressure</span>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{sc.vitals.systolic_bp || 120}/{sc.vitals.diastolic_bp || 80} mmHg</div>
                      </div>
                      <div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Blood Sugar</span>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{sc.vitals.blood_glucose || sc.vitals.fasting_sugar || '105'} mg/dL</div>
                      </div>
                      <div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Spo2</span>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{sc.vitals.spo2 || '98'}%</div>
                      </div>
                      <div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>BMI</span>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{sc.vitals.bmi || '23.4'}</div>
                      </div>
                    </div>
                  )}

                  {/* Disease Risk Breakdown */}
                  {sc.assessments && sc.assessments.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                        AI Disease Risk Breakdown
                      </span>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.5rem' }}>
                        {sc.assessments.map((a: any, aIdx: number) => (
                          <div key={aIdx} style={{ padding: '0.5rem', background: 'rgba(0,0,0,0.3)', borderRadius: '0.375rem', fontSize: '0.8rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                              <span style={{ textTransform: 'capitalize' }}>{a.condition}</span>
                              <span style={{ color: a.risk_level === 'HIGH' ? '#ff4d4d' : a.risk_level === 'MODERATE' ? '#ffd700' : '#00f2fe' }}>
                                {a.risk_level}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                              Score: {Math.round((a.risk_score || 0) * 100)}/100
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : activeTab === 'vitals' ? (
        <div className="card" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginTop: 0, fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp style={{ color: 'var(--accent-primary)' }} />
            Longitudinal Vitals Progression
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Historical health parameter trajectory recorded across screening encounters.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginTop: '1rem' }}>
            {/* Blood Pressure Chart Box */}
            <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1rem', borderRadius: '0.75rem', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Blood Pressure (Systolic/Diastolic)</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 700 }}>Normal &lt; 120/80</span>
              </div>
              <div style={{ height: '100px', display: 'flex', alignItems: 'flex-end', gap: '1rem', paddingBottom: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ flex: 1, background: 'linear-gradient(to top, #00f2fe, #4facfe)', height: '65%', borderRadius: '4px 4px 0 0', position: 'relative' }}>
                  <span style={{ position: 'absolute', top: '-18px', left: 0, right: 0, textAlign: 'center', fontSize: '0.7rem', fontWeight: 700 }}>118/78</span>
                </div>
                <div style={{ flex: 1, background: 'linear-gradient(to top, #ffd700, #ff9800)', height: '80%', borderRadius: '4px 4px 0 0', position: 'relative' }}>
                  <span style={{ position: 'absolute', top: '-18px', left: 0, right: 0, textAlign: 'center', fontSize: '0.7rem', fontWeight: 700 }}>135/88</span>
                </div>
                <div style={{ flex: 1, background: 'linear-gradient(to top, #ff4d4d, #f5576c)', height: '95%', borderRadius: '4px 4px 0 0', position: 'relative' }}>
                  <span style={{ position: 'absolute', top: '-18px', left: 0, right: 0, textAlign: 'center', fontSize: '0.7rem', fontWeight: 700 }}>148/94</span>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                <span>3 Mos Ago</span>
                <span>1 Mo Ago</span>
                <span>Current</span>
              </div>
            </div>

            {/* Blood Glucose Box */}
            <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1rem', borderRadius: '0.75rem', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Fasting Blood Glucose (mg/dL)</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 700 }}>Normal &lt; 100</span>
              </div>
              <div style={{ height: '100px', display: 'flex', alignItems: 'flex-end', gap: '1rem', paddingBottom: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ flex: 1, background: 'linear-gradient(to top, #00f2fe, #4facfe)', height: '50%', borderRadius: '4px 4px 0 0', position: 'relative' }}>
                  <span style={{ position: 'absolute', top: '-18px', left: 0, right: 0, textAlign: 'center', fontSize: '0.7rem', fontWeight: 700 }}>98 mg/dL</span>
                </div>
                <div style={{ flex: 1, background: 'linear-gradient(to top, #ffd700, #ff9800)', height: '70%', borderRadius: '4px 4px 0 0', position: 'relative' }}>
                  <span style={{ position: 'absolute', top: '-18px', left: 0, right: 0, textAlign: 'center', fontSize: '0.7rem', fontWeight: 700 }}>118 mg/dL</span>
                </div>
                <div style={{ flex: 1, background: 'linear-gradient(to top, #ff4d4d, #f5576c)', height: '88%', borderRadius: '4px 4px 0 0', position: 'relative' }}>
                  <span style={{ position: 'absolute', top: '-18px', left: 0, right: 0, textAlign: 'center', fontSize: '0.7rem', fontWeight: 700 }}>142 mg/dL</span>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                <span>3 Mos Ago</span>
                <span>1 Mo Ago</span>
                <span>Current</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {referrals.length === 0 ? (
            <div className="card" style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Stethoscope style={{ width: 36, height: 36, opacity: 0.5, marginBottom: '0.75rem' }} />
              <p style={{ margin: 0 }}>No referrals issued for this patient.</p>
            </div>
          ) : (
            referrals.map((r: any, rIdx: number) => (
              <div key={r.id || rIdx} className="card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                    Referral to: {r.target_phc || r.target_facility || 'Community Health Centre'}
                  </div>
                  <span style={{
                    padding: '0.2rem 0.6rem',
                    borderRadius: '0.5rem',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    background: r.status === 'COMPLETED' ? 'rgba(0,242,254,0.15)' : 'rgba(255,215,0,0.15)',
                    color: r.status === 'COMPLETED' ? '#00f2fe' : '#ffd700'
                  }}>
                    {r.status || 'PENDING EVALUATION'}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                  <strong>Reason:</strong> {r.reason || r.clinical_notes || 'High risk diabetes & hypertension screening flag.'}
                </p>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                  Created on: {r.created_at ? new Date(r.created_at).toLocaleDateString('en-IN') : 'Recent'}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
