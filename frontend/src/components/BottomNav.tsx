import React from 'react';
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  Share2,
  BarChart3,
} from 'lucide-react';

interface BottomNavProps {
  activeTab: string;
  setActiveTab?: (tab: any) => void;
  onTabChange?: (tab: any) => void;
  language?: 'en' | 'hi' | 'bn';
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  setActiveTab,
  onTabChange,
}) => {
  const handleSelect = (id: string) => {
    if (onTabChange) onTabChange(id);
    else if (setActiveTab) setActiveTab(id);
  };

  const navItems = [
    { id: 'dashboard', label: 'Overview', icon: <LayoutDashboard size={20} /> },
    { id: 'patients', label: 'Patients', icon: <Users size={20} /> },
    { id: 'screening', label: 'Screening', icon: <Stethoscope size={20} /> },
    { id: 'referrals', label: 'Referrals', icon: <Share2 size={20} /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 size={20} /> },
  ];

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        background: 'rgba(13, 21, 21, 0.85)',
        backdropFilter: 'blur(16px)',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        justifyContent: 'space-around',
        padding: '0.5rem 0',
      }}
    >
      {navItems.map((item) => {
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => handleSelect(item.id)}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '2px',
              padding: '6px 0',
              borderRadius: '14px',
              border: 'none',
              background: isActive
                ? 'linear-gradient(135deg, rgba(0, 220, 230, 0.25), rgba(0, 220, 230, 0.05))'
                : 'transparent',
              color: isActive ? '#00F2FE' : '#798A8B',
              fontSize: '0.6875rem',
              fontWeight: isActive ? 700 : 500,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: isActive ? '0 0 10px rgba(0, 220, 230, 0.2)' : 'none',
            }}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};
