import React from 'react';
import type { MedicationCategory, MedicationMonograph } from '../types';

interface MedicationVisualProps {
  variant: MedicationMonograph['capsuleVariant'];
  category?: MedicationCategory;
  drugName?: string;
  className?: string;
}

export const MEDICATION_CATALOG_BANNER_URL =
  '/src/assets/images/tablet_catalog_banner_1796707913837.jpg';

const CATEGORY_PHOTO_MAP: Record<MedicationCategory, string> = {
  CCB: '/src/assets/images/tablet_ccb_amlodipine_1796707913451.jpg',
  'ACE Inhibitor': '/src/assets/images/tablet_acei_captopril_1796707911918.jpg',
  ARB: '/src/assets/images/tablet_arb_valsartan_1796707912632.jpg',
  'Beta Blocker': '/src/assets/images/tablet_betablocker_diuretic_1796707912156.jpg',
  Diuretik: '/src/assets/images/tablet_betablocker_diuretic_1796707912156.jpg',
  'Kombinasi (FDC)': '/src/assets/images/tablet_catalog_banner_1796707913837.jpg',
};

export function getMedicationPhotoInfo(med: Pick<MedicationMonograph, 'name' | 'category'>): {
  imageUrl: string;
  imageAlt: string;
  dosageFormLabel: string;
  shapeNote: string;
} {
  const lower = med.name.toLowerCase();

  if (med.category === 'Kombinasi (FDC)' || lower.includes('kombinasi') || lower.includes('+')) {
    return {
      imageUrl: CATEGORY_PHOTO_MAP['Kombinasi (FDC)'],
      imageAlt: `Foto ilustrasi kaplet kombinasi dosis tetap (FDC) ${med.name} dalam blister`,
      dosageFormLabel: 'Kaplet Salut Selaput Kombinasi (FDC)',
      shapeNote: 'Menggabungkan dua zat aktif dalam satu tablet salut selaput untuk meningkatkan kepatuhan minum obat.',
    };
  }

  if (lower.includes('nifedipine') || lower.includes('oros')) {
    return {
      imageUrl: CATEGORY_PHOTO_MAP.CCB,
      imageAlt: `Foto ilustrasi tablet lepas lambat OROS ${med.name}`,
      dosageFormLabel: 'Tablet Lepas Lambat (OROS / Adalat)',
      shapeNote: 'Tablet khusus pelepasan terkendali 24 jam — HARUS ditelan utuh, tidak boleh dibelah atau digerus.',
    };
  }

  if (med.category === 'CCB' || lower.includes('amlodipine')) {
    return {
      imageUrl: CATEGORY_PHOTO_MAP.CCB,
      imageAlt: `Foto ilustrasi sediaan tablet segi delapan ${med.name} beserta kemasan blister aluminium`,
      dosageFormLabel: 'Tablet Segi Delapan / Bulat Putih',
      shapeNote: 'Umumnya tersedia sebagai tablet putih segi delapan atau bulat pipih 5 mg & 10 mg.',
    };
  }

  if (med.category === 'ACE Inhibitor' || lower.includes('captopril') || lower.includes('lisinopril')) {
    return {
      imageUrl: CATEGORY_PHOTO_MAP['ACE Inhibitor'],
      imageAlt: `Foto ilustrasi sediaan tablet bulat putih bergaris belah untuk ${med.name}`,
      dosageFormLabel: 'Tablet Bulat Pipih Bergaris Belah',
      shapeNote: 'Umumnya tablet putih pipih dengan garis belah tengah untuk memudahkan penyesuaian dosis.',
    };
  }

  if (lower.includes('valsartan')) {
    return {
      imageUrl: CATEGORY_PHOTO_MAP.ARB,
      imageAlt: `Foto ilustrasi kaplet salut selaput oval untuk ${med.name}`,
      dosageFormLabel: 'Kaplet Salut Selaput Oval',
      shapeNote: 'Sering dikemas sebagai kaplet oval salut selaput berwarna pastel lembut atau putih-krem.',
    };
  }

  if (med.category === 'ARB' || lower.includes('candesartan')) {
    return {
      imageUrl: CATEGORY_PHOTO_MAP.ARB,
      imageAlt: `Foto ilustrasi tablet bulat warna lembut untuk ${med.name}`,
      dosageFormLabel: 'Tablet Bulat Pipih / Salut Selaput',
      shapeNote: 'Tersedia dalam tablet bulat putih atau merah muda pucat tergantung dosis & produsen.',
    };
  }

  if (med.category === 'Beta Blocker' || lower.includes('bisoprolol')) {
    return {
      imageUrl: CATEGORY_PHOTO_MAP['Beta Blocker'],
      imageAlt: `Foto ilustrasi tablet salut selaput bikonveks bergaris belah untuk ${med.name}`,
      dosageFormLabel: 'Tablet Bikonveks / Jantung Bergaris Belah',
      shapeNote: 'Umumnya tablet krem-kekuningan atau putih berbentuk hati/bulat bikonveks bergaris belah.',
    };
  }

  return {
    imageUrl: CATEGORY_PHOTO_MAP.Diuretik,
    imageAlt: `Foto ilustrasi tablet bulat berukuran kecil untuk ${med.name}`,
    dosageFormLabel: 'Tablet Bulat Pipih Ukuran Ringkas',
    shapeNote: 'Biasanya berbentuk tablet bulat kecil putih-gading dengan alur belah di tengah.',
  };
}

const PALETTES: Record<
  MedicationMonograph['capsuleVariant'],
  { primary: string; secondary: string; rim: string }
> = {
  'blue-white': { primary: '#F5F6F3', secondary: '#5C6B8A', rim: '#2F3A55' },
  'cream-slate': { primary: '#FFFFFF', secondary: '#E7E2DE', rim: '#5C6B8A' },
  'yogurt-white': { primary: '#F5F6F3', secondary: '#E7E2DE', rim: '#2F3A55' },
  'berry-cream': { primary: '#E7E2DE', secondary: '#5C6B8A', rim: '#2F3A55' },
  'navy-slate': { primary: '#E7E2DE', secondary: '#2F3A55', rim: '#5C6B8A' },
  'slate-light': { primary: '#FFFFFF', secondary: '#DCE3EF', rim: '#5C6B8A' },
};

export const MedicationVisual: React.FC<MedicationVisualProps> = ({
  variant,
  category,
  drugName = '',
  className = '',
}) => {
  const colors = PALETTES[variant] || PALETTES['blue-white'];
  const uid = React.useId().replace(/:/g, '');
  const lower = drugName.toLowerCase();

  const renderShape = () => {
    // 0. Dual-layer FDC combination tablet (Amlodipine + Valsartan, etc.)
    if (category === 'Kombinasi (FDC)' || lower.includes('kombinasi') || lower.includes('+')) {
      return (
        <g filter={`url(#shadow-${uid})`}>
          <g transform="rotate(-12 60 34)">
            <rect
              x="20"
              y="20"
              width="80"
              height="28"
              rx="14"
              fill={colors.secondary}
              stroke={colors.rim}
              strokeOpacity="0.32"
              strokeWidth="1.4"
            />
            <path
              d="M60 20 L86 20 A14 14 0 0 1 86 48 L60 48 Z"
              fill={`url(#tabGrad-${uid})`}
            />
            <line x1="60" y1="21" x2="60" y2="47" stroke="#2F3A55" strokeOpacity="0.28" strokeWidth="1.4" />
            <rect x="28" y="25" width="24" height="4.5" rx="2.2" fill="#FFFFFF" fillOpacity="0.32" />
          </g>
        </g>
      );
    }

    // 1. Octagonal tablet (Amlodipine / CCB)
    if (category === 'CCB' || lower.includes('amlodipine')) {
      return (
        <g filter={`url(#shadow-${uid})`}>
          {/* Silver blister backing accent */}
          <rect
            x="16"
            y="14"
            width="42"
            height="42"
            rx="10"
            fill="#DCE3EF"
            stroke="#5C6B8A"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <circle cx="37" cy="35" r="13" fill="#FFFFFF" fillOpacity="0.65" />
          {/* Primary octagonal white tablet */}
          <polygon
            points="66,13 84,13 96,25 96,43 84,55 66,55 54,43 54,25"
            fill={`url(#tabGrad-${uid})`}
            stroke={colors.rim}
            strokeOpacity="0.28"
            strokeWidth="1.4"
          />
          <polygon
            points="68,18 82,18 91,27 91,41 82,50 68,50 59,41 59,27"
            fill="none"
            stroke="#5C6B8A"
            strokeOpacity="0.22"
            strokeWidth="1"
          />
          <line x1="65" y1="34" x2="85" y2="34" stroke="#5C6B8A" strokeOpacity="0.38" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    }

    // 2. Round scored tablet pair (Captopril, Lisinopril / ACE Inhibitor)
    if (category === 'ACE Inhibitor' || lower.includes('captopril') || lower.includes('lisinopril')) {
      return (
        <g filter={`url(#shadow-${uid})`}>
          {/* Back scored tablet */}
          <circle
            cx="42"
            cy="35"
            r="17"
            fill="#E7E2DE"
            stroke={colors.rim}
            strokeOpacity="0.22"
            strokeWidth="1.2"
          />
          <line x1="30" y1="27" x2="54" y2="43" stroke="#5C6B8A" strokeOpacity="0.35" strokeWidth="1.6" strokeLinecap="round" />
          {/* Front crisp white scored tablet */}
          <circle
            cx="74"
            cy="34"
            r="20"
            fill={`url(#tabGrad-${uid})`}
            stroke={colors.rim}
            strokeOpacity="0.3"
            strokeWidth="1.4"
          />
          <circle cx="74" cy="34" r="15.5" fill="none" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="1" />
          <line x1="59" y1="34" x2="89" y2="34" stroke="#2F3A55" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    }

    // 3. Oval film-coated caplet + round tablet (ARB: Valsartan / Candesartan)
    if (category === 'ARB' || lower.includes('valsartan') || lower.includes('candesartan')) {
      return (
        <g filter={`url(#shadow-${uid})`}>
          {/* Film-coated oval caplet */}
          <g transform="rotate(-14 48 34)">
            <rect
              x="16"
              y="22"
              width="58"
              height="24"
              rx="12"
              fill={colors.secondary}
              stroke="#2F3A55"
              strokeOpacity="0.2"
              strokeWidth="1.2"
            />
            <rect x="24" y="26" width="40" height="5" rx="2.5" fill="#FFFFFF" fillOpacity="0.32" />
          </g>
          {/* Round companion tablet */}
          <circle
            cx="88"
            cy="40"
            r="15"
            fill={`url(#tabGrad-${uid})`}
            stroke={colors.rim}
            strokeOpacity="0.3"
            strokeWidth="1.4"
          />
          <line x1="78" y1="40" x2="98" y2="40" stroke="#5C6B8A" strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    }

    // 4. Heart/biconvex bisected tablet (Beta Blocker: Bisoprolol)
    if (category === 'Beta Blocker' || lower.includes('bisoprolol')) {
      return (
        <g filter={`url(#shadow-${uid})`}>
          <path
            d="M60 54 C60 54 34 39 34 25 C34 17 41 12 48 12 C54 12 58 15 60 19 C62 15 66 12 72 12 C79 12 86 17 86 25 C86 39 60 54 60 54 Z"
            fill="#EDE3CC"
            stroke="#5C6B8A"
            strokeOpacity="0.35"
            strokeWidth="1.4"
          />
          <line x1="60" y1="20" x2="60" y2="51" stroke="#2F3A55" strokeOpacity="0.38" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="48" cy="22" r="3" fill="#FFFFFF" fillOpacity="0.45" />
        </g>
      );
    }

    // 5. Compact mini scored diuretic tablet + hydration droplet (Hydrochlorothiazide)
    return (
      <g filter={`url(#shadow-${uid})`}>
        <circle
          cx="48"
          cy="35"
          r="15"
          fill={`url(#tabGrad-${uid})`}
          stroke={colors.rim}
          strokeOpacity="0.3"
          strokeWidth="1.4"
        />
        <line x1="37" y1="35" x2="59" y2="35" stroke="#2F3A55" strokeOpacity="0.38" strokeWidth="1.6" strokeLinecap="round" />
        {/* Clean morning hydration droplet accent */}
        <path
          d="M84 18 C84 18 95 31 95 39 C95 45.075 90.075 50 84 50 C77.925 50 73 45.075 73 39 C73 31 84 18 84 18 Z"
          fill="#5C6B8A"
          fillOpacity="0.22"
          stroke="#2F3A55"
          strokeOpacity="0.35"
          strokeWidth="1.3"
        />
        <circle cx="80" cy="39" r="2.2" fill="#FFFFFF" fillOpacity="0.7" />
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 120 68"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`tabGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor={colors.primary} />
          <stop offset="100%" stopColor="#E7E2DE" />
        </linearGradient>
        <filter id={`shadow-${uid}`} x="-12%" y="-12%" width="130%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#2F3A55" floodOpacity="0.18" />
        </filter>
      </defs>

      {renderShape()}
    </svg>
  );
};
