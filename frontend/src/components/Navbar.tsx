import React from 'react';
import { Activity, Wifi, WifiOff, RefreshCw, LogOut, User } from 'lucide-react';
import { getCurrentUser, clearAuthToken, syncOfflineData } from '../api';

interface NavbarProps {
  online: boolean;
  onSync: () => void;
  pendingSyncCount: number;
  language: 'en' | 'hi';
  onLanguageToggle: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  online,
  onSync,
  pendingSyncCount,
  language,
  onLanguageToggle,
  onLogout,
}) => {
  const user = getCurrentUser();
  const [syncing, setSyncing] = React.useState(false);

  const handleSyncClick = async () => {
    setSyncing(true);
    await syncOfflineData();
    onSync();
    setSyncing(false);
  };

  return (
    <header className="app-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{
          width: '36px',
          height: '36px',
          borderRadius: '10px',
          background: 'linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 800,
        }}>
          <Activity size={22} />
        </div>
        <div>
          <h1 style={{ fontSize: '1.15rem', fontWeight: 800, letterSpacing: '-0.02em', background: 'linear-gradient(to right, #f8fafc, #94a3b8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            SwasthyaSetu <span style={{ color: '#14b8a6', WebkitTextFillColor: '#14b8a6', fontSize: '0.85rem' }}>AI</span>
          </h1>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginTop: '-2px' }}>
            {language === 'hi' ? 'ग्रामीण स्वास्थ्य साथी' : 'Rural Health Copilot'}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {/* Language Toggle */}
        <button
          onClick={onLanguageToggle}
          className="btn-secondary"
          style={{ padding: '6px 12px', minHeight: '36px', fontSize: '0.8rem', borderRadius: '8px' }}
        >
          {language === 'hi' ? '🇮🇳 हिंदी' : '🇬🇧 English'}
        </button>

        {/* Network Status Badge */}
        <div className={online ? 'badge-online' : 'badge-offline'} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {online ? <Wifi size={14} /> : <WifiOff size={14} />}
          <span>{online ? (language === 'hi' ? 'ऑनलाइन' : 'ONLINE') : (language === 'hi' ? 'ऑफलाइन' : 'OFFLINE')}</span>
        </div>

        {/* Sync Button */}
        {pendingSyncCount > 0 && (
          <button
            onClick={handleSyncClick}
            disabled={syncing || !online}
            className="btn-secondary"
            style={{ padding: '6px 12px', minHeight: '36px', fontSize: '0.8rem', borderColor: '#f59e0b', color: '#fde047', borderRadius: '8px' }}
          >
            <RefreshCw size={14} className={syncing ? 'spin' : ''} />
            <span>{pendingSyncCount} {language === 'hi' ? 'सिंक लंबित' : 'Pending'}</span>
          </button>
        )}

        {/* User Info & Logout */}
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{ fontSize: '0.8rem', textAlign: 'right' }} className="desktop-only">
              <div style={{ fontWeight: 700, color: 'white' }}>{user.full_name || user.email.split('@')[0]}</div>
              <div style={{ fontSize: '0.7rem', color: '#14b8a6' }}>{user.role}</div>
            </div>
            <button
              onClick={onLogout}
              className="btn-secondary"
              title="Logout"
              style={{ padding: '8px', minHeight: '36px', borderRadius: '8px', color: '#ef4444' }}
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
