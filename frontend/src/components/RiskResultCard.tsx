import React, { useState } from 'react';
import { AlertTriangle, Send, CheckCircle2, RefreshCw } from 'lucide-react';
import { LocalPatient } from '../db';
import { ReferralModal } from './ReferralModal';

interface RiskResultCardProps {
  patient?: LocalPatient;
  riskAssessments: any[];
  onReset: () => void;
  language: 'en' | 'hi';
}

export const RiskResultCard: React.FC<RiskResultCardProps> = ({
  patient,
  riskAssessments,
  onReset,
  language,
}) => {
  const [showReferralModal, setShowReferralModal] = useState(false);

  const highestRisk = riskAssessments.reduce(
    (max, r) => (r.risk_score > max.risk_score ? r : max),
    riskAssessments[0] || { risk_level: 'LOW', risk_score: 0 }
  );

  const isHighRisk = highestRisk.risk_level === 'HIGH';

  const getConditionLabel = (cond: string) => {
    switch (cond.toUpperCase()) {
      case 'DIABETES':
        return language === 'hi' ? 'मधुमेह (Diabetes)' : 'Diabetes Mellitus';
      case 'HYPERTENSION':
        return language === 'hi' ? 'उच्च रक्तचाप (Hypertension)' : 'Hypertension';
      case 'CVD':
        return language === 'hi' ? 'हृदय रोग (Cardiovascular)' : 'Cardiovascular Disease (CVD)';
      case 'ANEMIA':
        return language === 'hi' ? 'एनीमिया (Anemia)' : 'Anemia';
      default:
        return cond;
    }
  };

  return (
    <div style={{ padding: '20px 16px', maxWidth: '800px', margin: '0 auto' }}>
      {/* Top Banner */}
      <div
        className="glass-card"
        style={{
          padding: '24px',
          marginBottom: '20px',
          borderColor: isHighRisk ? 'rgba(239,68,68,0.5)' : 'rgba(16,185,129,0.5)',
          background: isHighRisk
            ? 'linear-gradient(135deg, rgba(239,68,68,0.2) 0%, rgba(30,41,59,0.8) 100%)'
            : 'linear-gradient(135deg, rgba(16,185,129,0.2) 0%, rgba(30,41,59,0.8) 100%)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span className={isHighRisk ? 'badge-risk-high' : 'badge-risk-low'}>
                {isHighRisk ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
                {highestRisk.risk_level} RISK (Score: {Math.round((highestRisk.risk_score > 1 ? highestRisk.risk_score : highestRisk.risk_score * 100))}/100)
              </span>
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: '12px' }}>
              {language === 'hi'
                ? `${patient?.name || 'रोगी'} के लिए रोग जोखिम परिणाम`
                : `AI Screening Results for ${patient?.name || 'Patient'}`}
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '4px' }}>
              📍 {patient?.village}, {patient?.district} | {patient?.age}Y {patient?.sex}
            </p>
          </div>

          <button
            onClick={() => setShowReferralModal(true)}
            className={isHighRisk ? 'btn-danger' : 'btn-primary'}
          >
            <Send size={18} />
            <span>{language === 'hi' ? 'PHC डॉक्टर को रेफर करें' : 'Refer to PHC Doctor'}</span>
          </button>
        </div>
      </div>

      {/* Disease Risk Cards */}
      <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '14px' }}>
        {language === 'hi' ? 'रोग-वार विश्लेषण एवं व्याख्या' : 'Explainable Disease Assessments'}
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
        {riskAssessments.map((ra: any, idx: number) => {
          const scorePct = Math.round(ra.risk_score > 1 ? ra.risk_score : ra.risk_score * 100);
          const badgeClass =
            ra.risk_level === 'HIGH' ? 'badge-risk-high' : ra.risk_level === 'MODERATE' ? 'badge-risk-mod' : 'badge-risk-low';

          return (
            <div key={idx} className="glass-card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{getConditionLabel(ra.condition)}</h4>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{ra.confidence_note}</span>
                </div>
                <div className={badgeClass}>
                  {scorePct}% — {ra.risk_level}
                </div>
              </div>

              {/* Progress bar */}
              <div style={{ height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '99px', overflow: 'hidden', marginBottom: '14px' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${scorePct}%`,
                    background: scorePct >= 60 ? '#ef4444' : scorePct >= 30 ? '#f59e0b' : '#10b981',
                  }}
                />
              </div>

              {/* SHAP Feature Attributions / Factors */}
              {ra.top_factors && ra.top_factors.length > 0 && (
                <div style={{ background: 'rgba(15,23,42,0.5)', padding: '12px', borderRadius: '10px', marginTop: '10px' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '8px' }}>
                    🔍 {language === 'hi' ? 'मुख्य जोखिम कारक (SHAP Explainability):' : 'Key Risk Factor Attribution:'}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {ra.top_factors.map((f: any, fIdx: number) => (
                      <div
                        key={fIdx}
                        style={{
                          background: 'rgba(255,255,255,0.05)',
                          border: '1px solid var(--border-color)',
                          padding: '6px 10px',
                          borderRadius: '6px',
                          fontSize: '0.8rem',
                        }}
                      >
                        <span style={{ fontWeight: 600, color: '#f8fafc' }}>{f.human_explanation || f.feature}: </span>
                        <span style={{ color: '#14b8a6' }}>{f.impact}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
        <button onClick={onReset} className="btn-secondary">
          <RefreshCw size={16} />
          <span>{language === 'hi' ? 'नई स्क्रीनिंग करें' : 'Perform Another Screening'}</span>
        </button>
      </div>

      {showReferralModal && (
        <ReferralModal
          patient={patient}
          riskAssessment={highestRisk}
          onClose={() => setShowReferralModal(false)}
          language={language}
        />
      )}
    </div>
  );
};
