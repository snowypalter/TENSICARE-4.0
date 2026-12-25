import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Database,
  FileBarChart2,
  LayoutDashboard,
  MessageCircle,
  Pill,
  Settings,
  Users,
  Wrench,
} from 'lucide-react';
import { DashboardShell, type DashboardNavItem } from '../components/DashboardShell';
import type { AppTheme, FontScale } from '../components/PatientLayout';
import { AdminDashboardAiView } from '../components/portal/AdminDashboardAiView';
import { PatientManagementView } from '../components/portal/PatientManagementView';
import { PatientDataView } from '../components/portal/PatientDataView';
import { MedicationsPortalView } from '../components/portal/MedicationsPortalView';
import { EducationPortalView } from '../components/portal/EducationPortalView';
import { ContentReportsView } from '../components/portal/ContentReportsView';
import { DirectChatView } from '../components/portal/DirectChatView';
import { AccountSettingsView } from '../components/portal/AccountSettingsView';
import { AdminDashboardPage, type AdminTab } from './AdminDashboardPage';
import { portalFetch } from '../utils/portalApi';

export type AdminPortalSection =
  | 'dashboard-ai'
  | 'patient-management'
  | 'patient-data'
  | 'education'
  | 'medications'
  | 'content-reports'
  | 'chat'
  | 'research-tools'
  | 'settings';

interface AdminPortalPageProps {
  token: string;
  adminInfo: {
    name: string;
    email: string;
    roleTitle: string;
  };
  onProfileUpdated: (name: string, email: string) => void;
  onLogout: () => void;
  onGoHome: () => void;
  theme: AppTheme;
  onChangeTheme: (theme: AppTheme) => void;
  fontScale: FontScale;
  onChangeFontScale: (scale: FontScale) => void;
  elderlyMode: boolean;
  onToggleElderlyMode: (next: boolean) => void;
}

const ADMIN_SECTION_TITLES: Record<AdminPortalSection, string> = {
  'dashboard-ai': 'Dasbor Admin & AI',
  'patient-management': 'Manajemen Pasien',
  'patient-data': 'Data Pasien',
  education: 'Edukasi',
  medications: 'Data Obat dan Golongan',
  'content-reports': 'Konten dan Laporan',
  chat: 'Chat dengan Pasien',
  'research-tools': 'Riset, QR & Audit',
  settings: 'Pengaturan Akun',
};

export const AdminPortalPage: React.FC<AdminPortalPageProps> = ({
  token,
  adminInfo,
  onProfileUpdated,
  onLogout,
  onGoHome,
  theme,
  onChangeTheme,
  fontScale,
  onChangeFontScale,
  elderlyMode,
  onToggleElderlyMode,
}) => {
  const [activeSection, setActiveSection] = useState<AdminPortalSection>('dashboard-ai');
  const [researchTab, setResearchTab] = useState<AdminTab>('overview');
  const [unreadChat, setUnreadChat] = useState(0);
  const [adherencePct, setAdherencePct] = useState(0);
  const [totalPatients, setTotalPatients] = useState(0);

  useEffect(() => {
    let active = true;
    portalFetch<{
      unreadChatCount: number;
      metrics?: { avgAdherence: number | null; totalPatients: number };
    }>('/api/portal/admin/dashboard-ai', token)
      .then((res) => {
        if (!active) return;
        setUnreadChat(res.unreadChatCount || 0);
        const avg = res.metrics?.avgAdherence ?? 0;
        setAdherencePct(Math.round((avg / 8) * 100));
        setTotalPatients(res.metrics?.totalPatients || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token, activeSection]);

  const handleSelect = (id: string) => {
    setActiveSection(id as AdminPortalSection);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: DashboardNavItem[] = [
    { id: 'dashboard-ai', label: 'Dasbor Admin & AI', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'patient-management', label: 'Manajemen Pasien', icon: <Users className="w-5 h-5" /> },
    { id: 'patient-data', label: 'Data Pasien', icon: <Database className="w-5 h-5" /> },
    { id: 'education', label: 'Edukasi', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'medications', label: 'Data Obat & Golongan', icon: <Pill className="w-5 h-5" /> },
    {
      id: 'content-reports',
      label: 'Konten & Laporan',
      icon: <FileBarChart2 className="w-5 h-5" />,
    },
    {
      id: 'chat',
      label: 'Chat dengan Pasien',
      icon: <MessageCircle className="w-5 h-5" />,
      badgeCount: unreadChat,
    },
    {
      id: 'research-tools',
      label: 'Riset, QR & Audit',
      icon: <Wrench className="w-5 h-5" />,
      section: 'secondary',
    },
    {
      id: 'settings',
      label: 'Pengaturan Akun',
      icon: <Settings className="w-5 h-5" />,
      section: 'secondary',
    },
  ];

  return (
    <DashboardShell
      roleLabel={adminInfo.roleTitle || 'Admin · Andika, Nur Abdullah & Syahrul'}
      userName={adminInfo.name || 'Tim Pengembang TensiCare'}
      userSubtitle={adminInfo.email || 'Akses Seluruh Pasien'}
      navItems={navItems}
      activeId={activeSection}
      onSelect={handleSelect}
      onLogout={onLogout}
      onGoHome={onGoHome}
      onOpenSettings={() => handleSelect('settings')}
      primarySectionLabel="Menu Utama"
      secondarySectionLabel="Riset & Pengaturan"
      progressCard={{
        title: 'Rata-rata Kepatuhan',
        description:
          totalPatients > 0
            ? `Dari ${totalPatients} pasien terdaftar.`
            : 'Pantau tren pasien secara rutin.',
        percent: adherencePct,
        ctaLabel: 'Lihat Dasbor AI',
        onCtaClick: () => handleSelect('dashboard-ai'),
      }}
      theme={theme}
      onChangeTheme={onChangeTheme}
      fontScale={fontScale}
      onChangeFontScale={onChangeFontScale}
      pageTitle={ADMIN_SECTION_TITLES[activeSection]}
      breadcrumbParent="Portal Admin"
    >
      {activeSection === 'dashboard-ai' && (
        <AdminDashboardAiView
          token={token}
          onNavigateTab={(tab) => {
            if (tab === 'patients') handleSelect('patient-management');
            else if (tab === 'assessments') handleSelect('education');
            else if (tab === 'chat') handleSelect('chat');
            else if (tab === 'reports') handleSelect('content-reports');
            else if (
              tab === 'research-qr' ||
              tab === 'research-analytics' ||
              tab === 'research-kb' ||
              tab === 'research-audit'
            ) {
              if (tab === 'research-qr') setResearchTab('respondents');
              else if (tab === 'research-analytics') setResearchTab('analytics');
              else if (tab === 'research-kb') setResearchTab('kb');
              else setResearchTab('audit');
              handleSelect('research-tools');
            } else handleSelect(tab);
          }}
          onOpenChatForPatient={() => handleSelect('chat')}
        />
      )}

      {activeSection === 'patient-management' && <PatientManagementView token={token} />}

      {activeSection === 'patient-data' && <PatientDataView role="admin" token={token} />}

      {activeSection === 'medications' && <MedicationsPortalView token={token} role="admin" />}

      {activeSection === 'education' && <EducationPortalView token={token} role="admin" />}

      {activeSection === 'content-reports' && <ContentReportsView token={token} />}

      {activeSection === 'chat' && (
        <DirectChatView token={token} role="admin" onUnreadUpdated={setUnreadChat} />
      )}

      {activeSection === 'research-tools' && (
        <AdminDashboardPage
          token={token}
          onLogout={onLogout}
          theme={theme}
          onChangeTheme={onChangeTheme}
          embedded
          externalTab={researchTab}
          onExternalTabChange={setResearchTab}
        />
      )}

      {activeSection === 'settings' && (
        <AccountSettingsView
          token={token}
          roleLabel={adminInfo.roleTitle || 'Admin · Andika, Nur Abdullah & Syahrul'}
          initialName={adminInfo.name}
          initialEmail={adminInfo.email}
          theme={theme}
          onChangeTheme={onChangeTheme}
          fontScale={fontScale}
          onChangeFontScale={onChangeFontScale}
          elderlyMode={elderlyMode}
          onToggleElderlyMode={onToggleElderlyMode}
          onProfileUpdated={onProfileUpdated}
        />
      )}
    </DashboardShell>
  );
};
