import React from 'react';
import { Globe, Check, Volume2, X } from 'lucide-react';
import { GlowButton } from './ui/GlowButton';

interface LanguageModalProps {
  isOpen: boolean;
  currentLanguage: 'en' | 'hi' | 'bn';
  onSelectLanguage: (lang: 'en' | 'hi' | 'bn') => void;
  onClose: () => void;
}

export const LanguageModal: React.FC<LanguageModalProps> = ({
  isOpen,
  currentLanguage,
  onSelectLanguage,
  onClose,
}) => {
  if (!isOpen) return null;

  const languages = [
    {
      code: 'en',
      name: 'English',
      native: 'Clinical English',
      description: 'Default medical terminology & AI diagnostic prompts',
    },
    {
      code: 'hi',
      name: 'Hindi',
      native: 'हिंदी',
      description: 'आशा कार्यकर्ताओं के लिए पूर्ण हिंदी इंटरफ़ेस और वॉयस सपोर्ट',
    },
    {
      code: 'bn',
      name: 'Bengali',
      native: 'বাংলা',
      description: 'গ্রামীণ স্বাস্থ্যকর্মীদের জন্য সম্পূর্ণ বাংলা ইন্টারফেস',
    },
  ];

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '500px', width: '90%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Globe size={22} color="#00DCE6" />
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFFFFF' }}>
              Select Platform Language
            </h3>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#798A8B', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        <p style={{ fontSize: '0.8125rem', color: '#B9CACB', marginBottom: '1.5rem' }}>
          SwasthyaSetu AI provides real-time voice translation & localized screening workflows.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
          {languages.map((lang) => {
            const isSelected = currentLanguage === lang.code;
            return (
              <button
                key={lang.code}
                onClick={() => {
                  onSelectLanguage(lang.code as any);
                  onClose();
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1rem 1.25rem',
                  borderRadius: '12px',
                  border: isSelected
                    ? '1px solid #00DCE6'
                    : '1px solid rgba(255, 255, 255, 0.08)',
                  background: isSelected
                    ? 'rgba(0, 220, 230, 0.15)'
                    : 'rgba(13, 21, 21, 0.6)',
                  color: isSelected ? '#00F2FE' : '#FFFFFF',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s ease',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '1.125rem', fontWeight: 800 }}>{lang.native}</span>
                    <span style={{ fontSize: '0.75rem', color: isSelected ? '#00F2FE' : '#798A8B' }}>
                      ({lang.name})
                    </span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#B9CACB', marginTop: '2px' }}>
                    {lang.description}
                  </div>
                </div>

                {isSelected && <Check size={20} color="#00DCE6" />}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <GlowButton variant="secondary" onClick={onClose}>
            Close
          </GlowButton>
        </div>
      </div>
    </div>
  );
};
