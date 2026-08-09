import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  PieChart,
  MapPin,
  Shield,
  Building,
  Users,
  AlertTriangle,
  FileSpreadsheet,
  Activity,
  ArrowUpRight
} from 'lucide-react';
import { AnalyticsView } from '../AnalyticsView';

interface DistrictPanelProps {
  onNavigate?: (tab: any, patient?: any) => void;
  language?: 'en' | 'hi';
}

export function DistrictPanel({ language = 'en' }: DistrictPanelProps) {
  const [activeSubTab, setActiveSubTab] = useState<'analytics' | 'clusters' | 'resources'>('analytics');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* District Header Banner */}
      <div className="card" style={{ padding: '1.25rem', background: 'linear-gradient(135deg, rgba(79, 172, 254, 0.1) 0%, rgba(0, 242, 254, 0.05) 100%)', border: '1px solid rgba(79, 172, 254, 0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#4facfe', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase' }}>
              <Building style={{ width: 14, height: 14 }} /> District Health Authority Governance
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700, margin: '0.25rem 0 0 0' }}>
              {language === 'hi' ? 'जिला स्वास्थ्य अधिकारी (CMO) डैशबोर्ड' : 'District Chief Medical Officer (CMO) Dashboard'}
            </h2>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Epidemiology surveillance, high-risk NCD cluster mapping, sub-center performance, and resource logistics.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <div style={{ padding: '0.5rem 1rem', background: 'rgba(0, 242, 254, 0.15)', border: '1px solid #00f2fe', borderRadius: '0.5rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#00f2fe' }}>12 PHCs</div>
              <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 600 }}>Active District Network</div>
            </div>
          </div>
        </div>

        {/* Tab Selection */}
        <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem' }}>
          <button
            onClick={() => setActiveSubTab('analytics')}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: activeSubTab === 'analytics' ? '2px solid var(--accent-primary)' : 'none',
              color: activeSubTab === 'analytics' ? 'var(--accent-primary)' : 'var(--text-muted)',
              padding: '0.5rem 1rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {language === 'hi' ? 'महामारी विश्लेषिकी' : 'Epidemiology Surveillance'}
          </button>
          <button
            onClick={() => setActiveSubTab('clusters')}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: activeSubTab === 'clusters' ? '2px solid var(--accent-primary)' : 'none',
              color: activeSubTab === 'clusters' ? 'var(--accent-primary)' : 'var(--text-muted)',
              padding: '0.5rem 1rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {language === 'hi' ? 'उच्च जोखिम वाले क्लस्टर' : 'High-Risk Clusters'}
          </button>
          <button
            onClick={() => setActiveSubTab('resources')}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: activeSubTab === 'resources' ? '2px solid var(--accent-primary)' : 'none',
              color: activeSubTab === 'resources' ? 'var(--accent-primary)' : 'var(--text-muted)',
              padding: '0.5rem 1rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {language === 'hi' ? 'संसाधन आवंटन' : 'PHC Resource Logistics'}
          </button>
        </div>
      </div>

      {/* Sub Tab Content */}
      {activeSubTab === 'analytics' ? (
        <AnalyticsView language={language === 'hi' ? 'hi' : 'en'} />
      ) : activeSubTab === 'clusters' ? (
        <div className="card" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginTop: 0, fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertTriangle style={{ color: '#ff4d4d' }} />
            Geographic NCD High-Risk Hotspot Clusters
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Sub-centers showing abnormal prevalence spikes of Hypertension and Type-2 Diabetes requiring medical camp deployment.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
            <div style={{ padding: '1rem', background: 'rgba(255, 77, 77, 0.08)', border: '1px solid rgba(255, 77, 77, 0.2)', borderRadius: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                <span>Rampur Sub-Center</span>
                <span style={{ color: '#ff4d4d' }}>38% High Risk</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Primary Flag: Uncontrolled Hypertension (Systolic BP &gt; 150 mmHg)
              </div>
              <div style={{ fontSize: '0.75rem', marginTop: '0.5rem', fontWeight: 600, color: '#00f2fe' }}>
                Recommended Action: Deploy Mobile Diagnostic Van
              </div>
            </div>

            <div style={{ padding: '1rem', background: 'rgba(255, 152, 0, 0.08)', border: '1px solid rgba(255, 152, 0, 0.2)', borderRadius: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                <span>Sonpur Sub-Center</span>
                <span style={{ color: '#ff9800' }}>26% Moderate Risk</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Primary Flag: High Fasting Blood Sugar (&gt; 140 mg/dL)
              </div>
              <div style={{ fontSize: '0.75rem', marginTop: '0.5rem', fontWeight: 600, color: '#00f2fe' }}>
                Recommended Action: Increase Glucometer Strip Supplies
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginTop: 0, fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Building style={{ color: 'var(--accent-primary)' }} />
            District PHC Resource & Equipment Status
          </h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', textAlign: 'left', color: 'var(--text-muted)' }}>
                <th style={{ padding: '0.75rem' }}>PHC Name</th>
                <th style={{ padding: '0.75rem' }}>ASHA Workers</th>
                <th style={{ padding: '0.75rem' }}>BP Monitors</th>
                <th style={{ padding: '0.75rem' }}>Glucometers</th>
                <th style={{ padding: '0.75rem' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '0.75rem', fontWeight: 600 }}>Rampur PHC</td>
                <td style={{ padding: '0.75rem' }}>14 Active</td>
                <td style={{ padding: '0.75rem' }}>12 Operational</td>
                <td style={{ padding: '0.75rem' }}>10 Operational</td>
                <td style={{ padding: '0.75rem', color: '#00f2fe', fontWeight: 700 }}>Fully Stocked</td>
              </tr>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '0.75rem', fontWeight: 600 }}>Sonpur PHC</td>
                <td style={{ padding: '0.75rem' }}>9 Active</td>
                <td style={{ padding: '0.75rem' }}>8 Operational</td>
                <td style={{ padding: '0.75rem' }}>5 Low Strips</td>
                <td style={{ padding: '0.75rem', color: '#ffd700', fontWeight: 700 }}>Replenishment Required</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
