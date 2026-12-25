import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, HeartPulse, PlayCircle, Video, ExternalLink } from 'lucide-react';
import { EducationPage } from '../../pages/EducationPage';
import { HypertensionGuideSection } from './HypertensionGuideSection';
import { portalFetch } from '../../utils/portalApi';
import { getSafeExternalUrl, getYoutubeEmbedUrl, isDirectVideoUrl } from '../../utils/youtube';
import type { EducationVideo } from '../../types';

interface EducationVideoClient extends Omit<EducationVideo, 'viewerCodes'> {
  viewerCodes?: string[];
  watchedByMe?: boolean;
}

interface EducationPortalViewProps {
  token: string;
  role: 'admin' | 'patient';
  onOpenSurvey?: () => void;
}

export const EducationPortalView: React.FC<EducationPortalViewProps> = ({
  token,
  role,
  onOpenSurvey,
}) => {
  const [tab, setTab] = useState<'guide' | 'articles' | 'videos'>('guide');
  const [videos, setVideos] = useState<EducationVideoClient[]>([]);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<EducationVideoClient | null>(null);
  const [catFilter, setCatFilter] = useState<string>('Semua');

  const loadVideos = useCallback(async () => {
    setLoadingVideos(true);
    try {
      const res = await portalFetch<{ videos: EducationVideoClient[] }>('/api/portal/videos', token);
      setVideos(res.videos || []);
    } catch {
      setVideos([]);
    } finally {
      setLoadingVideos(false);
    }
  }, [token]);

  useEffect(() => {
    loadVideos();
  }, [loadVideos]);

  const handleWatchVideo = async (video: EducationVideoClient) => {
    setSelectedVideo(video);
    try {
      await portalFetch(`/api/portal/videos/${video.id}/watch`, token, { method: 'POST' });
      setVideos((prev) =>
        prev.map((v) =>
          v.id === video.id
            ? { ...v, viewCount: (v.viewCount || 0) + 1, watchedByMe: true }
            : v
        )
      );
    } catch {
      // Non-blocking watch log
    }
  };

  const categories = [
    'Semua',
    'Dasar Hipertensi',
    'Kepatuhan Obat',
    'Pola Hidup',
    'Efek Samping',
    'Kegawatdaruratan',
  ];

  const filteredVideos = videos.filter((v) => catFilter === 'Semua' || v.category === catFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setTab('guide')}
          className={`min-h-[42px] px-4 rounded-xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-all ${
            tab === 'guide'
              ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white shadow-sm'
              : 'bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-[#DCE6F7]/45'
          }`}
        >
          <HeartPulse className="w-4 h-4" />
          Informasi Lengkap Hipertensi
        </button>
        <button
          type="button"
          onClick={() => setTab('articles')}
          className={`min-h-[42px] px-4 rounded-xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-all ${
            tab === 'articles'
              ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white shadow-sm'
              : 'bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-[#DCE6F7]/45'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Modul Bacaan &amp; Progres
        </button>
        <button
          type="button"
          onClick={() => setTab('videos')}
          className={`min-h-[42px] px-4 rounded-xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-all ${
            tab === 'videos'
              ? 'bg-[#2F3A55] dark:bg-[#8DA5D1] text-white shadow-sm'
              : 'bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-[#DCE6F7]/45'
          }`}
        >
          <Video className="w-4 h-4" />
          Video Edukasi ({videos.length})
        </button>
      </div>

      {tab === 'guide' && <HypertensionGuideSection />}

      {tab === 'articles' && (
        <EducationPage
          token={role === 'patient' ? token : null}
          onOpenSurvey={role === 'patient' ? onOpenSurvey : undefined}
        />
      )}

      {tab === 'videos' && (
        <div className="space-y-5">
          {/* Category Filter */}
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCatFilter(c)}
                className={`min-h-[38px] px-3.5 rounded-xl text-sm font-medium border cursor-pointer ${
                  catFilter === c
                    ? 'bg-[#2F3A55] border-[#2F3A55] text-white'
                    : 'bg-white dark:bg-[#161E2E] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-[#DCE6F7]/45 dark:hover:bg-slate-800'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {/* Active Video Player */}
          {selectedVideo && (() => {
            const embedUrl = getYoutubeEmbedUrl(selectedVideo.videoUrl);
            const isDirect = isDirectVideoUrl(selectedVideo.videoUrl);
            const safeUrl = getSafeExternalUrl(selectedVideo.videoUrl);
            return (
              <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 space-y-4">
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-900">
                  {embedUrl ? (
                    <iframe
                      src={embedUrl}
                      title={selectedVideo.title}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : isDirect && safeUrl ? (
                    <video src={safeUrl} controls className="w-full h-full object-contain" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-white p-6 text-center gap-3">
                      <Video className="w-10 h-10 opacity-70" />
                      <p className="text-sm max-w-md">
                        Video ini dapat dibuka langsung melalui tautan sumber eksternal.
                      </p>
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3B4C6D] text-white text-sm font-semibold"
                        >
                          Buka Video
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#2F3A55] dark:text-[#8DA5D1]">
                      {selectedVideo.category} · {selectedVideo.durationLabel}
                    </p>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {selectedVideo.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl leading-relaxed">
                      {selectedVideo.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedVideo(null)}
                    className="min-h-[38px] px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer"
                  >
                    Tutup Pemutar
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Video Grid */}
          {loadingVideos ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="h-44 rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 animate-pulse" />
              <div className="h-44 rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 animate-pulse" />
            </div>
          ) : filteredVideos.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 p-8 text-center text-slate-500">
              Belum ada video edukasi pada kategori ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredVideos.map((v) => (
                <div
                  key={v.id}
                  className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200/90 dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-[#2F3A55] dark:text-[#8DA5D1]">
                        {v.category}
                      </span>
                      <span className="tabular-nums">
                        {v.durationLabel} · {v.viewCount || 0} tayangan
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                      {v.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {v.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-1">
                    {v.watchedByMe ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="w-4 h-4" />
                        Sudah ditonton
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">
                        {v.isExample ? 'Video Contoh' : 'Siap ditonton'}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleWatchVideo(v)}
                      className="min-h-[40px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#232D44] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <PlayCircle className="w-4 h-4" />
                      Tonton Video
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
