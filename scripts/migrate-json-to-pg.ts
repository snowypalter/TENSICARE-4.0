import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { getDbClient, isPostgresConfigured, createPool } from '../src/db/index.ts';
import {
  respondents,
  consentAuditLogs,
  educationModules,
  medications,
  knowledgeBaseEntries,
  contentRevisions,
  flaggedConversations,
  chatMessages,
  activityLogs,
  revokedTokens,
  adminAuth,
} from '../src/db/schema.ts';
import type { TensiCareDB } from '../src/types.ts';

async function main() {
  if (!isPostgresConfigured()) {
    console.error(
      'ERROR: Variabel environment PostgreSQL belum lengkap (SQL_HOST, SQL_DB_NAME, SQL_USER, SQL_PASSWORD).'
    );
    process.exit(1);
  }

  const jsonPath = path.resolve(process.cwd(), 'data', 'tensicare-db.json');
  if (!fs.existsSync(jsonPath)) {
    console.error(`ERROR: File sumber tidak ditemukan di ${jsonPath}`);
    process.exit(1);
  }

  // Backup JSON before migrating
  const backupDir = path.resolve(process.cwd(), 'backups', 'pre-pg-migration');
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFile = path.join(backupDir, `tensicare-db-${stamp}.json`);
  fs.copyFileSync(jsonPath, backupFile);
  console.log(`Backup JSON dibuat di: ${backupFile}`);

  const raw = fs.readFileSync(jsonPath, 'utf-8');
  const source = JSON.parse(raw) as TensiCareDB;

  const db = getDbClient();

  await db.transaction(async (tx) => {
    const codeToRespId = new Map<string, string>();

    for (const r of source.respondents || []) {
      codeToRespId.set(r.code.toUpperCase(), r.id);
      await tx
        .insert(respondents)
        .values({
          id: r.id,
          code: r.code.toUpperCase(),
          label: r.label,
          ageGroup: r.ageGroup,
          gender: r.gender,
          status: r.status,
          consented: r.consented,
          consentedAt: r.consentedAt ? new Date(r.consentedAt) : null,
          lastActiveAt: r.lastActiveAt ? new Date(r.lastActiveAt) : null,
          pretestScore: r.pretestScore,
          posttestScore: r.posttestScore,
          scoreNotes: r.scoreNotes || '',
          completedModules: r.completedModules || [],
          tokenVersion: r.tokenVersion ?? 1,
          createdAt: r.createdAt ? new Date(r.createdAt) : new Date(),
        })
        .onConflictDoUpdate({
          target: respondents.id,
          set: {
            code: r.code.toUpperCase(),
            label: r.label,
            ageGroup: r.ageGroup,
            gender: r.gender,
            status: r.status,
            consented: r.consented,
            consentedAt: r.consentedAt ? new Date(r.consentedAt) : null,
            lastActiveAt: r.lastActiveAt ? new Date(r.lastActiveAt) : null,
            pretestScore: r.pretestScore,
            posttestScore: r.posttestScore,
            scoreNotes: r.scoreNotes || '',
            completedModules: r.completedModules || [],
            tokenVersion: r.tokenVersion ?? 1,
          },
        });
    }

    for (const c of source.consentAuditLogs || []) {
      await tx
        .insert(consentAuditLogs)
        .values({
          id: c.id,
          respondentId: c.respondentId,
          respondentCode: c.respondentCode,
          action: c.action,
          actor: c.actor,
          reason: c.reason || '',
          timestamp: c.timestamp ? new Date(c.timestamp) : new Date(),
        })
        .onConflictDoNothing();
    }

    for (const m of source.educationModules || []) {
      await tx
        .insert(educationModules)
        .values({
          id: m.id,
          order: m.order,
          title: m.title,
          subtitle: m.subtitle,
          summary: m.summary,
          content: m.content || [],
          keyTakeaways: m.keyTakeaways || [],
          imageUrl: m.imageUrl,
          imageAlt: m.imageAlt,
          references: m.references || [],
          validated: m.validated,
          validationStatus: m.validationStatus || (m.validated ? 'validated' : 'pending_review'),
          validatedBy: m.validatedBy || '',
          validatedAt: m.validatedAt ? new Date(m.validatedAt) : null,
          updatedAt: m.updatedAt ? new Date(m.updatedAt) : new Date(),
        })
        .onConflictDoUpdate({
          target: educationModules.id,
          set: {
            order: m.order,
            title: m.title,
            subtitle: m.subtitle,
            summary: m.summary,
            content: m.content || [],
            keyTakeaways: m.keyTakeaways || [],
            imageUrl: m.imageUrl,
            imageAlt: m.imageAlt,
            references: m.references || [],
            validated: m.validated,
            validationStatus: m.validationStatus || (m.validated ? 'validated' : 'pending_review'),
            validatedBy: m.validatedBy || '',
            validatedAt: m.validatedAt ? new Date(m.validatedAt) : null,
            updatedAt: m.updatedAt ? new Date(m.updatedAt) : new Date(),
          },
        });
    }

    for (const med of source.medications || []) {
      await tx
        .insert(medications)
        .values({
          id: med.id,
          name: med.name,
          genericName: med.genericName,
          category: med.category,
          capsuleVariant: med.capsuleVariant,
          shortSummary: med.shortSummary,
          indication: med.indication || '',
          mechanism: med.mechanism,
          generalUsage: med.generalUsage,
          commonSideEffects: med.commonSideEffects || [],
          contraindications: med.contraindications || [],
          specialPrecautions: med.specialPrecautions || [],
          drugInteractions: med.drugInteractions || [],
          pregnancyWarning: med.pregnancyWarning || '',
          seekDoctorWhen: med.seekDoctorWhen || [],
          references: med.references || [],
          validated: med.validated,
          validationStatus:
            med.validationStatus || (med.validated ? 'validated' : 'pending_review'),
          validatedBy: med.validatedBy || '',
          validatedAt: med.validatedAt ? new Date(med.validatedAt) : null,
          updatedAt: med.updatedAt ? new Date(med.updatedAt) : new Date(),
        })
        .onConflictDoUpdate({
          target: medications.id,
          set: {
            name: med.name,
            genericName: med.genericName,
            category: med.category,
            capsuleVariant: med.capsuleVariant,
            shortSummary: med.shortSummary,
            indication: med.indication || '',
            mechanism: med.mechanism,
            generalUsage: med.generalUsage,
            commonSideEffects: med.commonSideEffects || [],
            contraindications: med.contraindications || [],
            specialPrecautions: med.specialPrecautions || [],
            drugInteractions: med.drugInteractions || [],
            pregnancyWarning: med.pregnancyWarning || '',
            seekDoctorWhen: med.seekDoctorWhen || [],
            references: med.references || [],
            validated: med.validated,
            validationStatus:
              med.validationStatus || (med.validated ? 'validated' : 'pending_review'),
            validatedBy: med.validatedBy || '',
            validatedAt: med.validatedAt ? new Date(med.validatedAt) : null,
            updatedAt: med.updatedAt ? new Date(med.updatedAt) : new Date(),
          },
        });
    }

    for (const kb of source.knowledgeBase || []) {
      await tx
        .insert(knowledgeBaseEntries)
        .values({
          id: kb.id,
          title: kb.title,
          source: kb.source,
          category: kb.category,
          content: kb.content,
          references: kb.references || [],
          active: kb.active,
          validationStatus: kb.validationStatus || 'pending_review',
          reviewedBy: kb.reviewedBy || '',
          reviewedAt: kb.reviewedAt ? new Date(kb.reviewedAt) : null,
          updatedAt: kb.updatedAt ? new Date(kb.updatedAt) : new Date(),
        })
        .onConflictDoUpdate({
          target: knowledgeBaseEntries.id,
          set: {
            title: kb.title,
            source: kb.source,
            category: kb.category,
            content: kb.content,
            references: kb.references || [],
            active: kb.active,
            validationStatus: kb.validationStatus || 'pending_review',
            reviewedBy: kb.reviewedBy || '',
            reviewedAt: kb.reviewedAt ? new Date(kb.reviewedAt) : null,
            updatedAt: kb.updatedAt ? new Date(kb.updatedAt) : new Date(),
          },
        });
    }

    for (const rev of source.contentRevisions || []) {
      await tx
        .insert(contentRevisions)
        .values({
          id: rev.id,
          entityType: rev.entityType,
          entityId: rev.entityId,
          entityTitle: rev.entityTitle,
          action: rev.action,
          changedBy: rev.changedBy,
          summary: rev.summary,
          previousValidated: rev.previousValidated,
          createdAt: rev.createdAt ? new Date(rev.createdAt) : new Date(),
        })
        .onConflictDoNothing();
    }

    for (const flag of source.flaggedConversations || []) {
      const respId = flag.respondentId || codeToRespId.get(flag.respondentCode.toUpperCase()) || null;
      await tx
        .insert(flaggedConversations)
        .values({
          id: flag.id,
          respondentId: respId,
          respondentCode: flag.respondentCode,
          userMessage: flag.userMessage,
          aiResponse: flag.aiResponse,
          flagReason: flag.flagReason,
          severity: flag.severity,
          status: flag.status,
          reviewerNotes: flag.reviewerNotes || '',
          createdAt: flag.createdAt ? new Date(flag.createdAt) : new Date(),
          reviewedAt: flag.reviewedAt ? new Date(flag.reviewedAt) : null,
        })
        .onConflictDoUpdate({
          target: flaggedConversations.id,
          set: {
            status: flag.status,
            reviewerNotes: flag.reviewerNotes || '',
            reviewedAt: flag.reviewedAt ? new Date(flag.reviewedAt) : null,
          },
        });
    }

    for (const msg of source.chatMessages || []) {
      const respId = msg.respondentId || codeToRespId.get(msg.respondentCode.toUpperCase());
      if (!respId) continue;
      await tx
        .insert(chatMessages)
        .values({
          id: msg.id,
          respondentId: respId,
          respondentCode: msg.respondentCode,
          role: msg.role,
          content: msg.content,
          sources: msg.sources || [],
          disclaimer: msg.disclaimer || '',
          isEmergency: Boolean(msg.isEmergency),
          emergencyGuidance: msg.emergencyGuidance || '',
          createdAt: msg.createdAt ? new Date(msg.createdAt) : new Date(),
        })
        .onConflictDoNothing();
    }

    for (const act of source.activityLogs || []) {
      const respId = act.respondentId || codeToRespId.get(act.respondentCode.toUpperCase()) || null;
      await tx
        .insert(activityLogs)
        .values({
          id: act.id,
          respondentId: respId,
          respondentCode: act.respondentCode,
          action: act.action,
          detail: act.detail,
          timestamp: act.timestamp ? new Date(act.timestamp) : new Date(),
        })
        .onConflictDoNothing();
    }

    for (const tok of source.revokedTokens || []) {
      await tx
        .insert(revokedTokens)
        .values({
          jti: tok.jti,
          role: tok.role,
          subject: tok.subject,
          expiresAt: new Date(tok.expiresAt),
          revokedAt: new Date(tok.revokedAt),
        })
        .onConflictDoNothing();
    }

    if (source.adminAuth) {
      await tx
        .insert(adminAuth)
        .values({
          id: 'default',
          salt: source.adminAuth.salt,
          hash: source.adminAuth.hash,
          tokenVersion: source.adminAuth.tokenVersion ?? 1,
          claimedAt: new Date(source.adminAuth.claimedAt),
        })
        .onConflictDoUpdate({
          target: adminAuth.id,
          set: {
            salt: source.adminAuth.salt,
            hash: source.adminAuth.hash,
            tokenVersion: source.adminAuth.tokenVersion ?? 1,
            claimedAt: new Date(source.adminAuth.claimedAt),
          },
        });
    }
  });

  console.log('Migrasi data JSON -> PostgreSQL selesai dalam transaksi tunggal.');
  console.log('Jalankan `npm run db:verify` untuk memverifikasi konsistensi jumlah record & isi.');
  await createPool().end();
}

main().catch((err) => {
  console.error('Migrasi gagal (transaksi di-rollback):', err);
  process.exit(1);
});
