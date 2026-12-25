import React, { useState } from 'react';
import { History, ShieldCheck, MessageSquare } from 'lucide-react';
import type { ChatMessageRecord, ConsentAuditLog, ContentRevision } from '../types';

interface AdminAuditTabProps {
  revisions: ContentRevision[];
  consentAudits: ConsentAuditLog[];
  chatLogs: ChatMessageRecord[];
}

export const AdminAuditTab: React.FC<AdminAuditTabProps> = ({
  revisions,
  consentAudits,
  chatLogs,
}) => {
  const [subTab, setSubTab] = useState<'revisions' | 'consent' | 'chats'>('revisions');

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleString('id-ID', {
      timeZone: 'Asia/Jakarta',
      dateStyle: 'short',
      timeStyle: 'short',
    });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('revisions')}
          className={`inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
            subTab === 'revisions'
              ? 'bg-[#2F3A55] dark:bg-[#5C6B8A] text-white'
              : 'bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-[#8DA5D1]/18 text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D]'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Revisi Konten ({revisions.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('consent')}
          className={`inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
            subTab === 'consent'
              ? 'bg-[#2F3A55] dark:bg-[#5C6B8A] text-white'
              : 'bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-[#8DA5D1]/18 text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D]'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Audit Persetujuan ({consentAudits.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('chats')}
          className={`inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
            subTab === 'chats'
              ? 'bg-[#2F3A55] dark:bg-[#5C6B8A] text-white'
              : 'bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-[#8DA5D1]/18 text-[#2F3A55] dark:text-[#EBF0F7] hover:bg-[#E7E2DE]/60 dark:hover:bg-[#1E293D]'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Riwayat Tanya AI ({chatLogs.length})</span>
        </button>
      </div>

      {subTab === 'revisions' && (
        <div className="bg-white dark:bg-[#161E2E] rounded-2xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15">
            <h2 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
              Jejak Revisi Konten Klinis &amp; Knowledge Base
            </h2>
          </div>
          {revisions.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
              Belum ada catatan perubahan konten.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F5F6F3] dark:bg-[#1E293D] text-[#6E6F73] dark:text-[#A6B2C7]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Waktu (WIB)</th>
                    <th className="px-4 py-3 font-semibold">Entitas</th>
                    <th className="px-4 py-3 font-semibold">Aksi</th>
                    <th className="px-4 py-3 font-semibold">Pelaku</th>
                    <th className="px-4 py-3 font-semibold">Ringkasan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2F3A55]/10 dark:divide-[#8DA5D1]/15">
                  {revisions.map((rev) => (
                    <tr key={rev.id} className="hover:bg-[#F5F6F3]/60 dark:hover:bg-[#1E293D]/60">
                      <td className="px-4 py-3 text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums whitespace-nowrap">
                        {formatTime(rev.createdAt)}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#2F3A55] dark:text-[#EBF0F7]">
                        [{rev.entityType}] {rev.entityTitle}
                      </td>
                      <td className="px-4 py-3 text-[#5C6B8A] dark:text-[#8DA5D1] font-medium">{rev.action}</td>
                      <td className="px-4 py-3 text-[#2F3A55] dark:text-[#EBF0F7]">{rev.changedBy}</td>
                      <td className="px-4 py-3 text-[#6E6F73] dark:text-[#A6B2C7]">{rev.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {subTab === 'consent' && (
        <div className="bg-white dark:bg-[#161E2E] rounded-2xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15">
            <h2 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
              Audit Persetujuan &amp; Reset Persetujuan Responden
            </h2>
          </div>
          {consentAudits.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
              Belum ada aktivitas persetujuan tercatat.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F5F6F3] dark:bg-[#1E293D] text-[#6E6F73] dark:text-[#A6B2C7]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Waktu (WIB)</th>
                    <th className="px-4 py-3 font-semibold">Kode Responden</th>
                    <th className="px-4 py-3 font-semibold">Aksi</th>
                    <th className="px-4 py-3 font-semibold">Pelaku</th>
                    <th className="px-4 py-3 font-semibold">Alasan / Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2F3A55]/10 dark:divide-[#8DA5D1]/15">
                  {consentAudits.map((c) => (
                    <tr key={c.id} className="hover:bg-[#F5F6F3]/60 dark:hover:bg-[#1E293D]/60">
                      <td className="px-4 py-3 text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums whitespace-nowrap">
                        {formatTime(c.timestamp)}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                        {c.respondentCode}
                      </td>
                      <td className="px-4 py-3 text-[#5C6B8A] dark:text-[#8DA5D1] font-medium">
                        {c.action === 'accepted' ? 'Menyetujui' : 'Reset Persetujuan'}
                      </td>
                      <td className="px-4 py-3 text-[#2F3A55] dark:text-[#EBF0F7]">{c.actor}</td>
                      <td className="px-4 py-3 text-[#6E6F73] dark:text-[#A6B2C7]">{c.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {subTab === 'chats' && (
        <div className="bg-white dark:bg-[#161E2E] rounded-2xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15">
            <h2 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
              Riwayat Percakapan Tanya AI (Tersamar PII &amp; Anonim)
            </h2>
          </div>
          {chatLogs.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
              Belum ada riwayat percakapan Tanya AI.
            </p>
          ) : (
            <div className="divide-y divide-[#2F3A55]/10 dark:divide-[#8DA5D1]/15">
              {chatLogs.map((msg) => (
                <div key={msg.id} className="p-4 space-y-1.5 hover:bg-[#F5F6F3]/60 dark:hover:bg-[#1E293D]/60">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                      {msg.respondentCode} · {msg.role === 'user' ? 'Pasien' : 'Asisten AI'}
                      {msg.isEmergency ? ' · [DARURAT]' : ''}
                    </span>
                    <span className="text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums">{formatTime(msg.createdAt)}</span>
                  </div>
                  <p className="text-sm text-[#2F3A55] dark:text-[#EBF0F7]/90 leading-relaxed">{msg.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
