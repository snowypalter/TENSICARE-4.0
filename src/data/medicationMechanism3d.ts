import type { MedicationMonograph } from '../types';

export type MechanismArchetype =
  | 'ccb-oros-osmotic'
  | 'ccb-calcium-channel'
  | 'ace-enzyme-inhibitor'
  | 'arb-at1-receptor'
  | 'beta-blocker-heart'
  | 'diuretic-renal-tubule'
  | 'fdc-dual-synergy';

export interface MechanismPhaseInfo {
  statusLabel: string;
  headline: string;
  description: string;
  physiologicalMetric: string;
  organResponse: string;
}

export interface MechanismLegendItem {
  label: string;
  role: string;
  color: string;
}

export interface MedicationMechanism3DConfig {
  archetype: MechanismArchetype;
  drugName: string;
  categoryLabel: string;
  sceneTitle: string;
  activeAgentLabel: string;
  targetSite: string;
  accentColor: number;
  secondaryColor: number;
  before: MechanismPhaseInfo;
  after: MechanismPhaseInfo;
  legend: MechanismLegendItem[];
  clinicalTakeaway: string;
}

function detectArchetype(
  med: Pick<MedicationMonograph, 'id' | 'name' | 'genericName' | 'category'>
): MechanismArchetype {
  const nameLower = `${med.name} ${med.genericName}`.toLowerCase();
  if (med.id === 'med-8' || nameLower.includes('oros') || nameLower.includes('nifedipine')) {
    return 'ccb-oros-osmotic';
  }
  if (
    med.id === 'med-9' ||
    med.category === 'Kombinasi (FDC)' ||
    nameLower.includes('+') ||
    nameLower.includes('fdc') ||
    nameLower.includes('kombinasi')
  ) {
    return 'fdc-dual-synergy';
  }
  if (med.category === 'CCB' || nameLower.includes('amlodipine')) {
    return 'ccb-calcium-channel';
  }
  if (
    med.category === 'ACE Inhibitor' ||
    nameLower.includes('captopril') ||
    nameLower.includes('lisinopril') ||
    nameLower.includes('ramipril')
  ) {
    return 'ace-enzyme-inhibitor';
  }
  if (
    med.category === 'ARB' ||
    nameLower.includes('candesartan') ||
    nameLower.includes('valsartan') ||
    nameLower.includes('losartan')
  ) {
    return 'arb-at1-receptor';
  }
  if (
    med.category === 'Beta Blocker' ||
    nameLower.includes('bisoprolol') ||
    nameLower.includes('propranolol')
  ) {
    return 'beta-blocker-heart';
  }
  if (
    med.category === 'Diuretik' ||
    nameLower.includes('hydrochlorothiazide') ||
    nameLower.includes('furosemide')
  ) {
    return 'diuretic-renal-tubule';
  }
  return 'ccb-calcium-channel';
}

export function resolveMedicationMechanism3D(
  med: Pick<MedicationMonograph, 'id' | 'name' | 'genericName' | 'category'>
): MedicationMechanism3DConfig {
  const archetype = detectArchetype(med);
  const drugName = med.name;

  switch (archetype) {
    case 'ccb-oros-osmotic':
      return {
        archetype,
        drugName,
        categoryLabel: `${med.category} · Sistem Pelepasan Terkendali`,
        sceneTitle: `Simulasi Pelepasan Osmotik (OROS) & Kanal Kalsium — ${drugName}`,
        activeAgentLabel: 'Penghambat Kanal Kalsium Pelepasan Lambat',
        targetSite: 'Kanal Kalsium Tipe-L pada Otot Polos Pembuluh Darah',
        accentColor: 0x3b82f6,
        secondaryColor: 0x2e7d67,
        before: {
          statusLabel: 'Sebelum Obat Bekerja · Pembuluh Menyempit',
          headline: 'Aliran ion kalsium berlebihan memicu kontraksi dinding arteri',
          description:
            'Saat kanal kalsium terbuka lebar tanpa penghambat, otot polos arteri menegang sehingga diameter pembuluh menyempit dan tekanan darah meningkat.',
          physiologicalMetric: 'Resistensi vaskular perifer tinggi (pembuluh menyempit)',
          organResponse: 'Dinding arteri kaku dan jantung memompa lebih keras',
        },
        after: {
          statusLabel: 'Setelah Obat Bekerja · Pelepasan Stabil 24 Jam',
          headline: `${drugName} melepaskan zat aktif perlahan untuk melemaskan pembuluh darah`,
          description:
            'Tablet OROS melepaskan dosis secara konstan melalui pori laser sehingga kanal kalsium terhambat bertahap tanpa lonjakan efek mendadak; cangkang kosong tablet dapat keluar utuh bersama feses.',
          physiologicalMetric: 'Lumen arteri melebar bertahap & aliran darah lebih lancar',
          organResponse: 'Otot polos pembuluh darah relaksasi stabil sepanjang hari',
        },
        legend: [
          {
            label: 'Tablet OROS & Pori Pelepasan',
            role: 'Melepaskan zat aktif stabil 24 jam',
            color: '#203253',
          },
          {
            label: 'Kanal Kalsium Tipe-L',
            role: 'Pintu masuk ion kalsium pada sel pembuluh',
            color: '#5C6B8A',
          },
          {
            label: 'Ion Kalsium (Ca²⁺)',
            role: 'Pemicu kontraksi otot pembuluh darah',
            color: '#E59D38',
          },
          {
            label: 'Sel Darah Merah',
            role: 'Mengalir lebih lancar saat lumen melebar',
            color: '#C83E4B',
          },
        ],
        clinicalTakeaway:
          'Tablet lepas lambat OROS HARUS ditelan utuh dengan air putih; jangan dibelah, dikunyah, atau digerus.',
      };

    case 'ccb-calcium-channel':
      return {
        archetype,
        drugName,
        categoryLabel: med.category,
        sceneTitle: `Simulasi Penghambatan Kanal Kalsium Pembuluh Darah — ${drugName}`,
        activeAgentLabel: 'Antagonis Kalsium Selektif Pembuluh Darah',
        targetSite: 'Kanal Kalsium Tipe-L pada Dinding Arteri',
        accentColor: 0x3b82f6,
        secondaryColor: 0x2e7d67,
        before: {
          statusLabel: 'Sebelum Obat Bekerja · Vasokonstriksi',
          headline: 'Masuknya ion kalsium (Ca²⁺) membuat dinding arteri menegang',
          description:
            'Ion kalsium bebas masuk melalui kanal kalsium ke sel otot polos pembuluh darah, memicu pengerutan dinding pembuluh dan menaikkan tekanan arteri.',
          physiologicalMetric: 'Aliran ion Ca²⁺ berlebih & lumen arteri menyempit',
          organResponse: 'Tekanan terhadap dinding arteri meningkat',
        },
        after: {
          statusLabel: 'Setelah Obat Bekerja · Vasodilatasi Terjaga',
          headline: `${drugName} menutup sebagian pintu kalsium agar pembuluh melebar`,
          description: `${drugName} menempel pada kanal kalsium tipe-L dan mengurangi masuknya ion kalsium. Otot polos pembuluh darah pun rileks sehingga darah mengalir lebih mudah.`,
          physiologicalMetric: 'Lumen pembuluh melebar & resistensi arteri menurun',
          organResponse: 'Beban pompa jantung lebih ringan dan tekanan darah turun bertahap',
        },
        legend: [
          {
            label: `Molekul ${drugName}`,
            role: 'Penghambat kanal kalsium tipe-L',
            color: '#3B82F6',
          },
          {
            label: 'Kanal Kalsium (Ca²⁺ Channel)',
            role: 'Reseptor target di dinding arteri',
            color: '#5C6B8A',
          },
          {
            label: 'Ion Kalsium (Ca²⁺)',
            role: 'Dipantulkan agar otot tidak menegang',
            color: '#E59D38',
          },
          {
            label: 'Sel Darah Merah',
            role: 'Mengalir tenang melewati pembuluh yang melebar',
            color: '#C83E4B',
          },
        ],
        clinicalTakeaway: `${drugName} bekerja merelaksasikan pembuluh darah tepi. Efek bengkak ringan di pergelangan kaki dapat terjadi dan perlu dikonsultasikan bila mengganggu.`,
      };

    case 'ace-enzyme-inhibitor':
      return {
        archetype,
        drugName,
        categoryLabel: med.category,
        sceneTitle: `Simulasi Penghambatan Enzim ACE — ${drugName}`,
        activeAgentLabel: 'Penghambat Enzim Pengubah Angiotensin (ACE)',
        targetSite: 'Situs Aktif Enzim ACE dalam Sirkulasi & Endotel',
        accentColor: 0x5c6b8a,
        secondaryColor: 0x2e7d67,
        before: {
          statusLabel: 'Sebelum Obat Bekerja · Aktivasi RAAS Tinggi',
          headline: 'Enzim ACE mengubah Angiotensin I menjadi Angiotensin II penyempit pembuluh',
          description:
            'Ketika enzim ACE bebas bekerja, terbentuk banyak Angiotensin II yang membuat pembuluh darah mengerut serta memicu retensi garam dan air.',
          physiologicalMetric: 'Kadar Angiotensin II tinggi & arteri terkonstriksi',
          organResponse: 'Pembuluh darah menegang dan beban ginjal-jantung meningkat',
        },
        after: {
          statusLabel: 'Setelah Obat Bekerja · Pembentukan Angiotensin II Ditekan',
          headline: `${drugName} mengunci situs aktif enzim ACE sehingga pembuluh relaks`,
          description: `${drugName} menghalangi enzim ACE membentuk Angiotensin II. Pembuluh darah melebar sekaligus membantu melindungi fungsi ginjal dan jantung jangka panjang.`,
          physiologicalMetric: 'Produksi Angiotensin II menurun & lumen melebar',
          organResponse: 'Tekanan arteri stabil dan aliran darah ke organ vital terjaga',
        },
        legend: [
          {
            label: `Molekul ${drugName}`,
            role: 'Menutup kantong aktif enzim ACE',
            color: '#2E7D67',
          },
          {
            label: 'Enzim ACE',
            role: 'Enzim pengubah Angiotensin I -> II',
            color: '#5C6B8A',
          },
          {
            label: 'Angiotensin I / II',
            role: 'Hormon pemicu penyempitan pembuluh',
            color: '#E59D38',
          },
          {
            label: 'Arteri & Sel Darah Merah',
            role: 'Melebar saat produksi Angiotensin II turun',
            color: '#C83E4B',
          },
        ],
        clinicalTakeaway: `${drugName} sangat bermanfaat bagi hipertensi dengan diabetes atau gangguan ginjal. Hubungi dokter bila muncul batuk kering menetap atau segera ke IGD bila bibir/lidah membengkak.`,
      };

    case 'arb-at1-receptor':
      return {
        archetype,
        drugName,
        categoryLabel: med.category,
        sceneTitle: `Simulasi Penyekatan Reseptor AT1 Angiotensin — ${drugName}`,
        activeAgentLabel: 'Penyekat Reseptor Angiotensin II Tipe-1 (ARB)',
        targetSite: 'Reseptor AT1 pada Otot Polos Pembuluh Darah',
        accentColor: 0x5c6b8a,
        secondaryColor: 0x2e7d67,
        before: {
          statusLabel: 'Sebelum Obat Bekerja · Sinyal Reseptor AT1 Aktif',
          headline: 'Angiotensin II menempel pada reseptor AT1 dan mengerutkan pembuluh',
          description:
            'Ikatan Angiotensin II pada reseptor AT1 mengirim sinyal penyempitan pembuluh darah serta merangsang pelepasan aldosteron yang menahan garam.',
          physiologicalMetric: 'Reseptor AT1 teraktivasi penuh · arteri menyempit',
          organResponse: 'Tekanan pembuluh darah meningkat terus-menerus',
        },
        after: {
          statusLabel: 'Setelah Obat Bekerja · Reseptor AT1 Terlindungi',
          headline: `${drugName} melindungi reseptor AT1 agar pembuluh darah tetap rileks`,
          description: `${drugName} menduduki reseptor AT1 tanpa memicu penyempitan, sehingga Angiotensin II tidak bisa menempel dan pembuluh darah tetap melebar tanpa memicu batuk kering.`,
          physiologicalMetric: 'Ikatan Angiotensin II dicegah & vasodilatasi terjaga',
          organResponse: 'Tekanan darah turun stabil dan dinding pembuluh terlindungi',
        },
        legend: [
          {
            label: `Perisai Molekul ${drugName}`,
            role: 'Menyekat reseptor AT1 secara selektif',
            color: '#2E7D67',
          },
          {
            label: 'Reseptor AT1',
            role: 'Titik ikat hormon Angiotensin II',
            color: '#5C6B8A',
          },
          {
            label: 'Hormon Angiotensin II',
            role: 'Terhalang menempel ke reseptor',
            color: '#C26576',
          },
          {
            label: 'Aliran Darah Arteri',
            role: 'Mengalir lebih lancar dan bertekanan stabil',
            color: '#C83E4B',
          },
        ],
        clinicalTakeaway: `${drugName} tidak boleh digunakan selama kehamilan. Umumnya ditoleransi baik dan jarang menimbulkan batuk kering seperti golongan ACE Inhibitor.`,
      };

    case 'beta-blocker-heart':
      return {
        archetype,
        drugName,
        categoryLabel: med.category,
        sceneTitle: `Simulasi Penyekatan Reseptor Beta-1 Jantung — ${drugName}`,
        activeAgentLabel: 'Penyekat Reseptor Beta-1 Selektif Jantung',
        targetSite: 'Reseptor Beta-1 pada Miokardium & Nodus Jantung',
        accentColor: 0x5c6b8a,
        secondaryColor: 0x2e7d67,
        before: {
          statusLabel: 'Sebelum Obat Bekerja · Denyut & Beban Jantung Tinggi',
          headline: 'Adrenalin merangsang reseptor Beta-1 sehingga jantung berdetak cepat dan kuat',
          description:
            'Rangsangan berlebih hormon stres (adrenalin/noradrenalin) mempercepat denyut jantung dan meningkatkan curah pompa sehingga tekanan darah naik.',
          physiologicalMetric: 'Frekuensi denyut & kebutuhan oksigen jantung tinggi',
          organResponse: 'Jantung bekerja ekstra keras pada setiap detakan',
        },
        after: {
          statusLabel: 'Setelah Obat Bekerja · Irama Jantung Terkendali',
          headline: `${drugName} menenangkan respons jantung sehingga tekanan pompa menurun`,
          description: `${drugName} menghambat ikatan adrenalin pada reseptor Beta-1 jantung secara selektif. Denyut jantung menjadi lebih tenang, teratur, dan beban kerja jantung berkurang.`,
          physiologicalMetric: 'Frekuensi nadi terkendali & curah beban jantung lebih hemat',
          organResponse: 'Detak jantung teratur dan dinding pembuluh tidak tertekan berlebihan',
        },
        legend: [
          {
            label: `Molekul ${drugName}`,
            role: 'Penyekat selektif reseptor Beta-1 jantung',
            color: '#2E7D67',
          },
          {
            label: 'Reseptor Beta-1 Jantung',
            role: 'Pengatur kecepatan & kekuatan pompa',
            color: '#5C6B8A',
          },
          {
            label: 'Sinyal Adrenalin',
            role: 'Rangsangan stres yang diredam',
            color: '#E59D38',
          },
          {
            label: 'Jantung & Sirkulasi',
            role: 'Berdenyut lebih tenang dan stabil',
            color: '#C83E4B',
          },
        ],
        clinicalTakeaway: `Jangan pernah menghentikan ${drugName} secara mendadak tanpa arahan dokter karena dapat memicu denyut jantung cepat dan lonjakan tekanan darah pantulan.`,
      };

    case 'diuretic-renal-tubule':
      return {
        archetype,
        drugName,
        categoryLabel: med.category,
        sceneTitle: `Simulasi Pengeluaran Kelebihan Natrium & Air di Ginjal — ${drugName}`,
        activeAgentLabel: 'Diuretik Thiazide Penghambat Reabsorpsi Na⁺/Cl⁻',
        targetSite: 'Kotrasporter Na⁺/Cl⁻ di Tubulus Distal Ginjal',
        accentColor: 0x5c6b8a,
        secondaryColor: 0x2e7d67,
        before: {
          statusLabel: 'Sebelum Obat Bekerja · Retensi Garam & Cairan',
          headline: 'Ginjal menyerap kembali natrium (Na⁺) dan air berlebih ke aliran darah',
          description:
            'Penyerapan ulang natrium yang tinggi ikut menarik air kembali ke dalam pembuluh darah, menambah volume cairan dan meningkatkan tekanan arteri.',
          physiologicalMetric: 'Volume cairan vaskular meningkat akibat retensi natrium',
          organResponse: 'Pembuluh darah penuh beban cairan berlebih',
        },
        after: {
          statusLabel: 'Setelah Obat Bekerja · Pengeluaran Garam & Air Seimbang',
          headline: `${drugName} membantu ginjal membuang kelebihan garam dan air lewat urine`,
          description: `${drugName} menghambat kotrasporter Na⁺/Cl⁻ di tubulus ginjal sehingga kelebihan garam dan air keluar melalui urine, menurunkan volume beban pembuluh darah secara bertahap.`,
          physiologicalMetric: 'Ekskresi natrium meningkat & tekanan pembuluh darah menurun',
          organResponse: 'Beban volume darah berkurang dan arteri menjadi lebih longgar',
        },
        legend: [
          {
            label: `Molekul ${drugName}`,
            role: 'Menghambat penyerapan ulang garam di tubulus',
            color: '#2E7D67',
          },
          {
            label: 'Kotrasporter Na⁺/Cl⁻',
            role: 'Saluran penyerap garam pada nefron ginjal',
            color: '#5C6B8A',
          },
          {
            label: 'Ion Garam (Na⁺/Cl⁻) & Air',
            role: 'Dibuang secara seimbang menuju saluran kemih',
            color: '#3B82F6',
          },
          {
            label: 'Pembuluh Kapiler Ginjal',
            role: 'Volume cairan lebih terkendali',
            color: '#C83E4B',
          },
        ],
        clinicalTakeaway: `${drugName} paling baik diminum pada pagi hari agar frekuensi buang air kecil tidak mengganggu istirahat malam Anda.`,
      };

    case 'fdc-dual-synergy':
      return {
        archetype,
        drugName,
        categoryLabel: med.category,
        sceneTitle: `Simulasi Sinergi Ganda Kombinasi Dosis Tetap (FDC) — ${drugName}`,
        activeAgentLabel: 'Kombinasi Ganda CCB + ARB dalam Satu Tablet',
        targetSite: 'Kanal Kalsium (Otot Arteri) + Reseptor AT1 Angiotensin',
        accentColor: 0x3b82f6,
        secondaryColor: 0x2e7d67,
        before: {
          statusLabel: 'Sebelum Obat Bekerja · Dua Jalur Vasokonstriksi Aktif',
          headline: 'Aliran kalsium dan hormon Angiotensin II bersama-sama menyempitkan arteri',
          description:
            'Pada banyak pasien hipertensi, satu jalur obat saja belum cukup karena baik ion kalsium maupun aktivasi sistem RAAS (Angiotensin II) sama-sama menaikkan tensi.',
          physiologicalMetric: 'Tekanan darah tinggi dari dua mekanisme pembuluh',
          organResponse: 'Pembuluh darah menyempit akibat stimulasi ganda',
        },
        after: {
          statusLabel: 'Setelah Obat Bekerja · Sinergi Ganda 1 Tablet/Hari',
          headline: `${drugName} menutup dua jalur penyempitan pembuluh sekaligus dalam 1 tablet`,
          description:
            'Komponen CCB melebarkan pembuluh lewat hambatan kanal kalsium, sedangkan komponen ARB menyekat reseptor AT1 sekaligus meredam risiko bengkak kaki. Satu tablet per hari meningkatkan kepatuhan.',
          physiologicalMetric: 'Vasodilatasi sinergis & penurunan tensi lebih stabil',
          organResponse:
            'Pembuluh arteri relaksasi menyeluruh dengan risiko bengkak lebih rendah',
        },
        legend: [
          {
            label: 'Komponen CCB (Amlodipine)',
            role: 'Menghambat kanal ion kalsium Ca²⁺',
            color: '#3B82F6',
          },
          {
            label: 'Komponen ARB (Valsartan)',
            role: 'Menyekat reseptor AT1 Angiotensin II',
            color: '#2E7D67',
          },
          {
            label: 'Kanal Ca²⁺ & Reseptor AT1',
            role: 'Dua target utama pada dinding pembuluh',
            color: '#5C6B8A',
          },
          {
            label: 'Aliran Darah Arteri',
            role: 'Mengalir tenang saat kedua jalur relaks',
            color: '#C83E4B',
          },
        ],
        clinicalTakeaway: `Kombinasi dosis tetap (FDC) ${drugName} menyederhanakan jadwal menjadi 1 tablet harian dan saling melengkapi untuk menurunkan tekanan darah lebih konsisten.`,
      };
  }
}
