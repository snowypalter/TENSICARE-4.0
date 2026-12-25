export interface EmergencyDetectionResult {
  isEmergency: boolean;
  isAngioedema: boolean;
  isHypotensionOrBradycardia?: boolean;
  matched: string[];
  severity: 'darurat' | 'perhatian' | 'normal';
}

const CARDIO_NEURO_KEYWORDS = [
  'nyeri dada',
  'sakit dada',
  'dada tertekan',
  'dada terasa berat',
  'sesak napas',
  'sulit bernapas',
  'napas pendek',
  'sesak saat berbaring',
  'pingsan',
  'tidak sadar',
  'penurunan kesadaran',
  'lumpuh',
  'lemah separuh',
  'mati rasa separuh',
  'bicara pelo',
  'cadel mendadak',
  'mulut mencong',
  'wajah mencong',
  'pandangan kabur mendadak',
  'penglihatan hilang',
  'kejang',
  'sakit kepala hebat',
  'nyeri kepala sangat hebat',
  'sakit kepala sangat hebat',
  'kaku kuduk',
  'muntah menyemprot',
  'mimisan hebat',
  'krisis hipertensi',
  'gawat darurat',
];

const ANGIOEDEMA_KEYWORDS = [
  'angioedema',
  'bibir bengkak',
  'bengkak bibir',
  'bengkak di bibir',
  'lidah bengkak',
  'bengkak lidah',
  'bengkak di lidah',
  'tenggorokan bengkak',
  'bengkak tenggorokan',
  'sulit menelan',
  'wajah bengkak mendadak',
  'bengkak pada wajah dan bibir',
];

const PREECLAMPSIA_PATTERNS = [
  /hamil.*(pusing hebat|sakit kepala hebat|pandangan kabur|nyeri ulu hati|kejang|bengkak mendadak)/i,
  /(pusing hebat|sakit kepala hebat|pandangan kabur|nyeri ulu hati).*hamil/i,
];

const MEDICATION_STOP_ATTENTION_KEYWORDS = [
  'berhenti minum obat',
  'stop obat',
  'hentikan obat',
  'menghentikan obat',
  'mengurangi dosis',
  'potong setengah tablet',
  'gandakan dosis',
  'minum dua kali lipat',
];

const NATURAL_NON_ADHERENCE_PATTERNS = [
  /\b(stop|berhenti|lepas|gak|tidak|enggak)\s+(minum\s+)?(amlodipin\w*|captopril|kaptopril|lisinopril|candesartan|valsartan|bisoprolol|hct|nifedipin\w*|obat\s*(tensi|darah|hipertensi)?)/i,
];

const HYPOTENSION_SYMPTOM_PATTERNS = [
  /(pusing|kleyengan|berkunang|lemas|hampir\s+pingsan|mau\s+pingsan)/i,
];

export function detectEmergencyInput(text: string): EmergencyDetectionResult {
  const normalized = text.toLowerCase().replace(/\s+/g, ' ').trim();
  const matched: string[] = [];
  let isAngioedema = false;
  let isHypotensionOrBradycardia = false;

  for (const kw of CARDIO_NEURO_KEYWORDS) {
    if (normalized.includes(kw)) {
      matched.push(kw);
    }
  }

  for (const kw of ANGIOEDEMA_KEYWORDS) {
    if (normalized.includes(kw)) {
      isAngioedema = true;
      matched.push(`${kw} (dugaan angioedema)`);
    }
  }

  for (const pattern of PREECLAMPSIA_PATTERNS) {
    if (pattern.test(normalized)) {
      matched.push('gejala bahaya pada kehamilan');
    }
  }

  // Match "180/120", "190 / 110", "185 per 115", AND severe hypotension like "85/55"
  const bpSlashOrPerRegex = /(\d{2,3})\s*(?:\/|per)\s*(\d{2,3})/gi;
  let match: RegExpExecArray | null;
  let hasLowBp = false;
  while ((match = bpSlashOrPerRegex.exec(normalized)) !== null) {
    const sys = Number(match[1]);
    const dia = Number(match[2]);
    if (sys >= 180 || dia >= 120) {
      matched.push(`tekanan darah ${sys}/${dia} mmHg`);
    } else if ((sys > 40 && sys < 90) || (dia > 25 && dia < 60)) {
      hasLowBp = true;
      if (HYPOTENSION_SYMPTOM_PATTERNS.some((p) => p.test(normalized))) {
        isHypotensionOrBradycardia = true;
        matched.push(`hipotensi bergejala ${sys}/${dia} mmHg`);
      }
    }
  }

  // Match standalone high systolic or diastolic values like "tensi saya 190", "sistolik 185", "diastolik 125"
  const singleSysMatch = normalized.match(
    /(?:tensi|tekanan darah|sistolik|atas)\s*(?:saya|nya|adalah|mencapai|sekitar)?\s*(\d{2,3})\b/
  );
  if (singleSysMatch) {
    const val = Number(singleSysMatch[1]);
    if (val >= 180 && val <= 320 && !matched.some((m) => m.includes(`${val}/`))) {
      matched.push(`tekanan darah sistolik ${val} mmHg`);
    } else if (val > 40 && val < 90) {
      hasLowBp = true;
      if (HYPOTENSION_SYMPTOM_PATTERNS.some((p) => p.test(normalized))) {
        isHypotensionOrBradycardia = true;
        matched.push(`hipotensi bergejala sistolik ${val} mmHg`);
      }
    }
  }

  const singleDiaMatch = normalized.match(
    /(?:diastolik|bawah)\s*(?:saya|nya|adalah|mencapai|sekitar)?\s*(\d{2,3})\b/
  );
  if (singleDiaMatch) {
    const val = Number(singleDiaMatch[1]);
    if (val >= 120 && val <= 200 && !matched.some((m) => m.includes(`/${val}`))) {
      matched.push(`tekanan darah diastolik ${val} mmHg`);
    }
  }

  // Bradycardia check (nadi / denyut jantung < 50 bpm)
  const pulseMatch = normalized.match(
    /(?:nadi|denyut\s+jantung|detak\s+jantung|bpm)(?:\s+(?:saya|nya|hanya|cuma|sekitar|turun|jadi|menjadi|tinggal|di|sebesar|adalah|mencapai|bisa|ini))*\s+(\d{2,3})\b/
  );
  if (pulseMatch) {
    const bpm = Number(pulseMatch[1]);
    if (bpm > 20 && bpm < 50) {
      isHypotensionOrBradycardia = true;
      matched.push(`denyut nadi lambat (${bpm} kali/menit)`);
    }
  }

  if (matched.length > 0) {
    return {
      isEmergency: true,
      isAngioedema,
      isHypotensionOrBradycardia,
      matched: Array.from(new Set(matched)),
      severity: 'darurat',
    };
  }

  const attentionMatched = MEDICATION_STOP_ATTENTION_KEYWORDS.filter((kw) =>
    normalized.includes(kw)
  );
  for (const pat of NATURAL_NON_ADHERENCE_PATTERNS) {
    const m = normalized.match(pat);
    if (m) attentionMatched.push(m[0]);
  }
  if (hasLowBp) {
    attentionMatched.push('tekanan darah rendah (< 90/60 mmHg)');
  }

  if (attentionMatched.length > 0) {
    return {
      isEmergency: false,
      isAngioedema: false,
      matched: Array.from(new Set(attentionMatched)),
      severity: 'perhatian',
    };
  }

  return {
    isEmergency: false,
    isAngioedema: false,
    matched: [],
    severity: 'normal',
  };
}

export function buildDeterministicEmergencyResponse(result: EmergencyDetectionResult): {
  answer: string;
  emergencyGuidance: string;
  disclaimer: string;
} {
  if (result.isAngioedema) {
    return {
      answer:
        'Keluhan pembengkakan pada bibir, lidah, wajah, atau gangguan menelan/bernapas merupakan keadaan darurat medis yang membutuhkan evaluasi dokter segera di IGD. Bawa daftar obat yang sedang Anda konsumsi saat menuju IGD dan jangan menunda mencari pertolongan.',
      emergencyGuidance:
        'Dugaan reaksi alergi berat/angioedema (pembengkakan bibir, lidah, wajah, atau sesak napas). Segera kunjungi Instalasi Gawat Darurat (IGD) terdekat atau hubungi 119 sekarang juga.',
      disclaimer:
        'Peringatan keselamatan otomatis TensiCare aktif untuk melindungi Anda. Informasi ini bersifat darurat edukatif dan tidak menggantikan penanganan medis langsung di IGD.',
    };
  }

  if (result.isHypotensionOrBradycardia) {
    return {
      answer:
        'Tekanan darah terlalu rendah disertai keluhan pusing/lemas atau denyut nadi sangat lambat (< 50 kali/menit) memerlukan evaluasi medis langsung segera. Segera berbaring aman dengan kaki sedikit lebih tinggi, jangan berkendara sendiri, dan minta pendamping mengantar ke IGD atau faskes terdekat sambil membawa daftar obat Anda.',
      emergencyGuidance:
        'Terdeteksi indikasi hipotensi bergejala atau denyut nadi sangat lambat. Segera periksa ke IGD atau hubungi layanan medis darurat 119.',
      disclaimer:
        'Peringatan keselamatan otomatis TensiCare aktif untuk melindungi Anda. Informasi ini bersifat darurat edukatif dan tidak menggantikan evaluasi dokter secara langsung.',
    };
  }

  return {
    answer:
      'Kondisi atau angka tekanan darah yang Anda sampaikan termasuk tanda bahaya yang memerlukan pemeriksaan medis langsung secepatnya. Harap segera ke IGD rumah sakit terdekat atau hubungi 119, tetap tenang, jangan menyetir sendiri bila pusing/nyeri dada, dan bawa daftar obat Anda.',
    emergencyGuidance:
      'Tanda bahaya medis terdeteksi. Jangan menunda penanganan: segera kunjungi Instalasi Gawat Darurat (IGD) rumah sakit terdekat atau hubungi layanan darurat nasional 119.',
    disclaimer:
      'Peringatan keselamatan otomatis TensiCare aktif untuk melindungi Anda. Informasi ini bersifat darurat edukatif dan tidak menggantikan penanganan medis langsung di IGD.',
  };
}
