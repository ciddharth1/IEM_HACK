import React, { useState } from 'react';
import { User, Phone, MapPin, CheckCircle, ArrowLeft, ShieldAlert } from 'lucide-react';
import { createPatient } from '../api';

interface PatientFormProps {
  onSuccess: (patientId: string) => void;
  onCancel: () => void;
  language: 'en' | 'hi';
}

export const PatientForm: React.FC<PatientFormProps> = ({ onSuccess, onCancel, language }) => {
  const [name, setName] = useState('');
  const [age, setAge] = useState<number | ''>('');
  const [sex, setSex] = useState<'MALE' | 'FEMALE' | 'OTHER'>('FEMALE');
  const [village, setVillage] = useState('Rampur');
  const [district, setDistrict] = useState('Varanasi');
  const [phone, setPhone] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [consent, setConsent] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) {
      alert('Patient consent is required before proceeding.');
      return;
    }
    setLoading(true);

    try {
      const created = await createPatient({
        name,
        age: Number(age),
        sex,
        village,
        district,
        phone,
        emergency_contact: emergencyContact,
        consent_given: consent,
      });
      onSuccess(created.id);
    } catch (e) {
      alert('Failed to register patient.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px 16px', maxWidth: '600px', margin: '0 auto' }}>
      <button onClick={onCancel} className="btn-secondary" style={{ marginBottom: '16px', padding: '8px 14px' }}>
        <ArrowLeft size={16} />
        <span>{language === 'hi' ? 'वापस जाएं' : 'Back'}</span>
      </button>

      <div className="glass-card" style={{ padding: '24px' }}>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '6px' }}>
          {language === 'hi' ? 'नया रोगी पंजीकृत करें' : 'Register New Patient'}
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '20px' }}>
          {language === 'hi' ? 'ग्रामीण स्वास्थ्य पहचान संख्या उत्पन्न होगी' : 'Creates unique offline/online ABHA-compatible ID.'}
        </p>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '16px' }}>
            <label className="form-label">{language === 'hi' ? 'रोगी का नाम *' : 'Patient Full Name *'}</label>
            <input
              type="text"
              required
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sunita Devi"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label className="form-label">{language === 'hi' ? 'आयु (वर्ष) *' : 'Age (Years) *'}</label>
              <input
                type="number"
                required
                min={1}
                max={120}
                className="form-input"
                value={age}
                onChange={(e) => setAge(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="45"
              />
            </div>
            <div>
              <label className="form-label">{language === 'hi' ? 'लिंग *' : 'Sex *'}</label>
              <select
                className="form-input"
                value={sex}
                onChange={(e: any) => setSex(e.target.value)}
              >
                <option value="FEMALE">{language === 'hi' ? 'महिला (Female)' : 'Female'}</option>
                <option value="MALE">{language === 'hi' ? 'पुरुष (Male)' : 'Male'}</option>
                <option value="OTHER">{language === 'hi' ? 'अन्य (Other)' : 'Other'}</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label className="form-label">{language === 'hi' ? 'गांव / स्थान *' : 'Village / Locality *'}</label>
              <input
                type="text"
                required
                className="form-input"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="Rampur"
              />
            </div>
            <div>
              <label className="form-label">{language === 'hi' ? 'जिला *' : 'District *'}</label>
              <input
                type="text"
                required
                className="form-input"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Varanasi"
              />
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label className="form-label">{language === 'hi' ? 'फोन नंबर (वैकल्पिक)' : 'Phone Number (Optional)'}</label>
            <input
              type="tel"
              className="form-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label className="form-label">{language === 'hi' ? 'आपातकालीन संपर्क' : 'Emergency Contact Phone'}</label>
            <input
              type="tel"
              className="form-input"
              value={emergencyContact}
              onChange={(e) => setEmergencyContact(e.target.value)}
              placeholder="9123456789"
            />
          </div>

          {/* Patient Informed Consent */}
          <div style={{
            background: 'rgba(13,148,136,0.1)',
            border: '1px solid rgba(13,148,136,0.3)',
            padding: '14px',
            borderRadius: '12px',
            marginBottom: '24px',
            fontSize: '0.85rem',
          }}>
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                style={{ width: '18px', height: '18px', marginTop: '2px', accentColor: '#0d9488' }}
              />
              <span>
                {language === 'hi'
                  ? 'मरीज ने स्वास्थ्य डेटा संग्रह और AI आधारित स्क्रीनिंग के लिए अपनी स्पष्ट सहमति प्रदान की है।'
                  : 'I confirm that the patient has given informed verbal/written consent for AI disease risk screening and health record creation.'}
              </span>
            </label>
          </div>

          <button type="submit" disabled={loading} className="btn-primary" style={{ width: '100%' }}>
            <CheckCircle size={18} />
            <span>{loading ? 'सहेजा जा रहा है...' : (language === 'hi' ? 'सहेजें और स्क्रीनिंग शुरू करें' : 'Save & Start Screening')}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
