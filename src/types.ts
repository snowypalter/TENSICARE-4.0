export type RespondentStatus = 'active' | 'inactive';

export type ValidationStatus = 'pending_review' | 'validated';

export interface ScientificReference {
  id: string;
  title: string;
  institutionOrAuthor: string;
  year: number;
  urlOrDoi?: string;
  reviewedAt: string | null;
  validationStatus: ValidationStatus;
  reviewerName: string;
}

export type ResearchGroup = 'Aplikasi' | 'Leaflet' | 'Kontrol' | string;
export type ComorbidStatus = 'tanpa_komorbid' | 'dengan_komorbid';

export interface AssignedMedication {
  id: string;
  medicationId?: string;
  drugName: string;
  category: MedicationCategory | string;
  dose: string;
  schedule: string;
  notes?: string;
  active: boolean;
}

export interface Respondent {
  id: string;
  code: string;
  label: string;
  fullName?: string;
  email?: string;
  passwordSalt?: string;
  passwordHash?: string;
  phone?: string;
  age?: number | null;
  ageGroup: 'Dewasa Muda' | 'Paruh Baya' | 'Lansia';
  gender: 'Laki-laki' | 'Perempuan';
  educationLevel?: string;
  treatmentDuration?: string;
  lastSystolic?: number | null;
  lastDiastolic?: number | null;
  comorbidStatus?: ComorbidStatus;
  comorbidities?: string[];
  researchGroup?: ResearchGroup;
  assignedMedications?: AssignedMedication[];
  isDummy?: boolean;
  status: RespondentStatus;
  consented: boolean;
  consentedAt: string | null;
  lastActiveAt: string | null;
  pretestScore: number | null;
  posttestScore: number | null;
  scoreNotes: string;
  completedModules?: string[];
  moduleQuizScores?: Record<
    string,
    { score: number; total: number; passed: boolean; answeredAt: string }
  >;
  satisfactionSurvey?: {
    rating: number;
    easeOfUse: number;
    contentRating: number;
    susAnswers?: number[];
    susScore?: number;
    susCategory?: string;
    comments: string;
    submittedAt: string;
  };
  tokenVersion?: number;
  createdAt: string;
}

export type QuestionnaireInstrument = 'mmas8' | 'hkls';
export type QuestionnairePhase = 'pretest' | 'posttest';

export interface QuestionnaireItem {
  id: string;
  instrument: QuestionnaireInstrument;
  order: number;
  question: string;
  type: 'yesno' | 'choice';
  options: string[];
  /** Correct answer option index (for HK-LS knowledge or expected adherent option for MMAS-8) */
  correctIndex: number;
  /** Optional custom point weights per option index (used by MMAS-8 item 8) */
  optionWeights?: number[];
  isExample?: boolean;
}

export interface QuestionnaireSubmission {
  id: string;
  respondentId: string;
  respondentCode: string;
  instrument: QuestionnaireInstrument;
  phase: QuestionnairePhase;
  answers: Record<string, number>;
  score: number;
  maxScore: number;
  category: string;
  submittedAt: string;
  isDummy?: boolean;
}

export type EducationVideoCategory =
  | 'Dasar Hipertensi'
  | 'Kepatuhan Obat'
  | 'Pola Hidup'
  | 'Efek Samping'
  | 'Kegawatdaruratan';

export interface EducationVideo {
  id: string;
  title: string;
  description: string;
  category: EducationVideoCategory;
  videoUrl: string;
  durationLabel: string;
  isExample?: boolean;
  viewCount: number;
  viewerCodes: string[];
  createdAt: string;
  updatedAt: string;
}

export interface VideoViewLog {
  id: string;
  videoId: string;
  videoTitle: string;
  respondentId: string;
  respondentCode: string;
  researchGroup: string;
  watchedAt: string;
}

export interface DirectChatMessage {
  id: string;
  respondentId: string;
  respondentCode: string;
  senderRole: 'admin' | 'patient';
  senderName: string;
  content: string;
  readByAdmin: boolean;
  readByPatient: boolean;
  createdAt: string;
  isDummy?: boolean;
}

export interface AiInsightRiskItem {
  respondentCode: string;
  name: string;
  reason: string;
  recommendation: string;
}

export interface AiInsightRecord {
  scope: string; // 'admin' or respondentCode
  summaryText: string;
  highlights: string[];
  riskPatients?: AiInsightRiskItem[];
  recommendations: string[];
  generatedAt: string;
  model: string;
  disclaimer: string;
}

export interface AdminAccountRecord {
  email: string;
  name: string;
  roleTitle: string;
  salt: string;
  hash: string;
  tokenVersion: number;
  updatedAt: string;
}

export interface ModuleQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface EducationModule {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  summary: string;
  content: string[];
  keyTakeaways: string[];
  quizQuestions?: ModuleQuizQuestion[];
  imageUrl: string;
  imageAlt: string;
  references?: ScientificReference[];
  validated: boolean;
  validationStatus?: ValidationStatus;
  validatedBy: string;
  validatedAt: string | null;
  updatedAt: string;
}

export type MedicationCategory =
  | 'CCB'
  | 'ACE Inhibitor'
  | 'ARB'
  | 'Beta Blocker'
  | 'Diuretik'
  | 'Kombinasi (FDC)';

export interface MedicationMonograph {
  id: string;
  name: string;
  genericName: string;
  category: MedicationCategory;
  capsuleVariant:
    | 'blue-white'
    | 'cream-slate'
    | 'yogurt-white'
    | 'berry-cream'
    | 'navy-slate'
    | 'slate-light';
  commonStrengths?: string[];
  shortSummary: string;
  indication?: string;
  mechanism: string;
  generalUsage: string;
  commonSideEffects: string[];
  contraindications?: string[];
  specialPrecautions?: string[];
  drugInteractions?: string[];
  pregnancyWarning?: string;
  seekDoctorWhen: string[];
  references?: ScientificReference[];
  validated: boolean;
  validationStatus?: ValidationStatus;
  validatedBy: string;
  validatedAt: string | null;
  updatedAt: string;
}

export interface KnowledgeBaseEntry {
  id: string;
  title: string;
  source: string;
  category: string;
  content: string;
  references?: ScientificReference[];
  active: boolean;
  validationStatus?: ValidationStatus;
  reviewedBy?: string;
  reviewedAt?: string | null;
  updatedAt: string;
}

export interface ReferenceBookChunk {
  id: string;
  index: number;
  label: string;
  pageNumber?: number;
  text: string;
}

export interface ReferenceBook {
  id: string;
  title: string;
  authorOrPublisher: string;
  year: number;
  category: string;
  description: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  pageCount: number;
  storedFileName: string;
  extractedCharCount: number;
  chunks: ReferenceBookChunk[];
  activeForAi: boolean;
  showAsReference: boolean;
  usedAsModuleBasis?: boolean;
  validationStatus: ValidationStatus;
  reviewedBy: string;
  reviewedAt: string | null;
  uploadedAt: string;
  updatedAt: string;
}

export interface FlaggedConversation {
  id: string;
  respondentId?: string | null;
  respondentCode: string;
  userMessage: string;
  aiResponse: string;
  flagReason: string;
  severity: 'darurat' | 'perhatian';
  status: 'pending' | 'reviewed';
  reviewerNotes: string;
  createdAt: string;
  reviewedAt: string | null;
}

export interface ActivityLog {
  id: string;
  respondentId?: string | null;
  respondentCode: string;
  action:
    | 'login'
    | 'logout'
    | 'consent'
    | 'consent_reset'
    | 'education_view'
    | 'education_complete'
    | 'medication_view'
    | 'ai_chat'
    | 'emergency_flag'
    | 'bp_log'
    | 'medication_taken'
    | 'quiz_submit'
    | 'satisfaction_survey';
  detail: string;
  timestamp: string;
}

export interface BloodPressureLog {
  id: string;
  respondentId?: string | null;
  respondentCode: string;
  systolic: number;
  diastolic: number;
  pulse: number | null;
  period: 'Pagi' | 'Siang' | 'Malam';
  notes: string;
  classification: string;
  isAlert: boolean;
  createdAt: string;
}

export type AlarmSoundId =
  | 'chime-soft'
  | 'ring-bell'
  | 'bird-song'
  | 'bell-classic'
  | 'melody-morning'
  | 'temple-gong'
  | 'music-box'
  | 'digital-beep'
  | 'marimba-warm'
  | 'piano-calm'
  | 'pulse-gentle';

export interface MedicationSchedule {
  id: string;
  respondentId?: string | null;
  respondentCode: string;
  drugName: string;
  doseLabel: string;
  timeOfDay: string;
  mealRule: string;
  soundId?: AlarmSoundId;
  enabled: boolean;
  lastTakenDate: string | null;
  takenHistoryDates?: string[];
  createdAt: string;
}

export interface ChatSourceCitation {
  id: string;
  title: string;
  source: string;
  year?: number;
  urlOrDoi?: string;
}

export interface ChatMessageRecord {
  id: string;
  respondentId?: string;
  respondentCode: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: ChatSourceCitation[];
  disclaimer?: string;
  isEmergency?: boolean;
  emergencyGuidance?: string;
  createdAt: string;
}

export interface HealthArticle {
  id: string;
  order: number;
  category: 'Dasar Hipertensi' | 'Gaya Hidup' | 'Kepatuhan Obat' | 'Pengukuran Tensi';
  title: string;
  summary: string;
  content: string[];
  keyPoints: string[];
  readTimeMinutes: number;
  imageUrl: string;
  imageAlt: string;
  references: ScientificReference[];
  published: boolean;
  updatedAt: string;
}

export interface DailyHealthTip {
  id: string;
  order: number;
  title: string;
  description: string;
  category: 'Pola Makan' | 'Aktivitas Fisik' | 'Kepatuhan Obat' | 'Pemantauan';
  source: string;
  active: boolean;
  updatedAt: string;
}

export interface ContentRevision {
  id: string;
  entityType: 'education' | 'medication' | 'knowledge_base' | 'article' | 'daily_tip' | 'reference_book';
  entityId: string;
  entityTitle: string;
  action: 'created' | 'updated' | 'validated' | 'reverted_to_pending' | 'deleted';
  changedBy: string;
  summary: string;
  previousValidated: boolean;
  createdAt: string;
}

export interface ConsentAuditLog {
  id: string;
  respondentId: string;
  respondentCode: string;
  action: 'accepted' | 'reset';
  actor: string;
  reason: string;
  timestamp: string;
}

export interface RevokedTokenRecord {
  jti: string;
  role: 'respondent' | 'admin';
  subject: string;
  expiresAt: number;
  revokedAt: string;
}

export interface AdminAuthRecord {
  salt: string;
  hash: string;
  tokenVersion?: number;
  claimedAt: string;
}

export interface ResearchSettings {
  studyTitle: string;
  researcherName: string;
  institutionName: string;
  ethicsApprovalNumber: string;
  contactWhatsapp: string;
  updatedAt: string;
}

export interface TensiCareDB {
  respondents: Respondent[];
  educationModules: EducationModule[];
  medications: MedicationMonograph[];
  knowledgeBase: KnowledgeBaseEntry[];
  referenceBooks?: ReferenceBook[];
  healthArticles?: HealthArticle[];
  dailyTips?: DailyHealthTip[];
  flaggedConversations: FlaggedConversation[];
  activityLogs: ActivityLog[];
  chatMessages?: ChatMessageRecord[];
  bloodPressureLogs?: BloodPressureLog[];
  medicationSchedules?: MedicationSchedule[];
  contentRevisions?: ContentRevision[];
  consentAuditLogs?: ConsentAuditLog[];
  revokedTokens?: RevokedTokenRecord[];
  researchSettings?: ResearchSettings;
  adminAuth: AdminAuthRecord | null;
  adminAccount?: AdminAccountRecord | null;
  questionnaireItems?: QuestionnaireItem[];
  questionnaireSubmissions?: QuestionnaireSubmission[];
  educationVideos?: EducationVideo[];
  videoViewLogs?: VideoViewLog[];
  directMessages?: DirectChatMessage[];
  aiInsights?: Record<string, AiInsightRecord>;
}

export interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  sources?: (string | ChatSourceCitation)[];
  disclaimer?: string;
  isEmergency?: boolean;
  emergencyGuidance?: string;
  timestamp: string;
}

export interface DescriptiveStatBlock {
  n: number;
  missing: number;
  mean: number | null;
  sd: number | null;
  median: number | null;
  min: number | null;
  max: number | null;
}

export interface ResearchAnalyticsSummary {
  totalRespondents: number;
  activeRespondents: number;
  consentedCount: number;
  consentRate: number;
  completedModuleCounts: { moduleId: string; title: string; count: number }[];
  demographicDistribution: {
    byAgeGroup: { label: string; count: number }[];
    byGender: { label: string; count: number }[];
  };
  scores: {
    pretest: DescriptiveStatBlock;
    posttest: DescriptiveStatBlock;
    pairedDelta: DescriptiveStatBlock;
    nGain: DescriptiveStatBlock;
    pairedSampleCount: number;
  };
  satisfactionSurvey?: {
    responseCount: number;
    responseRatePct: number;
    ratingStats: DescriptiveStatBlock;
    easeOfUseStats: DescriptiveStatBlock;
    contentRatingStats: DescriptiveStatBlock;
    susStats?: DescriptiveStatBlock;
    susAcceptableCount?: number;
    recentFeedback: {
      respondentCode: string;
      rating: number;
      easeOfUse: number;
      contentRating: number;
      susScore?: number;
      susCategory?: string;
      comments: string;
      submittedAt: string;
    }[];
  };
  methodologyNote: string;
  formulas: {
    mean: string;
    sd: string;
    median: string;
    delta: string;
    nGain: string;
  };
}

export interface AdminOverviewData {
  totalRespondents: number;
  activeToday: number;
  consentRate: number;
  consentedCount: number;
  pendingValidationCount: number;
  pendingBreakdown?: {
    education: number;
    medications: number;
    knowledgeBase: number;
  };
  pendingFlaggedCount: number;
  activeBpAlertCount?: number;
  dailyActivity: { day: string; date: string; count: number }[];
  recentActivities: ActivityLog[];
}

export interface PatientBpAlertItem {
  id: string;
  respondentCode: string;
  respondentLabel: string;
  systolic: number;
  diastolic: number;
  pulse: number | null;
  period: 'Pagi' | 'Siang' | 'Malam';
  classification: string;
  notes: string;
  createdAt: string;
}

export interface RespondentMonitoringSummary {
  respondentId: string;
  code: string;
  label: string;
  status: RespondentStatus;
  consented: boolean;
  totalBpLogs: number;
  alertCount: number;
  latestBp: {
    systolic: number;
    diastolic: number;
    pulse: number | null;
    classification: string;
    isAlert: boolean;
    createdAt: string;
  } | null;
  activeSchedulesCount: number;
  takenTodayCount: number;
  adherence7dPct: number;
  adherence30dPct: number;
  completedModulesCount: number;
  quizPassedCount: number;
  avgQuizScorePct: number | null;
}

export interface AdminPatientMonitoringData {
  todayDateWib: string;
  summary: {
    totalBpLogs: number;
    activeAlertCount: number;
    respondentsWithAlerts: number;
    totalSchedules: number;
    enabledSchedules: number;
    takenTodayCount: number;
    avgAdherence7dPct: number | null;
  };
  recentAlerts: PatientBpAlertItem[];
  respondentSummaries: RespondentMonitoringSummary[];
}

export interface AdminSystemStatus {
  storageMode: 'postgres' | 'local_json';
  postgresConfigured: boolean;
  postgresConnected: boolean;
  lastPgSyncAt: string | null;
  lastPgError: string | null;
  lastBackupAt: string | null;
  dbSizeBytes: number;
  aiConfigured: boolean;
  aiStatus: 'healthy' | 'degraded' | 'unconfigured';
  aiTotalCalls: number;
  aiFailureCount: number;
  lastAiSuccessAt: string | null;
  lastAiErrorAt: string | null;
  lastAiErrorMessage: string | null;
  adminPasscodeSource: 'env' | 'db_hash' | 'unconfigured';
  recentBackups: { fileName: string; sizeBytes: number; createdAt: string; kind: 'auto' | 'manual' }[];
}

