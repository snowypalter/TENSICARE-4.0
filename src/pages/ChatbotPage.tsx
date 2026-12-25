import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send,
  Bot,
  User,
  AlertTriangle,
  BookOpen,
  Info,
  PhoneCall,
  RefreshCw,
  RotateCcw,
  Shield,
  ExternalLink,
  Volume2,
  Square,
} from 'lucide-react';
import type { ChatMessageRecord, ChatSourceCitation, ChatTurn } from '../types';
import {
  isSpeechSupported,
  stopSpeech,
  subscribeSpeechStatus,
  toggleIndonesianSpeech,
} from '../utils/speechReader';

interface ChatbotPageProps {
  token: string;
  respondentCode: string;
}

interface ActiveBookMeta {
  id: string;
  title: string;
  authorOrPublisher: string;
  year: number;
  activeForAi: boolean;
}

type ChatMode = 'general' | 'medication' | 'lifestyle' | 'doctor_prep';

const STARTER_PROMPTS_BY_MODE: Record<ChatMode, string[]> = {
  general: [
    'Apa arti tekanan darah 140/90 mmHg menurut pedoman?',
    'Bagaimana cara mengukur tekanan darah yang benar di rumah?',
    'Apa tanda bahaya hipertensi yang harus segera ke IGD?',
    'Mengapa hipertensi perlu dikontrol meski tidak ada keluhan?',
  ],
  medication: [
    'Tolong jelaskan aturan pakai dan fungsi obat pada jadwal saya.',
    'Apakah Amlodipine aman diminum bersamaan dengan obat nyeri?',
    'Apa yang harus dilakukan bila lupa minum obat satu kali?',
    'Kapan waktu terbaik minum obat darah tinggi (pagi atau malam)?',
  ],
  lifestyle: [
    'Berapa batas aman konsumsi garam setiap hari (Diet DASH)?',
    'Menu makanan dan buah apa yang baik untuk menurunkan tensi?',
    'Olahraga ringan apa yang aman bagi pasien lansia hipertensi?',
    'Bagaimana cara mengelola stres dan tidur agar tensi lebih stabil?',
  ],
  doctor_prep: [
    'Bantu rangkum catatan tensi terakhir saya untuk kontrol dokter.',
    'Pertanyaan apa yang sebaiknya saya tanyakan ke dokter saat kontrol?',
    'Keluhan atau efek samping obat apa yang perlu dicatat untuk dokter?',
    'Kapan jadwal cek laboratorium fungsi ginjal atau elektrolit perlu dibahas?',
  ],
};

export const ChatbotPage: React.FC<ChatbotPageProps> = ({ token, respondentCode }) => {
  const buildWelcomeTurn = useCallback(
    (): ChatTurn => ({
      id: `welcome-${Date.now()}`,
      role: 'assistant',
      text: `Halo (${respondentCode}), saya asisten edukasi TensiCare. Anda dapat menanyakan informasi seputar hipertensi, cara ukur tekanan darah, pola hidup sehat, atau informasi umum obat antihipertensi.`,
      sources: [
        {
          id: 'KB:kb-1',
          title: 'Materi Edukasi Terkurasi TensiCare',
          source: 'Kemenkes RI & PERHI/InaSH',
        },
      ],
      disclaimer:
        'Jawaban AI bersifat edukatif dan bukan pengganti diagnosis atau saran medis langsung dari dokter.',
      timestamp: new Date().toISOString(),
    }),
    [respondentCode]
  );

  const [messages, setMessages] = useState<ChatTurn[]>([buildWelcomeTurn()]);
  const [activeBooks, setActiveBooks] = useState<ActiveBookMeta[]>([]);
  const [chatMode, setChatMode] = useState<ChatMode>('general');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [piiNotice, setPiiNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const speechSupported = isSpeechSupported();

  useEffect(() => {
    const unsub = subscribeSpeechStatus(setActiveSpeechId);
    return () => {
      unsub();
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/chat/history', {
      credentials: 'include',
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data || !Array.isArray(data.messages) || data.messages.length === 0) {
          return;
        }
        const restored: ChatTurn[] = (data.messages as ChatMessageRecord[]).map((m) => ({
          id: m.id,
          role: m.role,
          text: m.content,
          sources: m.sources,
          disclaimer: m.disclaimer,
          isEmergency: m.isEmergency,
          emergencyGuidance: m.emergencyGuidance,
          timestamp: m.createdAt,
        }));
        setMessages([buildWelcomeTurn(), ...restored]);
      })
      .catch(() => {});

    fetch('/api/books', {
      credentials: 'include',
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data || !Array.isArray(data.books)) return;
        setActiveBooks((data.books as ActiveBookMeta[]).filter((b) => b.activeForAi));
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [token, buildWelcomeTurn]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textToSend?: string, skipAppendingUserTurn = false) => {
    const clean = (textToSend ?? input).trim();
    if (!clean || sending) return;

    const userTurn: ChatTurn = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: clean,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = skipAppendingUserTurn ? messages : [...messages, userTurn];
    if (!skipAppendingUserTurn) {
      setMessages(nextHistory);
      if (!textToSend) setInput('');
    }
    setError(null);
    setLastFailedPrompt(null);
    setSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'TENSI-CARE',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: clean,
          mode: chatMode,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mendapatkan jawaban dari asisten AI.');
      }

      if (data.piiRedacted) {
        setPiiNotice(
          `Sistem menyamarkan otomatis data sensitif (${(data.detectedPiiTypes || []).join(', ')}) demi melindungi privasi Anda.`
        );
      } else {
        setPiiNotice(null);
      }

      const aiTurn: ChatTurn = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: data.answer,
        sources: data.sources,
        disclaimer: data.disclaimer,
        isEmergency: data.isEmergency,
        emergencyGuidance: data.emergencyGuidance,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiTurn]);
    } catch (err: unknown) {
      setLastFailedPrompt(clean);
      setError(
        err instanceof Error
          ? err.message
          : 'Layanan Tanya AI sedang mengalami kendala. Silakan coba kembali.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleNewConversation = () => {
    setMessages([buildWelcomeTurn()]);
    setError(null);
    setLastFailedPrompt(null);
    setPiiNotice(null);
  };

  const renderSourceItem = (src: string | ChatSourceCitation, index: number) => {
    if (typeof src === 'string') {
      return <li key={index}>• {src}</li>;
    }
    return (
      <li key={src.id || index} className="flex flex-wrap items-baseline gap-1.5">
        <span>
          • <span className="font-medium text-[#2F3A55] dark:text-[#EBF0F7]">{src.title}</span> ({src.source}
          {src.year ? `, ${src.year}` : ''})
        </span>
        {src.urlOrDoi && src.urlOrDoi.startsWith('https://') && (
          <a
            href={src.urlOrDoi}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[#5C6B8A] dark:text-[#8DA5D1] hover:text-[#2F3A55] dark:hover:text-[#EBF0F7] underline underline-offset-2"
          >
            <span>Tautan</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </li>
    );
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-4">
      {/* Medical Disclaimer & PII Privacy Banner */}
      <div className="rounded-2xl bg-[#E7E2DE]/70 dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-[#8DA5D1]/18 p-4 sm:p-5 space-y-2.5">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-[#2F3A55] dark:text-[#8DA5D1] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-[0.9375rem] sm:text-[1rem] text-[#2F3A55] dark:text-[#EBF0F7] leading-relaxed">
            <strong className="font-semibold">Informasi &amp; Batasan Medis:</strong> Tanya AI
            memberikan edukasi umum berdasarkan referensi klinis TensiCare. Fitur ini tidak
            mendiagnosis penyakit dan tidak mengubah resep dokter. Untuk kondisi darurat seperti
            nyeri dada, sesak napas, atau bengkak bibir/lidah, segera ke IGD atau hubungi{' '}
            <strong>119</strong>.
          </p>
        </div>
        <div className="flex items-start gap-3 pt-2 border-t border-[#2F3A55]/10 dark:border-[#8DA5D1]/15">
          <Shield className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
            <strong>Perlindungan Privasi &amp; Konteks Anonim:</strong> Jangan masukkan nama lengkap, NIK, alamat rumah, atau nomor telepon. Tanya AI membaca catatan tensi &amp; jadwal obat terakhir Anda secara anonim agar penjelasan lebih sesuai kebutuhan.
          </p>
        </div>
        {activeBooks.length > 0 && (
          <div className="flex items-start gap-3 pt-2 border-t border-[#2F3A55]/10 dark:border-[#8DA5D1]/15">
            <BookOpen className="w-4 h-4 text-[#2F3A55] dark:text-[#8DA5D1] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm text-[#2F3A55] dark:text-[#EBF0F7]">
              <strong>Buku Acuan Aktif AI:</strong>{' '}
              {activeBooks
                .map((b) => `${b.title} (${b.authorOrPublisher}, ${b.year})`)
                .join(' · ')}
            </p>
          </div>
        )}
      </div>

      {piiNotice && (
        <div
          role="status"
          className="rounded-xl bg-[#2F3A55] dark:bg-[#1E293D] border border-transparent dark:border-[#8DA5D1]/25 text-[#F5F6F3] dark:text-[#EBF0F7] px-4 py-3 text-sm flex items-center gap-2.5"
        >
          <Shield className="w-4 h-4 shrink-0 text-[#E7E2DE] dark:text-[#8DA5D1]" />
          <span>{piiNotice}</span>
        </div>
      )}

      {/* Chat Container */}
      <div className="bg-white dark:bg-[#161E2E] rounded-3xl border border-[#2F3A55]/12 dark:border-[#8DA5D1]/18 shadow-[0_12px_36px_-14px_rgba(47,58,85,0.12)] dark:shadow-none overflow-hidden flex flex-col min-h-[540px] max-h-[75vh]">
        {/* Header */}
        <div className="px-4 sm:px-7 py-4 border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 bg-[#F5F6F3] dark:bg-[#1E293D] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#2F3A55] dark:bg-[#5C6B8A] text-[#F5F6F3] dark:text-white flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-snug">Tanya AI TensiCare</h1>
              <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7] leading-snug">Asisten Edukasi Hipertensi Terpandu</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-sm font-medium text-[#5C6B8A] dark:text-[#8DA5D1] tabular-nums hidden sm:inline mr-2">
              Kode {respondentCode}
            </span>
            <button
              type="button"
              onClick={handleNewConversation}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl bg-white dark:bg-[#161E2E] hover:bg-[#E7E2DE]/65 dark:hover:bg-[#27354D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-sm font-semibold text-[#2F3A55] dark:text-[#EBF0F7] transition-colors cursor-pointer sm:whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Percakapan Baru</span>
            </button>
          </div>
        </div>

        {/* Chat Mode Selector Pills */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 bg-white dark:bg-[#161E2E] flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#6E6F73] dark:text-[#A6B2C7] mr-1">Mode Tanya AI:</span>
          {[
            { id: 'general', label: 'Edukasi Umum' },
            { id: 'medication', label: 'Obat & Interaksi' },
            { id: 'lifestyle', label: 'Diet & Gaya Hidup' },
            { id: 'doctor_prep', label: 'Persiapan Kontrol' },
          ].map((m) => {
            const active = chatMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setChatMode(m.id as ChatMode)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white dark:text-[#0E1420] shadow-xs'
                    : 'bg-[#F5F6F3] dark:bg-[#1E293D] text-[#6E6F73] dark:text-[#A6B2C7] hover:bg-[#E7E2DE]/70 dark:hover:bg-[#25334C]'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[#F5F6F3]/45 dark:bg-[#0E1420]/70">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-9 h-9 rounded-xl bg-[#E7E2DE] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#8DA5D1] flex items-center justify-center shrink-0 mt-1">
                    <Bot className="w-5 h-5" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] sm:max-w-[78%] space-y-3 rounded-2xl p-4 sm:p-5 ${
                    isUser
                      ? 'bg-[#2F3A55] dark:bg-[#5C6B8A] text-[#F5F6F3] dark:text-white'
                      : 'bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-[#8DA5D1]/18 text-[#2F3A55] dark:text-[#EBF0F7] shadow-[0_4px_14px_-6px_rgba(47,58,85,0.08)] dark:shadow-none'
                  }`}
                >
                  {!isUser && msg.isEmergency && (
                    <div
                      role="alert"
                      className="rounded-xl bg-[#2F3A55] dark:bg-rose-950/80 text-[#F5F6F3] p-4 space-y-2 border border-[#2F3A55] dark:border-rose-400/35"
                    >
                      <div className="flex items-center gap-2 font-bold text-base">
                        <AlertTriangle className="w-5 h-5 text-[#E7E2DE] dark:text-rose-200 shrink-0" />
                        <span>Peringatan Tanda Bahaya Medis</span>
                      </div>
                      <p className="text-[0.9375rem] text-[#E7E2DE] dark:text-rose-100 leading-relaxed">
                        {msg.emergencyGuidance ||
                          'Gejala yang Anda sebutkan memerlukan pemeriksaan medis segera. Harap kunjungi IGD terdekat atau hubungi layanan darurat 119.'}
                      </p>
                      <div className="inline-flex items-center gap-2 text-sm font-semibold text-white pt-1">
                        <PhoneCall className="w-4 h-4" />
                        <span>Layanan Darurat Medis Nasional: 119</span>
                      </div>
                    </div>
                  )}

                  <p className="text-[1rem] sm:text-[1.0625rem] leading-relaxed whitespace-pre-line">
                    {msg.text}
                  </p>

                  {!isUser && msg.sources && msg.sources.length > 0 && (
                    <div className="pt-3 border-t border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 space-y-1.5">
                      <p className="text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1] flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5" />
                        Sumber Referensi Terkurasi:
                      </p>
                      <ul className="space-y-1 text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
                        {msg.sources.map((src, i) => renderSourceItem(src, i))}
                      </ul>
                    </div>
                  )}

                  {!isUser && msg.disclaimer && (
                    <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] italic pt-1">{msg.disclaimer}</p>
                  )}

                  {!isUser && speechSupported && (
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => toggleIndonesianSpeech(`chat-${msg.id}`, msg.text)}
                        className={`inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                          activeSpeechId === `chat-${msg.id}`
                            ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] border-[#2F3A55] text-white dark:text-[#0E1420]'
                            : 'bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] border-[#2F3A55]/12 dark:border-[#8DA5D1]/20 text-[#2F3A55] dark:text-[#EBF0F7]'
                        }`}
                      >
                        {activeSpeechId === `chat-${msg.id}` ? (
                          <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{activeSpeechId === `chat-${msg.id}` ? 'Hentikan' : 'Bacakan'}</span>
                      </button>
                    </div>
                  )}
                </div>

                {isUser && (
                  <div className="w-9 h-9 rounded-xl bg-[#5C6B8A] text-[#F5F6F3] flex items-center justify-center shrink-0 mt-1">
                    <User className="w-5 h-5" />
                  </div>
                )}
              </div>
            );
          })}

          {sending && (
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#E7E2DE] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#8DA5D1] flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-[#8DA5D1]/18 px-5 py-4 text-[1rem] text-[#6E6F73] dark:text-[#A6B2C7]">
                Sedang menyusun jawaban dari referensi klinis...
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Mode-Adapted Starter Prompts */}
        <div className="px-4 sm:px-6 py-3 border-t border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 bg-white dark:bg-[#161E2E] flex flex-wrap gap-2">
          {STARTER_PROMPTS_BY_MODE[chatMode].map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={sending}
              onClick={() => sendMessage(prompt)}
              className="px-3.5 py-2 min-h-[44px] rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE]/70 dark:hover:bg-[#27354D] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 text-sm text-[#2F3A55] dark:text-[#EBF0F7] font-medium transition-colors cursor-pointer disabled:opacity-50 text-left"
            >
              {prompt}
            </button>
          ))}
        </div>

        {error && (
          <div
            role="alert"
            className="mx-4 sm:mx-6 mb-2 p-3.5 rounded-xl bg-[#2F3A55]/8 dark:bg-[#1E293D] border border-[#2F3A55]/20 dark:border-[#8DA5D1]/25 text-sm text-[#2F3A55] dark:text-[#EBF0F7] flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            {lastFailedPrompt && (
              <button
                type="button"
                onClick={() => sendMessage(lastFailedPrompt, true)}
                disabled={sending}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-lg bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] text-white text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Coba Ulang</span>
              </button>
            )}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-4 sm:p-5 border-t border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 bg-white dark:bg-[#161E2E] space-y-2"
        >
          <div className="flex items-center gap-3">
            <label htmlFor="chat-input" className="sr-only">
              Tulis pertanyaan Anda seputar hipertensi
            </label>
            <input
              id="chat-input"
              type="text"
              maxLength={1000}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tulis pertanyaan tentang hipertensi atau obat Anda..."
              disabled={sending}
              className="min-w-0 w-full flex-1 min-h-[50px] px-4 rounded-2xl bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-[#8DA5D1]/25 text-[1rem] text-[#2F3A55] dark:text-[#EBF0F7] placeholder:text-[#6E6F73]/75 dark:placeholder:text-[#A6B2C7]/60 focus:outline-none focus:ring-2 focus:ring-[#5C6B8A] dark:focus:ring-[#8DA5D1]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="min-h-[50px] px-5 rounded-2xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#5C6B8A] dark:hover:bg-[#7184A8] disabled:opacity-45 text-[#F5F6F3] dark:text-white font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Kirim</span>
            </button>
          </div>
          <div className="flex justify-end text-xs text-[#6E6F73] dark:text-[#A6B2C7] tabular-nums">
            <span>{input.length}/1000 karakter</span>
          </div>
        </form>
      </div>
    </div>
  );
};
