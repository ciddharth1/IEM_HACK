import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { PortalLogin } from './components/PortalLogin';
import { Dashboard } from './components/Dashboard';
import { PatientForm } from './components/PatientForm';
import { ScreeningFlow } from './components/ScreeningFlow';
import { AnalyticsView } from './components/AnalyticsView';
import { ReferralListView } from './components/ReferralListView';
import { LanguageModal } from './components/LanguageModal';
import { SyncCentreModal } from './components/SyncCentreModal';
import { PatientTimelineView } from './components/PatientTimelineView';
import { PatientChatbot } from './components/PatientChatbot';
import { AshaPanel } from './components/panels/AshaPanel';
import { PhcPanel } from './components/panels/PhcPanel';
import { DistrictPanel } from './components/panels/DistrictPanel';
import { AdminPanel } from './components/panels/AdminPanel';
import { getAuthToken, clearAuthToken, getCurrentUser } from './api';

import { db } from './db';
import { useLiveQuery } from 'dexie-react-hooks';

function mapRoleToPanel(role?: string): 'ASHA' | 'PHC' | 'DISTRICT' | 'ADMIN' {
  if (role === 'ASHA' || role === 'ANM') return 'ASHA';
  if (role === 'DOCTOR' || role === 'PHC_ADMIN') return 'PHC';
  if (role === 'DISTRICT_OFFICER') return 'DISTRICT';
  if (role === 'SYSTEM_ADMIN') return 'ADMIN';
  return 'ASHA';
}

export function App() {
  const [currentUser, setCurrentUser] = useState<any>(() => getCurrentUser());
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => !!getAuthToken());
  const [activeTab, setActiveTab] = useState<'role_panel' | 'dashboard' | 'patients' | 'screening' | 'referrals' | 'analytics' | 'timeline'>('role_panel');
  const [activeRole, setActiveRole] = useState<'ASHA' | 'PHC' | 'DISTRICT' | 'ADMIN'>(() => mapRoleToPanel(getCurrentUser()?.role));
  const [targetPatient, setTargetPatient] = useState<any>(undefined);
  const [online, setOnline] = useState<boolean>(navigator.onLine);

  const savedLang = (localStorage.getItem('swasthya_lang') as 'en' | 'hi' | 'bn') || 'hi';
  const [language, setLanguage] = useState<'en' | 'hi' | 'bn'>(savedLang);
  const [showLangModal, setShowLangModal] = useState<boolean>(false);
  const [showSyncModal, setShowSyncModal] = useState<boolean>(false);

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
    setCurrentUser(null);
    setIsAuthenticated(false);
  };

  const handleNavigate = (
    tab: 'role_panel' | 'dashboard' | 'patients' | 'screening' | 'referrals' | 'analytics' | 'timeline',
    patient?: any
  ) => {
    if (patient) setTargetPatient(patient);
    setActiveTab(tab);
  };

  const activeLangProp = language === 'bn' ? 'hi' : language;

  if (!isAuthenticated) {
    return (
      <PortalLogin
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          setIsAuthenticated(true);
          setActiveRole(mapRoleToPanel(user.role));
        }}
      />
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-main)', color: 'var(--text-main)' }}>
      <LanguageModal
        isOpen={showLangModal}
        currentLanguage={language}
        onSelectLanguage={handleSelectLanguage}
        onClose={() => setShowLangModal(false)}
      />

      <SyncCentreModal
        isOpen={showSyncModal}
        onClose={() => setShowSyncModal(false)}
      />

      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        language={activeLangProp}
        onOpenLanguageModal={() => setShowLangModal(true)}
        isOnline={online}
        syncQueueCount={syncQueueCount}
        onSync={() => setShowSyncModal(true)}
        onLogout={handleLogout}
        activeRole={activeRole}
        onRoleChange={setActiveRole}
        userName={currentUser?.name}
      />

      <main style={{ paddingTop: '5.5rem', paddingBottom: '5rem', paddingLeft: '1rem', paddingRight: '1rem', maxWidth: '1400px', margin: '0 auto' }}>
        {activeTab === 'role_panel' && (
          <>
            {activeRole === 'ASHA' && (
              <AshaPanel onNavigate={handleNavigate} language={activeLangProp} />
            )}
            {activeRole === 'PHC' && (
              <PhcPanel onNavigate={handleNavigate} language={activeLangProp} />
            )}
            {activeRole === 'DISTRICT' && (
              <DistrictPanel onNavigate={handleNavigate} language={activeLangProp} />
            )}
            {activeRole === 'ADMIN' && (
              <AdminPanel onNavigate={handleNavigate} language={activeLangProp} />
            )}
          </>
        )}

        {activeTab === 'dashboard' && (
          <Dashboard onNavigate={(tab: any, p?: any) => handleNavigate(tab, p)} language={activeLangProp} />
        )}

        {activeTab === 'patients' && (
          <PatientForm
            language={activeLangProp}
            onSelectPatient={(p) => {
              setTargetPatient(p);
              setActiveTab('timeline');
            }}
          />
        )}

        {activeTab === 'screening' && (
          <ScreeningFlow
            initialPatient={targetPatient}
            language={activeLangProp}
            onCompleted={() => setActiveTab('role_panel')}
          />
        )}

        {activeTab === 'referrals' && (
          <ReferralListView language={activeLangProp} />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView language={activeLangProp} />
        )}

        {activeTab === 'timeline' && (
          <PatientTimelineView
            patient={targetPatient}
            onBack={() => setActiveTab('patients')}
            onStartScreening={(p) => {
              setTargetPatient(p);
              setActiveTab('screening');
            }}
            language={activeLangProp}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab === 'role_panel' ? 'dashboard' : activeTab} onTabChange={(t) => setActiveTab(t as any)} language={activeLangProp} />

      <PatientChatbot language={activeLangProp} />
    </div>
  );
}

export default App;
