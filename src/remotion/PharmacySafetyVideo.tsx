import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { PHARMACY_SAFETY_WINDOWS, TENSI_COLORS, VIDEO_SPECS } from './theme';
import { GlobalProgressHairline, MinimalChrome } from './components/MinimalChrome';
import { OpeningScene } from './scenes/OpeningScene';
import { PharmacyCatalogScene } from './scenes/PharmacyCatalogScene';
import { PharmacyInteractionScene } from './scenes/PharmacyInteractionScene';
import { PharmacyAiSafetyScene } from './scenes/PharmacyAiSafetyScene';
import { ClosingScene } from './scenes/ClosingScene';

export const PharmacySafetyVideo: React.FC = () => {
  const total = VIDEO_SPECS.pharmacyFrames;
  const s = PHARMACY_SAFETY_WINDOWS;

  return (
    <AbsoluteFill style={{ backgroundColor: TENSI_COLORS.blueberryNight }}>
      <Sequence from={0} durationInFrames={54} layout="none">
        <Audio src={staticFile('video/audio/soft-chime.mp3')} volume={0.28} />
      </Sequence>

      <Sequence from={s.opening.from} durationInFrames={s.opening.duration}>
        <OpeningScene
          duration={s.opening.duration}
          title="Keamanan Obat & Farmasi Klinis"
          subtitle="9 Monografi · Diagram Lupa Minum · Tanya AI Terpandu"
          tags={['3 Tab Katalog', 'Cek Interaksi', 'Guardrail 119']}
        />
        <MinimalChrome
          totalFrames={total}
          seriesLabel="03 · Obat & Keamanan AI"
          activeStep={0}
          mode="dark"
          sceneDuration={s.opening.duration}
          subtitle={s.opening.subtitle}
          audioFile={s.opening.audioFile}
          audioStartOffset={s.opening.audioStartOffset}
        />
      </Sequence>

      <Sequence from={s.catalogNineMeds.from} durationInFrames={s.catalogNineMeds.duration}>
        <PharmacyCatalogScene duration={s.catalogNineMeds.duration} />
        <MinimalChrome
          totalFrames={total}
          seriesLabel="03 · Katalog Obat"
          activeStep={1}
          mode="light"
          sceneDuration={s.catalogNineMeds.duration}
          subtitle={s.catalogNineMeds.subtitle}
          audioFile={s.catalogNineMeds.audioFile}
          audioStartOffset={s.catalogNineMeds.audioStartOffset}
        />
      </Sequence>

      <Sequence from={s.interactionMissedDose.from} durationInFrames={s.interactionMissedDose.duration}>
        <PharmacyInteractionScene duration={s.interactionMissedDose.duration} />
        <MinimalChrome
          totalFrames={total}
          seriesLabel="03 · Interaksi & Lupa Minum"
          activeStep={2}
          mode="light"
          sceneDuration={s.interactionMissedDose.duration}
          subtitle={s.interactionMissedDose.subtitle}
          audioFile={s.interactionMissedDose.audioFile}
          audioStartOffset={s.interactionMissedDose.audioStartOffset}
        />
      </Sequence>

      <Sequence from={s.tanyaAiSafety.from} durationInFrames={s.tanyaAiSafety.duration}>
        <PharmacyAiSafetyScene duration={s.tanyaAiSafety.duration} />
        <MinimalChrome
          totalFrames={total}
          seriesLabel="03 · Tanya AI Klinis"
          activeStep={3}
          mode="dark"
          sceneDuration={s.tanyaAiSafety.duration}
          subtitle={s.tanyaAiSafety.subtitle}
          audioFile={s.tanyaAiSafety.audioFile}
          audioStartOffset={s.tanyaAiSafety.audioStartOffset}
        />
      </Sequence>

      <Sequence from={s.closing.from} durationInFrames={s.closing.duration}>
        <ClosingScene
          duration={s.closing.duration}
          headline="Bijak Minum Obat, Aman Setiap Hari"
          subheadline="Selalu konsultasikan dengan dokter atau apoteker sebelum mengubah terapi Anda."
          ctaLabel="TensiCare · BPOM PIO Nas · PERHI · Kemenkes RI"
        />
        <MinimalChrome
          totalFrames={total}
          seriesLabel="03 · Obat & Keamanan AI"
          activeStep={4}
          mode="dark"
          sceneDuration={s.closing.duration}
          subtitle={s.closing.subtitle}
          audioFile={s.closing.audioFile}
          audioStartOffset={s.closing.audioStartOffset}
        />
      </Sequence>

      <GlobalProgressHairline totalFrames={total} />
    </AbsoluteFill>
  );
};
