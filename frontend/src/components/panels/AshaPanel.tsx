import React, { useState, useEffect } from 'react';
import {
  Users,
  Activity,
  Plus,
  Mic,
  CheckCircle,
  Clock,
  AlertCircle,
  Search,
  Wifi,
  WifiOff,
  ChevronRight,
  Shield,
  FileText
} from 'lucide-react';
import { db } from '../../db';

interface AshaPanelProps {
  onNavigate: (tab: any, patient?: any) => void;
  language?: 'en' | 'hi';
}

export function AshaPanel({ onNavigate, language = 'en' }: AshaPanelProps) {
  const [patients, setPatients] = useState<any[]>([]);
  const [search, setSearch] = useState<string>('');
  const [pendingFollowups, setPendingFollowups] = useState<any[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const allPatients = await db.patients.toArray();
        setPatients(allPatients || []);

        // Demo daily follow-up checklist
        setPendingFollowups([
          { id: 1, name: 'Ram Kumar', village: 'Rampur Sub-Center', reason: 'BP Monitoring Follow-up', due: 'Today' },
          { id: 2, name: 'Sunita Devi', village: 'Rampur Sub-Center', reason: 'HbA1c Re-check Required', due: 'Today' },
          { id: 3, name: 'Lakshmi Bai', village: 'Rampur Sub-Center', reason: 'High Anemia Risk Warning', due: 'Tomorrow' },
        ]);
      } catch (err) {
        console.error("Error loading ASHA panel data:", err);
      }
    }
    loadData();
  }, []);

  const filteredPatients = patients.filter(p => {
    const q = search.toLowerCase();
    return (
      (p.full_name || p.name || '').toLowerCase().includes(q) ||
      (p.village || '').toLowerCase().includes(q) ||
      (p.abha_id || p.code || '').toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Role Banner */}
      <div className="card" style={{ padding: '1.25rem', background: 'linear-gradient(135deg, rgba(0, 242, 254, 0.1) 0%, rgba(79, 172, 254, 0.05) 100%)', border: '1px solid rgba(0, 242, 254, 0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-primary)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase' }}>
              <Shield style={{ width: 14, height: 14 }} /> Field Operational Module
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700, margin: '0.25rem 0 0 0' }}>
              {language === 'hi' ? 'आशा कार्यकर्ता फ़ील्ड डैशबोर्ड' : 'ASHA Health Worker Field Dashboard'}
            </h2>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Offline screening support, door-to-door NCD risk identification, and follow-ups.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button
              className="btn btn-primary"
              onClick={() => onNavigate('patients')}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Plus style={{ width: 18, height: 18 }} />
              {language === 'hi' ? 'नया मरीज दर्ज करें' : 'Register Patient'}
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => onNavigate('screening')}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Activity style={{ width: 18, height: 18 }} />
              {language === 'hi' ? 'जांच शुरू करें' : 'Start Screening'}
            </button>
          </div>
        </div>
      </div>

      {/* Quick Action Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
        <div className="card" style={{ padding: '1rem', cursor: 'pointer', border: '1px solid rgba(0, 220, 230, 0.3)' }} onClick={() => onNavigate('screening')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--accent-primary)' }}>Scan Report</span>
            <FileText style={{ width: 18, height: 18, color: '#00F2FE' }} />
          </div>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '0.5rem', color: '#00F2FE' }}>📄 Medical Document OCR</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Auto-extract vitals from lab tests & Rx</div>
        </div>

        <div className="card" style={{ padding: '1rem', cursor: 'pointer' }} onClick={() => onNavigate('screening')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-muted)' }}>Quick Action</span>
            <Mic style={{ width: 18, height: 18, color: 'var(--accent-primary)' }} />
          </div>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '0.5rem' }}>Voice-Assisted Form</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Speak vitals & symptoms in Hindi</div>
        </div>

        <div className="card" style={{ padding: '1rem', cursor: 'pointer' }} onClick={() => onNavigate('patients')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-muted)' }}>Registered Patients</span>
            <Users style={{ width: 18, height: 18, color: 'var(--accent-primary)' }} />
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: '0.5rem' }}>{patients.length} Field Records</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Cached in local offline database</div>
        </div>

        <div className="card" style={{ padding: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-muted)' }}>Daily Tasks</span>
            <Clock style={{ width: 18, height: 18, color: '#ffd700' }} />
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: '0.5rem' }}>3 Pending Visits</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Follow-ups due today</div>
        </div>
      </div>


      {/* Main Content Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        {/* Patient Directory */}
        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>Village Patient Directory</h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Rampur Sub-Center</span>
          </div>

          <div style={{ position: 'relative', marginBottom: '1rem' }}>
            <Search style={{ position: 'absolute', left: 10, top: 10, width: 16, height: 16, color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search by name, ABHA ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem 0.5rem 0.5rem 2rem',
                background: 'var(--bg-surface)',
                border: '1px solid var(--glass-border-light)',
                borderRadius: '0.5rem',
                color: 'var(--text-main)',
                fontSize: '0.875rem',
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '350px', overflowY: 'auto' }}>
            {filteredPatients.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                No patients found. Click "Register Patient" to add one.
              </div>
            ) : (
              filteredPatients.map((p, idx) => (
                <div
                  key={p.id || idx}
                  style={{
                    padding: '0.75rem',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--glass-border)',
                    borderRadius: '0.5rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer'
                  }}
                  onClick={() => onNavigate('screening', p)}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{p.full_name || p.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {p.age || 40} Yrs / {p.sex || p.gender || 'FEMALE'} • {p.village || 'Rampur Sub-Center'}
                    </div>
                  </div>
                  <ChevronRight style={{ width: 18, height: 18, color: 'var(--accent-primary)' }} />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Daily Follow-up Checklist */}
        <div className="card" style={{ padding: '1.25rem' }}>
          <h3 style={{ marginTop: 0, fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>
            Today's Follow-up Schedule
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {pendingFollowups.map((item) => (
              <div
                key={item.id}
                style={{
                  padding: '0.875rem',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--glass-border)',
                  borderLeft: '3px solid #ffd700',
                  borderRadius: '0.375rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.reason}</div>
                  <span style={{ fontSize: '0.7rem', color: '#ffd700', fontWeight: 600 }}>Due: {item.due}</span>
                </div>
                <button
                  className="btn btn-secondary"
                  style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                  onClick={() => onNavigate('screening')}
                >
                  Visit & Screen
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
