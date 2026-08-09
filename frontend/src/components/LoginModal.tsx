import React, { useState } from 'react';
import { ShieldCheck, Lock, Phone, User, KeyRound, Sparkles, X } from 'lucide-react';
import { GlowButton } from './ui/GlowButton';
import { GlassInput } from './ui/GlassInput';

interface LoginModalProps {
  isOpen: boolean;
  onLogin: (user: any) => void;
  onClose: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onLogin,
  onClose,
}) => {
  const [phone, setPhone] = useState('9876543210');
  const [pin, setPin] = useState('1234');
  const [role, setRole] = useState<'ASHA' | 'MO'>('ASHA');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    setTimeout(() => {
      onLogin({
        id: 'ASHA-RAMPUR-01',
        name: role === 'ASHA' ? 'Sunita Devi (ASHA Worker)' : 'Dr. A. K. Sharma (Medical Officer)',
        role,
        village: 'Rampur Gram Panchayat',
        phone,
      });
      setLoading(false);
      onClose();
    }, 800);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '440px', width: '90%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheck size={24} color="#00DCE6" />
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFFFFF' }}>
              SwasthyaSetu Authentication
            </h3>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#798A8B', cursor: 'cursor' }}
          >
            <X size={20} />
          </button>
        </div>

        <p style={{ fontSize: '0.8125rem', color: '#B9CACB', marginBottom: '1.5rem' }}>
          Secure access for accredited Health Workers (ASHA) & Medical Officers (MO)
        </p>

        {/* Role Toggle Pills */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', background: 'rgba(13, 21, 21, 0.6)', padding: '4px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.08)' }}>
          <button
            type="button"
            onClick={() => setRole('ASHA')}
            style={{
              flex: 1,
              padding: '8px',
              borderRadius: '8px',
              border: 'none',
              background: role === 'ASHA' ? '#00DCE6' : 'transparent',
              color: role === 'ASHA' ? '#0A1010' : '#B9CACB',
              fontWeight: 800,
              fontSize: '0.8125rem',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            ASHA Worker
          </button>
          <button
            type="button"
            onClick={() => setRole('MO')}
            style={{
              flex: 1,
              padding: '8px',
              borderRadius: '8px',
              border: 'none',
              background: role === 'MO' ? '#00DCE6' : 'transparent',
              color: role === 'MO' ? '#0A1010' : '#B9CACB',
              fontWeight: 800,
              fontSize: '0.8125rem',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            Medical Officer (PHC)
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
            <GlassInput
              label="Registered Mobile Number"
              placeholder="Enter 10-digit mobile"
              fontMono
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            <GlassInput
              label="4-Digit Security PIN"
              type="password"
              placeholder="••••"
              fontMono
              value={pin}
              onChange={(e) => setPin(e.target.value)}
            />
          </div>

          <GlowButton
            variant="cyan"
            type="submit"
            loading={loading}
            icon={<Lock size={18} />}
            style={{ width: '100%', justifyContent: 'center' }}
          >
            Authenticate & Open Command Center
          </GlowButton>
        </form>
      </div>
    </div>
  );
};
