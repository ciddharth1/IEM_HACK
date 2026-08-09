import React, { useState, useEffect } from 'react';
import { UserPlus, Users, Search, Phone, MapPin, Calendar, Heart, Shield, PlusCircle, CheckCircle2 } from 'lucide-react';
import { getPatients, createPatient } from '../api';
import { GlassCard } from './ui/GlassCard';
import { GlowButton } from './ui/GlowButton';
import { GlassInput } from './ui/GlassInput';
import { StatusBadge } from './ui/StatusBadge';

interface PatientFormProps {
  language: 'en' | 'hi' | 'bn';
  onSelectPatient?: (patient: any) => void;
}

export const PatientForm: React.FC<PatientFormProps> = ({
  language,
  onSelectPatient,
}) => {
  const [activeTab, setActiveTab] = useState<'register' | 'directory'>('directory');
  const [patients, setPatients] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // New Patient Form State
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: 'Female',
    village: 'Rampur',
    phone: '',
    abha_id: '',
    emergency_contact: '',
    pregnancy_trimester: '2nd Trimester (Week 18)',
  });

  useEffect(() => {
    loadPatients();
  }, []);

  const loadPatients = async () => {
    try {
      const list = await getPatients();
      setPatients(list);
    } catch (e) {
      console.error('Error fetching patients:', e);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.age) return;

    setLoading(true);
    try {
      const created = await createPatient({
        ...formData,
        age: Number(formData.age),
      });

      setSuccessMsg(`Patient ${created.name} registered successfully!`);
      loadPatients();
      setFormData({
        name: '',
        age: '',
        gender: 'Female',
        village: 'Rampur',
        phone: '',
        abha_id: '',
        emergency_contact: '',
        pregnancy_trimester: '2nd Trimester (Week 18)',
      });

      setTimeout(() => {
        setSuccessMsg('');
        setActiveTab('directory');
      }, 1500);
    } catch (err) {
      console.error('Error saving patient:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredPatients = patients.filter(
    (p) =>
      p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.village?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', paddingBottom: '5rem' }}>
      {/* Navigation Sub-Tabs */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
        <GlowButton
          variant={activeTab === 'directory' ? 'cyan' : 'secondary'}
          icon={<Users size={18} />}
          onClick={() => setActiveTab('directory')}
        >
          Patient Directory ({patients.length})
        </GlowButton>

        <GlowButton
          variant={activeTab === 'register' ? 'cyan' : 'secondary'}
          icon={<UserPlus size={18} />}
          onClick={() => setActiveTab('register')}
        >
          Register New Patient
        </GlowButton>
      </div>

      {/* DIRECTORY TAB */}
      {activeTab === 'directory' && (
        <GlassCard>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFFFFF' }}>
                Rural Health Registry
              </h3>
              <p style={{ fontSize: '0.8125rem', color: '#B9CACB' }}>
                Offline-synced patient records & ABHA identifiers
              </p>
            </div>

            {/* Search Input */}
            <div style={{ position: 'relative', width: '280px' }}>
              <Search size={16} color="#798A8B" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search patient name, ABHA or village..."
                className="form-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '36px', height: '40px', fontSize: '0.8125rem' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
            {filteredPatients.map((p) => (
              <div
                key={p.id}
                style={{
                  background: 'rgba(13, 21, 21, 0.6)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '12px',
                  padding: '1.25rem',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <div>
                      <span className="font-mono" style={{ fontSize: '0.75rem', color: '#00F2FE', fontWeight: 700 }}>
                        {p.id}
                      </span>
                      <h4 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#FFFFFF' }}>
                        {p.name}
                      </h4>
                    </div>
                    <StatusBadge
                      variant={p.last_risk === 'HIGH' ? 'high' : p.last_risk === 'MODERATE' ? 'warning' : 'normal'}
                      label={p.last_risk ? `${p.last_risk} RISK` : 'NORMAL'}
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', fontSize: '0.8125rem', color: '#B9CACB', marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                      <Calendar size={14} color="#798A8B" />
                      <span>{p.age} years | {p.gender}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                      <MapPin size={14} color="#798A8B" />
                      <span>{p.village}</span>
                    </div>
                    {p.phone && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                        <Phone size={14} color="#798A8B" />
                        <span className="font-mono">{p.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '0.875rem', display: 'flex', justifyContent: 'flex-end' }}>
                  <GlowButton
                    variant="secondary"
                    style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                    onClick={() => {
                      if (onSelectPatient) onSelectPatient(p);
                    }}
                  >
                    Start AI Screening →
                  </GlowButton>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* REGISTER TAB */}
      {activeTab === 'register' && (
        <GlassCard>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFFFFF', marginBottom: '0.25rem' }}>
            New Patient ABHA Registration
          </h3>
          <p style={{ fontSize: '0.8125rem', color: '#B9CACB', marginBottom: '1.5rem' }}>
            Create digital health profile synced to offline database
          </p>

          {successMsg && (
            <div style={{ background: 'rgba(78, 222, 128, 0.15)', border: '1px solid #4EDE80', color: '#4EDE80', padding: '0.875rem 1rem', borderRadius: '10px', fontSize: '0.875rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle2 size={18} /> {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
              <GlassInput
                label="Full Name"
                placeholder="e.g. Sunita Devi"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />

              <GlassInput
                label="Age (Years)"
                type="number"
                placeholder="e.g. 32"
                required
                fontMono
                value={formData.age}
                onChange={(e) => setFormData({ ...formData, age: e.target.value })}
              />

              <div>
                <label className="form-label">Gender</label>
                <select
                  className="form-select"
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <GlassInput
                label="Village / Gram Panchayat"
                placeholder="e.g. Rampur"
                value={formData.village}
                onChange={(e) => setFormData({ ...formData, village: e.target.value })}
              />

              <GlassInput
                label="Phone Number"
                placeholder="10-digit mobile"
                fontMono
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />

              <GlassInput
                label="ABHA Digital Health ID"
                placeholder="14-digit ABHA number"
                fontMono
                value={formData.abha_id}
                onChange={(e) => setFormData({ ...formData, abha_id: e.target.value })}
              />

              <GlassInput
                label="Emergency Contact Phone"
                placeholder="Family member number"
                fontMono
                value={formData.emergency_contact}
                onChange={(e) => setFormData({ ...formData, emergency_contact: e.target.value })}
              />

              <div>
                <label className="form-label">Pregnancy / Maternal Stage</label>
                <select
                  className="form-select"
                  value={formData.pregnancy_trimester}
                  onChange={(e) => setFormData({ ...formData, pregnancy_trimester: e.target.value })}
                >
                  <option value="Not Pregnant">Not Pregnant</option>
                  <option value="1st Trimester (Week 1-12)">1st Trimester (Week 1-12)</option>
                  <option value="2nd Trimester (Week 13-27)">2nd Trimester (Week 13-27)</option>
                  <option value="3rd Trimester (Week 28-40)">3rd Trimester (Week 28-40)</option>
                  <option value="Postpartum / Lactating">Postpartum / Lactating</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
              <GlowButton variant="secondary" type="button" onClick={() => setActiveTab('directory')}>
                Cancel
              </GlowButton>

              <GlowButton variant="cyan" type="submit" loading={loading} icon={<PlusCircle size={18} />}>
                Register & Save Patient
              </GlowButton>
            </div>
          </form>
        </GlassCard>
      )}
    </div>
  );
};
