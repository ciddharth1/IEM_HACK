import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { LoginModal } from './components/LoginModal';
import { Dashboard } from './components/Dashboard';
import { PatientForm } from './components/PatientForm';
import { ScreeningFlow } from './components/ScreeningFlow';
import { AnalyticsView } from './components/AnalyticsView';
import { ReferralListView } from './components/ReferralListView';
import { LanguageModal } from './components/LanguageModal';
import { getAuthToken, clearAuthToken } from './api';

import { db } from './db';
import { useLiveQuery } from 'dexie-react-hooks';

export function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(!!getAuthToken());
  const [activeTab, setActiveTab] = useState<'dashboard' | 'patients' | 'screening' | 'referrals' | 'analytics'>('dashboard');
  const [targetPatientId, setTargetPatientId] = useState<string | undefined>(undefined);
  const [online, setOnline] = useState<boolean>(navigator.onLine);
  
  const savedLang = (localStorage.getItem('swasthya_lang') as 'en' | 'hi' | 'bn') || 'hi';
  const [language, setLanguage] = useState<'en' | 'hi' | 'bn'>(savedLang);
  const [showLangModal, setShowLangModal] = useState<boolean>(!localStorage.getItem('swasthya_lang_selected'));

  const handleSelectLanguage = (selectedLang: 'en' | 'hi' | 'bn') => {
    setLanguage(selectedLang);
    localStorage.setItem('swasthya_lang', selectedLang);
    localStorage.setItem('swasthya_lang_selected', 'true');
    setShowLangModal(false);
  };

  // Monitor offline sync queue count
  const syncQueueCount = useLiveQuery(() => db.syncQueue.count(), []) || 0;

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleLogout = () => {
    clearAuthToken();
    setIsAuthenticated(false);
  };

  const handleNavigate = (
    tab: 'dashboard' | 'patients' | 'screening' | 'referrals' | 'analytics',
    patientId?: string
  ) => {
    if (patientId) setTargetPatientId(patientId);
    setActiveTab(tab);
  };

  const activeLangProp = language === 'bn' ? 'hi' : language;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-main)' }}>
      <LanguageModal
        isOpen={showLangModal}
        onSelectLanguage={handleSelectLanguage}
      />

      <Navbar
        online={online}
        onSync={() => {}}
        pendingSyncCount={syncQueueCount}
        language={activeLangProp}
        onLanguageToggle={() => {
          if (showLangModal) return;
          setShowLangModal(true);
        }}
        onLogout={isAuthenticated ? handleLogout : () => {}}
      />

      {!isAuthenticated ? (
        <LoginModal
          onLoginSuccess={() => setIsAuthenticated(true)}
          language={activeLangProp}
        />
      ) : (
        <>
          <main style={{ paddingBottom: '76px' }}>
            {activeTab === 'dashboard' && (
              <Dashboard onNavigate={handleNavigate} language={activeLangProp} />
            )}

            {activeTab === 'patients' && (
              <PatientForm
                onSuccess={(pId) => {
                  setTargetPatientId(pId);
                  setActiveTab('screening');
                }}
                onCancel={() => setActiveTab('dashboard')}
                language={activeLangProp}
              />
            )}

            {activeTab === 'screening' && (
              <ScreeningFlow
                initialPatientId={targetPatientId}
                onFinish={() => setActiveTab('dashboard')}
                language={activeLangProp}
              />
            )}

            {activeTab === 'referrals' && (
              <ReferralListView onBack={() => setActiveTab('dashboard')} language={activeLangProp} />
            )}

            {activeTab === 'analytics' && <AnalyticsView language={activeLangProp} />}
          </main>

          <BottomNav activeTab={activeTab} onTabChange={setActiveTab} language={activeLangProp} />
        </>
      )}
    </div>
  );
}

export default App;
