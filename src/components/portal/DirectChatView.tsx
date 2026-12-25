import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bot, MessageCircle, Send } from 'lucide-react';
import { formatWibTime, portalFetch } from '../../utils/portalApi';
import { ChatbotPage } from '../../pages/ChatbotPage';
import type { DirectChatMessage } from '../../types';

interface ChatThread {
  respondentId: string;
  respondentCode: string;
  name: string;
  subtitle: string;
  unreadCount: number;
  lastMessage: DirectChatMessage | null;
}

interface DirectChatViewProps {
  token: string;
  role: 'admin' | 'patient';
  currentPatientCode?: string;
  onUnreadUpdated?: (totalUnread: number) => void;
}

export const DirectChatView: React.FC<DirectChatViewProps> = ({
  token,
  role,
  currentPatientCode,
  onUnreadUpdated,
}) => {
  const [patientMode, setPatientMode] = useState<'apoteker' | 'ai'>('apoteker');
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeCode, setActiveCode] = useState<string>(currentPatientCode || '');
  const [messages, setMessages] = useState<DirectChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const onUnreadUpdatedRef = useRef(onUnreadUpdated);
  onUnreadUpdatedRef.current = onUnreadUpdated;

  const loadThreads = useCallback(async () => {
    try {
      const res = await portalFetch<{ threads: ChatThread[] }>('/api/portal/chat/threads', token);
      const list = res.threads || [];
      setThreads(list);
      if (!activeCode && list.length > 0) {
        setActiveCode(list[0].respondentCode);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar percakapan.');
    } finally {
      setLoadingThreads(false);
    }
  }, [token, activeCode]);

  const loadMessages = useCallback(
    async (code: string) => {
      if (!code) return;
      setLoadingMsgs(true);
      setError(null);
      try {
        const res = await portalFetch<{ messages: DirectChatMessage[] }>(
          `/api/portal/chat/messages/${encodeURIComponent(code)}`,
          token
        );
        setMessages(res.messages || []);
        setThreads((prev) =>
          prev.map((t) =>
            t.respondentCode.toUpperCase() === code.toUpperCase() ? { ...t, unreadCount: 0 } : t
          )
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat pesan.');
      } finally {
        setLoadingMsgs(false);
      }
    },
    [token]
  );

  useEffect(() => {
    if (loadingThreads) return;
    const totalUnread = threads.reduce((acc, t) => acc + (t.unreadCount || 0), 0);
    onUnreadUpdatedRef.current?.(totalUnread);
  }, [threads, loadingThreads]);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    if (activeCode) {
      loadMessages(activeCode);
    }
  }, [activeCode, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || !activeCode) return;
    setSending(true);
    setError(null);
    try {
      const res = await portalFetch<{ message: DirectChatMessage }>(
        `/api/portal/chat/messages/${encodeURIComponent(activeCode)}`,
        token,
        {
          method: 'POST',
          body: JSON.stringify({ content }),
        }
      );
      setMessages((prev) => [...prev, res.message]);
      setDraft('');
      setThreads((prev) =>
        prev.map((t) =>
          t.respondentCode.toUpperCase() === activeCode.toUpperCase()
            ? { ...t, lastMessage: res.message }
            : t
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim pesan.');
    } finally {
      setSending(false);
    }
  };

  const activeThread = threads.find(
    (t) => t.respondentCode.toUpperCase() === activeCode.toUpperCase()
  );

  return (
    <div className="space-y-4">
      {role === 'patient' && (
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <button
            type="button"
            onClick={() => setPatientMode('apoteker')}
            className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer ${
              patientMode === 'apoteker'
                ? 'bg-[#2F3A55] text-white'
                : 'bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <MessageCircle className="w-4 h-4" />
            Chat dengan Apoteker / Admin
          </button>
          <button
            type="button"
            onClick={() => setPatientMode('ai')}
            className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer ${
              patientMode === 'ai'
                ? 'bg-[#2F3A55] text-white'
                : 'bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Bot className="w-4 h-4" />
            Tanya Asisten AI Edukasi
          </button>
        </div>
      )}

      {role === 'patient' && patientMode === 'ai' && currentPatientCode ? (
        <ChatbotPage token={token} respondentCode={currentPatientCode} />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200/90 dark:border-slate-800 overflow-hidden grid grid-cols-1 md:grid-cols-[290px_1fr] min-h-[540px]">
          {/* Left Panel: Conversation List */}
          <div className="border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {role === 'admin' ? 'Daftar Percakapan Pasien' : 'Kontak Apoteker'}
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70 max-h-[240px] md:max-h-[500px]">
              {loadingThreads ? (
                <div className="p-4 text-sm text-slate-500">Memuat percakapan...</div>
              ) : threads.length === 0 ? (
                <div className="p-4 text-sm text-slate-500">Belum ada percakapan.</div>
              ) : (
                threads.map((t) => {
                  const isActive = t.respondentCode.toUpperCase() === activeCode.toUpperCase();
                  return (
                    <button
                      key={t.respondentCode}
                      type="button"
                      onClick={() => setActiveCode(t.respondentCode)}
                      className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#DCE6F7]/45 dark:bg-[#1E293D]'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {t.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {t.subtitle}
                          </p>
                        </div>
                        {t.unreadCount > 0 && (
                          <span className="tabular-nums text-xs font-bold px-2 py-0.5 rounded-md bg-rose-600 text-white shrink-0">
                            {t.unreadCount}
                          </span>
                        )}
                      </div>
                      {t.lastMessage && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 truncate mt-1.5">
                          {t.lastMessage.content}
                        </p>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Panel: Chat Window */}
          <div className="flex flex-col h-[540px]">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  {activeThread?.name || 'Pilih Percakapan'}
                </p>
                {activeThread && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {activeThread.subtitle}
                  </p>
                )}
              </div>
            </div>

            {error && (
              <div className="mx-4 mt-3 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-800 dark:text-rose-200">
                {error}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[#F7FAF9] dark:bg-[#0D181D]">
              {loadingMsgs ? (
                <div className="text-center text-sm text-slate-500 py-8">Memuat pesan...</div>
              ) : messages.length === 0 ? (
                <div className="text-center text-sm text-slate-500 py-10">
                  Belum ada pesan. Mulai percakapan di bawah.
                </div>
              ) : (
                messages.map((m) => {
                  const isMine =
                    (role === 'admin' && m.senderRole === 'admin') ||
                    (role === 'patient' && m.senderRole === 'patient');
                  return (
                    <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 text-[0.90625rem] leading-relaxed ${
                          isMine
                            ? 'bg-[#2F3A55] text-white rounded-br-sm'
                            : 'bg-white dark:bg-[#17282F] text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700 rounded-bl-sm'
                        }`}
                      >
                        <p className="text-[0.6875rem] font-semibold opacity-75 mb-0.5">
                          {m.senderName}
                        </p>
                        <p className="whitespace-pre-wrap break-words">{m.content}</p>
                        <p
                          className={`text-[0.6875rem] mt-1 text-right tabular-nums ${
                            isMine ? 'text-[#EBF0F7]' : 'text-slate-400'
                          }`}
                        >
                          {formatWibTime(m.createdAt)} WIB
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={handleSend}
              className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161E2E] flex items-center gap-2.5"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                disabled={!activeCode || sending}
                placeholder="Tulis pesan..."
                className="min-w-0 w-full flex-1 min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-[#5C6B8A]/40"
              />
              <button
                type="submit"
                disabled={!activeCode || !draft.trim() || sending}
                className="min-h-[44px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#232D44] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Kirim</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
