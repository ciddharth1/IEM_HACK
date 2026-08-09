import React, { useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle,
  FileText,
  Share2,
  RotateCcw,
  Sparkles,
  ChevronRight,
  Activity,
  Heart,
  Droplet,
  BrainCircuit,
  Building2,
  Calendar,
} from 'lucide-react';
import { GlassCard } from './ui/GlassCard';
import { GlowButton } from './ui/GlowButton';
import { StatusBadge } from './ui/StatusBadge';
import { CircularRiskScore } from './ui/CircularRiskScore';

interface RiskResultCardProps {
  result: any;
  patient?: any;
  language: 'en' | 'hi' | 'bn';
  onReset: () => void;
}

export const RiskResultCard: React.FC<RiskResultCardProps> = ({
  result,
  patient,
  language,
  onReset,
}) => {
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [referralFacility, setReferralFacility] = useState('Rampur Primary Health Centre (PHC)');
  const [referralNotes, setReferralNotes] = useState('High risk pregnancy protocol with elevated blood pressure and fasting sugar. Urgent MO review requested.');
  const [referralSent, setReferralSent] = useState(false);

  const highestScore = Math.round((result?.highest_risk_score || 0.78) * 100);
  const overallRiskLevel = result?.overall_risk_level || 'HIGH';

  const diseases = [
    {
      name: 'Gestational / Type 2 Diabetes',
      score: Math.round((result?.diseases?.diabetes?.probability || 0.78) * 100),
      level: result?.diseases?.diabetes?.risk_level || 'HIGH',
      icon: <Droplet size={18} color="#FFB4AB" />,
    },
    {
      name: 'Hypertension',
      score: Math.round((result?.diseases?.hypertension?.probability || 0.65) * 100),
      level: result?.diseases?.hypertension?.risk_level || 'MODERATE',
      icon: <Activity size={18} color="#FFB74D" />,
    },
    {
      name: 'Maternal Anemia',
      score: Math.round((result?.diseases?.anemia?.probability || 0.42) * 100),
      level: result?.diseases?.anemia?.risk_level || 'MODERATE',
      icon: <Heart size={18} color="#FFB74D" />,
    },
    {
      name: 'Cardiovascular Risk',
      score: Math.round((result?.diseases?.cvd?.probability || 0.22) * 100),
      level: result?.diseases?.cvd?.risk_level || 'LOW',
      icon: <CheckCircle size={18} color="#4EDE80" />,
    },
  ];

  const shapFactors = result?.shap_explanations || [
    { feature: 'Systolic BP', value: '158 mmHg', impact: '+32% High Risk' },
    { feature: 'Fasting Sugar', value: '148 mg/dL', impact: '+24% Diabetes Risk' },
    { feature: 'Hemoglobin', value: '9.8 g/dL', impact: '+18% Anemia Flag' },
    { feature: 'Reported Fatigue', value: 'Present', impact: '+12% Symptom Score' },
  ];

  const handleSendReferral = () => {
    setReferralSent(true);
    setTimeout(() => {
      setShowReferralModal(false);
      setReferralSent(false);
    }, 1500);
  };

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto' }}>
      {/* Top Banner Card with Circular Risk Score */}
      <GlassCard glow style={{ marginBottom: '2rem', textAlign: 'center', borderColor: 'rgba(0, 220, 230, 0.4)' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(0, 220, 230, 0.15)', color: '#00F2FE', padding: '4px 14px', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 700, marginBottom: '1.25rem' }}>
          <BrainCircuit size={14} /> AI XGBOOST PREDICTIVE ASSESSMENT
        </div>

        <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#FFFFFF', marginBottom: '0.25rem' }}>
          Assessment Result for {patient?.name || 'Gita Devi'}
        </h2>
        <p style={{ fontSize: '0.875rem', color: '#B9CACB', marginBottom: '2rem' }}>
          ABHA ID: <span className="font-mono" style={{ color: '#00F2FE' }}>{patient?.id || 'P-GITA-001'}</span> | Village: {patient?.village || 'Rampur'}
        </p>

        {/* Central Circular SVG Score */}
        <CircularRiskScore
          score={highestScore}
          riskLevel={overallRiskLevel as any}
          size={200}
        />

        <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <GlowButton variant="cyan" icon={<Share2 size={18} />} onClick={() => setShowReferralModal(true)}>
            Dispatch PHC Referral
          </GlowButton>
          <GlowButton variant="secondary" icon={<RotateCcw size={18} />} onClick={onReset}>
            New Screening
          </GlowButton>
        </div>
      </GlassCard>

      {/* Disease Breakdown Grid */}
      <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '1rem' }}>
        Condition Risk Breakdown
      </h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        {diseases.map((d) => (
          <GlassCard key={d.name} style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#FFFFFF' }}>{d.name}</span>
              {d.icon}
            </div>

            <div className="font-mono" style={{ fontSize: '1.5rem', fontWeight: 800, color: '#FFFFFF', marginBottom: '0.5rem' }}>
              {d.score}%
            </div>

            <StatusBadge
              variant={d.level === 'HIGH' ? 'high' : d.level === 'MODERATE' ? 'warning' : 'normal'}
              label={`${d.level} RISK`}
            />
          </GlassCard>
        ))}
      </div>

      {/* SHAP Feature Attribution ("Why Flagged?") */}
      <GlassCard style={{ marginBottom: '2rem' }}>
        <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Sparkles size={18} color="#00DCE6" /> Why Was This Patient Flagged? (SHAP Explainability)
        </h3>
        <p style={{ fontSize: '0.8125rem', color: '#798A8B', marginBottom: '1.25rem' }}>
          Clinical parameters contributing most to the high-risk classification
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
          {shapFactors.map((factor: any, i: number) => (
            <div
              key={i}
              style={{
                padding: '0.875rem 1rem',
                background: 'rgba(13, 21, 21, 0.6)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '10px',
              }}
            >
              <div style={{ fontSize: '0.75rem', color: '#798A8B', fontWeight: 700 }}>{factor.feature}</div>
              <div className="font-mono" style={{ fontSize: '1rem', fontWeight: 800, color: '#FFFFFF', margin: '2px 0' }}>
                {factor.value}
              </div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#FFB4AB' }}>
                {factor.impact}
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* PHC Referral Modal */}
      {showReferralModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFFFFF', marginBottom: '0.5rem' }}>
              Dispatch PHC Medical Referral
            </h3>
            <p style={{ fontSize: '0.8125rem', color: '#B9CACB', marginBottom: '1.25rem' }}>
              Escalate patient case to target Primary Health Centre Medical Officer
            </p>

            {referralSent ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#4EDE80', fontWeight: 700 }}>
                ✓ PHC Referral Dispatched Successfully!
              </div>
            ) : (
              <>
                <div style={{ marginBottom: '1rem' }}>
                  <label className="form-label">Target Facility</label>
                  <select
                    className="form-select"
                    value={referralFacility}
                    onChange={(e) => setReferralFacility(e.target.value)}
                  >
                    <option value="Rampur Primary Health Centre (PHC)">Rampur Primary Health Centre (PHC)</option>
                    <option value="District Hospital Emergency Unit">District Hospital Emergency Unit</option>
                    <option value="Community Health Centre (CHC) Block 4">Community Health Centre (CHC) Block 4</option>
                  </select>
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                  <label className="form-label">Clinical Observations & Escalation Notes</label>
                  <textarea
                    rows={3}
                    className="form-textarea"
                    value={referralNotes}
                    onChange={(e) => setReferralNotes(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                  <GlowButton variant="secondary" onClick={() => setShowReferralModal(false)}>
                    Cancel
                  </GlowButton>
                  <GlowButton variant="cyan" onClick={handleSendReferral}>
                    Confirm Dispatch
                  </GlowButton>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
