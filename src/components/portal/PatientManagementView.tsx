import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { AssignedMedication, Respondent } from '../../types';
import { portalFetch } from '../../utils/portalApi';

const COMORBID_OPTIONS = [
  'Penyakit Ginjal Kronik',
  'Diabetes Melitus',
  'ISK',
  'Sindrom Metabolik',
  'Penyakit Jantung',
  'Dislipidemia / Kolesterol',
  'Asam Urat',
];

const DRUG_CLASSES = ['CCB', 'ACE Inhibitor', 'ARB', 'Beta Blocker', 'Diuretik', 'Kombinasi (FDC)'];

interface PatientManagementViewProps {
  token: string;
}

export const PatientManagementView: React.FC<PatientManagementViewProps> = ({ token }) => {
  const [patients, setPatients] = useState<Respondent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Respondent | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    code: '',
    email: '',
    password: '',
    phone: '',
    age: '',
    gender: 'Perempuan' as 'Laki-laki' | 'Perempuan',
    educationLevel: 'SMA/SMK',
    treatmentDuration: '',
    lastSystolic: '',
    lastDiastolic: '',
    comorbidStatus: 'tanpa_komorbid' as 'tanpa_komorbid' | 'dengan_komorbid',
    comorbidities: [] as string[],
    otherComorbid: '',
    researchGroup: 'Aplikasi',
    status: 'active' as 'active' | 'inactive',
    assignedMedications: [] as AssignedMedication[],
  });

  const loadPatients = useCallback(async () => {
    setLoading(true);
    try {
      const res = await portalFetch<{ patients: Respondent[] }>('/api/portal/admin/patients', token);
      setPatients(res.patients);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar pasien.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadPatients();
  }, [loadPatients]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 3200);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      if (groupFilter !== 'all' && (p.researchGroup || 'Aplikasi') !== groupFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (p.fullName || p.label || '').toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        (p.email || '').toLowerCase().includes(q)
      );
    });
  }, [patients, search, groupFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openCreate = () => {
    setEditing(null);
    setError(null);
    setForm({
      fullName: '',
      code: '',
      email: '',
      password: '',
      phone: '',
      age: '',
      gender: 'Perempuan',
      educationLevel: 'SMA/SMK',
      treatmentDuration: '',
      lastSystolic: '',
      lastDiastolic: '',
      comorbidStatus: 'tanpa_komorbid',
      comorbidities: [],
      otherComorbid: '',
      researchGroup: 'Aplikasi',
      status: 'active',
      assignedMedications: [],
    });
    setModalOpen(true);
  };

  const openEdit = (p: Respondent) => {
    setEditing(p);
    setError(null);
    const known = (p.comorbidities || []).filter((c) => COMORBID_OPTIONS.includes(c));
    const extras = (p.comorbidities || []).filter((c) => !COMORBID_OPTIONS.includes(c));
    setForm({
      fullName: p.fullName || p.label,
      code: p.code,
      email: p.email || '',
      password: '',
      phone: p.phone || '',
      age: p.age != null ? String(p.age) : '',
      gender: p.gender,
      educationLevel: p.educationLevel || 'SMA/SMK',
      treatmentDuration: p.treatmentDuration || '',
      lastSystolic: p.lastSystolic != null ? String(p.lastSystolic) : '',
      lastDiastolic: p.lastDiastolic != null ? String(p.lastDiastolic) : '',
      comorbidStatus: p.comorbidStatus || 'tanpa_komorbid',
      comorbidities: known,
      otherComorbid: extras.join(', '),
      researchGroup: p.researchGroup || 'Aplikasi',
      status: p.status,
      assignedMedications: p.assignedMedications ? [...p.assignedMedications] : [],
    });
    setModalOpen(true);
  };

  const toggleComorbid = (label: string) => {
    setForm((prev) => {
      const exists = prev.comorbidities.includes(label);
      return {
        ...prev,
        comorbidities: exists
          ? prev.comorbidities.filter((x) => x !== label)
          : [...prev.comorbidities, label],
      };
    });
  };

  const addMedicationRow = () => {
    setForm((prev) => ({
      ...prev,
      assignedMedications: [
        ...prev.assignedMedications,
        {
          id: `am-${Date.now()}`,
          drugName: '',
          category: 'CCB',
          dose: '5 mg',
          schedule: '1x1 pagi sesudah makan (07:00)',
          active: true,
        },
      ],
    }));
  };

  const updateMedRow = (idx: number, patch: Partial<AssignedMedication>) => {
    setForm((prev) => {
      const next = [...prev.assignedMedications];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, assignedMedications: next };
    });
  };

  const removeMedRow = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      assignedMedications: prev.assignedMedications.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const extraList = form.otherComorbid
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const mergedComorbid =
      form.comorbidStatus === 'dengan_komorbid'
        ? Array.from(new Set([...form.comorbidities, ...extraList]))
        : [];

    const payload = {
      fullName: form.fullName,
      code: form.code,
      email: form.email,
      ...(form.password.trim() ? { password: form.password.trim() } : {}),
      phone: form.phone,
      age: form.age === '' ? null : Number(form.age),
      gender: form.gender,
      educationLevel: form.educationLevel,
      treatmentDuration: form.treatmentDuration,
      lastSystolic: form.lastSystolic === '' ? null : Number(form.lastSystolic),
      lastDiastolic: form.lastDiastolic === '' ? null : Number(form.lastDiastolic),
      comorbidStatus: form.comorbidStatus,
      comorbidities: mergedComorbid,
      researchGroup: form.researchGroup,
      status: form.status,
      assignedMedications: form.assignedMedications.filter((m) => m.drugName.trim()),
    };

    try {
      if (editing) {
        await portalFetch(`/api/portal/admin/patients/${editing.id}`, token, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        showNotice(`Data pasien "${form.fullName}" berhasil diperbarui.`);
      } else {
        await portalFetch('/api/portal/admin/patients', token, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showNotice(`Pasien baru "${form.fullName}" berhasil ditambahkan.`);
      }
      setModalOpen(false);
      await loadPatients();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data pasien.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Respondent) => {
    try {
      await portalFetch(`/api/portal/admin/patients/${p.id}`, token, { method: 'DELETE' });
      showNotice(`Pasien ${p.fullName || p.label} telah dihapus.`);
      await loadPatients();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus pasien.');
    }
  };

  return (
    <div className="space-y-5">
      {notice && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-sm font-medium text-emerald-900 dark:text-emerald-200">
          {notice}
        </div>
      )}

      {/* Toolbar: Search, Filter, Add Button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama, kode, atau email..."
              className="w-full min-h-[42px] pl-10 pr-3 rounded-xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <select
            value={groupFilter}
            onChange={(e) => {
              setGroupFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter kelompok penelitian"
            className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-700 text-sm text-slate-800 dark:text-slate-100"
          >
            <option value="all">Semua Kelompok</option>
            <option value="Aplikasi">Kelompok Aplikasi</option>
            <option value="Leaflet">Kelompok Leaflet</option>
            <option value="Kontrol">Kelompok Kontrol</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter status akun"
            className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-700 text-sm text-slate-800 dark:text-slate-100"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="min-h-[42px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#232D44] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Pasien</span>
        </button>
      </div>

      {/* Patient Table */}
      <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200/85 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <th className="py-3 px-4">Pasien &amp; Akun Login</th>
                <th className="py-3 px-3">Kelompok</th>
                <th className="py-3 px-3">Usia / JK</th>
                <th className="py-3 px-3">TD Terakhir</th>
                <th className="py-3 px-3">Obat Aktif</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Memuat data pasien...
                  </td>
                </tr>
              ) : paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Tidak ada pasien yang cocok dengan pencarian atau filter.
                  </td>
                </tr>
              ) : (
                paged.map((p) => (
                  <tr key={p.id} className="hover:bg-[#DCE6F7]/45 dark:hover:bg-slate-800/35">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {p.fullName || p.label}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono">{p.code}</span>
                        {p.email ? ` · ${p.email}` : ' · Belum ada email login'}
                      </p>
                    </td>
                    <td className="py-3 px-3 font-medium text-[#2F3A55] dark:text-[#8DA5D1]">
                      {p.researchGroup || 'Aplikasi'}
                    </td>
                    <td className="py-3 px-3 text-slate-700 dark:text-slate-300 tabular-nums">
                      {p.age ? `${p.age} th` : p.ageGroup} · {p.gender === 'Laki-laki' ? 'L' : 'P'}
                    </td>
                    <td className="py-3 px-3 tabular-nums text-slate-700 dark:text-slate-300">
                      {p.lastSystolic && p.lastDiastolic ? `${p.lastSystolic}/${p.lastDiastolic}` : '-'}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                      {(p.assignedMedications || []).length > 0
                        ? (p.assignedMedications || []).map((m) => m.drugName).join(', ')
                        : '-'}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-xs font-semibold ${
                          p.status === 'active'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {p.status === 'active' ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#2F3A55] dark:text-[#8DA5D1] hover:bg-[#DCE6F7]/45 dark:hover:bg-[#1E293D] cursor-pointer mr-1"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ubah</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Hapus pasien ${p.fullName || p.label}?`)) {
                            void handleDelete(p);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Hapus</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <span className="tabular-nums">
            Menampilkan {filtered.length === 0 ? 0 : (page - 1) * pageSize + 1}–
            {Math.min(page * pageSize, filtered.length)} dari {filtered.length} pasien
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Halaman sebelumnya"
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 tabular-nums font-medium">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Halaman berikutnya"
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-[1px]"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-700 p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editing ? `Ubah Data Pasien (${editing.code})` : 'Tambah Pasien Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup form"
                className="w-9 h-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 px-4 py-2.5 text-sm text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Lengkap Pasien *
                </label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Kode Responden (opsional otomatis)
                </label>
                <input
                  disabled={Boolean(editing)}
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="Mis. R-007"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Email Akun Login Pasien
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="pasien@contoh.id"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {editing ? 'Kata Sandi Baru (kosongkan bila tidak diubah)' : 'Kata Sandi Login (min. 6 karakter)'}
                </label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Kelompok Penelitian
                </label>
                <select
                  value={form.researchGroup}
                  onChange={(e) => setForm({ ...form, researchGroup: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="Aplikasi">Aplikasi</option>
                  <option value="Leaflet">Leaflet</option>
                  <option value="Kontrol">Kontrol</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Status Akun
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as 'active' | 'inactive' })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="active">Aktif</option>
                  <option value="inactive">Nonaktif</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Usia (tahun)
                </label>
                <input
                  type="number"
                  min={15}
                  max={120}
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Jenis Kelamin
                </label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value as 'Laki-laki' | 'Perempuan' })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="Perempuan">Perempuan</option>
                  <option value="Laki-laki">Laki-laki</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Riwayat Pendidikan
                </label>
                <select
                  value={form.educationLevel}
                  onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="SD">SD</option>
                  <option value="SMP">SMP</option>
                  <option value="SMA/SMK">SMA/SMK</option>
                  <option value="Diploma">Diploma</option>
                  <option value="S1">S1</option>
                  <option value="S2/S3">S2/S3</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Lama Pengobatan
                </label>
                <input
                  value={form.treatmentDuration}
                  onChange={(e) => setForm({ ...form, treatmentDuration: e.target.value })}
                  placeholder="Mis. 2 tahun 6 bulan"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  TD Sistolik Terakhir (mmHg)
                </label>
                <input
                  type="number"
                  value={form.lastSystolic}
                  onChange={(e) => setForm({ ...form, lastSystolic: e.target.value })}
                  placeholder="Mis. 140"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  TD Diastolik Terakhir (mmHg)
                </label>
                <input
                  type="number"
                  value={form.lastDiastolic}
                  onChange={(e) => setForm({ ...form, lastDiastolic: e.target.value })}
                  placeholder="Mis. 90"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm tabular-nums"
                />
              </div>
            </div>

            {/* Status Komorbid */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Status Komorbid
              </label>
              <div className="flex flex-wrap gap-3">
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="radio"
                    name="comorbidStatus"
                    checked={form.comorbidStatus === 'tanpa_komorbid'}
                    onChange={() => setForm({ ...form, comorbidStatus: 'tanpa_komorbid', comorbidities: [] })}
                  />
                  <span>Tanpa komorbid</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="radio"
                    name="comorbidStatus"
                    checked={form.comorbidStatus === 'dengan_komorbid'}
                    onChange={() => setForm({ ...form, comorbidStatus: 'dengan_komorbid' })}
                  />
                  <span>Dengan komorbid</span>
                </label>
              </div>
              {form.comorbidStatus === 'dengan_komorbid' && (
                <div className="space-y-2 pt-1">
                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                    {COMORBID_OPTIONS.map((c) => (
                      <label key={c} className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.comorbidities.includes(c)}
                          onChange={() => toggleComorbid(c)}
                        />
                        <span>{c}</span>
                      </label>
                    ))}
                  </div>
                  <input
                    value={form.otherComorbid}
                    onChange={(e) => setForm({ ...form, otherComorbid: e.target.value })}
                    placeholder="Penyakit komorbid lainnya (pisahkan dengan koma)"
                    className="w-full min-h-[38px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                </div>
              )}
            </div>

            {/* Assigned Medications */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Obat Pasien (ditampilkan pada menu Obat Saya)
                </label>
                <button
                  type="button"
                  onClick={addMedicationRow}
                  className="text-xs font-semibold text-[#3B4C6D] dark:text-[#8DA5D1] hover:underline cursor-pointer"
                >
                  + Tambah Obat
                </button>
              </div>
              {form.assignedMedications.map((m, idx) => (
                <div key={m.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input
                    value={m.drugName}
                    onChange={(e) => updateMedRow(idx, { drugName: e.target.value })}
                    placeholder="Nama obat"
                    className="sm:col-span-3 min-h-[38px] px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <select
                    value={m.category}
                    onChange={(e) => updateMedRow(idx, { category: e.target.value })}
                    className="sm:col-span-3 min-h-[38px] px-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    {DRUG_CLASSES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    value={m.dose}
                    onChange={(e) => updateMedRow(idx, { dose: e.target.value })}
                    placeholder="Dosis (5 mg)"
                    className="sm:col-span-2 min-h-[38px] px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <input
                    value={m.schedule}
                    onChange={(e) => updateMedRow(idx, { schedule: e.target.value })}
                    placeholder="Jadwal minum"
                    className="sm:col-span-3 min-h-[38px] px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => removeMedRow(idx)}
                    aria-label="Hapus obat"
                    className="sm:col-span-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg h-9 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[42px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[42px] px-5 rounded-xl bg-[#2F3A55] hover:bg-[#232D44] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah Pasien'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
