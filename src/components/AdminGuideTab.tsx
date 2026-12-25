import React from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  BookOpenCheck,
  Database,
  FileSpreadsheet,
  Flag,
  HeartPulse,
  History,
  LayoutDashboard,
  Newspaper,
  Pill,
  ShieldCheck,
  Users,
} from 'lucide-react';

interface AdminGuideTabProps {
  onJumpToTab?: (
    tab:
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
  ) => void;
}

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Siapkan Identitas Studi, Batch 30–100 Kode & Kartu QR',
    tabLabel: 'Responden',
    target: 'respondents' as const,
    reason:
      'Mengisi identitas penelitian & WA pendamping, membersihkan data contoh, membuat puluhan kode anonim (misalnya HTN-001 s.d. HTN-100) sekaligus, lalu mencetak Kartu QR A4 atau menyalin undangan WhatsApp tanpa NIK/nama lengkap.',
  },
  {
    step: '02',
    title: 'Unggah Buku Acuan Klinis & Aktifkan Knowledge Base',
    tabLabel: 'KB & Buku Acuan',
    target: 'kb' as const,
    reason:
      'Semua modul Edukasi dan asisten Tanya AI mengambil rujukan langsung dari Buku Acuan resmi (PDF/TXT/MD) agar informasi konsisten dan dapat dipertanggungjawabkan secara ilmiah.',
  },
  {
    step: '03',
    title: 'Susun & Validasi Konten Edukasi serta Monografi Obat',
    tabLabel: 'Monografi Obat',
    target: 'medications' as const,
    reason:
      'Materi baru atau yang baru diedit otomatis terkunci sebagai draf hingga Apoteker Klinis/Dokter menekan "Validasi & Publikasikan". Pasien tidak pernah membaca informasi obat yang belum ditinjau.',
  },
  {
    step: '04',
    title: 'Kelola Tips Sehat & Artikel Beranda',
    tabLabel: 'Artikel & Tips Beranda',
    target: 'home-content' as const,
    reason:
      'Menyajikan edukasi ringan berbasis bukti pada halaman depan pasien tanpa membuat tampilan terasa padat atau teknis.',
  },
  {
    step: '05',
    title: 'Pantau Tensi Berisiko & Percakapan AI Ditandai',
    tabLabel: 'Pantau Tensi & Obat',
    target: 'monitoring' as const,
    reason:
      'Mendeteksi segera jika responden mencatat tekanan darah darurat (>=180/120 atau <90/60 mmHg), lupa minum obat, atau menanyakan gejala gawat darurat di Tanya AI.',
  },
  {
    step: '06',
    title: 'Input Nilai Pretest/Posttest & Ekspor Laporan Excel',
    tabLabel: 'Skor & Ekspor',
    target: 'scores' as const,
    reason:
      'Menghitung selisih skor, N-Gain, statistik deskriptif, dan menghasilkan file Excel 5 lembar siap olah untuk analisis penelitian.',
  },
];

const MENU_GUIDE = [
  {
    id: 'overview' as const,
    name: 'Dashboard',
    icon: LayoutDashboard,
    purpose: 'Melihat ringkasan cepat kondisi harian penelitian dalam 1 layar.',
    whenToUse: 'Setiap awal hari kerja sebelum meninjau konten atau log pasien.',
    note: 'Perhatikan angka "Menunggu Validasi Konten", "Percakapan Perlu Tinjauan", dan peringatan tensi tinggi.',
  },
  {
    id: 'analytics' as const,
    name: 'Analitik Penelitian',
    icon: BarChart3,
    purpose: 'Menampilkan statistik deskriptif otomatis (Mean, SD, Median, Min/Max, Delta, N-Gain).',
    whenToUse: 'Saat evaluasi progres kohort atau penyusunan laporan hasil penelitian.',
    note: 'Pastikan skor pretest dan posttest sudah diinput di menu Skor & Ekspor.',
  },
  {
    id: 'monitoring' as const,
    name: 'Pantau Tensi & Obat',
    icon: HeartPulse,
    purpose: 'Memantau catatan tensi HBPM pasien, nilai berisiko tinggi, dan kepatuhan alarm obat.',
    whenToUse: 'Setiap hari oleh Apoteker/Peneliti untuk mengawasi keselamatan pasien.',
    note: 'Gunakan filter "Ada Peringatan Tensi" untuk langsung menyaring responden berisiko.',
  },
  {
    id: 'respondents' as const,
    name: 'Responden',
    icon: Users,
    purpose:
      'Mengatur identitas studi & WA pendamping, membuat kode batch 30–100 peserta, mencetak Kartu QR A4, dan menyalin undangan WA.',
    whenToUse: 'Sebelum uji coba dimulai, saat rekrutmen peserta baru, atau saat reset persetujuan.',
    note: 'Gunakan tombol "Bersihkan Data Contoh" sebelum uji coba agar rekap analitik peserta asli bersih dari R-001..R-006.',
  },
  {
    id: 'education' as const,
    name: 'Konten Edukasi',
    icon: BookOpen,
    purpose: 'Mengelola modul edukasi hipertensi terstruktur lengkap dengan paragraf dan poin kunci.',
    whenToUse: 'Saat menyusun kurikulum belajar pasien atau memperbarui materi dari buku acuan.',
    note: 'Mengedit teks modul terpublikasi otomatis menariknya kembali ke status Menunggu Validasi Medis.',
  },
  {
    id: 'medications' as const,
    name: 'Monografi Obat',
    icon: Pill,
    purpose: 'Mengisi lembar edukasi obat antihipertensi (indikasi, mekanisme, interaksi, tanda bahaya IGD).',
    whenToUse: 'Oleh Apoteker Klinis untuk menambah/memeriksa keakuratan monografi obat katalog pasien.',
    note: 'Untuk daftar poin (efek samping, interaksi, kontraindikasi), tulis 1 poin per baris (tekan Enter).',
  },
  {
    id: 'home-content' as const,
    name: 'Artikel & Tips Beranda',
    icon: Newspaper,
    purpose: 'Mengatur kartu Tips Sehat Hari Ini dan Artikel Kesehatan pada beranda publik pasien.',
    whenToUse: 'Untuk memperbarui edukasi singkat mingguan dan artikel bergambar di halaman Beranda.',
    note: 'Gunakan judul ringkas agar kartu di tablet dan ponsel pasien tetap rapi sejajar.',
  },
  {
    id: 'kb' as const,
    name: 'KB & Buku Acuan',
    icon: Database,
    purpose: 'Mengunggah PDF/TXT/MD pedoman klinis dan mengelola basis pengetahuan chatbot Tanya AI.',
    whenToUse: 'Saat menetapkan buku rujukan utama penelitian atau menambah jawaban tervalidasi untuk AI.',
    note: 'Centang "Jadikan acuan utama isi & modul Edukasi" agar seluruh modul merujuk ke buku tersebut.',
  },
  {
    id: 'flagged' as const,
    name: 'Percakapan Ditandai',
    icon: Flag,
    purpose: 'Meninjau pertanyaan pasien di Tanya AI yang memicu kata kunci darurat atau perhatian klinis.',
    whenToUse: 'Segera setelah muncul angka notifikasi merah/badge pada menu sidebar.',
    note: 'Tulis catatan tindak lanjut peneliti lalu klik "Tandai Sudah Ditinjau" sebagai dokumentasi etik.',
  },
  {
    id: 'activity' as const,
    name: 'Aktivitas',
    icon: Activity,
    purpose: 'Menampilkan kronologi seluruh interaksi pasien (login, baca modul, catat tensi, minum obat, kuis).',
    whenToUse: 'Untuk memeriksa apakah peserta benar-benar mengakses materi sesuai jadwal penelitian.',
    note: 'Gunakan kolom cari dan filter jenis aktivitas untuk melacak responden tertentu.',
  },
  {
    id: 'audit' as const,
    name: 'Audit & Riwayat',
    icon: History,
    purpose: 'Menyimpan jejak perubahan konten klinis, log persetujuan etik, dan transkrip Tanya AI.',
    whenToUse: 'Saat audit internal tim peneliti, pembimbing akademik, atau komite etik.',
    note: 'Seluruh entri tercatat otomatis beserta waktu WIB dan pelaku perubahan.',
  },
  {
    id: 'scores' as const,
    name: 'Skor & Ekspor',
    icon: FileSpreadsheet,
    purpose: 'Menginput nilai Pretest & Posttest eksternal (0–100) serta mengunduh file Excel 5 lembar.',
    whenToUse: 'Setelah responden menyelesaikan kuesioner pretest/posttest di luar aplikasi.',
    note: 'Sel Excel otomatis disanitasi terhadap formula berbahaya sebelum diunduh.',
  },
];

export const AdminGuideTab: React.FC<AdminGuideTabProps> = ({ onJumpToTab }) => {
  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#E7E2DE]/65 dark:bg-[#1E293D] rounded-2xl p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-2">
        <div className="flex items-center gap-2.5 text-[#2F3A55] dark:text-[#EBF0F7]">
          <BookOpenCheck className="w-6 h-6 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0" />
          <h2 className="text-xl font-bold">Panduan Penggunaan Dasbor Admin TensiCare</h2>
        </div>
        <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7] leading-relaxed max-w-3xl">
          Halaman ini disusun sebagai acuan standar bagi seluruh admin, peneliti, dan apoteker klinis
          agar pengelolaan data responden, validasi informasi obat, serta dokumentasi penelitian
          berjalan seragam, aman, dan sesuai kaidah etik klinis.
        </p>
      </div>

      {/* 30-100 Trial Rollout Quick Checklist */}
      <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            Checklist Persiapan Uji Coba (30–100 Pasien)
          </h3>
          {onJumpToTab && (
            <button
              type="button"
              onClick={() => onJumpToTab('respondents')}
              className="text-xs font-bold text-[#2F3A55] dark:text-[#8DA5D1] underline underline-offset-4 cursor-pointer"
            >
              Buka Tab Responden &rarr;
            </button>
          )}
        </div>
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs leading-relaxed">
          <li className="rounded-xl p-3.5 bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-white/10">
            <strong className="block text-[#2F3A55] dark:text-[#EBF0F7] mb-1">1. Bersihkan Data Contoh</strong>
            Klik <em>Bersihkan Data Contoh</em> di tab Responden untuk menghapus peserta demo R-001..R-006.
          </li>
          <li className="rounded-xl p-3.5 bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-white/10">
            <strong className="block text-[#2F3A55] dark:text-[#EBF0F7] mb-1">2. Isi Identitas &amp; WA</strong>
            Lengkapi nama peneliti, puskesmas/klinik, nomor etik KEPK, dan nomor WhatsApp pendamping.
          </li>
          <li className="rounded-xl p-3.5 bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-white/10">
            <strong className="block text-[#2F3A55] dark:text-[#EBF0F7] mb-1">3. Buat Batch 30–100 Kode</strong>
            Gunakan Generator Batch (misalnya awalan <span className="font-mono font-semibold">HTN</span>) untuk membuat semua kode sekali klik.
          </li>
          <li className="rounded-xl p-3.5 bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-white/10">
            <strong className="block text-[#2F3A55] dark:text-[#EBF0F7] mb-1">4. Cetak QR / Kirim WA</strong>
            Klik <em>Cetak Kartu QR (A4)</em> untuk dibagikan di klinik atau <em>Salin WA</em> untuk pasien daring.
          </li>
        </ol>
      </div>

      {/* Role Responsibility & Core Rationale */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5C6B8A] dark:text-[#8DA5D1]">
            Peran 1 · Apoteker Klinis
          </p>
          <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            Penjamin Mutu Informasi Obat
          </h3>
          <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7] leading-relaxed">
            Memeriksa dan memvalidasi Monografi Obat, Konten Edukasi, serta memantau catatan tensi
            berisiko tinggi dan interaksi obat sebelum dipublikasikan ke pasien.
          </p>
        </div>

        <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5C6B8A] dark:text-[#8DA5D1]">
            Peran 2 · Peneliti Utama
          </p>
          <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            Pengelola Kohort &amp; Analisis
          </h3>
          <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7] leading-relaxed">
            Membuat kode anonim responden, meninjau percakapan darurat, menginput nilai pretest dan
            posttest eksternal, lalu mengekspor data Excel untuk analisis statistik.
          </p>
        </div>

        <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5C6B8A] dark:text-[#8DA5D1]">
            Peran 3 · Admin Pengelola Konten
          </p>
          <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            Pemelihara Buku &amp; Beranda
          </h3>
          <p className="text-sm text-[#6E6F73] dark:text-[#A6B2C7] leading-relaxed">
            Mengunggah buku acuan PDF/TXT terbaru, menyusun draf awal modul, dan merawat Tips Sehat
            serta Artikel Kesehatan di halaman Beranda pasien.
          </p>
        </div>
      </div>

      {/* Step-by-step Workflow */}
      <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-4">
        <div>
          <h3 className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            Alur Kerja Standar (Urutan yang Dianjurkan)
          </h3>
          <p className="text-xs sm:text-sm text-[#6E6F73] dark:text-[#A6B2C7]">
            Ikuti urutan berikut agar setiap konten yang dibaca responden selalu tervalidasi dan
            terdokumentasi pada log audit.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {WORKFLOW_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-xl p-4 bg-[#F5F6F3] dark:bg-[#1E293D] border border-[#2F3A55]/10 dark:border-[#8DA5D1]/15 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#5C6B8A] dark:text-[#8DA5D1] tabular-nums">
                    LANGKAH {item.step}
                  </span>
                  {onJumpToTab && (
                    <button
                      type="button"
                      onClick={() => onJumpToTab(item.target)}
                      className="text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] hover:underline cursor-pointer"
                    >
                      Buka {item.tabLabel} &rarr;
                    </button>
                  )}
                </div>
                <h4 className="text-sm font-bold text-[#2F3A55] dark:text-[#EBF0F7]">{item.title}</h4>
                <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] leading-relaxed">
                  <strong className="text-[#2F3A55] dark:text-[#EBF0F7]">Mengapa penting:</strong>{' '}
                  {item.reason}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Menu-by-Menu Reference */}
      <div className="bg-white dark:bg-[#161E2E] rounded-2xl border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2F3A55]/10 dark:border-[#8DA5D1]/15">
          <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            Fungsi, Alasan, dan Aturan Tiap Menu Dasbor Admin
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F6F3] dark:bg-[#1E293D] text-[#6E6F73] dark:text-[#A6B2C7]">
              <tr>
                <th className="px-4 py-3 font-semibold">Menu</th>
                <th className="px-4 py-3 font-semibold">Tujuan Penggunaan</th>
                <th className="px-4 py-3 font-semibold">Kapan Digunakan</th>
                <th className="px-4 py-3 font-semibold">Aturan Penting</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2F3A55]/10 dark:divide-[#8DA5D1]/15">
              {MENU_GUIDE.map((row) => {
                const Icon = row.icon;
                return (
                  <tr key={row.id} className="hover:bg-[#F5F6F3]/60 dark:hover:bg-[#1E293D]/60 align-top">
                    <td className="px-4 py-3 whitespace-nowrap">
                      {onJumpToTab ? (
                        <button
                          type="button"
                          onClick={() => onJumpToTab(row.id)}
                          className="inline-flex items-center gap-2 font-semibold text-[#2F3A55] dark:text-[#EBF0F7] hover:underline cursor-pointer"
                        >
                          <Icon className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" />
                          <span>{row.name}</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-2 font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                          <Icon className="w-4 h-4 text-[#5C6B8A] dark:text-[#8DA5D1]" />
                          <span>{row.name}</span>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#2F3A55] dark:text-[#EBF0F7]">{row.purpose}</td>
                    <td className="px-4 py-3 text-[#6E6F73] dark:text-[#A6B2C7]">{row.whenToUse}</td>
                    <td className="px-4 py-3 text-[#6E6F73] dark:text-[#A6B2C7]">{row.note}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Clinical & Research Ethics Guardrails */}
      <div className="bg-white dark:bg-[#161E2E] rounded-2xl p-5 sm:p-6 border border-[#2F3A55]/10 dark:border-[#8DA5D1]/18 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#5C6B8A] dark:text-[#8DA5D1]" />
          <h3 className="text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            Aturan Keselamatan Pasien &amp; Etik Penelitian yang Wajib Dipatuhi Admin
          </h3>
        </div>
        <ul className="space-y-2 text-sm text-[#6E6F73] dark:text-[#A6B2C7] list-disc pl-5 leading-relaxed">
          <li>
            <strong className="text-[#2F3A55] dark:text-[#EBF0F7]">
              Dilarang mengisi data pribadi asli (PII):
            </strong>{' '}
            Pada kolom <em>Label Peserta</em> maupun catatan penelitian, jangan menuliskan nama
            lengkap sesuai KTP, NIK, nomor WhatsApp, atau alamat rumah pasien. Gunakan inisial atau
            nama kelompok (mis. &ldquo;Puskesmas Melati - Kelompok Intervensi&rdquo;).
          </li>
          <li>
            <strong className="text-[#2F3A55] dark:text-[#EBF0F7]">
              Validasi ulang otomatis demi keselamatan obat:
            </strong>{' '}
            Setiap kali Anda mengubah isi Modul Edukasi atau Monografi Obat yang sudah tayang,
            sistem sengaja menariknya ke status <em>Menunggu Validasi</em> agar perubahan dosis,
            interaksi, atau efek samping diperiksa ulang sebelum terbaca pasien.
          </li>
          <li>
            <strong className="text-[#2F3A55] dark:text-[#EBF0F7]">
              Format penulisan daftar poin &amp; paragraf:
            </strong>{' '}
            Untuk kolom bertipe daftar (<em>Poin Kunci, Efek Samping, Kontraindikasi, Interaksi,
            Tanda Bahaya</em>), tuliskan 1 poin per baris (tekan <strong>Enter</strong>). Untuk
            paragraf artikel atau modul, pisahkan antar paragraf dengan <strong>1 baris kosong</strong>.
          </li>
          <li>
            <strong className="text-[#2F3A55] dark:text-[#EBF0F7]">
              Tindak lanjut percakapan darurat &amp; tensi ekstrem:
            </strong>{' '}
            Bila muncul flag <em>Darurat</em> atau peringatan tensi &ge;180/120 mmHg, segera
            koordinasikan tindak lanjut sesuai protokol fasilitas kesehatan (arahkan ke IGD /
            hubungi dokter penanggung jawab).
          </li>
        </ul>
      </div>
    </div>
  );
};
