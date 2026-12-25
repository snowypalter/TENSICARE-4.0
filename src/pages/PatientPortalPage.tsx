import React, { useEffect, useState } from 'react';
import {
  BellRing,
  BookOpen,
  LayoutDashboard,
  MessageCircle,
  Pill,
  Settings,
  UserCheck,
} from 'lucide-react';
import { DashboardShell, type DashboardNavItem } from '../components/DashboardShell';
import type { AppTheme, FontScale } from '../components/PatientLayout';
import { PatientDashboardView } from '../components/portal/PatientDashboardView';
import { PatientDataView } from '../components/portal/PatientDataView';
import { MedicationsPortalView } from '../components/portal/MedicationsPortalView';
import { EducationPortalView } from '../components/portal/EducationPortalView';
import { DirectChatView } from '../components/portal/DirectChatView';
import { AccountSettingsView } from '../components/portal/AccountSettingsView';
import { MedicationTrackerPage } from './MedicationTrackerPage';
import { SatisfactionSurveyPage } from './SatisfactionSurveyPage';
import type { MedicationSchedule } from '../types';
import { portalFetch } from '../utils/portalApi';

export type PatientPortalSection =
  | 'dashboard'
  | 'my-profile'
  | 'my-medications'
  | 'education'
  | 'chat'
  | 'settings'
  | 'tracker'
  | 'survey';

interface PatientPortalPageProps {
  token: string;
  respondent: {
    code: string;
    label: string;
    fullName?: string;
    email?: string;
    researchGroup?: string;
    consented: boolean;
  };
  initialSection?: PatientPortalSection;
  requestedPatientId?: string | null;
  onSectionChange?: (section: PatientPortalSection) => void;
  onProfileUpdated: (name: string, email: string) => void;
  onLogout: () => void;
  onGoHome: () => void;
  theme: AppTheme;
  onChangeTheme: (theme: AppTheme) => void;
  fontScale: FontScale;
  onChangeFontScale: (scale: FontScale) => void;
  elderlyMode: boolean;
  onToggleElderlyMode: (next: boolean) => void;
  prefillAlarmMed?: string;
  onClearMedicationHint: () => void;
  onSchedulesSynced: (schedules: MedicationSchedule[], todayDate?: string) => void;
  externalSyncTick: number;
  onOpenAlarmForMed: (medName: string) => void;
}

const SECTION_TITLES: Record<PatientPortalSection, string> = {
  dashboard: 'Dasbor',
  'my-profile': 'Data Diri Saya',
  'my-medications': 'Obat Saya',
  education: 'Edukasi',
  chat: 'Chat dengan Apoteker/Admin',
  settings: 'Pengaturan Akun',
  tracker: 'Pengingat Obat & Catatan Tensi',
  survey: 'Survei Kepuasan Penelitian',
};

export const PatientPortalPage: React.FC<PatientPortalPageProps> = ({
  token,
  respondent,
  initialSection = 'dashboard',
  requestedPatientId,
  onSectionChange,
  onProfileUpdated,
  onLogout,
  onGoHome,
  theme,
  onChangeTheme,
  fontScale,
  onChangeFontScale,
  elderlyMode,
  onToggleElderlyMode,
  prefillAlarmMed,
  onClearMedicationHint,
  onSchedulesSynced,
  externalSyncTick,
  onOpenAlarmForMed,
}) => {
  const [activeSection, setActiveSection] = useState<PatientPortalSection>(initialSection);
  const [unreadChat, setUnreadChat] = useState(0);
  const [eduProgressPct, setEduProgressPct] = useState(0);
  const [eduCompleted, setEduCompleted] = useState(0);
  const [eduTotal, setEduTotal] = useState(0);

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    let active = true;
    portalFetch<{
      unreadChatCount: number;
      completedModulesCount: number;
      totalValidatedModules: number;
    }>('/api/portal/patient/dashboard', token)
      .then((res) => {
        if (!active) return;
        setUnreadChat(res.unreadChatCount || 0);
        const done = res.completedModulesCount || 0;
        const tot = res.totalValidatedModules || 0;
        setEduCompleted(done);
        setEduTotal(tot);
        setEduProgressPct(tot > 0 ? Math.round((done / tot) * 100) : 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token, activeSection]);

  const handleSelect = (id: string) => {
    const next = id as PatientPortalSection;
    setActiveSection(next);
    onSectionChange?.(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: DashboardNavItem[] = [
    { id: 'dashboard', label: 'Dasbor', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'my-profile', label: 'Data Diri Saya', icon: <UserCheck className="w-5 h-5" /> },
    { id: 'education', label: 'Edukasi', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'my-medications', label: 'Obat Saya', icon: <Pill className="w-5 h-5" /> },
    {
      id: 'chat',
      label: 'Chat dengan Apoteker',
      icon: <MessageCircle className="w-5 h-5" />,
      badgeCount: unreadChat,
    },
    {
      id: 'tracker',
      label: 'Alarm Obat & Tensi',
      icon: <BellRing className="w-5 h-5" />,
      section: 'secondary',
    },
    {
      id: 'settings',
      label: 'Pengaturan Akun',
      icon: <Settings className="w-5 h-5" />,
      section: 'secondary',
    },
  ];

  const displayName = respondent.fullName || respondent.label || respondent.code;

  return (
    <DashboardShell
      roleLabel="Pasien Hipertensi"
      userName={displayName}
      userSubtitle={`${respondent.code} · Kelompok ${respondent.researchGroup || 'Aplikasi'}`}
      navItems={navItems}
      activeId={activeSection}
      onSelect={handleSelect}
      onLogout={onLogout}
      onGoHome={onGoHome}
      onOpenSettings={() => handleSelect('settings')}
      primarySectionLabel="Menu Utama"
      secondarySectionLabel="Fitur Pendamping Pasien"
      progressCard={{
        title: 'Progres Edukasi',
        description:
          eduTotal > 0
            ? `${eduCompleted} dari ${eduTotal} modul selesai dibaca.`
            : 'Baca 10 topik lengkap hipertensi.',
        percent: eduProgressPct,
        ctaLabel: 'Lanjutkan Edukasi',
        onCtaClick: () => handleSelect('education'),
      }}
      theme={theme}
      onChangeTheme={onChangeTheme}
      fontScale={fontScale}
      onChangeFontScale={onChangeFontScale}
      pageTitle={SECTION_TITLES[activeSection]}
      breadcrumbParent="Portal Pasien"
    >
      {activeSection === 'dashboard' && (
        <PatientDashboardView
          token={token}
          onNavigate={(tab) => {
            if (tab === 'assessments' || tab === 'my-assessments' || tab === 'education') {
              handleSelect('education');
            } else if (tab === 'medications') handleSelect('my-medications');
            else if (tab === 'chat') handleSelect('chat');
            else if (tab === 'profile') handleSelect('my-profile');
            else if (tab === 'tracker') handleSelect('tracker');
            else handleSelect(tab);
          }}
        />
      )}

      {activeSection === 'my-profile' && (
        <PatientDataView
          role="patient"
          token={token}
          requestedPatientId={requestedPatientId}
          currentPatientCode={respondent.code}
        />
      )}

      {activeSection === 'my-medications' && (
        <MedicationsPortalView
          token={token}
          role="patient"
          elderlyMode={elderlyMode}
          onOpenAlarmForMed={onOpenAlarmForMed}
        />
      )}

      {activeSection === 'education' && (
        <EducationPortalView
          token={token}
          role="patient"
          onOpenSurvey={() => handleSelect('survey')}
        />
      )}

      {activeSection === 'chat' && (
        <DirectChatView
          token={token}
          role="patient"
          currentPatientCode={respondent.code}
          onUnreadUpdated={setUnreadChat}
        />
      )}

      {activeSection === 'settings' && (
        <AccountSettingsView
          token={token}
          roleLabel="Pasien"
          initialName={displayName}
          initialEmail={respondent.email || ''}
          theme={theme}
          onChangeTheme={onChangeTheme}
          fontScale={fontScale}
          onChangeFontScale={onChangeFontScale}
          elderlyMode={elderlyMode}
          onToggleElderlyMode={onToggleElderlyMode}
          onProfileUpdated={onProfileUpdated}
        />
      )}

      {activeSection === 'tracker' && (
        <MedicationTrackerPage
          token={token}
          respondentCode={respondent.code}
          initialMedicationHint={prefillAlarmMed}
          onClearMedicationHint={onClearMedicationHint}
          onSchedulesSynced={onSchedulesSynced}
          externalSyncTick={externalSyncTick}
          elderlyMode={elderlyMode}
          onToggleElderlyMode={onToggleElderlyMode}
        />
      )}

      {activeSection === 'survey' && (
        <SatisfactionSurveyPage
          token={token}
          respondentCode={respondent.code}
          onNavigateHome={() => handleSelect('dashboard')}
        />
      )}
    </DashboardShell>
  );
};
