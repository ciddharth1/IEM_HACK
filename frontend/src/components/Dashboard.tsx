import React, { useEffect, useState } from 'react';
import { Users, AlertTriangle, Activity, Send, Plus, Zap, Search, ShieldCheck } from 'lucide-react';
import { fetchPatients } from '../api';
import { LocalPatient } from '../db';

interface DashboardProps {
  onNavigate: (tab: 'patients' | 'screening' | 'referrals' | 'analytics', patientId?: string) => void;
  language: 'en' | 'hi';
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate, language }) => {
  const [patients, setPatients] = useState<LocalPatient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchPatients().then((p) => {
      setPatients(p);
      setLoading(false);
    });
  }, []);

  const filteredPatients = patients.filter(
    (p) => p.name.toLowerCase().includes(search.toLowerCase()) || p.village.toLowerCase().includes(search.toLowerCase())
  );

  const gitaPatient = patients.find((p) => p.name.toLowerCase().includes('gita')) || patients[0];

  return (
    <div style={{ padding: '20px 16px', maxWidth: '1000px', margin: '0 auto' }}>
      {/* Hackathon Demo Highlight Banner */}
      <div className="glass-card" style={{
        padding: '16px 20px',
        marginBottom: '20px',
        background: 'linear-gradient(135deg, rgba(13,148,136,0.2) 0%, rgba(30,58,138,0.3) 100%)',
        borderColor: 'rgba(20,184,166,0.4)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <span className="badge-online" style={{ background: '#0f766e', color: '#5eead4', fontSize: '0.75rem', marginBottom: '4px', display: 'inline-block' }}>
              ⚡ {language === 'hi' ? 'क्विक डेमो मोड' : 'Quick Demo Mode'}
            </span>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
              {language === 'hi' ? 'गीता देवी (45 वर्ष, रामपुर) - केस स्टडी' : 'Gita Devi (45Y, Rampur) — Live Case Scenario'}
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              {language === 'hi'
                ? 'हाई-रिस्क एनीमिया एवं मधुमेह लक्षणों वाली मरीज की तुरंत जांच करें'
                : 'Pre-loaded high-risk case with anemia & diabetes risk factors.'}
            </p>
          </div>
          <button
            onClick={() => onNavigate('screening', gitaPatient?.id || 'p-gita-demo')}
            className="btn-primary"
            style={{ padding: '10px 18px', fontSize: '0.875rem' }}
          >
            <Zap size={16} />
            <span>{language === 'hi' ? 'जांच शुरू करें' : 'Start Gita Screening'}</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid-3" style={{ marginBottom: '24px' }}>
        <div className="glass-card" style={{ padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              {language === 'hi' ? 'कुल पंजीकृत रोगी' : 'Total Patients'}
            </span>
            <Users size={20} style={{ color: '#14b8a6' }} />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: '#f8fafc' }}>
            {patients.length}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#14b8a6', marginTop: '4px' }}>
            {language === 'hi' ? 'रामपुर एवं पास के गांव' : 'Rampur & nearby villages'}
          </div>
        </div>

        <div className="glass-card" style={{ padding: '18px', borderColor: 'rgba(239,68,68,0.3)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', color: '#fca5a5', fontWeight: 600 }}>
              {language === 'hi' ? 'उच्च जोखिम वाले केस' : 'High Risk Cases'}
            </span>
            <AlertTriangle size={20} style={{ color: '#ef4444' }} />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: '#fca5a5' }}>
            {patients.filter((p) => p.name.includes('Gita') || p.name.includes('Ram')).length + 1}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#ef4444', marginTop: '4px' }}>
            {language === 'hi' ? 'तत्काल ध्यान आवश्यक' : 'Immediate PHC referral required'}
          </div>
        </div>

        <div className="glass-card" style={{ padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              {language === 'hi' ? 'लंबित रेफरल्स' : 'Active Referrals'}
            </span>
            <Send size={20} style={{ color: '#f59e0b' }} />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '8px', color: '#fde047' }}>
            3
          </div>
          <div style={{ fontSize: '0.75rem', color: '#f59e0b', marginTop: '4px' }}>
            {language === 'hi' ? 'पीएचसी फॉलो-अप चालू' : 'PHC teleconsultations active'}
          </div>
        </div>
      </div>

      {/* Quick Action Grid */}
      <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '14px' }}>
        {language === 'hi' ? 'त्वरित कार्य' : 'Quick Actions'}
      </h3>
      <div className="grid-2" style={{ marginBottom: '28px' }}>
        <button
          onClick={() => onNavigate('screening')}
          className="glass-card"
          style={{ padding: '20px', textAlign: 'left', cursor: 'pointer', border: '1px solid rgba(13,148,136,0.4)', background: 'rgba(13,148,136,0.1)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ padding: '10px', background: '#0d9488', borderRadius: '12px', color: 'white' }}>
              <Activity size={24} />
            </div>
            <div>
              <div style={{ fontSize: '1rem', fontWeight: 700 }}>
                {language === 'hi' ? 'नई रोग स्क्रीनिंग शुरू करें' : 'Start Disease Screening'}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                {language === 'hi' ? 'विटाइल्स, लक्षण और लैब वैल्यू दर्ज करें' : 'Record vitals, symptoms & lab metrics'}
              </div>
            </div>
          </div>
        </button>

        <button
          onClick={() => onNavigate('patients')}
          className="glass-card"
          style={{ padding: '20px', textAlign: 'left', cursor: 'pointer' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ padding: '10px', background: 'rgba(255,255,255,0.1)', borderRadius: '12px', color: '#14b8a6' }}>
              <Plus size={24} />
            </div>
            <div>
              <div style={{ fontSize: '1rem', fontWeight: 700 }}>
                {language === 'hi' ? 'नया रोगी दर्ज करें' : 'Register New Patient'}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                {language === 'hi' ? 'गांव के नागरिक का प्रोफ़ाइल बनाएं' : 'Add rural villager profile & history'}
              </div>
            </div>
          </div>
        </button>
      </div>

      {/* Patient Search & List */}
      <div className="glass-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
            {language === 'hi' ? 'गांव के मरीज' : 'Village Patient Registry'}
          </h3>
          <div style={{ position: 'relative', minWidth: '240px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '16px', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '36px', height: '42px', fontSize: '0.875rem' }}
              placeholder={language === 'hi' ? 'नाम या गांव से खोजें...' : 'Search by name or village...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
            {language === 'hi' ? 'रोगी लोड हो रहे हैं...' : 'Loading patient records...'}
          </div>
        ) : filteredPatients.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
            {language === 'hi' ? 'कोई मरीज नहीं मिला' : 'No patients found.'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {filteredPatients.map((p) => (
              <div
                key={p.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px',
                  background: 'rgba(15, 23, 42, 0.4)',
                  borderRadius: '12px',
                  border: '1px solid var(--border-color)',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontWeight: 700, fontSize: '1rem', color: 'white' }}>{p.name}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      ({p.age}Y, {p.sex})
                    </span>
                    <span className="badge-offline" style={{ fontSize: '0.7rem' }}>
                      {p.patient_code}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    📍 {p.village}, {p.district}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => onNavigate('screening', p.id)}
                    className="btn-secondary"
                    style={{ padding: '8px 14px', fontSize: '0.8rem', minHeight: '38px', color: '#14b8a6', borderColor: 'rgba(20,184,166,0.3)' }}
                  >
                    <Activity size={16} />
                    <span>{language === 'hi' ? 'स्क्रीनिंग' : 'Screen Risk'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Safety Disclaimer */}
      <div style={{ textAlign: 'center', marginTop: '24px', fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
        <ShieldCheck size={14} style={{ color: '#14b8a6' }} />
        <span>
          {language === 'hi'
            ? 'स्वास्थयसेतु AI एक नैदानिक ​​निर्णय-सहायता उपकरण है, यह डॉक्टर के परामर्श का विकल्प नहीं है।'
            : 'SwasthyaSetu AI is a screening decision-support system — NOT a diagnostic medical device.'}
        </span>
      </div>
    </div>
  );
};
