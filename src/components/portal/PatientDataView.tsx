import React, { useCallback, useEffect, useState } from 'react';
import { Download, Save, ShieldAlert } from 'lucide-react';
import type { Respondent } from '../../types';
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

interface PatientDataViewProps {
  role: 'admin' | 'patient';
  token: string;
  /** Optional patient ID/code requested via URL to enforce strict access check */
  requestedPatientId?: string | null;
  currentPatientCode?: string;
}

export const PatientDataView: React.FC<PatientDataViewProps> = ({
  role,
  token,
  requestedPatientId,
  currentPatientCode,
}) => {
  const [patients, setPatients] = useState<Respondent[]>([]);
  const [me, setMe] = useState<Respondent | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessDeniedMsg, setAccessDeniedMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    age: '',
    gender: 'Perempuan' as 'Laki-laki' | 'Perempuan',
    educationLevel: 'SMA/SMK',
    treatmentDuration: '',
    lastSystolic: '',
    lastDiastolic: '',
    comorbidStatus: 'tanpa_komorbid' as 'tanpa_komorbid' | 'dengan_komorbid',
    comorbidities: [] as string[],
    otherComorbid: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setAccessDeniedMsg(null);
    setError(null);
    try {
      if (role === 'admin') {
        const res = await portalFetch<{ patients: Respondent[] }>('/api/portal/admin/patients', token);
        setPatients(res.patients);
      } else {
        // Server-side ownership verification if direct patient ID URL was attempted
        if (requestedPatientId && currentPatientCode && requestedPatientId.toUpperCase() !== currentPatientCode.toUpperCase()) {
          try {
            await portalFetch(`/api/portal/patients/${encodeURIComponent(requestedPatientId)}`, token);
          } catch (err) {
            setAccessDeniedMsg(
              err instanceof Error
                ? err.message
                : 'Akses ditolak. Pasien hanya diizinkan membuka data miliknya sendiri.'
            );
            setLoading(false);
            return;
          }
        }
        const res = await portalFetch<{ patient: Respondent }>('/api/portal/patient/me', token);
        const p = res.patient;
        setMe(p);
        const known = (p.comorbidities || []).filter((c) => COMORBID_OPTIONS.includes(c));
        const extras = (p.comorbidities || []).filter((c) => !COMORBID_OPTIONS.includes(c));
        setForm({
          fullName: p.fullName || p.label,
          age: p.age != null ? String(p.age) : '',
          gender: p.gender,
          educationLevel: p.educationLevel || 'SMA/SMK',
          treatmentDuration: p.treatmentDuration || '',
          lastSystolic: p.lastSystolic != null ? String(p.lastSystolic) : '',
          lastDiastolic: p.lastDiastolic != null ? String(p.lastDiastolic) : '',
          comorbidStatus: p.comorbidStatus || 'tanpa_komorbid',
          comorbidities: known,
          otherComorbid: extras.join(', '),
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data pasien.');
    } finally {
      setLoading(false);
    }
  }, [role, token, requestedPatientId, currentPatientCode]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveSelf = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    const extras = form.otherComorbid.split(',').map((s) => s.trim()).filter(Boolean);
    const comorbidities =
      form.comorbidStatus === 'dengan_komorbid'
        ? Array.from(new Set([...form.comorbidities, ...extras]))
        : [];
    try {
      const res = await portalFetch<{ patient: Respondent }>('/api/portal/patient/me', token, {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: form.fullName,
          age: form.age === '' ? null : Number(form.age),
          gender: form.gender,
          educationLevel: form.educationLevel,
          treatmentDuration: form.treatmentDuration,
          lastSystolic: form.lastSystolic === '' ? null : Number(form.lastSystolic),
          lastDiastolic: form.lastDiastolic === '' ? null : Number(form.lastDiastolic),
          comorbidStatus: form.comorbidStatus,
          comorbidities,
        }),
      });
      setMe(res.patient);
      setNotice('Data diri Anda berhasil disimpan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data diri.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadCsv = async () => {
    try {
      const headers: Record<string, string> = { 'X-Requested-With': 'TENSI-CARE' };
      if (token && token !== 'cookie-session') headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/portal/admin/patients-export/csv', {
        credentials: 'include',
        headers,
      });
      if (!res.ok) throw new Error('Gagal mengunduh berkas CSV.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'data-pasien-tensicare.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengekspor CSV.');
    }
  };

  const handleDownloadExcel = async () => {
    try {
      const headers: Record<string, string> = { 'X-Requested-With': 'TENSI-CARE' };
      if (token && token !== 'cookie-session') headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/admin/export/excel', {
        credentials: 'include',
        headers,
      });
      if (!res.ok) throw new Error('Gagal mengunduh berkas Excel.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'data-penelitian-tensicare.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengekspor Excel.');
    }
  };

  if (loading) {
    return (
      <div className="h-64 rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-800 animate-pulse" />
    );
  }

  if (accessDeniedMsg) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-rose-200 dark:border-rose-900/50 p-8 text-center space-y-3 max-w-lg mx-auto">
        <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto" aria-hidden="true" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Akses Ditolak</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">{accessDeniedMsg}</p>
      </div>
    );
  }

  if (role === 'patient') {
    return (
      <div className="max-w-3xl space-y-5">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Anda hanya dapat melihat dan memperbarui data diri milik Anda sendiri ({me?.code}).
        </p>
        {notice && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-sm font-medium text-emerald-900 dark:text-emerald-200">
            {notice}
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}
        <form
          onSubmit={handleSaveSelf}
          className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200/85 dark:border-slate-800 p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Nama Lengkap
              </label>
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Usia (tahun)
              </label>
              <input
                type="number"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-base tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Jenis Kelamin
              </label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as 'Laki-laki' | 'Perempuan' })}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-base"
              >
                <option value="Perempuan">Perempuan</option>
                <option value="Laki-laki">Laki-laki</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Riwayat Pendidikan
              </label>
              <select
                value={form.educationLevel}
                onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-base"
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
              <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Lama Pengobatan Hipertensi
              </label>
              <input
                value={form.treatmentDuration}
                onChange={(e) => setForm({ ...form, treatmentDuration: e.target.value })}
                placeholder="Mis. 2 tahun"
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-base"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  TD Atas (mmHg)
                </label>
                <input
                  type="number"
                  value={form.lastSystolic}
                  onChange={(e) => setForm({ ...form, lastSystolic: e.target.value })}
                  className="w-full min-h-[46px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-base tabular-nums"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">
                  TD Bawah (mmHg)
                </label>
                <input
                  type="number"
                  value={form.lastDiastolic}
                  onChange={(e) => setForm({ ...form, lastDiastolic: e.target.value })}
                  className="w-full min-h-[46px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-base tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
              Status Penyakit Penyerta (Komorbid)
            </label>
            <div className="flex flex-wrap gap-5">
              <label className="inline-flex items-center gap-2 text-base cursor-pointer">
                <input
                  type="radio"
                  name="selfComorbid"
                  checked={form.comorbidStatus === 'tanpa_komorbid'}
                  onChange={() => setForm({ ...form, comorbidStatus: 'tanpa_komorbid', comorbidities: [] })}
                />
                <span>Tanpa komorbid</span>
              </label>
              <label className="inline-flex items-center gap-2 text-base cursor-pointer">
                <input
                  type="radio"
                  name="selfComorbid"
                  checked={form.comorbidStatus === 'dengan_komorbid'}
                  onChange={() => setForm({ ...form, comorbidStatus: 'dengan_komorbid' })}
                />
                <span>Dengan komorbid</span>
              </label>
            </div>
            {form.comorbidStatus === 'dengan_komorbid' && (
              <div className="space-y-2.5 pt-1">
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {COMORBID_OPTIONS.map((c) => (
                    <label key={c} className="inline-flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.comorbidities.includes(c)}
                        onChange={() =>
                          setForm((prev) => ({
                            ...prev,
                            comorbidities: prev.comorbidities.includes(c)
                              ? prev.comorbidities.filter((x) => x !== c)
                              : [...prev.comorbidities, c],
                          }))
                        }
                      />
                      <span>{c}</span>
                    </label>
                  ))}
                </div>
                <input
                  value={form.otherComorbid}
                  onChange={(e) => setForm({ ...form, otherComorbid: e.target.value })}
                  placeholder="Penyakit lain (pisahkan dengan koma)"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[46px] px-6 rounded-xl bg-[#2F3A55] hover:bg-[#232D44] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Data Diri Saya'}</span>
          </button>
        </form>
      </div>
    );
  }

  // ADMIN VIEW: All patients clinical table + CSV/Excel export
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Rekap data klinis seluruh pasien penelitian.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleDownloadCsv()}
            className="min-h-[42px] px-4 rounded-xl bg-white dark:bg-[#161E2E] border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-[#DCE6F7]/45 dark:hover:bg-slate-800 inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void handleDownloadExcel()}
            className="min-h-[42px] px-4 rounded-xl bg-[#2F3A55] hover:bg-[#232D44] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Ekspor Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-slate-200/85 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <th className="py-3 px-4">Nama / Kode</th>
                <th className="py-3 px-3">Usia</th>
                <th className="py-3 px-3">JK</th>
                <th className="py-3 px-3">Pendidikan</th>
                <th className="py-3 px-3">Lama Pengobatan</th>
                <th className="py-3 px-3">TD Terakhir</th>
                <th className="py-3 px-3">Status Komorbid</th>
                <th className="py-3 px-4">Daftar Penyakit Komorbid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {patients.map((p) => (
                <tr key={p.id} className="hover:bg-[#DCE6F7]/45 dark:hover:bg-slate-800/35">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-slate-900 dark:text-white">{p.fullName || p.label}</p>
                    <p className="text-xs font-mono text-slate-500">
                      {p.code} · {p.researchGroup || 'Aplikasi'}
                    </p>
                  </td>
                  <td className="py-3 px-3 tabular-nums">{p.age ?? '-'} th</td>
                  <td className="py-3 px-3">{p.gender}</td>
                  <td className="py-3 px-3">{p.educationLevel || '-'}</td>
                  <td className="py-3 px-3">{p.treatmentDuration || '-'}</td>
                  <td className="py-3 px-3 tabular-nums font-medium">
                    {p.lastSystolic && p.lastDiastolic ? `${p.lastSystolic}/${p.lastDiastolic} mmHg` : '-'}
                  </td>
                  <td className="py-3 px-3">
                    {p.comorbidStatus === 'dengan_komorbid' ? 'Dengan komorbid' : 'Tanpa komorbid'}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                    {(p.comorbidities || []).length > 0 ? (p.comorbidities || []).join(', ') : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
