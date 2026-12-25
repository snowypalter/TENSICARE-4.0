import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  Clock,
  Pencil,
  Pill,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { portalFetch } from '../../utils/portalApi';
import { MedicationCatalogPage } from '../../pages/MedicationCatalogPage';
import type { AssignedMedication, MedicationCategory, MedicationMonograph } from '../../types';

const DRUG_CATEGORIES: MedicationCategory[] = [
  'ACE Inhibitor',
  'ARB',
  'CCB',
  'Diuretik',
  'Beta Blocker',
  'Kombinasi (FDC)',
];

interface MedicationsPortalViewProps {
  token: string;
  role: 'admin' | 'patient';
  elderlyMode?: boolean;
  onOpenAlarmForMed?: (medName: string) => void;
}

export const MedicationsPortalView: React.FC<MedicationsPortalViewProps> = ({
  token,
  role,
  elderlyMode,
  onOpenAlarmForMed,
}) => {
  const [medications, setMedications] = useState<MedicationMonograph[]>([]);
  const [assignedMeds, setAssignedMeds] = useState<AssignedMedication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [patientTab, setPatientTab] = useState<'mine' | 'catalog'>('mine');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');

  // Admin modal CRUD
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MedicationMonograph | null>(null);
  const [form, setForm] = useState({
    name: '',
    genericName: '',
    category: 'CCB' as MedicationCategory,
    strengths: '',
    indication: '',
    shortSummary: '',
    sideEffects: '',
  });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (role === 'admin') {
        const res = await portalFetch<{ medications: MedicationMonograph[] }>(
          '/api/admin/medications',
          token
        );
        setMedications(res.medications || []);
      } else {
        const res = await portalFetch<{
          assignedMedications: AssignedMedication[];
          catalog: MedicationMonograph[];
        }>('/api/portal/patient/medications', token);
        setAssignedMeds(res.assignedMedications || []);
        setMedications(res.catalog || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data obat.');
    } finally {
      setLoading(false);
    }
  }, [role, token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredAdminMeds = useMemo(() => {
    return medications.filter((m) => {
      if (catFilter !== 'all' && m.category !== catFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          m.name.toLowerCase().includes(q) ||
          m.genericName.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [medications, catFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      genericName: '',
      category: 'CCB',
      strengths: '5 mg, 10 mg',
      indication: '',
      shortSummary: '',
      sideEffects: '',
    });
    setModalOpen(true);
  };

  const openEdit = (m: MedicationMonograph) => {
    setEditing(m);
    setForm({
      name: m.name,
      genericName: m.genericName,
      category: m.category,
      strengths: (m.commonStrengths || []).join(', '),
      indication: m.indication || '',
      shortSummary: m.shortSummary || '',
      sideEffects: (m.commonSideEffects || []).join(', '),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: form.name.trim(),
        genericName: form.genericName.trim() || form.name.trim(),
        category: form.category,
        commonStrengths: form.strengths
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        indication: form.indication.trim(),
        shortSummary: form.shortSummary.trim() || form.indication.trim() || `Obat golongan ${form.category}`,
        commonSideEffects: form.sideEffects
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        seekDoctorWhen: ['Segera hubungi dokter bila muncul pembengkakan wajah/bibir atau sesak napas.'],
      };
      if (editing) {
        await portalFetch(`/api/admin/medications/${editing.id}`, token, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setNotice(`Obat ${payload.name} berhasil diperbarui.`);
      } else {
        await portalFetch('/api/admin/medications', token, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setNotice(`Obat ${payload.name} berhasil ditambahkan.`);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data obat.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (m: MedicationMonograph) => {
    setError(null);
    try {
      await portalFetch(`/api/admin/medications/${m.id}`, token, { method: 'DELETE' });
      setNotice(`Obat ${m.name} telah dihapus.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus data obat.');
    }
  };

  // PATIENT VIEW: Obat Saya (pribadi) + Referensi Katalog Umum
  if (role === 'patient') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <button
            type="button"
            onClick={() => setPatientTab('mine')}
            className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold cursor-pointer ${
              patientTab === 'mine'
                ? 'bg-[#2F3A55] text-white'
                : 'bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            Obat Saya ({assignedMeds.length})
          </button>
          <button
            type="button"
            onClick={() => setPatientTab('catalog')}
            className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold cursor-pointer ${
              patientTab === 'catalog'
                ? 'bg-[#2F3A55] text-white'
                : 'bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            Kamus Obat Antihipertensi
          </button>
        </div>

        {patientTab === 'mine' ? (
          <div className="space-y-4">
            {loading ? (
              <div className="h-44 rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 animate-pulse" />
            ) : assignedMeds.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 p-8 text-center">
                <Pill className="w-10 h-10 text-[#3B4C6D]/50 mx-auto mb-2" />
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  Belum ada daftar obat pribadi yang dicatat oleh apoteker.
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Anda dapat menghubungi apoteker melalui menu Chat atau membuka Kamus Obat.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assignedMeds.map((med) => (
                  <div
                    key={med.id}
                    className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold text-[#2F3A55] dark:text-[#8DA5D1]">
                            {med.category}
                          </p>
                          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {med.drugName}
                          </h3>
                        </div>
                        <span className="tabular-nums text-sm font-bold text-slate-800 dark:text-slate-200">
                          {med.dose}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-300 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-[#3B4C6D] dark:text-[#8DA5D1] shrink-0" />
                        <span>{med.schedule}</span>
                      </p>
                      {med.notes && (
                        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                          Catatan: {med.notes}
                        </p>
                      )}
                    </div>
                    {onOpenAlarmForMed && (
                      <button
                        type="button"
                        onClick={() => onOpenAlarmForMed(med.drugName)}
                        className="min-h-[42px] px-4 rounded-xl bg-[#DCE6F7]/45 dark:bg-[#1E293D] hover:bg-[#DCE6F7]/75 dark:hover:bg-[#192236]/50 text-[#2F3A55] dark:text-[#DCE6F7] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <BellRing className="w-4 h-4" />
                        Pasang Pengingat Minum Obat
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Catatan: Jangan mengubah dosis atau menghentikan obat tanpa persetujuan dokter.
            </p>
          </div>
        ) : (
          <MedicationCatalogPage
            token={token}
            onOpenAlarmForMed={onOpenAlarmForMed}
            elderlyMode={elderlyMode}
          />
        )}
      </div>
    );
  }

  // ADMIN VIEW: CRUD Tabel Data Obat & Golongan
  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-sm font-medium text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {error && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm font-medium text-rose-900 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200/90 dark:border-slate-800 p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama obat atau golongan..."
              className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            <option value="all">Semua Golongan</option>
            {DRUG_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[42px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#232D44] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Obat
        </button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200/90 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                <th className="py-3.5 px-4 font-semibold">Nama Obat</th>
                <th className="py-3.5 px-4 font-semibold">Golongan</th>
                <th className="py-3.5 px-4 font-semibold">Dosis Umum</th>
                <th className="py-3.5 px-4 font-semibold">Indikasi Singkat</th>
                <th className="py-3.5 px-4 font-semibold">Efek Samping Utama</th>
                <th className="py-3.5 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Memuat data obat...
                  </td>
                </tr>
              ) : filteredAdminMeds.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Tidak ada obat yang cocok dengan pencarian.
                  </td>
                </tr>
              ) : (
                filteredAdminMeds.map((m) => (
                  <tr key={m.id} className="hover:bg-[#DCE6F7]/45 dark:hover:bg-slate-800/40 align-top">
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-900 dark:text-slate-100 block">
                        {m.name}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {m.genericName}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#2F3A55] dark:text-[#8DA5D1] whitespace-nowrap">
                      {m.category}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {(m.commonStrengths || []).join(', ') || '-'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 max-w-[260px]">
                      {m.indication || m.shortSummary}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 max-w-[260px]">
                      {(m.commonSideEffects || []).slice(0, 3).join('; ') || '-'}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          aria-label={`Ubah ${m.name}`}
                          className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#DCE6F7]/45 dark:hover:bg-slate-800 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(m)}
                          aria-label={`Hapus ${m.name}`}
                          className="w-9 h-9 rounded-lg border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah / Edit Obat */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-700 p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {editing ? 'Ubah Data Obat' : 'Tambah Obat Antihipertensi'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold mb-1">Nama Obat</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Golongan</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as MedicationCategory }))}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  {DRUG_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold mb-1">Nama Generik</label>
                <input
                  value={form.genericName}
                  onChange={(e) => setForm((f) => ({ ...f, genericName: e.target.value }))}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Dosis Umum (pisah koma)</label>
                <input
                  value={form.strengths}
                  onChange={(e) => setForm((f) => ({ ...f, strengths: e.target.value }))}
                  placeholder="5 mg, 10 mg"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Indikasi Singkat</label>
              <textarea
                rows={2}
                value={form.indication}
                onChange={(e) => setForm((f) => ({ ...f, indication: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Efek Samping Utama (pisah koma)</label>
              <textarea
                rows={2}
                value={form.sideEffects}
                onChange={(e) => setForm((f) => ({ ...f, sideEffects: e.target.value }))}
                placeholder="Bengkak pergelangan kaki, pusing ringan"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[42px] px-5 rounded-xl bg-[#2F3A55] hover:bg-[#232D44] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
