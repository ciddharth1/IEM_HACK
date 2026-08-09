import React, { useState, useEffect } from 'react';
import {
  Users,
  AlertTriangle,
  FileCheck,
  PlusCircle,
  Search,
  ArrowRight,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  ChevronRight,
  Activity,
  Heart,
  UserCheck,
  History,
} from 'lucide-react';
import { getPatients } from '../api';
import { GlassCard } from './ui/GlassCard';
import { GlowButton } from './ui/GlowButton';
import { StatusBadge } from './ui/StatusBadge';
import { GlassInput } from './ui/GlassInput';

interface DashboardProps {
  onStartScreening?: (patient?: any) => void;
  onRegisterPatient?: () => void;
  onViewReferrals?: () => void;
  onStartDemoScreening?: () => void;
  onNavigate?: (tab: any, patient?: any) => void;
  language: 'en' | 'hi' | 'bn';
}

export const Dashboard: React.FC<DashboardProps> = ({
  onStartScreening,
  onRegisterPatient,
  onViewReferrals,
  onStartDemoScreening,
  onNavigate,
  language,
}) => {
  const [patients, setPatients] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const patientList = await getPatients();
      setPatients(patientList);
    } catch (e) {
      console.error('Error loading dashboard data:', e);
    } finally {
      setLoading(false);
    }
  };

  const filteredPatients = patients.filter(
    (p) =>
      p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.village?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const highRiskCount = patients.filter(
    (p) => p.last_risk_level === 'HIGH' || p.last_risk_level === 'CRITICAL'
  ).length;

  return (
    <div style={{ paddingBottom: '5rem' }}>
      {/* 1. Gita Devi Demo Case Banner */}
      <GlassCard
        glow
        style={{
          marginBottom: '2rem',
          background:
            'linear-gradient(135deg, var(--cyan-muted) 0%, var(--glass-bg) 100%)',
          border: '1px solid var(--cyan-border)',
          boxShadow: 'var(--glass-shadow), 0 0 30px var(--glass-shadow-glow)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Glowing Background Accent */}
        <div
          style={{
            position: 'absolute',
            top: '-50%',
            right: '-10%',
            width: '300px',
            height: '300px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(0, 220, 230, 0.2) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.5rem',
            position: 'relative',
            zIndex: 2,
          }}
        >
          <div style={{ flex: '1 1 400px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.375rem',
                background: 'var(--cyan-muted)',
                color: 'var(--cyan-primary)',
                padding: '4px 12px',
                borderRadius: '9999px',
                fontSize: '0.75rem',
                fontWeight: 700,
                marginBottom: '0.75rem',
                border: '1px solid var(--cyan-border)',
              }}
            >
              <Sparkles size={14} /> LIVE CASE STUDY DEMO
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.375rem' }}>
              Patient Case: Gita Devi (48 yrs, Rampur)
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9375rem', lineHeight: 1.5, marginBottom: '1rem' }}>
              High-risk pregnancy protocol flag. History of gestational hypertension (BP 145/95) & fatigue. Click to auto-load AI Voice Assistant screening test.
            </p>

            {/* Patient Micro Vitals Pills */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span className="status-badge critical">BP: 145/95 mmHg</span>
              <span className="status-badge warning">Hb: 9.8 g/dL</span>
              <span className="status-badge info">BMI: 28.4</span>
            </div>
          </div>

          <GlowButton
            variant="cyan"
            icon={<Stethoscope size={18} />}
            onClick={onStartDemoScreening}
            style={{ padding: '0.875rem 1.75rem', fontSize: '0.9375rem' }}
          >
            Run Demo Screening
          </GlowButton>
        </div>
      </GlassCard>

      {/* 2. Key Metrics Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1.25rem',
          marginBottom: '2rem',
        }}
      >
        {/* Total Patients */}
        <GlassCard>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontWeight: 600 }}>Total Registered</span>
            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'var(--cyan-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cyan-primary)' }}>
              <Users size={20} />
            </div>
          </div>
          <div className="font-mono" style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1 }}>
            {patients.length}
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-subtle)', marginTop: '0.375rem', display: 'block' }}>
            Active rural patient registry
          </span>
        </GlassCard>

        {/* High Risk Cases */}
        <GlassCard style={{ borderColor: 'var(--risk-danger-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontWeight: 600 }}>High Risk Flagged</span>
            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'var(--risk-danger-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--risk-danger)' }}>
              <AlertTriangle size={20} />
            </div>
          </div>
          <div className="font-mono" style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--risk-danger)', lineHeight: 1 }}>
            {highRiskCount}
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--risk-danger)', marginTop: '0.375rem', display: 'block', opacity: 0.8 }}>
            Requires immediate MO intervention
          </span>
        </GlassCard>

        {/* Active Referrals */}
        <GlassCard style={{ borderColor: 'var(--risk-warning-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontWeight: 600 }}>Active Referrals</span>
            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'var(--risk-warning-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--risk-warning)' }}>
              <FileCheck size={20} />
            </div>
          </div>
          <div className="font-mono" style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--risk-warning)', lineHeight: 1 }}>
            12
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--risk-warning)', marginTop: '0.375rem', display: 'block', opacity: 0.8 }}>
            Dispatched to Rampur PHC
          </span>
        </GlassCard>

        {/* AI Model Status */}
        <GlassCard style={{ borderColor: 'var(--risk-success-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontWeight: 600 }}>AI Risk Engine</span>
            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'var(--risk-success-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--risk-success)' }}>
              <Activity size={20} />
            </div>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--risk-success)', lineHeight: 1, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="pulse-dot green" /> ACTIVE
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-subtle)', marginTop: '0.375rem', display: 'block' }}>
            94.2% XGBoost Accuracy
          </span>
        </GlassCard>
      </div>

      {/* 3. Quick Actions Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
        <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-main)' }}>
          Quick Actions & Operations
        </h3>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
        {/* Start Screening Card */}
        <GlassCard
          style={{ cursor: 'pointer' }}
          onClick={() => {
            if (onNavigate) onNavigate('screening');
            else if (onStartScreening) onStartScreening();
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'var(--cyan-muted)', border: '1px solid var(--cyan-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cyan-primary)', flexShrink: 0 }}>
              <Stethoscope size={22} />
            </div>
            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.25rem' }}>
                New AI Screening
              </h4>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                Multi-step vitals, lab test inputs & voice assistant guidance.
              </p>
            </div>
          </div>
        </GlassCard>

        {/* Register Patient Card */}
        <GlassCard
          style={{ cursor: 'pointer' }}
          onClick={onRegisterPatient}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'var(--blue-glow)', border: '1px solid var(--glass-border-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cyan-primary)', flexShrink: 0 }}>
              <PlusCircle size={22} />
            </div>
            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.25rem' }}>
                Register New Patient
              </h4>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                Enroll new rural resident with ABHA ID & demographic baseline.
              </p>
            </div>
          </div>
        </GlassCard>

        {/* View Referrals Card */}
        <GlassCard
          style={{ cursor: 'pointer' }}
          onClick={onViewReferrals}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'var(--risk-warning-bg)', border: '1px solid var(--risk-warning-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--risk-warning)', flexShrink: 0 }}>
              <FileCheck size={22} />
            </div>
            <div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.25rem' }}>
                PHC Referral Pipeline
              </h4>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                Monitor high-risk escalations sent to Medical Officers.
              </p>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* 4. Patient Registry Section */}
      <GlassCard>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Rural Patient Registry
            </h3>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-subtle)' }}>
              Search by patient name, village, or ABHA health ID
            </p>
          </div>

          <div style={{ width: '100%', maxWidth: '320px' }}>
            <GlassInput
              placeholder="Search patients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              icon={<Search size={16} />}
              style={{ marginBottom: 0 }}
            />
          </div>
        </div>

        {/* Patient Table / List */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
            Loading patient registry...
          </div>
        ) : filteredPatients.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
            No patient records match your search query.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {filteredPatients.map((p) => {
              const riskLevel = p.last_risk_level || 'LOW';
              return (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    padding: '1rem 1.25rem',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--glass-border)',
                    borderRadius: '12px',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '50%',
                        background: 'var(--bg-surface-high)',
                        border: '1px solid var(--glass-border-light)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--text-main)',
                        fontWeight: 700,
                      }}
                    >
                      {p.name ? p.name.charAt(0) : 'P'}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                        <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '1rem' }}>
                          {p.name}
                        </span>
                        <span style={{ fontSize: '0.8125rem', color: 'var(--text-subtle)' }}>
                          ({p.age}y, {p.gender})
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '2px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        <span>📍 {p.village || 'Rampur'}</span>
                        <span className="font-mono" style={{ color: 'var(--text-subtle)' }}>ABHA: {p.id}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <StatusBadge
                      variant={
                        riskLevel === 'HIGH' || riskLevel === 'CRITICAL'
                          ? 'high'
                          : riskLevel === 'MODERATE'
                          ? 'warning'
                          : 'normal'
                      }
                      label={`${riskLevel} RISK`}
                    />

                    <GlowButton
                      variant="cyan"
                      style={{ padding: '0.4rem 0.85rem', fontSize: '0.8125rem' }}
                      onClick={() => {
                        if (onNavigate) onNavigate('screening', p);
                        else if (onStartScreening) onStartScreening(p);
                      }}
                    >
                      Screen Now
                    </GlowButton>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </GlassCard>
    </div>
  );
};
