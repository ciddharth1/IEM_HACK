import React from 'react';

interface LanguageModalProps {
  isOpen: boolean;
  onSelectLanguage: (lang: 'en' | 'hi' | 'bn') => void;
}

export function LanguageModal({ isOpen, onSelectLanguage }: LanguageModalProps) {
  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 9999,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'rgba(11, 19, 43, 0.85)',
      backdropFilter: 'blur(8px)',
      padding: '1rem',
      animation: 'fadeIn 0.3s ease-out'
    }}>
      <div style={{
        maxWidth: '460px',
        width: '100%',
        background: 'linear-gradient(135deg, rgba(27, 42, 74, 0.95), rgba(15, 23, 42, 0.98))',
        border: '1px solid rgba(56, 189, 248, 0.3)',
        borderRadius: '24px',
        padding: '2rem',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 30px rgba(56, 189, 248, 0.2)',
        textAlign: 'center'
      }}>
        {/* Header Icon */}
        <div style={{
          width: '64px',
          height: '64px',
          margin: '0 auto 1.25rem',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #0284c7, #0d9488)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '28px',
          boxShadow: '0 0 20px rgba(13, 148, 136, 0.4)'
        }}>
          🌐
        </div>

        <h2 style={{
          fontSize: '1.5rem',
          fontWeight: 700,
          color: '#f8fafc',
          marginBottom: '0.25rem'
        }}>
          Select Your Language
        </h2>
        <h3 style={{
          fontSize: '1.2rem',
          fontWeight: 600,
          color: '#38bdf8',
          marginBottom: '0.25rem'
        }}>
          अपनी भाषा चुनें / ভাষা নির্বাচন করুন
        </h3>
        <p style={{
          fontSize: '0.875rem',
          color: '#94a3b8',
          marginBottom: '1.75rem'
        }}>
          Choose your preferred language for SwasthyaSetu AI health services
        </p>

        {/* Options */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
          {/* Hindi */}
          <button
            onClick={() => onSelectLanguage('hi')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '1rem 1.25rem',
              borderRadius: '16px',
              border: '1px solid rgba(251, 146, 60, 0.4)',
              background: 'linear-gradient(135deg, rgba(251, 146, 60, 0.15), rgba(249, 115, 22, 0.05))',
              color: '#fff',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              textAlign: 'left'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.borderColor = '#fb923c';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.borderColor = 'rgba(251, 146, 60, 0.4)';
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.1rem', color: '#ffedd5' }}>🇮🇳 हिन्दी (Hindi)</div>
              <div style={{ fontSize: '0.8rem', color: '#fdba74' }}>ग्रामीणांचल स्वास्थ्य सेवा हेतु सर्वश्रेष्ठ</div>
            </div>
            <span style={{ fontSize: '1.25rem' }}>➔</span>
          </button>

          {/* English */}
          <button
            onClick={() => onSelectLanguage('en')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '1rem 1.25rem',
              borderRadius: '16px',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.15), rgba(14, 165, 233, 0.05))',
              color: '#fff',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              textAlign: 'left'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.borderColor = '#38bdf8';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.4)';
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.1rem', color: '#e0f2fe' }}>🇬🇧 English</div>
              <div style={{ fontSize: '0.8rem', color: '#7dd3fc' }}>Standard clinical interface</div>
            </div>
            <span style={{ fontSize: '1.25rem' }}>➔</span>
          </button>

          {/* Bengali */}
          <button
            onClick={() => onSelectLanguage('bn')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '1rem 1.25rem',
              borderRadius: '16px',
              border: '1px solid rgba(45, 212, 191, 0.4)',
              background: 'linear-gradient(135deg, rgba(45, 212, 191, 0.15), rgba(20, 184, 166, 0.05))',
              color: '#fff',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              textAlign: 'left'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.borderColor = '#2dd4bf';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.borderColor = 'rgba(45, 212, 191, 0.4)';
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.1rem', color: '#ccfbf1' }}>🇮🇳 বাংলা (Bengali)</div>
              <div style={{ fontSize: '0.8rem', color: '#5eead4' }}>পশ্চিমবঙ্গের প্রাথমিক স্বাস্থ্য ইন্টারফেস</div>
            </div>
            <span style={{ fontSize: '1.25rem' }}>➔</span>
          </button>
        </div>
      </div>
    </div>
  );
}
