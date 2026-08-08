import React from 'react';
import { Home, UserPlus, ClipboardList, Send, BarChart2 } from 'lucide-react';

interface BottomNavProps {
  activeTab: 'dashboard' | 'patients' | 'screening' | 'referrals' | 'analytics';
  onTabChange: (tab: 'dashboard' | 'patients' | 'screening' | 'referrals' | 'analytics') => void;
  language: 'en' | 'hi';
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange, language }) => {
  const navs = [
    { id: 'dashboard', label: language === 'hi' ? 'डैशबोर्ड' : 'Dashboard', icon: Home },
    { id: 'patients', label: language === 'hi' ? 'नया रोगी' : 'Add Patient', icon: UserPlus },
    { id: 'screening', label: language === 'hi' ? 'स्क्रीनिंग' : 'Screening', icon: ClipboardList },
    { id: 'referrals', label: language === 'hi' ? 'रेफरल' : 'Referrals', icon: Send },
    { id: 'analytics', label: language === 'hi' ? 'विश्लेषण' : 'Analytics', icon: BarChart2 },
  ] as const;

  return (
    <nav className="bottom-nav">
      {navs.map((n) => {
        const Icon = n.icon;
        const isActive = activeTab === n.id;
        return (
          <button
            key={n.id}
            onClick={() => onTabChange(n.id)}
            className={`nav-item ${isActive ? 'active' : ''}`}
          >
            <Icon size={22} style={{ color: isActive ? '#14b8a6' : undefined }} />
            <span style={{ fontSize: '0.7rem' }}>{n.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
