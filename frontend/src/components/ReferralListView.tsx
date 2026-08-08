import React, { useEffect, useState } from 'react';
import { Building2, ArrowLeft, Clock, Landmark } from 'lucide-react';
import { fetchReferrals, fetchPatients } from '../api';

interface ReferralListViewProps {
  onBack: () => void;
  language: 'en' | 'hi';
}

export const ReferralListView: React.FC<ReferralListViewProps> = ({ onBack, language }) => {
  const [referrals, setReferrals] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchReferrals(), fetchPatients()]).then(([refs, pts]) => {
      setReferrals(refs);
      setPatients(pts);
      setLoading(false);
    });
  }, []);

  const getPatientName = (ref: any) => {
    if (ref.patient_name) return ref.patient_name;
    const pt = patients.find((p) => p.id === ref.patient_id);
    return pt ? pt.name : 'Unknown Patient';
  };

  const getPatientDetails = (ref: any) => {
    const pt = patients.find((p) => p.id === ref.patient_id);
    if (!pt) return '';
    return `(${pt.age}Y, ${pt.sex}) — 📍 ${pt.village}`;
  };

  const getPatientCode = (ref: any) => {
    if (ref.patient_code) return ref.patient_code;
    const pt = patients.find((p) => p.id === ref.patient_id);
    return pt ? pt.patient_code : '';
  };

  return (
    <div style={{ padding: '20px 16px', maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
        <button onClick={onBack} className="btn-secondary" style={{ padding: '8px', minHeight: 'auto' }}>
          <ArrowLeft size={18} />
        </button>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
          <Building2 style={{ color: '#14b8a6' }} />
          <span>{language === 'hi' ? 'सक्रिय रेफरल एवं स्थिति' : 'Active Referrals & Status'}</span>
        </h2>
      </div>

      <div className="glass-card" style={{ padding: '24px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
            {language === 'hi' ? 'रेफरल खोजे जा रहे हैं...' : 'Loading referrals...'}
          </div>
        ) : referrals.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
            <Building2 size={48} style={{ color: 'rgba(255,255,255,0.1)', marginBottom: '16px', margin: '0 auto' }} />
            <p>{language === 'hi' ? 'कोई सक्रिय रेफरल नहीं मिला।' : 'No active referrals found.'}</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {referrals.map((ref) => {
              const patientName = getPatientName(ref);
              const patientDetails = getPatientDetails(ref);
              const patientCode = getPatientCode(ref);
              const isUrgent = ref.priority === 'urgent' || ref.urgency === 'URGENT' || ref.urgency === 'EMERGENCY';

              return (
                <div
                  key={ref.id}
                  style={{
                    padding: '16px',
                    borderRadius: '12px',
                    border: '1px solid var(--border-color)',
                    background: 'rgba(15, 23, 42, 0.4)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    borderColor: isUrgent ? 'rgba(239, 68, 68, 0.2)' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: '1.05rem', color: 'white' }}>{patientName}</span>
                        {patientCode && (
                          <span className="badge-offline" style={{ fontSize: '0.7rem' }}>
                            {patientCode}
                          </span>
                        )}
                        {isUrgent && (
                          <span className="badge" style={{ background: 'rgba(239,68,68,0.2)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.3)', fontSize: '0.7rem' }}>
                            {ref.urgency || 'URGENT'}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {patientDetails}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#f59e0b', fontWeight: 600 }}>
                      <Clock size={14} />
                      <span>{ref.status || 'SENT'}</span>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.85rem', color: 'var(--text-main)', borderLeft: '3px solid #14b8a6', paddingLeft: '10px', margin: '4px 0' }}>
                    <strong>{language === 'hi' ? 'रेफरल कारण:' : 'Referral Reason:'}</strong> {ref.reason}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '10px', marginTop: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Landmark size={14} style={{ color: '#14b8a6' }} />
                      <span>{ref.phc_id || ref.target_facility || 'Rampur PHC'}</span>
                    </div>
                    <div>
                      {ref.created_at ? new Date(ref.created_at).toLocaleDateString() : 'Today'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
