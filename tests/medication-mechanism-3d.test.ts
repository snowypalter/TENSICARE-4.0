import { describe, expect, it } from 'vitest';
import { resolveMedicationMechanism3D } from '../src/data/medicationMechanism3d';
import type { MedicationMonograph } from '../src/types';

const SEEDED_MEDICATIONS: Array<
  Pick<MedicationMonograph, 'id' | 'name' | 'genericName' | 'category'>
> = [
  { id: 'med-1', name: 'Amlodipine', genericName: 'Amlodipine Besylate', category: 'CCB' },
  { id: 'med-2', name: 'Captopril', genericName: 'Captopril', category: 'ACE Inhibitor' },
  { id: 'med-3', name: 'Lisinopril', genericName: 'Lisinopril', category: 'ACE Inhibitor' },
  { id: 'med-4', name: 'Candesartan', genericName: 'Candesartan Cilexetil', category: 'ARB' },
  { id: 'med-5', name: 'Valsartan', genericName: 'Valsartan', category: 'ARB' },
  {
    id: 'med-6',
    name: 'Hydrochlorothiazide',
    genericName: 'Hydrochlorothiazide (HCT)',
    category: 'Diuretik',
  },
  { id: 'med-7', name: 'Bisoprolol', genericName: 'Bisoprolol Fumarate', category: 'Beta Blocker' },
  {
    id: 'med-8',
    name: 'Nifedipine OROS',
    genericName: 'Nifedipine Sustained Release (OROS)',
    category: 'CCB',
  },
  {
    id: 'med-9',
    name: 'Amlodipine + Valsartan',
    genericName: 'Kombinasi Dosis Tetap (Fixed-Dose Combination / FDC)',
    category: 'Kombinasi (FDC)',
  },
];

describe('3D Medication Mechanism Configuration Mapping', () => {
  it('assigns an accurate 3D mechanism archetype, phases, and legend to every seeded medication', () => {
    const archetypes = new Map<string, string>();

    for (const med of SEEDED_MEDICATIONS) {
      const cfg = resolveMedicationMechanism3D(med);
      archetypes.set(med.id, cfg.archetype);

      expect(cfg.drugName).toBe(med.name);
      expect(cfg.targetSite.length).toBeGreaterThan(8);
      expect(cfg.before.headline.length).toBeGreaterThan(8);
      expect(cfg.after.headline.length).toBeGreaterThan(8);
      expect(cfg.legend.length).toBeGreaterThanOrEqual(4);
      expect(cfg.clinicalTakeaway.length).toBeGreaterThan(15);
    }

    expect(archetypes.get('med-1')).toBe('ccb-calcium-channel');
    expect(archetypes.get('med-2')).toBe('ace-enzyme-inhibitor');
    expect(archetypes.get('med-3')).toBe('ace-enzyme-inhibitor');
    expect(archetypes.get('med-4')).toBe('arb-at1-receptor');
    expect(archetypes.get('med-5')).toBe('arb-at1-receptor');
    expect(archetypes.get('med-6')).toBe('diuretic-renal-tubule');
    expect(archetypes.get('med-7')).toBe('beta-blocker-heart');
    expect(archetypes.get('med-8')).toBe('ccb-oros-osmotic');
    expect(archetypes.get('med-9')).toBe('fdc-dual-synergy');
  });

  it('supports future custom medications added by admin via category fallback', () => {
    const ramipril = resolveMedicationMechanism3D({
      id: 'med-custom-1',
      name: 'Ramipril',
      genericName: 'Ramipril',
      category: 'ACE Inhibitor',
    });
    expect(ramipril.archetype).toBe('ace-enzyme-inhibitor');
    expect(ramipril.after.headline).toContain('Ramipril');

    const losartan = resolveMedicationMechanism3D({
      id: 'med-custom-2',
      name: 'Losartan',
      genericName: 'Losartan Potassium',
      category: 'ARB',
    });
    expect(losartan.archetype).toBe('arb-at1-receptor');
    expect(losartan.after.headline).toContain('Losartan');
  });
});
