import React, { useState } from 'react';
import {
  AlertTriangle,
  Stethoscope,
  CheckCircle2,
  XCircle,
  Clock,
  User,
  Calendar,
  FileText,
  Building2,
  Filter,
  RefreshCw,
  Phone,
  BellRing
} from 'lucide-react';
import { db } from '../../db';
import { useLiveQuery } from 'dexie-react-hooks';

interface PhcPanelProps {
  onNavigate: (tab: any, patient?: any) => void;
  language?: 'en' | 'hi';
}

export function PhcPanel({ onNavigate, language = 'en' }: PhcPanelProps) {
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  // Live real-time query for referrals from Dexie IndexedDB
  const referrals = useLiveQuery(() => db.referrals.toArray(), []) || [];
  const loading = referrals === undefined;

  const handleUpdateStatus = async (refId: string, newStatus: string) => {
    try {
      await db.referrals.update(refId, { status: newStatus, updated_at: new Date().toISOString() });
    } catch (err) {
      console.error("Failed updating referral status:", err);
    }
  };

  const highRiskTriageCount = referrals.filter(r => r.urgency === 'HIGH' || r.urgency === 'EMERGENCY').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* PHC Header Banner */}
      <div className="card" style={{ padding: '1.25rem', background: 'linear-gradient(135deg, rgba(255, 77, 77, 0.1) 0%, rgba(255, 152, 0, 0.05) 100%)', border: '1px solid rgba(255, 77, 77, 0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#ff4d4d', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase' }}>
              <Building2 style={{ width: 14, height: 14 }} /> Primary Health Centre Command
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700, margin: '0.25rem 0 0 0' }}>
              {language === 'hi' ? 'प्राथमिक स्वास्थ्य केंद्र (PHC) डॉक्टर व एडमिन पैनल' : 'PHC Doctor & Clinical Triage Panel'}
            </h2>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Real-time high-risk triage feed, referral evaluation, and Tele-consultation scheduling.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <div style={{ padding: '0.5rem 1rem', background: 'rgba(255, 77, 77, 0.2)', border: '1px solid #ff4d4d', borderRadius: '0.5rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#ff4d4d' }}>{highRiskTriageCount}</div>
              <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 600 }}>High-Risk Triage</div>
            </div>
          </div>
        </div>
      </div>

      {/* Triage & Referral Stream */}
      <div className="card" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Stethoscope style={{ color: 'var(--accent-primary)' }} />
            Incoming Field Referrals Stream
          </h3>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <Filter style={{ width: 16, height: 16, color: 'var(--text-muted)' }} />
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              style={{
                padding: '0.35rem 0.75rem',
                background: '#111622',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: '0.375rem',
                fontSize: '0.85rem'
              }}
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <RefreshCw className="animate-spin" style={{ width: 24, height: 24, margin: '0 auto 0.5rem auto' }} />
            Loading PHC triage referrals...
          </div>
        ) : referrals.length === 0 ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No incoming referrals logged yet.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {referrals
              .filter(r => selectedStatus === 'ALL' || r.status === selectedStatus)
              .map((r, idx) => {
                const isUrgent = r.urgency === 'HIGH' || r.urgency === 'EMERGENCY';

                return (
                  <div
                    key={r.id || idx}
                    style={{
                      padding: '1.25rem',
                      background: 'rgba(255,255,255,0.02)',
                      borderLeft: `4px solid ${isUrgent ? '#ff4d4d' : '#00f2fe'}`,
                      borderRadius: '0.5rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div>
                        <div style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <User style={{ width: 16, height: 16, color: 'var(--accent-primary)' }} />
                          {r.patient_name || 'Patient'}
                          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                            ({r.patient_age || 42} Yrs / {r.patient_gender || 'FEMALE'})
                          </span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                          Referred by: <strong>{r.referred_by_name || 'ASHA Field Worker'}</strong> • {r.created_at ? new Date(r.created_at).toLocaleDateString('en-IN') : 'Recent'}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span
                          style={{
                            padding: '0.25rem 0.65rem',
                            borderRadius: '1rem',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            background: isUrgent ? 'rgba(255, 77, 77, 0.2)' : 'rgba(0, 242, 254, 0.15)',
                            color: isUrgent ? '#ff4d4d' : '#00f2fe',
                            border: `1px solid ${isUrgent ? '#ff4d4d' : '#00f2fe'}`
                          }}
                        >
                          {r.urgency || 'HIGH'} URGENCY
                        </span>
                        <span style={{ padding: '0.25rem 0.65rem', background: 'rgba(255,215,0,0.15)', color: '#ffd700', borderRadius: '1rem', fontSize: '0.75rem', fontWeight: 700 }}>
                          {r.status || 'PENDING'}
                        </span>
                      </div>
                    </div>

                    <div style={{ background: 'rgba(0,0,0,0.3)', padding: '0.75rem', borderRadius: '0.375rem', fontSize: '0.875rem' }}>
                      <strong>Clinical Notes / AI Flag:</strong> {r.reason || r.clinical_notes || 'Elevated Systolic BP (154 mmHg) & Fasting Sugar (182 mg/dL) identified during field screening.'}
                    </div>

                    {/* Action Buttons for PHC Doctor */}
                    <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', flexWrap: 'wrap', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.75rem' }}>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                        onClick={() => handleUpdateStatus(r.id, 'ACKNOWLEDGED')}
                      >
                        <CheckCircle2 style={{ width: 14, height: 14, color: '#00f2fe' }} /> Acknowledge
                      </button>
                      <button
                        className="btn btn-primary"
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                        onClick={() => handleUpdateStatus(r.id, 'SCHEDULED')}
                      >
                        <Calendar style={{ width: 14, height: 14 }} /> Schedule Consultation
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}
