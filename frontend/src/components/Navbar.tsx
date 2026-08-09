import React from 'react';
import {
  Activity,
  Wifi,
  WifiOff,
  RefreshCw,
  Globe,
  User,
  LogOut,
  LayoutDashboard,
  Users,
  Stethoscope,
  Share2,
  BarChart3,
  Sparkles,
} from 'lucide-react';
import { StatusBadge } from './ui/StatusBadge';
import { ThemeToggle } from './ui/ThemeToggle';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  language: 'en' | 'hi' | 'bn';
  onOpenLanguageModal: () => void;
  isOnline: boolean;
  syncQueueCount: number;
  onSync: () => void;
  onLogout: () => void;
  activeRole: 'ASHA' | 'PHC' | 'DISTRICT' | 'ADMIN';
  onRoleChange: (role: 'ASHA' | 'PHC' | 'DISTRICT' | 'ADMIN') => void;
  userName?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  language,
  onOpenLanguageModal,
  isOnline,
  syncQueueCount,
  onSync,
  onLogout,
  activeRole,
  onRoleChange,
  userName = 'Gita Devi (ASHA)',
}) => {
  const getLanguageLabel = () => {
    switch (language) {
      case 'hi':
        return 'हिन्दी';
      case 'bn':
        return 'বাংলা';
      default:
        return 'English';
    }
  };

  const navItems = [
    { id: 'role_panel', label: `${activeRole} Panel`, icon: <LayoutDashboard size={18} /> },
    { id: 'dashboard', label: 'Overview', icon: <Sparkles size={18} /> },
    { id: 'patients', label: 'Patients', icon: <Users size={18} /> },
    { id: 'screening', label: 'AI Screening', icon: <Stethoscope size={18} /> },
    { id: 'referrals', label: 'Referrals', icon: <Share2 size={18} /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 size={18} /> },
  ];

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        background: 'var(--glass-bg)',
        backdropFilter: 'var(--glass-blur)',
        WebkitBackdropFilter: 'var(--glass-blur)',
        borderBottom: '1px solid var(--glass-border)',
        padding: '0.75rem 1.5rem',
        transition: 'all 0.3s ease',
      }}
    >
      <div
        style={{
          maxWidth: '1400px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap'
        }}
      >
        {/* Brand Logo & Clinical AI Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, var(--cyan-primary) 0%, var(--cyan-bright) 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-inverse)',
              boxShadow: '0 0 20px var(--cyan-glow)',
            }}
          >
            <Activity size={24} strokeWidth={2.5} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  color: 'var(--text-main)',
                  letterSpacing: '-0.02em',
                }}
              >
                SwasthyaSetu<span style={{ color: 'var(--cyan-primary)' }}>AI</span>
              </span>
              <span
                style={{
                  fontSize: '0.6875rem',
                  fontWeight: 700,
                  background: 'var(--cyan-muted)',
                  color: 'var(--cyan-bright)',
                  padding: '2px 8px',
                  borderRadius: '9999px',
                  border: '1px solid var(--cyan-border)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Sparkles size={10} /> COPILOT
              </span>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-subtle)', margin: 0 }}>
              4-Panel Offline Healthcare SaaS
            </p>
          </div>
        </div>

        {/* 4-Panel Role Switcher Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem',
            background: 'rgba(0, 0, 0, 0.4)',
            padding: '3px',
            borderRadius: '10px',
            border: '1px solid rgba(255, 255, 255, 0.15)',
          }}
        >
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', paddingLeft: '6px', paddingRight: '4px', fontWeight: 700, textTransform: 'uppercase' }}>
            Role:
          </span>
          {(['ASHA', 'PHC', 'DISTRICT', 'ADMIN'] as const).map((role) => {
            const isSelected = activeRole === role;
            return (
              <button
                key={role}
                onClick={() => {
                  onRoleChange(role);
                  setActiveTab('role_panel');
                }}
                style={{
                  padding: '0.35rem 0.65rem',
                  borderRadius: '7px',
                  border: 'none',
                  background: isSelected ? 'linear-gradient(135deg, #00DCE6, #00B4BD)' : 'transparent',
                  color: isSelected ? '#0D1515' : '#B9CACB',
                  fontWeight: isSelected ? 800 : 600,
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                {role}
              </button>
            );
          })}
        </div>

        {/* Desktop Navigation Tabs */}
        <nav
          className="desktop-nav"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.375rem',
            background: 'rgba(25, 33, 34, 0.6)',
            padding: '4px',
            borderRadius: '14px',
            border: '1px solid rgba(255, 255, 255, 0.05)',
          }}
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.5rem 0.85rem',
                  borderRadius: '10px',
                  border: 'none',
                  background: isActive
                    ? 'linear-gradient(135deg, rgba(0, 220, 230, 0.2), rgba(0, 220, 230, 0.05))'
                    : 'transparent',
                  color: isActive ? '#00F2FE' : '#B9CACB',
                  fontWeight: isActive ? 700 : 500,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  borderBottom: isActive ? '2px solid #00DCE6' : '2px solid transparent',
                  boxShadow: isActive ? '0 0 12px rgba(0, 220, 230, 0.15)' : 'none',
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Status Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <ThemeToggle />

          <StatusBadge
            variant={isOnline ? 'success' : 'warning'}
            label={isOnline ? 'Online' : 'Offline'}
          />

          <button
            onClick={onSync}
            title="Open Sync Centre"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.375rem',
              background: syncQueueCount > 0 ? 'var(--risk-warning-bg)' : 'var(--cyan-muted)',
              border: `1px solid ${syncQueueCount > 0 ? 'var(--risk-warning-border)' : 'var(--cyan-border)'}`,
              color: syncQueueCount > 0 ? 'var(--risk-warning)' : 'var(--cyan-primary)',
              padding: '0.375rem 0.75rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            <RefreshCw size={12} className={syncQueueCount > 0 ? 'spin' : ''} />
            <span>{syncQueueCount > 0 ? `${syncQueueCount} Pending Sync` : 'Sync Centre'}</span>
          </button>

          <button
            onClick={onOpenLanguageModal}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.375rem',
              background: 'var(--bg-surface)',
              border: '1px solid var(--glass-border-light)',
              color: 'var(--text-main)',
              padding: '0.4rem 0.8rem',
              borderRadius: '10px',
              fontSize: '0.8125rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            <Globe size={14} color="var(--cyan-primary)" />
            <span>{getLanguageLabel()}</span>
          </button>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              paddingLeft: '0.5rem',
              borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
            }}
          >
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                background: 'rgba(0, 220, 230, 0.15)',
                border: '1px solid rgba(0, 220, 230, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#00DCE6',
              }}
            >
              <User size={16} />
            </div>
            <button
              onClick={onLogout}
              title="Logout"
              style={{
                background: 'transparent',
                border: 'none',
                color: '#798A8B',
                cursor: 'pointer',
                padding: '4px',
                display: 'flex',
                alignItems: 'center',
                borderRadius: '6px',
                transition: 'color 0.2s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#FFB4AB')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#798A8B')}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

