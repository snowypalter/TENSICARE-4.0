import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  Pill,
  Database,
  Flag,
  Activity,
  FileSpreadsheet,
  LogOut,
  Calendar,
  ShieldCheck,
  ArrowRight,
  Download,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Menu,
  X,
  Search,
  Save,
  Pencil,
  RotateCcw,
  BarChart3,
  History,
  Sparkles,
  Newspaper,
  Sun,
  Moon,
  HeartPulse,
  HelpCircle,
  QrCode,
  Copy,
  Building2,
  Layers,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import type { AppTheme } from '../components/PatientLayout';
import { AdminField } from '../components/AdminField';
import { AdminAnalyticsTab } from '../components/AdminAnalyticsTab';
import { AdminAuditTab } from '../components/AdminAuditTab';
import { AdminGuideTab } from '../components/AdminGuideTab';
import { AdminHomeContentTab } from '../components/AdminHomeContentTab';
import { AdminMonitoringTab } from '../components/AdminMonitoringTab';
import { AdminReferenceBooksPanel } from '../components/AdminReferenceBooksPanel';
import { AdminRespondentQrPrintModal } from '../components/AdminRespondentQrPrintModal';
import { AdminSystemHealthPanel } from '../components/AdminSystemHealthPanel';
import { AdminAiSafetyPanel } from '../components/AdminAiSafetyPanel';
import type {
  ActivityLog,
  AdminOverviewData,
  AdminPatientMonitoringData,
  AdminSystemStatus,
  ChatMessageRecord,
  ConsentAuditLog,
  ContentRevision,
  DailyHealthTip,
  EducationModule,
  FlaggedConversation,
  HealthArticle,
  KnowledgeBaseEntry,
  MedicationCategory,
  MedicationMonograph,
  ResearchAnalyticsSummary,
  ResearchSettings,
  Respondent,
} from '../types';

export type AdminTab =
  | 'overview'
  | 'analytics'
  | 'monitoring'
  | 'respondents'
  | 'education'
  | 'medications'
  | 'home-content'
  | 'kb'
  | 'flagged'
  | 'activity'
  | 'audit'
  | 'scores'
  | 'guide';

interface AdminDashboardPageProps {
  token: string;
  onLogout: () => void;
  theme?: AppTheme;
  onChangeTheme?: (theme: AppTheme) => void;
  embedded?: boolean;
  externalTab?: AdminTab;
  onExternalTabChange?: (tab: AdminTab) => void;
}

type ConfirmActionState =
  | { kind: 'delete-respondent'; item: Respondent }
  | { kind: 'reset-consent'; item: Respondent }
  | { kind: 'cleanup-samples' }
  | { kind: 'delete-all-respondents' }
  | { kind: 'delete-education'; item: EducationModule }
  | { kind: 'delete-medication'; item: MedicationMonograph }
  | { kind: 'delete-kb'; item: KnowledgeBaseEntry }
  | null;

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  token,
  onLogout,
  theme = 'light',
  onChangeTheme,
  embedded = false,
  externalTab,
  onExternalTabChange,
}) => {
  const [activeTab, setActiveTabState] = useState<AdminTab>(externalTab || 'overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (externalTab && externalTab !== activeTab) {
      setActiveTabState(externalTab);
    }
  }, [externalTab, activeTab]);

  const setActiveTab = useCallback(
    (tab: AdminTab) => {
      setActiveTabState(tab);
      onExternalTabChange?.(tab);
    },
    [onExternalTabChange]
  );

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [analytics, setAnalytics] = useState<ResearchAnalyticsSummary | null>(null);
  const [respondents, setRespondents] = useState<Respondent[]>([]);
  const [modules, setModules] = useState<EducationModule[]>([]);
  const [medications, setMedications] = useState<MedicationMonograph[]>([]);
  const [kbEntries, setKbEntries] = useState<KnowledgeBaseEntry[]>([]);
  const [flagged, setFlagged] = useState<FlaggedConversation[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [revisions, setRevisions] = useState<ContentRevision[]>([]);
  const [consentAudits, setConsentAudits] = useState<ConsentAuditLog[]>([]);
  const [chatLogs, setChatLogs] = useState<ChatMessageRecord[]>([]);
  const [homeArticles, setHomeArticles] = useState<HealthArticle[]>([]);
  const [dailyTips, setDailyTips] = useState<DailyHealthTip[]>([]);
  const [monitoring, setMonitoring] = useState<AdminPatientMonitoringData | null>(null);
  const [systemStatus, setSystemStatus] = useState<AdminSystemStatus | null>(null);
  const [researchSettings, setResearchSettings] = useState<ResearchSettings | null>(null);
  const [researchForm, setResearchForm] = useState({
    studyTitle: '',
    researcherName: '',
    institutionName: '',
    ethicsApprovalNumber: '',
    contactWhatsapp: '',
  });
  const [savingResearchSettings, setSavingResearchSettings] = useState(false);

  // Batch generator & QR print modal state
  const [batchCount, setBatchCount] = useState(50);
  const [batchPrefix, setBatchPrefix] = useState('HTN');
  const [batchMode, setBatchMode] = useState<'sequential' | 'random'>('sequential');
  const [batchStartNumber, setBatchStartNumber] = useState(1);
  const [batchLabelPrefix, setBatchLabelPrefix] = useState('Peserta Uji Coba');
  const [creatingBatch, setCreatingBatch] = useState(false);
  const [qrPrintOpen, setQrPrintOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);

  // List filters
  const [eduFilter, setEduFilter] = useState<'all' | 'pending' | 'validated'>('all');
  const [medFilter, setMedFilter] = useState<'all' | 'pending' | 'validated'>('all');
  const [medSearch, setMedSearch] = useState('');
  const [flagFilter, setFlagFilter] = useState<'all' | 'pending' | 'reviewed' | 'darurat'>('all');
  const [actSearch, setActSearch] = useState('');
  const [actActionFilter, setActActionFilter] = useState('all');

  // Create forms
  const [newRespCode, setNewRespCode] = useState('');
  const [generateAnonCode, setGenerateAnonCode] = useState(true);
  const [newRespLabel, setNewRespLabel] = useState('');
  const [newRespAge, setNewRespAge] = useState<'Dewasa Muda' | 'Paruh Baya' | 'Lansia'>('Paruh Baya');
  const [newRespGender, setNewRespGender] = useState<'Laki-laki' | 'Perempuan'>('Perempuan');
  const [respSearch, setRespSearch] = useState('');

  const [newEduTitle, setNewEduTitle] = useState('');
  const [newEduSubtitle, setNewEduSubtitle] = useState('');
  const [newEduSummary, setNewEduSummary] = useState('');

  const [newMedName, setNewMedName] = useState('');
  const [newMedCategory, setNewMedCategory] = useState<MedicationCategory>('CCB');
  const [newMedStrengths, setNewMedStrengths] = useState('');
  const [newMedSummary, setNewMedSummary] = useState('');

  const [newKbTitle, setNewKbTitle] = useState('');
  const [newKbSource, setNewKbSource] = useState('');
  const [newKbCategory, setNewKbCategory] = useState('Edukasi Klinis');
  const [newKbContent, setNewKbContent] = useState('');

  // Inline scores & flagged notes
  const [scoreEdits, setScoreEdits] = useState<
    Record<string, { pre: string; post: string; notes: string }>
  >({});
  const [flagNotes, setFlagNotes] = useState<Record<string, string>>({});

  // Confirmation & Edit Modals
  const [confirmAction, setConfirmAction] = useState<ConfirmActionState>(null);
  const [resetReason, setResetReason] = useState('');

  const [editingRespondent, setEditingRespondent] = useState<Respondent | null>(null);
  const [editRespForm, setEditRespForm] = useState({
    label: '',
    ageGroup: 'Paruh Baya' as Respondent['ageGroup'],
    gender: 'Perempuan' as Respondent['gender'],
    status: 'active' as Respondent['status'],
  });

  const [editingEdu, setEditingEdu] = useState<EducationModule | null>(null);
  const [editEduForm, setEditEduForm] = useState({
    title: '',
    subtitle: '',
    summary: '',
    contentText: '',
    takeawaysText: '',
  });

  const [editingMed, setEditingMed] = useState<MedicationMonograph | null>(null);
  const [editMedForm, setEditMedForm] = useState({
    name: '',
    genericName: '',
    category: 'CCB' as MedicationCategory,
    capsuleVariant: 'blue-white' as MedicationMonograph['capsuleVariant'],
    commonStrengthsText: '',
    shortSummary: '',
    indication: '',
    mechanism: '',
    generalUsage: '',
    sideEffectsText: '',
    contraindicationsText: '',
    precautionsText: '',
    interactionsText: '',
    pregnancyWarning: '',
    seekDoctorText: '',
  });

  const [editingKb, setEditingKb] = useState<KnowledgeBaseEntry | null>(null);
  const [editKbForm, setEditKbForm] = useState({
    title: '',
    source: '',
    category: '',
    content: '',
  });

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      'X-Requested-With': 'TENSI-CARE',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const fetchOpts = useMemo(
    () => ({
      credentials: 'include' as RequestCredentials,
      headers: { Authorization: `Bearer ${token}` },
    }),
    [token]
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [
        ovRes,
        anRes,
        respRes,
        eduRes,
        medRes,
        kbRes,
        flagRes,
        actRes,
        revRes,
        caRes,
        chatRes,
        homeRes,
        monRes,
        sysRes,
        settingsRes,
      ] = await Promise.all([
        fetch('/api/admin/overview', fetchOpts),
        fetch('/api/admin/analytics', fetchOpts),
        fetch('/api/admin/respondents', fetchOpts),
        fetch('/api/admin/education', fetchOpts),
        fetch('/api/admin/medications', fetchOpts),
        fetch('/api/admin/knowledge-base', fetchOpts),
        fetch('/api/admin/flagged', fetchOpts),
        fetch('/api/admin/activity', fetchOpts),
        fetch('/api/admin/revisions', fetchOpts),
        fetch('/api/admin/consent-audit', fetchOpts),
        fetch('/api/admin/chat-logs', fetchOpts),
        fetch('/api/admin/home-content', fetchOpts),
        fetch('/api/admin/patient-monitoring', fetchOpts),
        fetch('/api/admin/system/status', fetchOpts),
        fetch('/api/admin/research-settings', fetchOpts),
      ]);

      const allResponses = [
        ovRes,
        anRes,
        respRes,
        eduRes,
        medRes,
        kbRes,
        flagRes,
        actRes,
        revRes,
        caRes,
        chatRes,
        homeRes,
        monRes,
        sysRes,
        settingsRes,
      ];
      if (allResponses.some((r) => r.status === 401)) {
        onLogout();
        return;
      }
      const failedCount = allResponses.filter((r) => !r.ok).length;
      if (failedCount > 0) {
        setError(`Sebagian data panel server gagal dimuat (${failedCount} endpoint). Coba tekan Muat Ulang.`);
      }

      const safeJson = (r: Response) => r.json().catch(() => ({}));
      const [
        ovData,
        anData,
        respData,
        eduData,
        medData,
        kbData,
        flagData,
        actData,
        revData,
        caData,
        chatData,
        homeData,
        monData,
        sysData,
        settingsData,
      ] = await Promise.all([
        safeJson(ovRes),
        safeJson(anRes),
        safeJson(respRes),
        safeJson(eduRes),
        safeJson(medRes),
        safeJson(kbRes),
        safeJson(flagRes),
        safeJson(actRes),
        safeJson(revRes),
        safeJson(caRes),
        safeJson(chatRes),
        safeJson(homeRes),
        safeJson(monRes),
        safeJson(sysRes),
        safeJson(settingsRes),
      ]);

      setOverview(ovData);
      setAnalytics(anData.analytics || null);
      const respList: Respondent[] = respData.respondents || [];
      setRespondents(respList);
      setModules(eduData.modules || []);
      setMedications(medData.medications || []);
      setKbEntries(kbData.entries || []);
      const flagList: FlaggedConversation[] = flagData.flagged || [];
      setFlagged(flagList);
      setActivities(actData.logs || []);
      setRevisions(revData.revisions || []);
      setConsentAudits(caData.logs || []);
      setChatLogs(chatData.messages || []);
      setHomeArticles(homeData.articles || []);
      setDailyTips(homeData.dailyTips || []);
      setMonitoring(monRes.ok ? monData : null);
      setSystemStatus(sysRes.ok ? sysData : null);
      if (settingsRes.ok && settingsData.researchSettings) {
        setResearchSettings(settingsData.researchSettings);
        setResearchForm({
          studyTitle: settingsData.researchSettings.studyTitle || '',
          researcherName: settingsData.researchSettings.researcherName || '',
          institutionName: settingsData.researchSettings.institutionName || '',
          ethicsApprovalNumber: settingsData.researchSettings.ethicsApprovalNumber || '',
          contactWhatsapp: settingsData.researchSettings.contactWhatsapp || '',
        });
      }

      const nextScores: Record<string, { pre: string; post: string; notes: string }> = {};
      for (const r of respList) {
        nextScores[r.id] = {
          pre: r.pretestScore !== null ? String(r.pretestScore) : '',
          post: r.posttestScore !== null ? String(r.posttestScore) : '',
          notes: r.scoreNotes || '',
        };
      }
      setScoreEdits(nextScores);

      const nextNotes: Record<string, string> = {};
      for (const f of flagList) {
        nextNotes[f.id] = f.reviewerNotes || '';
      }
      setFlagNotes(nextNotes);
    } catch {
      setError('Gagal memuat data dashboard admin.');
    } finally {
      setLoading(false);
    }
  }, [fetchOpts, onLogout]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await fetch('/api/admin/export/excel', fetchOpts);
      if (!res.ok) throw new Error('Gagal mengunduh Excel');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'TENSI_CARE_Laporan_Penelitian.xlsx';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showNotice('Laporan Excel penelitian berhasil diunduh.');
    } catch {
      setError('Gagal mengekspor data ke Excel.');
    } finally {
      setExporting(false);
    }
  };

  // Respondent actions
  const handleCreateRespondent = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/admin/respondents', {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({
        ...(generateAnonCode ? { generateAnonymousCode: true } : { code: newRespCode }),
        label: newRespLabel,
        ageGroup: newRespAge,
        gender: newRespGender,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Gagal menambah responden.');
      return;
    }
    setNewRespCode('');
    setNewRespLabel('');
    showNotice(`Responden ${data.respondent.code} berhasil ditambahkan.`);
    loadAll();
  };

  const handleSaveResearchSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingResearchSettings(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/research-settings', {
        method: 'PATCH',
        credentials: 'include',
        headers: authHeaders,
        body: JSON.stringify(researchForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal menyimpan identitas penelitian.');
        return;
      }
      setResearchSettings(data.researchSettings);
      showNotice('Identitas penelitian & kontak WhatsApp pendamping diperbarui.');
    } catch {
      setError('Gagal terhubung ke server saat menyimpan pengaturan penelitian.');
    } finally {
      setSavingResearchSettings(false);
    }
  };

  const handleCreateBatchRespondents = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingBatch(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/respondents/batch', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
        body: JSON.stringify({
          count: Number(batchCount),
          prefix: batchPrefix.trim().toUpperCase() || 'HTN',
          mode: batchMode,
          startNumber: Number(batchStartNumber) || 1,
          labelPrefix: batchLabelPrefix.trim() || 'Peserta Uji Coba',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal membuat kode batch responden.');
        return;
      }
      showNotice(`${data.createdCount} kode responden baru berhasil dibuat dan siap dicetak.`);
      loadAll();
    } catch {
      setError('Gagal menghubungi server saat membuat kode batch.');
    } finally {
      setCreatingBatch(false);
    }
  };

  const handleCopyInvite = async (code: string) => {
    const loginLink = `${window.location.origin}/#/masuk?code=${encodeURIComponent(code)}`;
    const inst = researchSettings?.institutionName || 'Tim Peneliti TensiCare';
    const message = `Halo Bapak/Ibu, berikut tautan masuk aplikasi edukasi hipertensi TensiCare (${inst}):\n\nKode Peserta: ${code}\nKlik langsung (tanpa password):\n${loginLink}`;
    try {
      await navigator.clipboard.writeText(message);
      showNotice(`Undangan WhatsApp & tautan untuk ${code} disalin ke clipboard.`);
    } catch {
      showNotice(`Tautan login ${code}: ${loginLink}`);
    }
  };

  const openEditRespondent = (r: Respondent) => {
    setEditingRespondent(r);
    setEditRespForm({
      label: r.label,
      ageGroup: r.ageGroup,
      gender: r.gender,
      status: r.status,
    });
  };

  const handleSaveRespondentEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRespondent) return;
    const res = await fetch(`/api/admin/respondents/${editingRespondent.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify(editRespForm),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Gagal memperbarui responden.');
      return;
    }
    setEditingRespondent(null);
    showNotice(`Data responden ${data.respondent.code} diperbarui.`);
    loadAll();
  };

  const handleToggleRespondentStatus = async (r: Respondent) => {
    const nextStatus = r.status === 'active' ? 'inactive' : 'active';
    const res = await fetch(`/api/admin/respondents/${r.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      showNotice(`Status ${r.code} diubah menjadi ${nextStatus === 'active' ? 'Aktif' : 'Nonaktif'}.`);
      loadAll();
    }
  };

  // Education actions
  const handleCreateEducation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/admin/education', {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({
        title: newEduTitle,
        subtitle: newEduSubtitle,
        summary: newEduSummary,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Gagal menambah materi.');
      return;
    }
    setNewEduTitle('');
    setNewEduSubtitle('');
    setNewEduSummary('');
    showNotice('Draf materi ditambahkan. Validasi klinis diperlukan sebelum publikasi.');
    loadAll();
  };

  const openEditEducation = (mod: EducationModule) => {
    setEditingEdu(mod);
    setEditEduForm({
      title: mod.title,
      subtitle: mod.subtitle,
      summary: mod.summary,
      contentText: mod.content.join('\n\n'),
      takeawaysText: mod.keyTakeaways.join('\n'),
    });
  };

  const handleSaveEducationEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEdu) return;
    const contentArr = editEduForm.contentText
      .split(/\n{2,}/)
      .map((s) => s.trim())
      .filter(Boolean);
    const takeawaysArr = editEduForm.takeawaysText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch(`/api/admin/education/${editingEdu.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({
        title: editEduForm.title,
        subtitle: editEduForm.subtitle,
        summary: editEduForm.summary,
        content: contentArr,
        keyTakeaways: takeawaysArr,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Gagal memperbarui materi.');
      return;
    }
    setEditingEdu(null);
    showNotice('Materi diperbarui & dikembalikan ke status menunggu validasi klinis ulang.');
    loadAll();
  };

  const handleToggleEduValidation = async (mod: EducationModule) => {
    const res = await fetch(`/api/admin/education/${mod.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({
        validated: !mod.validated,
        validatedBy: 'Tim Validasi Klinis TensiCare',
      }),
    });
    if (res.ok) {
      showNotice(
        !mod.validated
          ? `Materi "${mod.title}" telah divalidasi & dipublikasikan.`
          : `Materi "${mod.title}" dikembalikan ke draf.`
      );
      loadAll();
    }
  };

  const parseStrengths = (text: string) =>
    text
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);

  // Medication actions
  const handleCreateMedication = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/admin/medications', {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({
        name: newMedName,
        category: newMedCategory,
        commonStrengths: parseStrengths(newMedStrengths),
        shortSummary: newMedSummary,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Gagal menambah monografi.');
      return;
    }
    setNewMedName('');
    setNewMedStrengths('');
    setNewMedSummary('');
    showNotice('Draf monografi ditambahkan. Lakukan validasi sebelum tampil ke pasien.');
    loadAll();
  };

  const openEditMedication = (med: MedicationMonograph) => {
    setEditingMed(med);
    setEditMedForm({
      name: med.name,
      genericName: med.genericName,
      category: med.category,
      capsuleVariant: med.capsuleVariant || 'blue-white',
      commonStrengthsText: (med.commonStrengths || []).join(', '),
      shortSummary: med.shortSummary,
      indication: med.indication || '',
      mechanism: med.mechanism,
      generalUsage: med.generalUsage,
      sideEffectsText: med.commonSideEffects.join('\n'),
      contraindicationsText: (med.contraindications || []).join('\n'),
      precautionsText: (med.specialPrecautions || []).join('\n'),
      interactionsText: (med.drugInteractions || []).join('\n'),
      pregnancyWarning: med.pregnancyWarning || '',
      seekDoctorText: med.seekDoctorWhen.join('\n'),
    });
  };

  const splitLines = (text: string) =>
    text
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSaveMedicationEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMed) return;
    const res = await fetch(`/api/admin/medications/${editingMed.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({
        name: editMedForm.name,
        genericName: editMedForm.genericName,
        category: editMedForm.category,
        capsuleVariant: editMedForm.capsuleVariant,
        commonStrengths: parseStrengths(editMedForm.commonStrengthsText),
        shortSummary: editMedForm.shortSummary,
        indication: editMedForm.indication,
        mechanism: editMedForm.mechanism,
        generalUsage: editMedForm.generalUsage,
        commonSideEffects: splitLines(editMedForm.sideEffectsText),
        contraindications: splitLines(editMedForm.contraindicationsText),
        specialPrecautions: splitLines(editMedForm.precautionsText),
        drugInteractions: splitLines(editMedForm.interactionsText),
        pregnancyWarning: editMedForm.pregnancyWarning,
        seekDoctorWhen: splitLines(editMedForm.seekDoctorText),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Gagal memperbarui monografi obat.');
      return;
    }
    setEditingMed(null);
    showNotice('Monografi diperbarui & perlu validasi klinis ulang sebelum dipublikasikan.');
    loadAll();
  };

  const handleToggleMedValidation = async (med: MedicationMonograph) => {
    const res = await fetch(`/api/admin/medications/${med.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({
        validated: !med.validated,
        validatedBy: 'Apoteker Klinis TensiCare',
      }),
    });
    if (res.ok) {
      showNotice(
        !med.validated
          ? `Monografi ${med.name} divalidasi & dipublikasikan.`
          : `Monografi ${med.name} ditarik ke draf.`
      );
      loadAll();
    }
  };

  // Knowledge base actions
  const handleCreateKb = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/admin/knowledge-base', {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({
        title: newKbTitle,
        source: newKbSource,
        category: newKbCategory,
        content: newKbContent,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Gagal menambah referensi Knowledge Base.');
      return;
    }
    setNewKbTitle('');
    setNewKbSource('');
    setNewKbContent('');
    showNotice('Referensi Knowledge Base ditambahkan untuk Tanya AI.');
    loadAll();
  };

  const openEditKb = (entry: KnowledgeBaseEntry) => {
    setEditingKb(entry);
    setEditKbForm({
      title: entry.title,
      source: entry.source,
      category: entry.category,
      content: entry.content,
    });
  };

  const handleSaveKbEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingKb) return;
    const res = await fetch(`/api/admin/knowledge-base/${editingKb.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify(editKbForm),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Gagal memperbarui Knowledge Base.');
      return;
    }
    setEditingKb(null);
    showNotice('Referensi Knowledge Base diperbarui.');
    loadAll();
  };

  const handleToggleKbActive = async (entry: KnowledgeBaseEntry) => {
    const res = await fetch(`/api/admin/knowledge-base/${entry.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({ active: !entry.active }),
    });
    if (res.ok) {
      showNotice(`Referensi "${entry.title}" diperbarui.`);
      loadAll();
    }
  };

  // Execute confirmed destructive / reset action
  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    setError(null);

    if (confirmAction.kind === 'delete-respondent') {
      const res = await fetch(`/api/admin/respondents/${confirmAction.item.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders,
      });
      if (res.ok) showNotice(`Responden ${confirmAction.item.code} dihapus.`);
    } else if (confirmAction.kind === 'reset-consent') {
      const res = await fetch(`/api/admin/respondents/${confirmAction.item.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: authHeaders,
        body: JSON.stringify({
          resetConsent: true,
          resetReason: resetReason.trim() || 'Reset persetujuan oleh peneliti/admin',
        }),
      });
      if (res.ok) {
        showNotice(`Persetujuan ${confirmAction.item.code} direset & sesi sebelumnya dicabut.`);
      }
    } else if (confirmAction.kind === 'cleanup-samples') {
      const res = await fetch('/api/admin/respondents/cleanup-samples', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showNotice(`${data.removedCount || 0} responden contoh bawaan (R-001..R-006) dibersihkan.`);
      }
    } else if (confirmAction.kind === 'delete-all-respondents') {
      const res = await fetch('/api/admin/respondents/delete-all', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showNotice(`Berhasil menghapus seluruh ${data.removedCount || 0} responden.`);
      }
    } else if (confirmAction.kind === 'delete-education') {
      const res = await fetch(`/api/admin/education/${confirmAction.item.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders,
      });
      if (res.ok) showNotice(`Modul "${confirmAction.item.title}" dihapus.`);
    } else if (confirmAction.kind === 'delete-medication') {
      const res = await fetch(`/api/admin/medications/${confirmAction.item.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders,
      });
      if (res.ok) showNotice(`Monografi ${confirmAction.item.name} dihapus.`);
    } else if (confirmAction.kind === 'delete-kb') {
      const res = await fetch(`/api/admin/knowledge-base/${confirmAction.item.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders,
      });
      if (res.ok) showNotice(`Referensi "${confirmAction.item.title}" dihapus.`);
    }

    setConfirmAction(null);
    setResetReason('');
    loadAll();
  };

  const handleReviewFlagged = async (item: FlaggedConversation) => {
    const res = await fetch(`/api/admin/flagged/${item.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({
        status: item.status === 'pending' ? 'reviewed' : 'pending',
        reviewerNotes: flagNotes[item.id] || '',
      }),
    });
    if (res.ok) {
      showNotice('Status tinjauan percakapan diperbarui.');
      loadAll();
    }
  };

  const handleSaveScore = async (r: Respondent) => {
    const edit = scoreEdits[r.id];
    if (!edit) return;
    const pre = edit.pre.trim() === '' ? null : Number(edit.pre);
    const post = edit.post.trim() === '' ? null : Number(edit.post);

    if (
      (pre !== null && (Number.isNaN(pre) || pre < 0 || pre > 100)) ||
      (post !== null && (Number.isNaN(post) || post < 0 || post > 100))
    ) {
      setError('Skor pretest dan posttest harus berupa angka antara 0 sampai 100.');
      return;
    }

    const res = await fetch(`/api/admin/respondents/${r.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: authHeaders,
      body: JSON.stringify({
        pretestScore: pre,
        posttestScore: post,
        scoreNotes: edit.notes,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Gagal menyimpan skor.');
      return;
    }
    showNotice(`Skor eksternal untuk ${r.code} tersimpan.`);
    loadAll();
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'analytics', label: 'Analitik Penelitian', icon: <BarChart3 className="w-4 h-4" /> },
    {
      id: 'monitoring',
      label: 'Pantau Tensi & Obat',
      icon: <HeartPulse className="w-4 h-4" />,
      count: monitoring?.summary.activeAlertCount,
    },
    { id: 'respondents', label: 'Responden', icon: <Users className="w-4 h-4" /> },
    {
      id: 'education',
      label: 'Konten Edukasi',
      icon: <BookOpen className="w-4 h-4" />,
      count: modules.filter((m) => !m.validated).length,
    },
    {
      id: 'medications',
      label: 'Monografi Obat',
      icon: <Pill className="w-4 h-4" />,
      count: medications.filter((m) => !m.validated).length,
    },
    { id: 'home-content', label: 'Artikel & Tips Beranda', icon: <Newspaper className="w-4 h-4" /> },
    { id: 'kb', label: 'KB & Buku Acuan', icon: <Database className="w-4 h-4" /> },
    {
      id: 'flagged',
      label: 'Percakapan Ditandai',
      icon: <Flag className="w-4 h-4" />,
      count: overview?.pendingFlaggedCount,
    },
    { id: 'activity', label: 'Aktivitas', icon: <Activity className="w-4 h-4" /> },
    { id: 'audit', label: 'Audit & Riwayat', icon: <History className="w-4 h-4" /> },
    { id: 'scores', label: 'Skor & Ekspor', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'guide', label: 'Panduan Admin', icon: <HelpCircle className="w-4 h-4" /> },
  ];

  const filteredRespondents = useMemo(() => {
    const q = respSearch.trim().toLowerCase();
    if (!q) return respondents;
    return respondents.filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.label.toLowerCase().includes(q) ||
        r.ageGroup.toLowerCase().includes(q)
    );
  }, [respondents, respSearch]);

  const filteredModules = useMemo(() => {
    if (eduFilter === 'pending') return modules.filter((m) => !m.validated);
    if (eduFilter === 'validated') return modules.filter((m) => m.validated);
    return modules;
  }, [modules, eduFilter]);

  const filteredMedications = useMemo(() => {
    const q = medSearch.trim().toLowerCase();
    return medications.filter((m) => {
      if (medFilter === 'pending' && m.validated) return false;
      if (medFilter === 'validated' && !m.validated) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.genericName.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [medications, medFilter, medSearch]);

  const filteredFlagged = useMemo(() => {
    return flagged.filter((f) => {
      if (flagFilter === 'pending') return f.status === 'pending';
      if (flagFilter === 'reviewed') return f.status === 'reviewed';
      if (flagFilter === 'darurat') return f.severity === 'darurat';
      return true;
    });
  }, [flagged, flagFilter]);

  const filteredActivities = useMemo(() => {
    const q = actSearch.trim().toLowerCase();
    return activities.filter((log) => {
      if (actActionFilter !== 'all' && log.action !== actActionFilter) return false;
      if (!q) return true;
      return (
        log.respondentCode.toLowerCase().includes(q) ||
        log.detail.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q)
      );
    });
  }, [activities, actSearch, actActionFilter]);

  // SVG Line Chart calculation for Overview
  const chartSeries = overview?.dailyActivity || [];
  const chartMax = Math.max(5, ...chartSeries.map((d) => d.count));
  const chartW = 540;
  const chartH = 195;
  const padX = 36;
  const padY = 26;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padY * 2;

  const chartPoints = chartSeries.map((d, i) => {
    const x =
      chartSeries.length > 1
        ? padX + (i / (chartSeries.length - 1)) * plotW
        : padX + plotW / 2;
    const y = padY + plotH - (d.count / chartMax) * plotH;
    return { ...d, x, y };
  });

  const linePath =
    chartPoints.length > 0
      ? chartPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
      : '';
  const areaPath =
    chartPoints.length > 0
      ? `${linePath} L ${chartPoints[chartPoints.length - 1].x} ${padY + plotH} L ${chartPoints[0].x} ${padY + plotH} Z`
      : '';

  const hasSampleRespondents = useMemo(
    () =>
      respondents.some((r) =>
        ['resp-1', 'resp-2', 'resp-3', 'resp-4', 'resp-5', 'resp-6'].includes(r.id)
      ),
    [respondents]
  );

  return (
    <>
      <div
        className={`${qrPrintOpen ? 'tc-no-print ' : ''}${
          embedded
            ? 'w-full text-[#2F3A55] dark:text-[#EBF0F7]'
            : 'min-h-screen flex bg-[#F5F6F3] dark:bg-[#0E1420] text-[#2F3A55] dark:text-[#EBF0F7] transition-colors'
        }`}
      >
      {!embedded && (
        <>
          {/* Dark Blueberry Skin Sidebar */}
          <aside className="hidden lg:flex w-[264px] shrink-0 bg-[#2F3A55] dark:bg-[#121927] dark:border-r dark:border-[#8DA5D1]/15 text-[#F5F6F3] flex-col justify-between p-5">
            <div className="space-y-7">
              <div className="px-2 pt-1">
                <BrandMark variant="light" size="md" />
                <p className="text-xs text-[#E7E2DE]/75 mt-1 pl-11">Admin Penelitian</p>
              </div>

              <nav aria-label="Menu Admin" className="space-y-1">
                {navItems.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#5C6B8A] text-white font-semibold'
                          : 'text-[#E7E2DE]/85 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-3">
                        {item.icon}
                        <span>{item.label}</span>
                      </span>
                      {typeof item.count === 'number' && item.count > 0 && (
                        <span className="text-xs font-mono tabular-nums text-[#E7E2DE]">
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-[#E7E2DE]/85 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </aside>

          {/* Mobile/Tablet Sidebar Drawer */}
          {mobileNavOpen && (
            <div className="lg:hidden fixed inset-0 z-50 flex">
              <div
                className="fixed inset-0 bg-[#2F3A55]/45 dark:bg-black/70"
                onClick={() => setMobileNavOpen(false)}
              />
              <aside className="relative w-72 max-w-[85vw] bg-[#2F3A55] dark:bg-[#121927] text-[#F5F6F3] flex flex-col justify-between p-5 z-10 overflow-y-auto">
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <BrandMark variant="light" size="sm" />
                    <button
                      type="button"
                      onClick={() => setMobileNavOpen(false)}
                      className="w-11 h-11 rounded-lg text-[#E7E2DE] hover:bg-white/10 flex items-center justify-center cursor-pointer"
                      aria-label="Tutup menu admin"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <nav className="space-y-1">
                    {navItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          setMobileNavOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-medium cursor-pointer ${
                          activeTab === item.id
                            ? 'bg-[#5C6B8A] text-white'
                            : 'text-[#E7E2DE]/85 hover:bg-white/10'
                        }`}
                      >
                        <span className="inline-flex items-center gap-3">
                          {item.icon}
                          <span>{item.label}</span>
                        </span>
                        {typeof item.count === 'number' && item.count > 0 && (
                          <span className="text-xs font-mono tabular-nums">{item.count}</span>
                        )}
                      </button>
                    ))}
                  </nav>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm text-[#E7E2DE] hover:bg-white/10 cursor-pointer mt-4"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </aside>
            </div>
          )}
        </>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {embedded ? (
          <div className="mb-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
                Kelola QR responden, analitik penelitian, pantau tensi, basis pengetahuan AI, dan audit dalam satu dasbor terpadu.
              </p>
              <button
                type="button"
                onClick={handleExportExcel}
                disabled={exporting}
                className="inline-flex items-center justify-center gap-2 px-4 min-h-[42px] rounded-xl bg-[#2F3A55] hover:bg-[#3B4C6D] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BBE0] text-[#F5F6F3] dark:text-[#0E1420] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                <span>{exporting ? 'Menyiapkan...' : 'Ekspor Excel (.xlsx)'}</span>
              </button>
            </div>

            <div
              role="tablist"
              aria-label="Navigasi Alat Penelitian"
              className="flex items-center gap-1.5 overflow-x-auto pb-1.5"
            >
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-xl text-xs sm:text-[0.8125rem] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                      isActive
                        ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] border-transparent shadow-xs'
                        : 'bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#DCE6F7] border-[#2F3A55]/12 dark:border-[#8DA5D1]/20 hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                    {typeof item.count === 'number' && item.count > 0 && (
                      <span
                        className={`text-[0.6875rem] font-mono tabular-nums px-1.5 py-0.5 rounded-md ${
                          isActive
                            ? 'bg-white/20 dark:bg-black/15'
                            : 'bg-[#E7E2DE] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#DCE6F7]'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <header className="bg-white dark:bg-[#161E2E] border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden w-11 h-11 rounded-xl text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] flex items-center justify-center cursor-pointer"
                aria-label="Buka menu admin"
              >
                <Menu className="w-6 h-6" />
              </button>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7]">Dashboard Admin</h1>
                <p className="text-xs sm:text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
                  Ringkasan aktivitas penelitian &amp; manajemen konten klinis
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab('guide')}
                className={`inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === 'guide'
                    ? 'bg-[#2F3A55] dark:bg-[#5C6B8A] text-white border-transparent'
                    : 'border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D]'
                }`}
                title="Buka Panduan Penggunaan Dasbor Admin"
              >
                <HelpCircle className="w-4 h-4" />
                <span className="hidden sm:inline">Panduan</span>
              </button>
              {onChangeTheme && (
                <button
                  type="button"
                  onClick={() => onChangeTheme(theme === 'dark' ? 'light' : 'dark')}
                  aria-label={theme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
                  className="w-11 h-11 rounded-xl border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={handleExportExcel}
                disabled={exporting}
                className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-[#F5F6F3] dark:text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">
                  {exporting ? 'Menyiapkan...' : 'Ekspor Excel (.xlsx)'}
                </span>
                <span className="sm:hidden">Excel</span>
              </button>
            </div>
          </header>
        )}

        <div className={embedded ? 'space-y-6 w-full' : 'p-4 sm:p-8 space-y-6 max-w-[1280px] w-full mx-auto'}>
          {toast && (
            <div className="rounded-2xl bg-[#2F3A55] dark:bg-[#1E293D] border border-transparent dark:border-[#8DA5D1]/25 text-[#F5F6F3] dark:text-[#EBF0F7] px-4 py-3 text-sm font-medium flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#E7E2DE] dark:text-[#8DA5D1] shrink-0" />
              <span>{toast}</span>
            </div>
          )}

          {error && (
            <div className="rounded-2xl bg-[#E7E2DE] dark:bg-[#1E293D] border border-[#2F3A55]/25 dark:border-[#8DA5D1]/30 text-[#2F3A55] dark:text-[#EBF0F7] px-4 py-3 text-sm flex items-center justify-between gap-2.5">
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="w-8 h-8 rounded-lg hover:bg-white/60 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                aria-label="Tutup pesan kesalahan"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-28 bg-white dark:bg-[#161E2E] rounded-2xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18" />
              ))}
            </div>
          ) : (
            <>
              {/* TAB: OVERVIEW */}
              {activeTab === 'overview' && overview && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#E7E2DE]/70 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#8DA5D1] flex items-center justify-center shrink-0">
                        <Users className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7]">Total Peserta</p>
                        <p className="text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                          {overview.totalRespondents}
                        </p>
                      </div>
                    </div>

                    <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#E7E2DE]/70 dark:bg-[#1E293D] text-[#5C6B8A] dark:text-[#8DA5D1] flex items-center justify-center shrink-0">
                        <Calendar className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7]">Aktif Hari Ini (WIB)</p>
                        <p className="text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                          {overview.activeToday}
                        </p>
                      </div>
                    </div>

                    <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#E7E2DE]/70 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#8DA5D1] flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7]">Persetujuan</p>
                        <p className="text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                          {overview.consentRate}%
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveTab('monitoring')}
                      className="text-left bg-white dark:bg-[#161E2E] hover:bg-[#F5F6F3]/80 dark:hover:bg-[#1E293D] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 flex items-center gap-4 transition-colors cursor-pointer"
                    >
                      <div className="w-12 h-12 rounded-xl bg-[#E7E2DE]/70 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#8DA5D1] flex items-center justify-center shrink-0">
                        <HeartPulse className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7]">Peringatan Tensi</p>
                        <p className="text-2xl font-bold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                          {overview.activeBpAlertCount ?? monitoring?.summary.activeAlertCount ?? 0}
                        </p>
                      </div>
                    </button>
                  </div>

                  {/* Action Readiness Strip + Quick Guide Link */}
                  <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-4 sm:p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h2 className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                        Prioritas Tinjauan &amp; Panduan Tim Admin
                      </h2>
                      <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                        Pastikan konten baru sudah divalidasi apoteker/peneliti dan percakapan darurat telah ditindaklanjuti.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {overview.pendingValidationCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const hasPendingMed = medications.some((m) => !m.validated);
                            setActiveTab(hasPendingMed ? 'medications' : 'education');
                          }}
                          className="px-3.5 min-h-[40px] rounded-xl bg-[#E7E2DE]/80 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] text-xs font-semibold cursor-pointer tabular-nums"
                        >
                          {overview.pendingValidationCount} Draf Menunggu Validasi &rarr;
                        </button>
                      )}
                      {overview.pendingFlaggedCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('flagged')}
                          className="px-3.5 min-h-[40px] rounded-xl bg-[#E7E2DE]/80 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] text-xs font-semibold cursor-pointer tabular-nums"
                        >
                          {overview.pendingFlaggedCount} Percakapan Perlu Tinjauan &rarr;
                        </button>
                      )}
                      {analytics?.satisfactionSurvey && analytics.satisfactionSurvey.responseCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('analytics')}
                          className="px-3.5 min-h-[40px] rounded-xl bg-[#E7E2DE]/80 dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] text-xs font-semibold cursor-pointer tabular-nums"
                        >
                          Survei: {analytics.satisfactionSurvey.ratingStats.mean ?? '-'}/5 (
                          {analytics.satisfactionSurvey.responseCount}) &rarr;
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveTab('guide')}
                        className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl bg-[#2F3A55] dark:bg-[#5C6B8A] text-white text-xs font-semibold cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>Baca Panduan Dasbor</span>
                      </button>
                    </div>
                  </div>

                  <AdminSystemHealthPanel
                    systemStatus={systemStatus}
                    pendingValidationCount={overview.pendingValidationCount}
                    pendingBreakdown={overview.pendingBreakdown}
                    authHeaders={authHeaders}
                    fetchOpts={fetchOpts}
                    onRefresh={loadAll}
                    onNotice={showNotice}
                    onError={setError}
                  />

                  <AdminAiSafetyPanel
                    authHeaders={authHeaders}
                    onNotice={showNotice}
                    onError={setError}
                  />

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    <div className="lg:col-span-8 bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">Aktivitas Pengguna</h2>
                          <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                            Interaksi responden 7 hari terakhir (Asia/Jakarta)
                          </p>
                        </div>
                        <span className="text-xs font-medium text-[#5C6B8A] dark:text-[#8DA5D1] tabular-nums">
                          {hoveredDayIdx !== null && chartPoints[hoveredDayIdx]
                            ? `${chartPoints[hoveredDayIdx].date}: ${chartPoints[hoveredDayIdx].count} aktivitas`
                            : '7 Hari Terakhir'}
                        </span>
                      </div>

                      <div className="w-full overflow-x-auto">
                        <svg
                          viewBox={`0 0 ${chartW} ${chartH}`}
                          className="w-full h-48 min-w-[340px]"
                          role="img"
                          aria-label="Grafik aktivitas pengguna 7 hari terakhir"
                        >
                          <defs>
                            <linearGradient id="tcArea" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#8DA5D1" stopOpacity="0.26" />
                              <stop offset="100%" stopColor="#8DA5D1" stopOpacity="0.02" />
                            </linearGradient>
                          </defs>

                          {[0, 0.5, 1].map((ratio, idx) => {
                            const y = padY + plotH - ratio * plotH;
                            const val = Math.round(ratio * chartMax);
                            return (
                              <g key={idx}>
                                <line
                                  x1={padX}
                                  y1={y}
                                  x2={chartW - padX}
                                  y2={y}
                                  className="stroke-[#2F3A55] dark:stroke-[#8DA5D1]"
                                  strokeOpacity="0.12"
                                  strokeDasharray="4 4"
                                />
                                <text
                                  x={padX - 8}
                                  y={y + 4}
                                  textAnchor="end"
                                  fontSize="11"
                                  className="fill-[#6E6F73] dark:fill-[#A6B2C7]"
                                >
                                  {val}
                                </text>
                              </g>
                            );
                          })}

                          {areaPath && <path d={areaPath} fill="url(#tcArea)" />}
                          {linePath && (
                            <path
                              d={linePath}
                              fill="none"
                              className="stroke-[#5C6B8A] dark:stroke-[#8DA5D1]"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          )}

                          {chartPoints.map((p, i) => (
                            <g
                              key={i}
                              onMouseEnter={() => setHoveredDayIdx(i)}
                              onMouseLeave={() => setHoveredDayIdx(null)}
                              className="cursor-pointer"
                            >
                              <circle
                                cx={p.x}
                                cy={p.y}
                                r={hoveredDayIdx === i ? '6.5' : '4.5'}
                                className="fill-[#2F3A55] dark:fill-[#EBF0F7]"
                              />
                              <text
                                x={p.x}
                                y={p.y - 10}
                                textAnchor="middle"
                                fontSize="10"
                                fontWeight="600"
                                className="fill-[#2F3A55] dark:fill-[#EBF0F7]"
                              >
                                {p.count}
                              </text>
                              <text
                                x={p.x}
                                y={chartH - 4}
                                textAnchor="middle"
                                fontSize="11"
                                className="fill-[#6E6F73] dark:fill-[#A6B2C7]"
                              >
                                {p.day}
                              </text>
                            </g>
                          ))}
                        </svg>
                      </div>
                    </div>

                    <div className="lg:col-span-4 bg-[#E7E2DE]/65 dark:bg-[#1E293D] rounded-2xl p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 flex flex-col justify-between gap-4">
                      <div className="space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-white dark:bg-[#161E2E] text-[#2F3A55] dark:text-[#8DA5D1] flex items-center justify-center">
                          <FileSpreadsheet className="w-6 h-6" />
                        </div>
                        <h2 className="text-xl font-bold text-[#2F3A55] dark:text-[#EBF0F7]">Laporan Penelitian</h2>
                        <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7] leading-relaxed">
                          Unduh rekapitulasi responden, statistik deskriptif, skor pretest/posttest
                          eksternal, dan jejak audit dalam format Excel.
                        </p>
                      </div>

                      <div className="space-y-2 text-xs text-[#2F3A55] dark:text-[#EBF0F7] pt-2 border-t border-[#2F3A55]/10 dark:border-[#8DA5D1]/15">
                        <div className="flex justify-between tabular-nums">
                          <span>Menunggu Validasi Konten:</span>
                          <span className="font-semibold">{overview.pendingValidationCount}</span>
                        </div>
                        <div className="flex justify-between tabular-nums">
                          <span>Percakapan Perlu Tinjauan:</span>
                          <span className="font-semibold">{overview.pendingFlaggedCount}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleExportExcel}
                        disabled={exporting}
                        className="w-full min-h-[46px] rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-[#F5F6F3] dark:text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <span>Laporan Penelitian</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-[#161E2E] rounded-2xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 overflow-hidden">
                    <div className="px-5 py-4 border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 flex items-center justify-between">
                      <h2 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">Aktivitas Terbaru</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('activity')}
                        className="text-sm font-medium text-[#5C6B8A] dark:text-[#8DA5D1] hover:text-[#2F3A55] dark:hover:text-[#EBF0F7] min-h-[40px] cursor-pointer"
                      >
                        Lihat Semua
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#F5F6F3] dark:bg-[#1E293D] text-[#6E6F73] dark:text-[#A6B2C7]">
                          <tr>
                            <th className="px-5 py-3 font-semibold">Responden</th>
                            <th className="px-5 py-3 font-semibold">Aktivitas</th>
                            <th className="px-5 py-3 font-semibold">Waktu (WIB)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#2F3A55]/10 dark:divide-[#8DA5D1]/15">
                          {overview.recentActivities.slice(0, 6).map((act) => (
                            <tr key={act.id} className="hover:bg-[#F5F6F3]/60 dark:hover:bg-[#1E293D]/60">
                              <td className="px-5 py-3 font-mono font-semibold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                                {act.respondentCode}
                              </td>
                              <td className="px-5 py-3 text-[#2F3A55] dark:text-[#EBF0F7]">{act.detail}</td>
                              <td className="px-5 py-3 text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums whitespace-nowrap">
                                {new Date(act.timestamp).toLocaleString('id-ID', {
                                  timeZone: 'Asia/Jakarta',
                                  dateStyle: 'short',
                                  timeStyle: 'short',
                                })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: ANALYTICS */}
              {activeTab === 'analytics' && (
                <AdminAnalyticsTab
                  analytics={analytics}
                  exporting={exporting}
                  onExportExcel={handleExportExcel}
                />
              )}

              {/* TAB: PATIENT CLINICAL MONITORING (BP & MED ALARMS) */}
              {activeTab === 'monitoring' && <AdminMonitoringTab monitoring={monitoring} />}

              {/* TAB: RESPONDENTS */}
              {activeTab === 'respondents' && (
                <div className="space-y-6">
                  {/* Research Identity & Companion Contact Settings */}
                  <form
                    onSubmit={handleSaveResearchSettings}
                    className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <Building2 className="w-5 h-5 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-0.5" />
                        <div>
                          <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                            Identitas &amp; Kontak Penelitian
                          </h2>
                          <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] mt-0.5">
                            Ditampilkan otomatis pada halaman Masuk Peserta, Lembar Persetujuan, dan Kartu QR A4.
                          </p>
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={savingResearchSettings}
                        className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BAE0] disabled:opacity-60 text-white dark:text-[#0E1420] text-xs sm:text-sm font-bold cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>{savingResearchSettings ? 'Menyimpan...' : 'Simpan Identitas'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-start">
                      <div className="lg:col-span-2">
                        <AdminField id="res-study-title" label="Judul Penelitian" required>
                          <input
                            id="res-study-title"
                            type="text"
                            value={researchForm.studyTitle}
                            onChange={(e) =>
                              setResearchForm((f) => ({ ...f, studyTitle: e.target.value }))
                            }
                            required
                            className="w-full min-h-[42px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                          />
                        </AdminField>
                      </div>
                      <AdminField id="res-researcher-name" label="Nama Peneliti" required>
                        <input
                          id="res-researcher-name"
                          type="text"
                          value={researchForm.researcherName}
                          onChange={(e) =>
                            setResearchForm((f) => ({ ...f, researcherName: e.target.value }))
                          }
                          required
                          className="w-full min-h-[42px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                        />
                      </AdminField>
                      <AdminField id="res-institution" label="Institusi / Puskesmas" required>
                        <input
                          id="res-institution"
                          type="text"
                          value={researchForm.institutionName}
                          onChange={(e) =>
                            setResearchForm((f) => ({ ...f, institutionName: e.target.value }))
                          }
                          required
                          className="w-full min-h-[42px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                        />
                      </AdminField>
                      <AdminField
                        id="res-whatsapp"
                        label="No. WhatsApp Pendamping"
                        optional
                        hint="Contoh: 081234567890"
                      >
                        <input
                          id="res-whatsapp"
                          type="tel"
                          value={researchForm.contactWhatsapp}
                          onChange={(e) =>
                            setResearchForm((f) => ({ ...f, contactWhatsapp: e.target.value }))
                          }
                          placeholder="0812xxxxxxxx"
                          className="w-full min-h-[42px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums"
                        />
                      </AdminField>
                    </div>

                    <AdminField
                      id="res-ethics"
                      label="Nomor Surat Lolos Kaji Etik (KEPK)"
                      optional
                    >
                      <input
                        id="res-ethics"
                        type="text"
                        value={researchForm.ethicsApprovalNumber}
                        onChange={(e) =>
                          setResearchForm((f) => ({ ...f, ethicsApprovalNumber: e.target.value }))
                        }
                        placeholder="Cth: No. 124/KEPK/FKIK/2026"
                        className="w-full min-h-[42px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                      />
                    </AdminField>
                  </form>

                  {/* Batch Generator for 30-100 Trial Respondents */}
                  <form
                    onSubmit={handleCreateBatchRespondents}
                    className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <Layers className="w-5 h-5 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-0.5" />
                        <div>
                          <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                            Generator Batch Uji Coba (30–100 Peserta Sekaligus)
                          </h2>
                          <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] mt-0.5">
                            Buat puluhan kode peserta sekaligus (misalnya HTN-001 s.d. HTN-100) untuk langsung dicetak sebagai kartu QR A4.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {[30, 50, 100].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setBatchCount(preset)}
                            className={`px-3 min-h-[36px] rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                              batchCount === preset
                                ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420]'
                                : 'bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]'
                            }`}
                          >
                            {preset} Peserta
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-start">
                      <AdminField id="batch-count" label="Jumlah Kode" required>
                        <input
                          id="batch-count"
                          type="number"
                          min={1}
                          max={150}
                          value={batchCount}
                          onChange={(e) => setBatchCount(Math.min(150, Math.max(1, Number(e.target.value) || 1)))}
                          required
                          className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm font-semibold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums"
                        />
                      </AdminField>

                      <AdminField id="batch-prefix" label="Awalan (2–6 Huruf)" required>
                        <input
                          id="batch-prefix"
                          type="text"
                          maxLength={6}
                          value={batchPrefix}
                          onChange={(e) => setBatchPrefix(e.target.value.replace(/[^A-Za-z]/g, '').toUpperCase())}
                          placeholder="HTN"
                          required
                          className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm font-mono font-bold text-[#2F3A55] dark:text-[#EBF0F7]"
                        />
                      </AdminField>

                      <AdminField id="batch-mode" label="Format Kode" required>
                        <select
                          id="batch-mode"
                          value={batchMode}
                          onChange={(e) => setBatchMode(e.target.value as 'sequential' | 'random')}
                          className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                        >
                          <option value="sequential">Urut ({batchPrefix || 'HTN'}-001...)</option>
                          <option value="random">Acak Aman ({batchPrefix || 'HTN'}-4K8M)</option>
                        </select>
                      </AdminField>

                      <AdminField id="batch-start" label="Nomor Mulai">
                        <input
                          id="batch-start"
                          type="number"
                          min={1}
                          max={9000}
                          disabled={batchMode === 'random'}
                          value={batchStartNumber}
                          onChange={(e) => setBatchStartNumber(Math.max(1, Number(e.target.value) || 1))}
                          className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] disabled:opacity-50 tabular-nums"
                        />
                      </AdminField>

                      <AdminField id="batch-label" label="Label Kelompok">
                        <input
                          id="batch-label"
                          type="text"
                          value={batchLabelPrefix}
                          onChange={(e) => setBatchLabelPrefix(e.target.value)}
                          placeholder="Peserta Uji Coba"
                          className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                        />
                      </AdminField>

                      <div className="sm:pt-6">
                        <button
                          type="submit"
                          disabled={creatingBatch}
                          className="w-full min-h-[44px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BAE0] disabled:opacity-60 text-white dark:text-[#0E1420] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>{creatingBatch ? 'Membuat...' : `Buat ${batchCount} Kode`}</span>
                        </button>
                      </div>
                    </div>
                  </form>

                  <form
                    onSubmit={handleCreateRespondent}
                    className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                          Tambah Kode Responden Satuan
                        </h2>
                        <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] mt-0.5">
                          Buat satu kode akses masuk pasien secara manual atau acak tanpa mencantumkan nama lengkap atau NIK.
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-[#2F3A55] dark:text-[#EBF0F7] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={generateAnonCode}
                          onChange={(e) => setGenerateAnonCode(e.target.checked)}
                          className="w-4 h-4 accent-[#2F3A55] dark:accent-[#8DA5D1]"
                        />
                        <span className="inline-flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 text-[#5C6B8A] dark:text-[#8DA5D1]" />
                          Buat kode anonim acak otomatis (TC-XXXXXX)
                        </span>
                      </label>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-start">
                      <AdminField
                        id="resp-create-code"
                        label="Kode Akses Responden"
                        required={!generateAnonCode}
                        hint={
                          generateAnonCode
                            ? 'Otomatis dibuat acak oleh sistem saat disimpan.'
                            : 'Format wajib: HTN-001, R-007, atau TC-84K2M.'
                        }
                      >
                        <input
                          id="resp-create-code"
                          type="text"
                          value={generateAnonCode ? 'Otomatis (TC-XXXXXX)' : newRespCode}
                          disabled={generateAnonCode}
                          onChange={(e) => setNewRespCode(e.target.value.toUpperCase())}
                          placeholder="Cth: HTN-001"
                          required={!generateAnonCode}
                          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm font-mono text-[#2F3A55] dark:text-[#EBF0F7] disabled:opacity-60"
                        />
                      </AdminField>

                      <AdminField
                        id="resp-create-label"
                        label="Label / Keterangan Cohort"
                        optional
                        hint="Isi kelompok/inisial (cth: Puskesmas A - Intervensi), bukan nama KTP."
                      >
                        <input
                          id="resp-create-label"
                          type="text"
                          value={newRespLabel}
                          onChange={(e) => setNewRespLabel(e.target.value)}
                          placeholder="Cth: Puskesmas A - Kelompok 1"
                          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
                        />
                      </AdminField>

                      <AdminField
                        id="resp-create-age"
                        label="Kelompok Usia"
                        required
                        hint="Digunakan untuk tabulasi demografi penelitian."
                      >
                        <select
                          id="resp-create-age"
                          value={newRespAge}
                          onChange={(e) =>
                            setNewRespAge(e.target.value as 'Dewasa Muda' | 'Paruh Baya' | 'Lansia')
                          }
                          className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                        >
                          <option value="Dewasa Muda">Dewasa Muda</option>
                          <option value="Paruh Baya">Paruh Baya</option>
                          <option value="Lansia">Lansia</option>
                        </select>
                      </AdminField>

                      <AdminField
                        id="resp-create-gender"
                        label="Jenis Kelamin"
                        required
                        hint="Untuk distribusi karakteristik responden."
                      >
                        <select
                          id="resp-create-gender"
                          value={newRespGender}
                          onChange={(e) =>
                            setNewRespGender(e.target.value as 'Laki-laki' | 'Perempuan')
                          }
                          className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                        >
                          <option value="Perempuan">Perempuan</option>
                          <option value="Laki-laki">Laki-laki</option>
                        </select>
                      </AdminField>

                      <div className="sm:pt-6">
                        <button
                          type="submit"
                          className="w-full min-h-[44px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Tambah</span>
                        </button>
                      </div>
                    </div>
                  </form>

                  <div className="bg-white dark:bg-[#161E2E] rounded-2xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 overflow-hidden">
                    <div className="p-4 sm:p-5 border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <h2 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                        Daftar Responden ({filteredRespondents.length})
                      </h2>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setQrPrintOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BAE0] text-white dark:text-[#0E1420] text-xs font-bold cursor-pointer"
                        >
                          <QrCode className="w-4 h-4" aria-hidden="true" />
                          <span>Cetak Kartu QR (A4)</span>
                        </button>

                        {hasSampleRespondents && (
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ kind: 'cleanup-samples' })}
                            className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl bg-[#E7E2DE] hover:bg-[#DDD6D0] dark:bg-[#1E293D] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-xs font-semibold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Bersihkan Data Contoh</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setConfirmAction({ kind: 'delete-all-respondents' })}
                          className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-xl bg-red-100 hover:bg-red-200 dark:bg-red-950/60 dark:hover:bg-red-900/60 text-red-700 dark:text-red-300 text-xs font-semibold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Hapus Semua Responden</span>
                        </button>

                        <div className="relative w-full sm:w-56">
                          <Search className="w-4 h-4 text-[#6E6F73] dark:text-[#A6B2C7] absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="search"
                            value={respSearch}
                            onChange={(e) => setRespSearch(e.target.value)}
                            placeholder="Cari kode atau label..."
                            className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#F5F6F3] dark:bg-[#1E293D] text-[#6E6F73] dark:text-[#A6B2C7]">
                          <tr>
                            <th className="px-4 py-3 font-semibold">Kode</th>
                            <th className="px-4 py-3 font-semibold">Peserta</th>
                            <th className="px-4 py-3 font-semibold">Demografi</th>
                            <th className="px-4 py-3 font-semibold">Terakhir Aktif</th>
                            <th className="px-4 py-3 font-semibold">Persetujuan</th>
                            <th className="px-4 py-3 font-semibold">Status</th>
                            <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#2F3A55]/10 dark:divide-[#8DA5D1]/15">
                          {filteredRespondents.map((r) => (
                            <tr key={r.id} className="hover:bg-[#F5F6F3]/60 dark:hover:bg-[#1E293D]/60">
                              <td className="px-4 py-3 font-mono font-semibold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                                {r.code}
                              </td>
                              <td className="px-4 py-3 text-[#2F3A55] dark:text-[#EBF0F7]">{r.label}</td>
                              <td className="px-4 py-3 text-[#6E6F73] dark:text-[#A6B2C7]">
                                {r.ageGroup} · {r.gender}
                              </td>
                              <td className="px-4 py-3 text-xs text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums whitespace-nowrap">
                                {r.lastActiveAt
                                  ? new Date(r.lastActiveAt).toLocaleString('id-ID', {
                                      timeZone: 'Asia/Jakarta',
                                      dateStyle: 'short',
                                      timeStyle: 'short',
                                    }) + ' WIB'
                                  : 'Belum pernah'}
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`text-sm font-medium ${
                                    r.consented ? 'text-[#2F3A55] dark:text-[#EBF0F7]' : 'text-[#6E6F73] dark:text-[#A6B2C7]'
                                  }`}
                                >
                                  {r.consented ? 'Setuju' : 'Belum Setuju'}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`text-sm font-semibold ${
                                    r.status === 'active' ? 'text-[#5C6B8A] dark:text-[#8DA5D1]' : 'text-[#6E6F73] dark:text-[#A6B2C7]'
                                  }`}
                                >
                                  {r.status === 'active' ? 'Aktif' : 'Nonaktif'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleCopyInvite(r.code)}
                                  title="Salin pesan undangan WhatsApp & tautan QR"
                                  className="inline-flex items-center gap-1 px-2.5 min-h-[40px] rounded-lg bg-[#DCE6F7]/70 dark:bg-[#1E293D] hover:bg-[#DCE6F7] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#DCE6F7] text-xs font-semibold cursor-pointer"
                                >
                                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Salin WA</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditRespondent(r)}
                                  className="inline-flex items-center gap-1 px-3 min-h-[40px] rounded-lg bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-xs font-semibold cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleRespondentStatus(r)}
                                  className="px-3 min-h-[40px] rounded-lg bg-[#E7E2DE]/70 dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-xs font-semibold cursor-pointer"
                                >
                                  {r.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
                                </button>
                                {r.consented && (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmAction({ kind: 'reset-consent', item: r })}
                                    className="inline-flex items-center gap-1 px-2.5 min-h-[40px] rounded-lg bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] text-[#5C6B8A] dark:text-[#8DA5D1] text-xs font-semibold cursor-pointer"
                                    title="Reset Persetujuan"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>Reset Izin</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ kind: 'delete-respondent', item: r })}
                                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#6E6F73] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] cursor-pointer"
                                  aria-label={`Hapus ${r.code}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: EDUCATION CONTENT MANAGEMENT */}
              {activeTab === 'education' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreateEducation}
                    className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-4"
                  >
                    <div>
                      <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                        Tambah Materi Edukasi Baru
                      </h2>
                      <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
                        Materi baru otomatis berstatus draf dan hanya tampil ke pasien setelah divalidasi
                        secara klinis. Setelah disimpan, klik &ldquo;Edit&rdquo; bila ingin mengisi banyak paragraf &amp; poin kunci.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <AdminField
                        id="edu-create-title"
                        label="Judul Modul Edukasi"
                        required
                        hint="Nama topik pembelajaran pasien (min. 3 karakter)."
                      >
                        <input
                          id="edu-create-title"
                          type="text"
                          value={newEduTitle}
                          onChange={(e) => setNewEduTitle(e.target.value)}
                          placeholder="Cth: Mengenal Tekanan Darah & Target Terapi"
                          required
                          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
                        />
                      </AdminField>
                      <AdminField
                        id="edu-create-subtitle"
                        label="Subjudul Singkat"
                        optional
                        hint="Keterangan pendek di bawah judul modul (cth: Modul 7 · Dasar Klinis)."
                      >
                        <input
                          id="edu-create-subtitle"
                          type="text"
                          value={newEduSubtitle}
                          onChange={(e) => setNewEduSubtitle(e.target.value)}
                          placeholder="Cth: Panduan memahami angka sistolik dan diastolik"
                          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
                        />
                      </AdminField>
                    </div>
                    <AdminField
                      id="edu-create-summary"
                      label="Ringkasan & Isi Awal Materi"
                      required
                      hint="Tulis minimal 10 karakter ringkasan materi; dapat dilengkapi menjadi paragraf terstruktur melalui tombol Edit."
                    >
                      <textarea
                        id="edu-create-summary"
                        value={newEduSummary}
                        onChange={(e) => setNewEduSummary(e.target.value)}
                        placeholder="Cth: Hipertensi sering tidak bergejala, sehingga pengukuran rutin membantu mendeteksi risiko sebelum terjadi komplikasi..."
                        rows={3}
                        required
                        className="w-full p-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
                      />
                    </AdminField>
                    <button
                      type="submit"
                      className="min-h-[44px] px-5 rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Simpan sebagai Draf</span>
                    </button>
                  </form>

                  {/* Filter Bar for Education Modules */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                      Daftar Modul Edukasi ({filteredModules.length})
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          { id: 'all', label: `Semua (${modules.length})` },
                          {
                            id: 'pending',
                            label: `Menunggu Validasi (${modules.filter((m) => !m.validated).length})`,
                          },
                          {
                            id: 'validated',
                            label: `Tervalidasi (${modules.filter((m) => m.validated).length})`,
                          },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setEduFilter(tab.id)}
                          className={`px-3.5 min-h-[38px] rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                            eduFilter === tab.id
                              ? 'bg-[#2F3A55] dark:bg-[#5C6B8A] text-white'
                              : 'bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-[#8DA5D1]/18 text-[#2F3A55] dark:text-[#EBF0F7]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {filteredModules.map((mod) => (
                      <div
                        key={mod.id}
                        className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                            <span className="font-mono font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                              Modul #{mod.order}
                            </span>
                            <span>·</span>
                            <span
                              className={`font-semibold ${
                                mod.validated ? 'text-[#2F3A55] dark:text-[#EBF0F7]' : 'text-[#6E6F73] dark:text-[#A6B2C7]'
                              }`}
                            >
                              {mod.validated
                                ? `Tervalidasi (${mod.validatedBy})`
                                : 'Menunggu Validasi Medis'}
                            </span>
                            {mod.quizQuestions && mod.quizQuestions.length > 0 && (
                              <>
                                <span>·</span>
                                <span className="tabular-nums">{mod.quizQuestions.length} soal kuis</span>
                              </>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">{mod.title}</h3>
                          <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7] line-clamp-2">{mod.summary}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditEducation(mod)}
                            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleEduValidation(mod)}
                            className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                              mod.validated
                                ? 'bg-[#E7E2DE] dark:bg-[#1E293D] hover:bg-[#E7E2DE]/80 dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7]'
                                : 'bg-[#2F3A55] dark:bg-[#5C6B8A] hover:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-white'
                            }`}
                          >
                            {mod.validated ? 'Tarik ke Draf' : 'Validasi & Publikasikan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ kind: 'delete-education', item: mod })}
                            className="w-11 h-11 rounded-xl text-[#6E6F73] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] flex items-center justify-center cursor-pointer"
                            aria-label={`Hapus ${mod.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB: MEDICATION MONOGRAPHS */}
              {activeTab === 'medications' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreateMedication}
                    className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-4"
                  >
                    <div>
                      <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                        Tambah Monografi Obat (Baca Saja)
                      </h2>
                      <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
                        Tambahkan draf obat baru, lalu klik &ldquo;Edit Klinis&rdquo; untuk melengkapi detail
                        mekanisme, efek samping, interaksi, serta tanda bahaya sebelum validasi Apoteker Klinis.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-start">
                      <AdminField
                        id="med-create-name"
                        label="Nama Obat"
                        required
                        hint="Nama generik atau sediaan utama (cth: Ramipril)."
                      >
                        <input
                          id="med-create-name"
                          type="text"
                          value={newMedName}
                          onChange={(e) => setNewMedName(e.target.value)}
                          placeholder="Cth: Ramipril"
                          required
                          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
                        />
                      </AdminField>

                      <AdminField
                        id="med-create-cat"
                        label="Golongan Farmakologi"
                        required
                        hint="Untuk pengelompokan filter pada Katalog Obat."
                      >
                        <select
                          id="med-create-cat"
                          value={newMedCategory}
                          onChange={(e) => setNewMedCategory(e.target.value as MedicationCategory)}
                          className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                        >
                          <option value="CCB">CCB</option>
                          <option value="ACE Inhibitor">ACE Inhibitor</option>
                          <option value="ARB">ARB</option>
                          <option value="Beta Blocker">Beta Blocker</option>
                          <option value="Diuretik">Diuretik</option>
                          <option value="Kombinasi (FDC)">Kombinasi (FDC)</option>
                        </select>
                      </AdminField>

                      <AdminField
                        id="med-create-strengths"
                        label="Kekuatan Sediaan Umum"
                        optional
                        hint="Pisahkan dengan koma (cth: 2.5 mg, 5 mg, 10 mg)."
                      >
                        <input
                          id="med-create-strengths"
                          type="text"
                          value={newMedStrengths}
                          onChange={(e) => setNewMedStrengths(e.target.value)}
                          placeholder="Cth: 2.5 mg, 5 mg, 10 mg"
                          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
                        />
                      </AdminField>

                      <div className="sm:pt-6">
                        <button
                          type="submit"
                          className="w-full min-h-[44px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Tambah Draf Obat</span>
                        </button>
                      </div>
                    </div>

                    <AdminField
                      id="med-create-summary"
                      label="Ringkasan Cara Kerja & Edukasi Umum"
                      required
                      hint="Penjelasan singkat 1–2 kalimat yang tampil di kartu depan Katalog Obat pasien."
                    >
                      <textarea
                        id="med-create-summary"
                        value={newMedSummary}
                        onChange={(e) => setNewMedSummary(e.target.value)}
                        placeholder="Cth: Penghambat ACE yang membantu melebarkan pembuluh darah agar tekanan darah turun stabil..."
                        rows={2}
                        required
                        className="w-full p-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
                      />
                    </AdminField>
                  </form>

                  {/* Filter & Search Bar for Monographs */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          { id: 'all', label: `Semua (${medications.length})` },
                          {
                            id: 'pending',
                            label: `Menunggu Validasi (${medications.filter((m) => !m.validated).length})`,
                          },
                          {
                            id: 'validated',
                            label: `Tervalidasi (${medications.filter((m) => m.validated).length})`,
                          },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setMedFilter(tab.id)}
                          className={`px-3.5 min-h-[38px] rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                            medFilter === tab.id
                              ? 'bg-[#2F3A55] dark:bg-[#5C6B8A] text-white'
                              : 'bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-[#8DA5D1]/18 text-[#2F3A55] dark:text-[#EBF0F7]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <div className="relative w-full md:w-64">
                      <Search className="w-4 h-4 text-[#6E6F73] dark:text-[#A6B2C7] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={medSearch}
                        onChange={(e) => setMedSearch(e.target.value)}
                        placeholder="Cari nama obat / golongan..."
                        className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-xs text-[#2F3A55] dark:text-[#EBF0F7]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredMedications.map((med) => (
                      <div
                        key={med.id}
                        className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                            <span className="font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                              {med.category}
                              {med.commonStrengths && med.commonStrengths.length > 0
                                ? ` · ${med.commonStrengths.join(', ')}`
                                : ''}
                            </span>
                            <span>
                              {med.validated ? `Valid: ${med.validatedBy}` : 'Belum Divalidasi'}
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">{med.name}</h3>
                          <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7]">{med.shortSummary}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditMedication(med)}
                            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                            <span>Edit Klinis</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleMedValidation(med)}
                            className={`flex-1 min-h-[44px] px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                              med.validated
                                ? 'bg-[#E7E2DE] dark:bg-[#1E293D] hover:bg-[#E7E2DE]/80 dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7]'
                                : 'bg-[#2F3A55] dark:bg-[#5C6B8A] hover:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-white'
                            }`}
                          >
                            {med.validated ? 'Tarik ke Draf' : 'Validasi & Publikasikan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ kind: 'delete-medication', item: med })}
                            className="w-11 h-11 rounded-xl text-[#6E6F73] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] flex items-center justify-center cursor-pointer"
                            aria-label={`Hapus ${med.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB: AI KNOWLEDGE BASE & BUKU ACUAN */}
              {activeTab === 'kb' && (
                <div className="space-y-6">
                  <AdminReferenceBooksPanel
                    token={token}
                    onNotice={showNotice}
                    onError={(msg) => setError(msg)}
                    onChanged={loadAll}
                  />

                  <form
                    onSubmit={handleCreateKb}
                    className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-4"
                  >
                    <div>
                      <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                        Tambah Referensi Knowledge Base Tanya AI
                      </h2>
                      <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] mt-0.5">
                        Tambahkan ringkasan panduan klinis singkat (FAQ/konsensus) yang langsung dirujuk Tanya AI saat menjawab pertanyaan pasien.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <AdminField
                        id="kb-create-title"
                        label="Judul Topik Referensi"
                        required
                        hint="Pertanyaan atau judul materi (cth: Aturan Lupa Minum Obat)."
                      >
                        <input
                          id="kb-create-title"
                          type="text"
                          value={newKbTitle}
                          onChange={(e) => setNewKbTitle(e.target.value)}
                          placeholder="Cth: Penanganan Jika Lupa Minum Obat Hipertensi"
                          required
                          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
                        />
                      </AdminField>

                      <AdminField
                        id="kb-create-source"
                        label="Sumber Pedoman Resmi"
                        required
                        hint="Ditampilkan sebagai sitasi sumber pada jawaban Tanya AI."
                      >
                        <input
                          id="kb-create-source"
                          type="text"
                          value={newKbSource}
                          onChange={(e) => setNewKbSource(e.target.value)}
                          placeholder="Cth: Kemenkes RI / PERHI 2024"
                          required
                          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
                        />
                      </AdminField>

                      <AdminField
                        id="kb-create-category"
                        label="Kategori Topik"
                        optional
                        hint="Pengelompokan topik, mis. Edukasi Klinis atau Farmakoterapi."
                      >
                        <input
                          id="kb-create-category"
                          type="text"
                          value={newKbCategory}
                          onChange={(e) => setNewKbCategory(e.target.value)}
                          placeholder="Edukasi Klinis"
                          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                        />
                      </AdminField>
                    </div>
                    <AdminField
                      id="kb-create-content"
                      label="Isi Panduan Klinis untuk Tanya AI"
                      required
                      hint="Tulis penjelasan padat, akurat, dan bebas dosis pribadi agar AI menjawab sesuai protokol."
                    >
                      <textarea
                        id="kb-create-content"
                        value={newKbContent}
                        onChange={(e) => setNewKbContent(e.target.value)}
                        placeholder="Cth: Jika lupa minum obat hipertensi, segera minum bila masih jauh dari jadwal berikutnya. Jangan menggandakan dosis sekaligus..."
                        rows={3}
                        required
                        className="w-full p-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
                      />
                    </AdminField>
                    <button
                      type="submit"
                      className="min-h-[44px] px-5 rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambahkan ke Knowledge Base</span>
                    </button>
                  </form>

                  <div className="space-y-3">
                    {kbEntries.map((entry) => (
                      <div
                        key={entry.id}
                        className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                      >
                        <div className="space-y-1.5">
                          <div className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                            <span className="font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">{entry.category}</span> ·{' '}
                            <span>Sumber: {entry.source}</span> ·{' '}
                            <span>{entry.active ? 'Aktif di AI' : 'Nonaktif'}</span>
                          </div>
                          <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">{entry.title}</h3>
                          <p className="text-sm text-[#2F3A55]/85 dark:text-[#EBF0F7]/85 leading-relaxed">
                            {entry.content}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditKb(entry)}
                            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleKbActive(entry)}
                            className="min-h-[44px] px-4 rounded-xl bg-[#E7E2DE]/70 dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
                          >
                            {entry.active ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ kind: 'delete-kb', item: entry })}
                            className="w-11 h-11 rounded-xl text-[#6E6F73] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D] flex items-center justify-center cursor-pointer"
                            aria-label={`Hapus ${entry.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB: FLAGGED CONVERSATIONS */}
              {activeTab === 'flagged' && (
                <div className="space-y-4">
                  <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-4 sm:p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                        Tinjauan Percakapan Tanya AI ({filteredFlagged.length})
                      </h2>
                      <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                        Percakapan yang mengandung gejala darurat atau pertanyaan risiko klinis perlu catatan tindak lanjut peneliti.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          { id: 'all', label: `Semua (${flagged.length})` },
                          {
                            id: 'pending',
                            label: `Perlu Tinjauan (${flagged.filter((f) => f.status === 'pending').length})`,
                          },
                          {
                            id: 'darurat',
                            label: `Darurat (${flagged.filter((f) => f.severity === 'darurat').length})`,
                          },
                          {
                            id: 'reviewed',
                            label: `Sudah Ditinjau (${flagged.filter((f) => f.status === 'reviewed').length})`,
                          },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setFlagFilter(tab.id)}
                          className={`px-3.5 min-h-[38px] rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                            flagFilter === tab.id
                              ? 'bg-[#2F3A55] dark:bg-[#5C6B8A] text-white'
                              : 'bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredFlagged.length === 0 ? (
                    <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-10 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 text-center text-[#6E6F73] dark:text-[#A6B2C7]">
                      Tidak ada percakapan ditandai pada filter ini.
                    </div>
                  ) : (
                    filteredFlagged.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/12 dark:border-[#8DA5D1]/18 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-sm">
                            <span className="font-mono font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                              {item.respondentCode}
                            </span>{' '}
                            <span className="text-[#6E6F73] dark:text-[#A6B2C7]">· {item.flagReason}</span>
                          </div>
                          <span className="text-xs font-semibold text-[#2F3A55] dark:text-[#8DA5D1] tabular-nums">
                            {item.severity === 'darurat' ? 'Darurat' : 'Perhatian'} ·{' '}
                            {item.status === 'reviewed' ? 'Sudah Ditinjau' : 'Perlu Tinjauan'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                          <div className="p-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D]">
                            <p className="text-xs font-semibold text-[#6E6F73] dark:text-[#A6B2C7] mb-1">Pesan Pasien</p>
                            <p className="text-[#2F3A55] dark:text-[#EBF0F7]">{item.userMessage}</p>
                          </div>
                          <div className="p-3.5 rounded-xl bg-[#E7E2DE]/45 dark:bg-[#1E293D]/70">
                            <p className="text-xs font-semibold text-[#6E6F73] dark:text-[#A6B2C7] mb-1">Respon AI</p>
                            <p className="text-[#2F3A55] dark:text-[#EBF0F7]">{item.aiResponse}</p>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                          <AdminField
                            id={`flag-note-${item.id}`}
                            label="Catatan Tindak Lanjut Peneliti / Apoteker"
                            optional
                            hint="Catat hasil konfirmasi atau arahan klinis sebelum menandai selesai."
                            className="flex-1"
                          >
                            <input
                              id={`flag-note-${item.id}`}
                              type="text"
                              value={flagNotes[item.id] ?? ''}
                              onChange={(e) =>
                                setFlagNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                              }
                              placeholder="Cth: Pasien sudah diarahkan ke dokter poli / konseling kepatuhan obat"
                              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
                            />
                          </AdminField>
                          <button
                            type="button"
                            onClick={() => handleReviewFlagged(item)}
                            className="min-h-[44px] px-5 rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-white text-sm font-semibold shrink-0 cursor-pointer"
                          >
                            {item.status === 'pending'
                              ? 'Tandai Sudah Ditinjau'
                              : 'Buka Kembali Tinjauan'}
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB: ACTIVITY LOGS */}
              {activeTab === 'activity' && (
                <div className="bg-white dark:bg-[#161E2E] rounded-2xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 overflow-hidden">
                  <div className="p-4 sm:p-5 border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <h2 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                      Pemantauan Aktivitas Responden ({filteredActivities.length})
                    </h2>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Filter jenis aktivitas"
                        value={actActionFilter}
                        onChange={(e) => setActActionFilter(e.target.value)}
                        className="min-h-[40px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-xs text-[#2F3A55] dark:text-[#EBF0F7]"
                      >
                        <option value="all">Semua Jenis Aktivitas</option>
                        <option value="emergency_flag">Darurat Tanya AI</option>
                        <option value="bp_log">Catat Tensi HBPM</option>
                        <option value="medication_taken">Minum Obat Alarm</option>
                        <option value="quiz_submit">Submit Kuis Modul</option>
                        <option value="education_view">Baca Edukasi</option>
                        <option value="medication_view">Lihat Obat</option>
                        <option value="ai_chat">Tanya AI</option>
                        <option value="login">Login</option>
                      </select>
                      <div className="relative w-full sm:w-56">
                        <Search className="w-4 h-4 text-[#6E6F73] dark:text-[#A6B2C7] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="search"
                          value={actSearch}
                          onChange={(e) => setActSearch(e.target.value)}
                          placeholder="Cari kode atau detail..."
                          className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-xs text-[#2F3A55] dark:text-[#EBF0F7]"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#F5F6F3] dark:bg-[#1E293D] text-[#6E6F73] dark:text-[#A6B2C7]">
                        <tr>
                          <th className="px-5 py-3 font-semibold">Waktu (WIB)</th>
                          <th className="px-5 py-3 font-semibold">Responden</th>
                          <th className="px-5 py-3 font-semibold">Jenis</th>
                          <th className="px-5 py-3 font-semibold">Detail</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#2F3A55]/10 dark:divide-[#8DA5D1]/15">
                        {filteredActivities.map((log) => (
                          <tr key={log.id} className="hover:bg-[#F5F6F3]/60 dark:hover:bg-[#1E293D]/60">
                            <td className="px-5 py-3 text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums whitespace-nowrap">
                              {new Date(log.timestamp).toLocaleString('id-ID', {
                                timeZone: 'Asia/Jakarta',
                                dateStyle: 'short',
                                timeStyle: 'short',
                              })}
                            </td>
                            <td className="px-5 py-3 font-mono font-semibold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                              {log.respondentCode}
                            </td>
                            <td className="px-5 py-3 text-[#5C6B8A] dark:text-[#8DA5D1] font-medium">{log.action}</td>
                            <td className="px-5 py-3 text-[#2F3A55] dark:text-[#EBF0F7]">{log.detail}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB: AUDIT & CHAT HISTORY */}
              {activeTab === 'audit' && (
                <div className="space-y-6">
                  <AdminSystemHealthPanel
                    systemStatus={systemStatus}
                    pendingValidationCount={overview?.pendingValidationCount ?? 0}
                    pendingBreakdown={overview?.pendingBreakdown}
                    authHeaders={authHeaders}
                    fetchOpts={fetchOpts}
                    onRefresh={loadAll}
                    onNotice={showNotice}
                    onError={setError}
                  />
                  <AdminAuditTab
                    revisions={revisions}
                    consentAudits={consentAudits}
                    chatLogs={chatLogs}
                  />
                </div>
              )}

              {/* TAB: HOME EDITORIAL CONTENT (ARTICLES & DAILY TIPS) */}
              {activeTab === 'home-content' && (
                <AdminHomeContentTab
                  articles={homeArticles}
                  dailyTips={dailyTips}
                  authHeaders={authHeaders}
                  onRefresh={loadAll}
                  onNotice={showNotice}
                  onError={setError}
                />
              )}

              {/* TAB: EXTERNAL SCORES & EXCEL EXPORT */}
              {activeTab === 'scores' && (
                <div className="space-y-5">
                  <div className="bg-[#E7E2DE]/60 dark:bg-[#1E293D] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                        Skor Pretest &amp; Posttest Eksternal
                      </h2>
                      <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
                        Evaluasi pretest/posttest dilakukan di luar situs oleh peneliti. Rentang
                        nilai valid 0–100.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportExcel}
                      disabled={exporting}
                      className="min-h-[46px] px-5 rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Unduh Excel (.xlsx)</span>
                    </button>
                  </div>

                  <div className="bg-white dark:bg-[#161E2E] rounded-2xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#F5F6F3] dark:bg-[#1E293D] text-[#6E6F73] dark:text-[#A6B2C7]">
                          <tr>
                            <th className="px-4 py-3 font-semibold">Kode</th>
                            <th className="px-4 py-3 font-semibold">Pretest (0–100)</th>
                            <th className="px-4 py-3 font-semibold">Posttest (0–100)</th>
                            <th className="px-4 py-3 font-semibold">Selisih</th>
                            <th className="px-4 py-3 font-semibold">Catatan Evaluasi Peneliti</th>
                            <th className="px-4 py-3 font-semibold text-right">Simpan</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#2F3A55]/10 dark:divide-[#8DA5D1]/15">
                          {respondents.map((r) => {
                            const edit = scoreEdits[r.id] || { pre: '', post: '', notes: '' };
                            const preN = edit.pre !== '' ? Number(edit.pre) : null;
                            const postN = edit.post !== '' ? Number(edit.post) : null;
                            const delta =
                              preN !== null && postN !== null && !Number.isNaN(postN - preN)
                                ? postN - preN
                                : null;

                            return (
                              <tr key={r.id}>
                                <td className="px-4 py-3 font-mono font-semibold text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums">
                                  {r.code}
                                </td>
                                <td className="px-4 py-3">
                                  <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    aria-label={`Skor Pretest ${r.code} (0 sampai 100)`}
                                    placeholder="0–100"
                                    value={edit.pre}
                                    onChange={(e) =>
                                      setScoreEdits((prev) => ({
                                        ...prev,
                                        [r.id]: { ...edit, pre: e.target.value },
                                      }))
                                    }
                                    className="w-20 min-h-[42px] px-2.5 rounded-lg bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums"
                                  />
                                </td>
                                <td className="px-4 py-3">
                                  <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    aria-label={`Skor Posttest ${r.code} (0 sampai 100)`}
                                    placeholder="0–100"
                                    value={edit.post}
                                    onChange={(e) =>
                                      setScoreEdits((prev) => ({
                                        ...prev,
                                        [r.id]: { ...edit, post: e.target.value },
                                      }))
                                    }
                                    className="w-20 min-h-[42px] px-2.5 rounded-lg bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-[#2F3A55] dark:text-[#EBF0F7] tabular-nums"
                                  />
                                </td>
                                <td className="px-4 py-3 font-mono tabular-nums font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
                                  {delta !== null ? (delta >= 0 ? `+${delta}` : delta) : '-'}
                                </td>
                                <td className="px-4 py-3">
                                  <input
                                    type="text"
                                    aria-label={`Catatan peneliti untuk ${r.code}`}
                                    value={edit.notes}
                                    onChange={(e) =>
                                      setScoreEdits((prev) => ({
                                        ...prev,
                                        [r.id]: { ...edit, notes: e.target.value },
                                      }))
                                    }
                                    placeholder="Cth: Selesai wawancara & konseling apoteker..."
                                    className="w-full min-w-[180px] min-h-[42px] px-3 rounded-lg bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60"
                                  />
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleSaveScore(r)}
                                    className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-lg bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-white text-xs font-semibold cursor-pointer"
                                  >
                                    <Save className="w-3.5 h-3.5" />
                                    <span>Simpan</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: ADMIN USAGE GUIDE */}
              {activeTab === 'guide' && <AdminGuideTab onJumpToTab={(t) => setActiveTab(t)} />}
            </>
          )}
        </div>
      </div>

      {/* CONFIRMATION MODAL (Delete / Reset Consent) */}
      {confirmAction && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/45 dark:bg-black/70 backdrop-blur-xs"
          onClick={() => setConfirmAction(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#161E2E] rounded-3xl p-6 shadow-xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/20 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
              {confirmAction.kind === 'reset-consent'
                ? 'Konfirmasi Reset Persetujuan'
                : confirmAction.kind === 'cleanup-samples'
                  ? 'Bersihkan Data Contoh Uji Coba?'
                  : confirmAction.kind === 'delete-all-respondents'
                    ? 'Hapus SELURUH Responden?'
                    : 'Konfirmasi Penghapusan Data'}
            </h2>
            <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7] leading-relaxed">
              {confirmAction.kind === 'delete-respondent' &&
                `Hapus responden ${confirmAction.item.code}? Tindakan ini menghapus data responden dari daftar aktif penelitian.`}
              {confirmAction.kind === 'reset-consent' &&
                `Reset status persetujuan penelitian untuk ${confirmAction.item.code}? Sesi aktif responden akan dicabut dan responden perlu menyetujui ulang saat masuk.`}
              {confirmAction.kind === 'cleanup-samples' &&
                'Tindakan ini hanya menghapus data responden contoh bawaan (R-001 s.d. R-006) beserta log aktivitas contohnya agar rekap analitik uji coba 30–100 pasien dimulai dari nol. Peserta yang Anda buat sendiri (misalnya HTN-001...) TIDAK akan terhapus.'}
              {confirmAction.kind === 'delete-all-respondents' &&
                'PERINGATAN: Tindakan ini akan menghapus SELURUH responden terdaftar beserta seluruh riwayat log tensi, alarm obat, dan kuis secara permanen dari sistem. Tindakan ini tidak dapat dibatalkan.'}
              {confirmAction.kind === 'delete-education' &&
                `Hapus modul edukasi "${confirmAction.item.title}" secara permanen?`}
              {confirmAction.kind === 'delete-medication' &&
                `Hapus monografi obat "${confirmAction.item.name}" secara permanen?`}
              {confirmAction.kind === 'delete-kb' &&
                `Hapus referensi Knowledge Base "${confirmAction.item.title}"?`}
            </p>

            {confirmAction.kind === 'reset-consent' && (
              <AdminField
                id="reset-consent-reason"
                label="Alasan Reset Persetujuan"
                optional
                hint="Dicatat otomatis pada Audit Persetujuan sebagai dokumentasi etik penelitian."
              >
                <input
                  id="reset-consent-reason"
                  type="text"
                  value={resetReason}
                  onChange={(e) => setResetReason(e.target.value)}
                  placeholder="Cth: Permintaan konfirmasi ulang lembar persetujuan peserta"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </AdminField>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-[#E7E2DE] hover:bg-[#E7E2DE]/80 dark:bg-[#1E293D] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={executeConfirmedAction}
                className="flex-1 min-h-[44px] rounded-xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-white text-sm font-semibold cursor-pointer"
              >
                Ya, Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT RESPONDENT MODAL */}
      {editingRespondent && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/45 dark:bg-black/70 backdrop-blur-xs"
          onClick={() => setEditingRespondent(null)}
        >
          <form
            onSubmit={handleSaveRespondentEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-[#161E2E] rounded-3xl p-6 shadow-xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/20 space-y-4"
          >
            <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
              Edit Responden {editingRespondent.code}
            </h2>
            <div className="space-y-3">
              <AdminField
                id="resp-edit-label"
                label="Label / Keterangan Peserta"
                required
                hint="Gunakan inisial atau keterangan kelompok; hindari nama lengkap & NIK."
              >
                <input
                  id="resp-edit-label"
                  type="text"
                  value={editRespForm.label}
                  onChange={(e) => setEditRespForm((f) => ({ ...f, label: e.target.value }))}
                  placeholder="Cth: Puskesmas A - Kelompok Intervensi"
                  required
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </AdminField>
              <AdminField id="resp-edit-age" label="Kelompok Usia" required>
                <select
                  id="resp-edit-age"
                  value={editRespForm.ageGroup}
                  onChange={(e) =>
                    setEditRespForm((f) => ({
                      ...f,
                      ageGroup: e.target.value as Respondent['ageGroup'],
                    }))
                  }
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                >
                  <option value="Dewasa Muda">Dewasa Muda</option>
                  <option value="Paruh Baya">Paruh Baya</option>
                  <option value="Lansia">Lansia</option>
                </select>
              </AdminField>
              <AdminField id="resp-edit-gender" label="Jenis Kelamin" required>
                <select
                  id="resp-edit-gender"
                  value={editRespForm.gender}
                  onChange={(e) =>
                    setEditRespForm((f) => ({ ...f, gender: e.target.value as Respondent['gender'] }))
                  }
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                >
                  <option value="Perempuan">Perempuan</option>
                  <option value="Laki-laki">Laki-laki</option>
                </select>
              </AdminField>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingRespondent(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-[#E7E2DE] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-xl bg-[#2F3A55] dark:bg-[#5C6B8A] text-white text-sm font-semibold cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT EDUCATION MODAL */}
      {editingEdu && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/45 dark:bg-black/70 backdrop-blur-xs overflow-y-auto"
          onClick={() => setEditingEdu(null)}
        >
          <form
            onSubmit={handleSaveEducationEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#161E2E] rounded-3xl p-6 shadow-xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/20 space-y-4 my-8"
          >
            <div>
              <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">Edit Modul Edukasi</h2>
              <p className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1]">
                Catatan keamanan klinis: Menyunting materi akan otomatis mengembalikan status ke
                menunggu validasi klinis ulang sebelum tampil kembali ke pasien.
              </p>
            </div>
            <div className="space-y-3">
              <AdminField id="edu-edit-title" label="Judul Modul Edukasi" required>
                <input
                  id="edu-edit-title"
                  type="text"
                  value={editEduForm.title}
                  onChange={(e) => setEditEduForm((f) => ({ ...f, title: e.target.value }))}
                  required
                  placeholder="Cth: Apa Itu Hipertensi & Mengapa Harus Dikontrol?"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </AdminField>
              <AdminField id="edu-edit-subtitle" label="Subjudul Singkat" optional>
                <input
                  id="edu-edit-subtitle"
                  type="text"
                  value={editEduForm.subtitle}
                  onChange={(e) => setEditEduForm((f) => ({ ...f, subtitle: e.target.value }))}
                  placeholder="Cth: Mengenali batas tekanan darah normal dan risiko jangka panjang"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </AdminField>
              <AdminField
                id="edu-edit-summary"
                label="Ringkasan Kartu Modul"
                required
                hint="Ditampilkan di daftar modul Edukasi sebagai deskripsi pengantar."
              >
                <textarea
                  id="edu-edit-summary"
                  value={editEduForm.summary}
                  onChange={(e) => setEditEduForm((f) => ({ ...f, summary: e.target.value }))}
                  rows={2}
                  required
                  placeholder="Ringkasan 1–2 kalimat isi modul..."
                  className="w-full p-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </AdminField>
              <AdminField
                id="edu-edit-content"
                label="Isi Paragraf Materi Edukasi"
                required
                hint="Format: Tekan Enter 2 kali (sisakan 1 baris kosong) untuk memisahkan antar paragraf."
              >
                <textarea
                  id="edu-edit-content"
                  value={editEduForm.contentText}
                  onChange={(e) => setEditEduForm((f) => ({ ...f, contentText: e.target.value }))}
                  rows={5}
                  placeholder="Paragraf 1...&#10;&#10;Paragraf 2..."
                  className="w-full p-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </AdminField>
              <AdminField
                id="edu-edit-takeaways"
                label="Poin Kunci / Ringkasan Edukasi"
                optional
                hint="Format: Tulis 1 poin penting per baris (tekan Enter untuk menambah poin baru)."
              >
                <textarea
                  id="edu-edit-takeaways"
                  value={editEduForm.takeawaysText}
                  onChange={(e) => setEditEduForm((f) => ({ ...f, takeawaysText: e.target.value }))}
                  rows={3}
                  placeholder="Cth: Target tekanan darah umum <140/90 mmHg&#10;Obat tetap diminum walau tidak ada keluhan"
                  className="w-full p-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </AdminField>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingEdu(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-[#E7E2DE] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-xl bg-[#2F3A55] dark:bg-[#5C6B8A] text-white text-sm font-semibold cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT MEDICATION MODAL */}
      {editingMed && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/45 dark:bg-black/70 backdrop-blur-xs overflow-y-auto"
          onClick={() => setEditingMed(null)}
        >
          <form
            onSubmit={handleSaveMedicationEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#161E2E] rounded-3xl p-6 shadow-xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/20 space-y-4"
          >
            <div>
              <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
                Edit Monografi Obat: {editingMed.name}
              </h2>
              <p className="text-xs text-[#5C6B8A] dark:text-[#8DA5D1]">
                Perubahan monografi akan mengembalikan status ke Menunggu Validasi Apoteker Klinis.
                Kolom bertanda &ldquo;1 poin per baris&rdquo; dipisahkan dengan menekan Enter.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <AdminField id="med-edit-name" label="Nama Obat" required hint="Nama utama pada kartu katalog.">
                <input
                  id="med-edit-name"
                  type="text"
                  value={editMedForm.name}
                  onChange={(e) => setEditMedForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Cth: Amlodipine"
                  required
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </AdminField>
              <AdminField
                id="med-edit-generic"
                label="Nama Generik / Zat Aktif"
                required
                hint="Nama ilmiah lengkap bahan aktif."
              >
                <input
                  id="med-edit-generic"
                  type="text"
                  value={editMedForm.genericName}
                  onChange={(e) => setEditMedForm((f) => ({ ...f, genericName: e.target.value }))}
                  placeholder="Cth: Amlodipine Besilate"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </AdminField>
              <AdminField id="med-edit-cat" label="Golongan Obat" required hint="Kelompok farmakologi.">
                <select
                  id="med-edit-cat"
                  value={editMedForm.category}
                  onChange={(e) =>
                    setEditMedForm((f) => ({ ...f, category: e.target.value as MedicationCategory }))
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                >
                  <option value="CCB">CCB</option>
                  <option value="ACE Inhibitor">ACE Inhibitor</option>
                  <option value="ARB">ARB</option>
                  <option value="Beta Blocker">Beta Blocker</option>
                  <option value="Diuretik">Diuretik</option>
                  <option value="Kombinasi (FDC)">Kombinasi (FDC)</option>
                </select>
              </AdminField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AdminField
                id="med-edit-strengths"
                label="Kekuatan Sediaan Umum"
                optional
                hint="Pisahkan dengan koma (cth: 5 mg, 10 mg atau 5/80 mg)."
              >
                <input
                  id="med-edit-strengths"
                  type="text"
                  value={editMedForm.commonStrengthsText}
                  onChange={(e) =>
                    setEditMedForm((f) => ({ ...f, commonStrengthsText: e.target.value }))
                  }
                  placeholder="Cth: 5 mg, 10 mg"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </AdminField>

              <AdminField
                id="med-edit-capsule"
                label="Warna Ikon Sediaan"
                optional
                hint="Membedakan tampilan visual ikon tablet di Katalog Obat."
              >
                <select
                  id="med-edit-capsule"
                  value={editMedForm.capsuleVariant}
                  onChange={(e) =>
                    setEditMedForm((f) => ({
                      ...f,
                      capsuleVariant: e.target.value as MedicationMonograph['capsuleVariant'],
                    }))
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                >
                  <option value="blue-white">Biru - Putih (Klasik)</option>
                  <option value="cream-slate">Krem - Biru Batu</option>
                  <option value="yogurt-white">Gading - Putih</option>
                  <option value="berry-cream">Marun Lembut - Krem</option>
                  <option value="navy-slate">Navy - Biru Batu</option>
                  <option value="slate-light">Biru Batu Terang</option>
                </select>
              </AdminField>
            </div>

            <AdminField
              id="med-edit-summary"
              label="Ringkasan Singkat"
              required
              hint="Kalimat pembuka ringkas yang tampil pada daftar kartu Katalog Obat."
            >
              <textarea
                id="med-edit-summary"
                value={editMedForm.shortSummary}
                onChange={(e) => setEditMedForm((f) => ({ ...f, shortSummary: e.target.value }))}
                rows={2}
                required
                placeholder="Cth: Penghambat kanal kalsium untuk menurunkan tekanan darah secara bertahap..."
                className="w-full p-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
              />
            </AdminField>

            <AdminField
              id="med-edit-indication"
              label="Indikasi Klinis"
              optional
              hint="Kegunaan terapi utama obat ini (cth: Hipertensi esensial, angina stabil)."
            >
              <textarea
                id="med-edit-indication"
                value={editMedForm.indication}
                onChange={(e) => setEditMedForm((f) => ({ ...f, indication: e.target.value }))}
                rows={2}
                placeholder="Cth: Tata laksana hipertensi esensial pada pasien dewasa..."
                className="w-full p-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
              />
            </AdminField>

            <AdminField
              id="med-edit-mechanism"
              label="Mekanisme / Cara Kerja Obat"
              optional
              hint="Jelaskan secara sederhana bagaimana obat menurunkan tekanan darah."
            >
              <textarea
                id="med-edit-mechanism"
                value={editMedForm.mechanism}
                onChange={(e) => setEditMedForm((f) => ({ ...f, mechanism: e.target.value }))}
                rows={2}
                placeholder="Cth: Merelaksasi otot polos pembuluh darah arteri sehingga beban pompa jantung berkurang."
                className="w-full p-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
              />
            </AdminField>

            <AdminField
              id="med-edit-usage"
              label="Informasi Penggunaan Umum (Non-Resep Pribadi)"
              optional
              hint="Edukasi waktu minum umum, aturan makanan, dan pesan jangan menghentikan obat mendadak (bukan dosis individu)."
            >
              <textarea
                id="med-edit-usage"
                value={editMedForm.generalUsage}
                onChange={(e) => setEditMedForm((f) => ({ ...f, generalUsage: e.target.value }))}
                rows={2}
                placeholder="Cth: Umumnya diminum 1 kali sehari pada jam yang sama, sebelum atau sesudah makan..."
                className="w-full p-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
              />
            </AdminField>

            <AdminField
              id="med-edit-sideeffects"
              label="Efek Samping Umum"
              optional
              hint="Format: Tulis 1 efek samping per baris (tekan Enter untuk poin baru)."
            >
              <textarea
                id="med-edit-sideeffects"
                value={editMedForm.sideEffectsText}
                onChange={(e) => setEditMedForm((f) => ({ ...f, sideEffectsText: e.target.value }))}
                rows={2}
                placeholder="Cth: Bengkak ringan pada pergelangan kaki&#10;Pusing atau wajah terasa hangat"
                className="w-full p-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
              />
            </AdminField>

            <AdminField
              id="med-edit-contraindications"
              label="Kontraindikasi"
              optional
              hint="Kondisi saat obat ini dilarang digunakan. Format: 1 poin per baris."
            >
              <textarea
                id="med-edit-contraindications"
                value={editMedForm.contraindicationsText}
                onChange={(e) =>
                  setEditMedForm((f) => ({ ...f, contraindicationsText: e.target.value }))
                }
                rows={2}
                placeholder="Cth: Riwayat alergi terhadap golongan obat ini&#10;Riwayat angioedema"
                className="w-full p-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
              />
            </AdminField>

            <AdminField
              id="med-edit-precautions"
              label="Perhatian Khusus"
              optional
              hint="Hal yang perlu diwaspadai pasien (fungsi ginjal, hati, berdiri perlahan). Format: 1 poin per baris."
            >
              <textarea
                id="med-edit-precautions"
                value={editMedForm.precautionsText}
                onChange={(e) => setEditMedForm((f) => ({ ...f, precautionsText: e.target.value }))}
                rows={2}
                placeholder="Cth: Bangun perlahan dari posisi duduk/tidur untuk mencegah pusing ortostatik"
                className="w-full p-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
              />
            </AdminField>

            <AdminField
              id="med-edit-interactions"
              label="Interaksi Obat, Makanan & Herbal"
              optional
              hint="Sebutkan obat lain/suplemen/makanan yang berinteraksi (mis. OAINS, kalium, grapefruit). Format: 1 poin per baris."
            >
              <textarea
                id="med-edit-interactions"
                value={editMedForm.interactionsText}
                onChange={(e) => setEditMedForm((f) => ({ ...f, interactionsText: e.target.value }))}
                rows={2}
                placeholder="Cth: Obat antinyeri OAINS (ibuprofen/natrium diklofenak) dapat menurunkan efek obat"
                className="w-full p-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
              />
            </AdminField>

            <AdminField
              id="med-edit-pregnancy"
              label="Peringatan Kehamilan & Menyusui"
              optional
              hint="Keamanan obat pada ibu hamil, berencana hamil, atau menyusui."
            >
              <input
                id="med-edit-pregnancy"
                type="text"
                value={editMedForm.pregnancyWarning}
                onChange={(e) => setEditMedForm((f) => ({ ...f, pregnancyWarning: e.target.value }))}
                placeholder="Cth: Tidak dianjurkan pada kehamilan; segera konsultasikan dokter bila merencanakan kehamilan."
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
              />
            </AdminField>

            <AdminField
              id="med-edit-seekdoctor"
              label="Tanda Bahaya (Kapan Harus Menghubungi Dokter / IGD)"
              optional
              hint="Gejala red flag yang wajib segera ditangani. Format: 1 poin per baris."
            >
              <textarea
                id="med-edit-seekdoctor"
                value={editMedForm.seekDoctorText}
                onChange={(e) => setEditMedForm((f) => ({ ...f, seekDoctorText: e.target.value }))}
                rows={2}
                placeholder="Cth: Pembengkakan wajah, bibir, atau sesak napas&#10;Pingsan atau pusing berat terus-menerus"
                className="w-full p-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
              />
            </AdminField>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingMed(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-[#E7E2DE] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-xl bg-[#2F3A55] dark:bg-[#5C6B8A] text-white text-sm font-semibold cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT KNOWLEDGE BASE MODAL */}
      {editingKb && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/45 dark:bg-black/70 backdrop-blur-xs"
          onClick={() => setEditingKb(null)}
        >
          <form
            onSubmit={handleSaveKbEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-white dark:bg-[#161E2E] rounded-3xl p-6 shadow-xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/20 space-y-4"
          >
            <h2 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">Edit Referensi Knowledge Base</h2>
            <div className="space-y-3">
              <AdminField id="kb-edit-title" label="Judul Topik Referensi" required>
                <input
                  id="kb-edit-title"
                  type="text"
                  value={editKbForm.title}
                  onChange={(e) => setEditKbForm((f) => ({ ...f, title: e.target.value }))}
                  required
                  placeholder="Judul topik"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </AdminField>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <AdminField id="kb-edit-source" label="Sumber Pedoman Resmi" required>
                  <input
                    id="kb-edit-source"
                    type="text"
                    value={editKbForm.source}
                    onChange={(e) => setEditKbForm((f) => ({ ...f, source: e.target.value }))}
                    required
                    placeholder="Cth: Kemenkes RI / PERHI"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                  />
                </AdminField>
                <AdminField id="kb-edit-cat" label="Kategori Topik" required>
                  <input
                    id="kb-edit-cat"
                    type="text"
                    value={editKbForm.category}
                    onChange={(e) => setEditKbForm((f) => ({ ...f, category: e.target.value }))}
                    required
                    placeholder="Edukasi Klinis"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                  />
                </AdminField>
              </div>
              <AdminField
                id="kb-edit-content"
                label="Isi Panduan Klinis untuk Tanya AI"
                required
                hint="Teks ini digunakan langsung oleh Tanya AI sebagai dasar jawaban berbasis bukti."
              >
                <textarea
                  id="kb-edit-content"
                  value={editKbForm.content}
                  onChange={(e) => setEditKbForm((f) => ({ ...f, content: e.target.value }))}
                  rows={5}
                  required
                  placeholder="Konten panduan klinis"
                  className="w-full p-3 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7]"
                />
              </AdminField>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingKb(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-[#E7E2DE] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-xl bg-[#2F3A55] dark:bg-[#5C6B8A] text-white text-sm font-semibold cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>

    <AdminRespondentQrPrintModal
      open={qrPrintOpen}
      onClose={() => setQrPrintOpen(false)}
      respondents={respondents}
      researchSettings={researchSettings}
    />
  </>
  );
};
