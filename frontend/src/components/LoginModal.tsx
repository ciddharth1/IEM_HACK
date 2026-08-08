import React, { useState } from 'react';
import { Shield, Lock, Mail, AlertCircle, HeartPulse } from 'lucide-react';
import { setAuthToken } from '../api';

interface LoginModalProps {
  onLoginSuccess: () => void;
  language: 'en' | 'hi';
}

export const LoginModal: React.FC<LoginModalProps> = ({ onLoginSuccess, language }) => {
  const [email, setEmail] = useState('asha@swasthyasetu.in');
  const [password, setPassword] = useState('demo123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (res.ok) {
        const data = await res.json();
        setAuthToken(data.access_token, data.user);
        onLoginSuccess();
      } else {
        const errData = await res.json();
        setError(errData.detail || 'Authentication failed');
      }
    } catch (e) {
      // Offline fallback login for demo
      if (email.includes('asha') || email.includes('admin')) {
        setAuthToken('demo-offline-token', {
          id: 'offline-asha-1',
          email,
          full_name: 'Gita Devi (ASHA)',
          role: 'ASHA',
        });
        onLoginSuccess();
      } else {
        setError('Server unreachable and unknown offline user');
      }
    } finally {
      setLoading(false);
    }
  };

  const setPresetUser = (presetEmail: string) => {
    setEmail(presetEmail);
    setPassword('demo123');
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-card" style={{ maxWidth: '440px' }}>
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            marginBottom: '12px',
            boxShadow: '0 8px 24px rgba(13,148,136,0.3)',
          }}>
            <HeartPulse size={32} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>
            {language === 'hi' ? 'स्वास्थ्यसेतु AI में लॉगिन करें' : 'Welcome to SwasthyaSetu AI'}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '4px' }}>
            {language === 'hi'
              ? 'ग्रामीण स्वास्थ्य कार्यकर्ता पोर्टल (ASHA/ANM)'
              : 'Rural Health Decision-Support Portal'}
          </p>
        </div>

        {error && (
          <div style={{
            background: 'rgba(239,68,68,0.15)',
            border: '1px solid rgba(239,68,68,0.3)',
            color: '#fca5a5',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '16px',
            fontSize: '0.875rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '16px' }}>
            <label className="form-label">
              {language === 'hi' ? 'ईमेल या आईडी' : 'Email or Health Worker ID'}
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={18} style={{ position: 'absolute', left: '14px', top: '15px', color: 'var(--text-muted)' }} />
              <input
                type="email"
                required
                className="form-input"
                style={{ paddingLeft: '42px' }}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="asha@swasthyasetu.in"
              />
            </div>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label className="form-label">
              {language === 'hi' ? 'पासवर्ड' : 'Password'}
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: '14px', top: '15px', color: 'var(--text-muted)' }} />
              <input
                type="password"
                required
                className="form-input"
                style={{ paddingLeft: '42px' }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary" style={{ width: '100%' }}>
            {loading
              ? (language === 'hi' ? 'प्रमाणित किया जा रहा है...' : 'Authenticating...')
              : (language === 'hi' ? 'साइन इन करें' : 'Sign In')}
          </button>
        </form>

        {/* Demo Quick Presets */}
        <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '8px', textAlign: 'center', fontWeight: 600 }}>
            {language === 'hi' ? 'डेमो खातों का चयन करें:' : 'Demo Quick Login:'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button
              onClick={() => setPresetUser('asha@swasthyasetu.in')}
              className="btn-secondary"
              style={{ padding: '8px', fontSize: '0.75rem', textAlign: 'center' }}
            >
              👩‍⚕️ ASHA Worker
            </button>
            <button
              onClick={() => setPresetUser('admin@swasthyasetu.in')}
              className="btn-secondary"
              style={{ padding: '8px', fontSize: '0.75rem', textAlign: 'center' }}
            >
              👨‍⚕️ Medical Officer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
