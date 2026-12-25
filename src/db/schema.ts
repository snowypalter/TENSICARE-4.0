import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import type { ChatSourceCitation, ScientificReference } from '../types.ts';

export const respondents = pgTable(
  'respondents',
  {
    id: text('id').primaryKey(),
    code: text('code').notNull().unique(),
    label: text('label').notNull(),
    ageGroup: text('age_group').notNull(),
    gender: text('gender').notNull(),
    status: text('status').notNull().default('active'),
    consented: boolean('consented').notNull().default(false),
    consentedAt: timestamp('consented_at', { withTimezone: true }),
    lastActiveAt: timestamp('last_active_at', { withTimezone: true }),
    pretestScore: doublePrecision('pretest_score'),
    posttestScore: doublePrecision('posttest_score'),
    scoreNotes: text('score_notes').notNull().default(''),
    completedModules: jsonb('completed_modules').$type<string[]>().notNull().default([]),
    moduleQuizScores: jsonb('module_quiz_scores')
      .$type<Record<string, { score: number; total: number; passed: boolean; answeredAt: string }>>()
      .notNull()
      .default({}),
    tokenVersion: integer('token_version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_respondents_code').on(table.code),
    index('idx_respondents_status').on(table.status),
    index('idx_respondents_consented').on(table.consented),
  ]
);

export const consentAuditLogs = pgTable(
  'consent_audit_logs',
  {
    id: text('id').primaryKey(),
    respondentId: text('respondent_id')
      .notNull()
      .references(() => respondents.id, { onDelete: 'cascade' }),
    respondentCode: text('respondent_code').notNull(),
    action: text('action').notNull(), // 'accepted' | 'reset'
    actor: text('actor').notNull(),
    reason: text('reason').notNull().default(''),
    timestamp: timestamp('timestamp', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_consent_audit_respondent').on(table.respondentId)]
);

export const educationModules = pgTable(
  'education_modules',
  {
    id: text('id').primaryKey(),
    order: integer('order').notNull(),
    title: text('title').notNull(),
    subtitle: text('subtitle').notNull(),
    summary: text('summary').notNull(),
    content: jsonb('content').$type<string[]>().notNull().default([]),
    keyTakeaways: jsonb('key_takeaways').$type<string[]>().notNull().default([]),
    imageUrl: text('image_url').notNull(),
    imageAlt: text('image_alt').notNull(),
    references: jsonb('references').$type<ScientificReference[]>().notNull().default([]),
    validated: boolean('validated').notNull().default(false),
    validationStatus: text('validation_status').notNull().default('pending_review'),
    validatedBy: text('validated_by').notNull().default(''),
    validatedAt: timestamp('validated_at', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_education_validated').on(table.validated),
    index('idx_education_order').on(table.order),
  ]
);

export const medications = pgTable(
  'medications',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    genericName: text('generic_name').notNull(),
    category: text('category').notNull(),
    capsuleVariant: text('capsule_variant').notNull().default('blue-white'),
    shortSummary: text('short_summary').notNull(),
    indication: text('indication').notNull().default(''),
    mechanism: text('mechanism').notNull(),
    generalUsage: text('general_usage').notNull(),
    commonSideEffects: jsonb('common_side_effects').$type<string[]>().notNull().default([]),
    contraindications: jsonb('contraindications').$type<string[]>().notNull().default([]),
    specialPrecautions: jsonb('special_precautions').$type<string[]>().notNull().default([]),
    drugInteractions: jsonb('drug_interactions').$type<string[]>().notNull().default([]),
    pregnancyWarning: text('pregnancy_warning').notNull().default(''),
    seekDoctorWhen: jsonb('seek_doctor_when').$type<string[]>().notNull().default([]),
    references: jsonb('references').$type<ScientificReference[]>().notNull().default([]),
    validated: boolean('validated').notNull().default(false),
    validationStatus: text('validation_status').notNull().default('pending_review'),
    validatedBy: text('validated_by').notNull().default(''),
    validatedAt: timestamp('validated_at', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_medications_validated').on(table.validated),
    index('idx_medications_category').on(table.category),
  ]
);

export const knowledgeBaseEntries = pgTable(
  'knowledge_base_entries',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    source: text('source').notNull(),
    category: text('category').notNull(),
    content: text('content').notNull(),
    references: jsonb('references').$type<ScientificReference[]>().notNull().default([]),
    active: boolean('active').notNull().default(true),
    validationStatus: text('validation_status').notNull().default('pending_review'),
    reviewedBy: text('reviewed_by').notNull().default(''),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_kb_active').on(table.active),
    index('idx_kb_category').on(table.category),
  ]
);

export const contentRevisions = pgTable(
  'content_revisions',
  {
    id: text('id').primaryKey(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
    entityTitle: text('entity_title').notNull(),
    action: text('action').notNull(),
    changedBy: text('changed_by').notNull(),
    summary: text('summary').notNull(),
    previousValidated: boolean('previous_validated').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_revisions_entity').on(table.entityId)]
);

export const flaggedConversations = pgTable(
  'flagged_conversations',
  {
    id: text('id').primaryKey(),
    respondentId: text('respondent_id').references(() => respondents.id, { onDelete: 'set null' }),
    respondentCode: text('respondent_code').notNull(),
    userMessage: text('user_message').notNull(),
    aiResponse: text('ai_response').notNull(),
    flagReason: text('flag_reason').notNull(),
    severity: text('severity').notNull(),
    status: text('status').notNull().default('pending'),
    reviewerNotes: text('reviewer_notes').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_flagged_status').on(table.status),
    index('idx_flagged_code').on(table.respondentCode),
  ]
);

export const chatMessages = pgTable(
  'chat_messages',
  {
    id: text('id').primaryKey(),
    respondentId: text('respondent_id')
      .notNull()
      .references(() => respondents.id, { onDelete: 'cascade' }),
    respondentCode: text('respondent_code').notNull(),
    role: text('role').notNull(),
    content: text('content').notNull(),
    sources: jsonb('sources').$type<ChatSourceCitation[]>().notNull().default([]),
    disclaimer: text('disclaimer').notNull().default(''),
    isEmergency: boolean('is_emergency').notNull().default(false),
    emergencyGuidance: text('emergency_guidance').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_chat_respondent_created').on(table.respondentId, table.createdAt),
  ]
);

export const activityLogs = pgTable(
  'activity_logs',
  {
    id: text('id').primaryKey(),
    respondentId: text('respondent_id').references(() => respondents.id, { onDelete: 'set null' }),
    respondentCode: text('respondent_code').notNull(),
    action: text('action').notNull(),
    detail: text('detail').notNull(),
    timestamp: timestamp('timestamp', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_activity_code').on(table.respondentCode),
    index('idx_activity_timestamp').on(table.timestamp),
    index('idx_activity_action').on(table.action),
  ]
);

export const revokedTokens = pgTable(
  'revoked_tokens',
  {
    jti: text('jti').primaryKey(),
    role: text('role').notNull(),
    subject: text('subject').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_revoked_expires').on(table.expiresAt)]
);

export const healthArticles = pgTable(
  'health_articles',
  {
    id: text('id').primaryKey(),
    order: integer('order').notNull(),
    category: text('category').notNull(),
    title: text('title').notNull(),
    summary: text('summary').notNull(),
    content: jsonb('content').$type<string[]>().notNull().default([]),
    keyPoints: jsonb('key_points').$type<string[]>().notNull().default([]),
    readTimeMinutes: integer('read_time_minutes').notNull().default(3),
    imageUrl: text('image_url').notNull(),
    imageAlt: text('image_alt').notNull(),
    references: jsonb('references').$type<ScientificReference[]>().notNull().default([]),
    published: boolean('published').notNull().default(true),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_articles_published').on(table.published),
    index('idx_articles_order').on(table.order),
  ]
);

export const dailyHealthTips = pgTable(
  'daily_health_tips',
  {
    id: text('id').primaryKey(),
    order: integer('order').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    category: text('category').notNull(),
    source: text('source').notNull(),
    active: boolean('active').notNull().default(true),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_tips_active').on(table.active),
    index('idx_tips_order').on(table.order),
  ]
);

export const adminAuth = pgTable('admin_auth', {
  id: text('id').primaryKey(),
  salt: text('salt').notNull(),
  hash: text('hash').notNull(),
  tokenVersion: integer('token_version').notNull().default(1),
  claimedAt: timestamp('claimed_at', { withTimezone: true }).notNull(),
});

export const bloodPressureLogs = pgTable(
  'blood_pressure_logs',
  {
    id: text('id').primaryKey(),
    respondentId: text('respondent_id').references(() => respondents.id, { onDelete: 'set null' }),
    respondentCode: text('respondent_code').notNull(),
    systolic: integer('systolic').notNull(),
    diastolic: integer('diastolic').notNull(),
    pulse: integer('pulse'),
    period: text('period').notNull(),
    notes: text('notes').notNull().default(''),
    classification: text('classification').notNull(),
    isAlert: boolean('is_alert').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_bp_logs_code').on(table.respondentCode),
    index('idx_bp_logs_alert').on(table.isAlert),
  ]
);

export const medicationSchedules = pgTable(
  'medication_schedules',
  {
    id: text('id').primaryKey(),
    respondentId: text('respondent_id').references(() => respondents.id, { onDelete: 'set null' }),
    respondentCode: text('respondent_code').notNull(),
    drugName: text('drug_name').notNull(),
    doseLabel: text('dose_label').notNull(),
    timeOfDay: text('time_of_day').notNull(),
    mealRule: text('meal_rule').notNull(),
    soundId: text('sound_id').notNull().default('chime-soft'),
    enabled: boolean('enabled').notNull().default(true),
    lastTakenDate: text('last_taken_date'),
    takenHistoryDates: jsonb('taken_history_dates').$type<string[]>().notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_med_schedules_code').on(table.respondentCode)]
);

export const referenceBooks = pgTable('reference_books', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  authorOrPublisher: text('author_or_publisher').notNull(),
  year: integer('year').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull(),
  fileSizeBytes: integer('file_size_bytes').notNull(),
  pageCount: integer('page_count').notNull(),
  storedFileName: text('stored_file_name').notNull(),
  extractedCharCount: integer('extracted_char_count').notNull(),
  chunks: jsonb('chunks').$type<{ id: string; index: number; label: string; pageNumber?: number; text: string }[]>().notNull().default([]),
  activeForAi: boolean('active_for_ai').notNull().default(true),
  showAsReference: boolean('show_as_reference').notNull().default(true),
  usedAsModuleBasis: boolean('used_as_module_basis').notNull().default(false),
  validationStatus: text('validation_status').notNull().default('pending_review'),
  reviewedBy: text('reviewed_by').notNull().default(''),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  uploadedAt: timestamp('uploaded_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const appStateSnapshots = pgTable('app_state_snapshots', {
  id: text('id').primaryKey(),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const respondentsRelations = relations(respondents, ({ many }) => ({
  consentAudits: many(consentAuditLogs),
  flaggedConversations: many(flaggedConversations),
  chatMessages: many(chatMessages),
  activityLogs: many(activityLogs),
}));

export const consentAuditLogsRelations = relations(consentAuditLogs, ({ one }) => ({
  respondent: one(respondents, {
    fields: [consentAuditLogs.respondentId],
    references: [respondents.id],
  }),
}));

export const flaggedConversationsRelations = relations(flaggedConversations, ({ one }) => ({
  respondent: one(respondents, {
    fields: [flaggedConversations.respondentId],
    references: [respondents.id],
  }),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  respondent: one(respondents, {
    fields: [chatMessages.respondentId],
    references: [respondents.id],
  }),
}));

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  respondent: one(respondents, {
    fields: [activityLogs.respondentId],
    references: [respondents.id],
  }),
}));
