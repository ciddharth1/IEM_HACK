import React, { useState, useEffect } from 'react';
import { Share2, AlertTriangle, Building2, Phone, Calendar, ArrowRight, CheckCircle, Clock, ShieldAlert } from 'lucide-react';
import { getReferrals } from '../api';
import { GlassCard } from './ui/GlassCard';
import { GlowButton } from './ui/GlowButton';
import { StatusBadge } from './ui/StatusBadge';

interface ReferralListViewProps {
  language: 'en' | 'hi' | 'bn';
}

export const ReferralListView: React.FC<ReferralListViewProps> = ({ language }) => {
  const [referrals, setReferrals] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  useEffect(() => {
    loadReferrals();
  }, []);

  const loadReferrals = async () => {
    try {
      const list = await getReferrals();
      setReferrals(list);
    } catch (e) {
      console.error('Error fetching referrals:', e);
      // Fallback demo data if API empty
      setReferrals([
        {
          id: 'REF-2026-0891',
          patient_name: 'Gita Devi',
          patient_id: 'P-GITA-001',
          age: 48,
          gender: 'Female',
          village: 'Rampur',
          risk_level: 'HIGH',
          primary_condition: 'Preeclampsia & Gestational Diabetes',
          facility: 'Rampur Primary Health Centre (PHC)',
          date: '2026-08-08',
          status: 'PENDING',
          notes: 'Systolic BP 158 mmHg, Fasting Sugar 148 mg/dL. Urgent MO consultation required.',
        },
        {
          id: 'REF-2026-0885',
          patient_name: 'Sunita Sharma',
          patient_id: 'P-9812',
          age: 36,
          gender: 'Female',
          village: 'Bishnupur',
          risk_level: 'HIGH',
          primary_condition: 'Severe Anemia (Hb 7.2 g/dL)',
          facility: 'District Hospital Blood Bank',
          date: '2026-08-07',
          status: 'CONTACTED',
          notes: 'Patient advised emergency IV iron infusion at block facility.',
        },
        {
          id: 'REF-2026-0870',
          patient_name: 'Ramesh Kumar',
          patient_id: 'P-4401',
          age: 58,
          gender: 'Male',
          village: 'Kalyanpur',
          risk_level: 'MODERATE',
          primary_condition: 'Hypertension Stage 2',
          facility: 'Kalyanpur Health Sub-Centre',
          date: '2026-08-05',
          status: 'COMPLETED',
          notes: 'Prescribed Amlodipine 5mg. Follow-up screening scheduled in 14 days.',
        },
      ]);
    }
  };

  const filteredReferrals = filterStatus === 'ALL'
    ? referrals
    : referrals.filter((r) => r.status === filterStatus);

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', paddingBottom: '5rem' }}>
      <GlassCard style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Share2 size={24} color="#00DCE6" /> High-Risk PHC Referral Command
            </h2>
            <p style={{ fontSize: '0.875rem', color: '#B9CACB', marginTop: '4px' }}>
              Track emergency escalations to Block Medical Officers (BMO) & PHC Facilities
            </p>
          </div>

          {/* Filter Status Pills */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {['ALL', 'PENDING', 'CONTACTED', 'COMPLETED'].map((st) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '9999px',
                  border: filterStatus === st ? '1px solid #00DCE6' : '1px solid rgba(255,255,255,0.08)',
                  background: filterStatus === st ? 'rgba(0, 220, 230, 0.15)' : 'rgba(13, 21, 21, 0.6)',
                  color: filterStatus === st ? '#00F2FE' : '#798A8B',
                  fontWeight: 700,
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                }}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </GlassCard>

      {/* Referrals List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {filteredReferrals.map((ref) => (
          <GlassCard key={ref.id} glow={ref.risk_level === 'HIGH'}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                  <span className="font-mono" style={{ fontSize: '0.75rem', color: '#00F2FE', fontWeight: 700 }}>
                    {ref.id}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: '#798A8B' }}>• {ref.date}</span>
                </div>

                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFFFFF' }}>
                  {ref.patient_name} <span style={{ fontSize: '0.875rem', fontWeight: 500, color: '#B9CACB' }}>({ref.age}y, {ref.gender})</span>
                </h3>
                <div style={{ fontSize: '0.8125rem', color: '#B9CACB' }}>
                  Village: <strong style={{ color: '#FFFFFF' }}>{ref.village}</strong> | ABHA ID: <span className="font-mono" style={{ color: '#00F2FE' }}>{ref.patient_id}</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <StatusBadge
                  variant={ref.risk_level === 'HIGH' ? 'high' : 'warning'}
                  label={`${ref.risk_level} RISK`}
                />
                <StatusBadge
                  variant={ref.status === 'PENDING' ? 'high' : ref.status === 'CONTACTED' ? 'warning' : 'normal'}
                  label={ref.status}
                />
              </div>
            </div>

            {/* Condition & Facility Info */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', background: 'rgba(13, 21, 21, 0.6)', padding: '1rem', borderRadius: '10px', marginBottom: '1rem', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#798A8B', fontWeight: 700 }}>PRIMARY DIAGNOSIS</div>
                <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#FFB4AB' }}>{ref.primary_condition}</div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', color: '#798A8B', fontWeight: 700 }}>TARGET PHC FACILITY</div>
                <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Building2 size={14} color="#00DCE6" /> {ref.facility}
                </div>
              </div>
            </div>

            <p style={{ fontSize: '0.8125rem', color: '#B9CACB', fontStyle: 'italic', marginBottom: '1rem' }}>
              "{ref.notes}"
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <GlowButton variant="secondary" style={{ padding: '6px 14px', fontSize: '0.75rem' }}>
                Update Status
              </GlowButton>
              <GlowButton variant="cyan" style={{ padding: '6px 14px', fontSize: '0.75rem' }} icon={<Phone size={14} />}>
                Contact 108 Ambulance / PHC
              </GlowButton>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
};
