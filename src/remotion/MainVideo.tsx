import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { SCENE_WINDOWS, TENSI_COLORS, VIDEO_SPECS } from './theme';
import { GlobalProgressHairline, MinimalChrome } from './components/MinimalChrome';
import { OpeningScene } from './scenes/OpeningScene';
import { BrandScene } from './scenes/BrandScene';
import { WebsiteScene } from './scenes/WebsiteScene';
import { FeaturesScene } from './scenes/FeaturesScene';
import { ClosingScene } from './scenes/ClosingScene';

export const MainVideo: React.FC = () => {
  const total = VIDEO_SPECS.introFrames;
  const s = SCENE_WINDOWS;

  return (
    <AbsoluteFill style={{ backgroundColor: TENSI_COLORS.blueberryNight }}>
      <Sequence from={0} durationInFrames={54} layout="none">
        <Audio src={staticFile('video/audio/soft-chime.mp3')} volume={0.28} />
      </Sequence>

      <Sequence from={s.opening.from} durationInFrames={s.opening.duration}>
        <OpeningScene
          duration={s.opening.duration}
          title="Edukasi Hipertensi yang Ringkas & Nyaman"
          subtitle="Panduan Obat · Pemantauan Tensi · Ramah Lintas Usia"
          tags={['Mode Terang & Gelap', 'Mode Ringkas Lansia', 'Bahasa Indonesia']}
        />
        <MinimalChrome
          totalFrames={total}
          seriesLabel="01 · Tur Portal TensiCare"
          activeStep={0}
          mode="dark"
          sceneDuration={s.opening.duration}
          subtitle={s.opening.subtitle}
          audioFile={s.opening.audioFile}
          audioStartOffset={s.opening.audioStartOffset}
        />
      </Sequence>

      <Sequence from={s.brand.from} durationInFrames={s.brand.duration}>
        <BrandScene duration={s.brand.duration} />
        <MinimalChrome
          totalFrames={total}
          seriesLabel="01 · Pengenalan Portal"
          activeStep={1}
          mode="light"
          sceneDuration={s.brand.duration}
          subtitle={s.brand.subtitle}
          audioFile={s.brand.audioFile}
          audioStartOffset={s.brand.audioStartOffset}
        />
      </Sequence>

      <Sequence from={s.website.from} durationInFrames={s.website.duration}>
        <WebsiteScene duration={s.website.duration} />
        <MinimalChrome
          totalFrames={total}
          seriesLabel="01 · Pengalaman Ponsel"
          activeStep={2}
          mode="light"
          sceneDuration={s.website.duration}
          subtitle={s.website.subtitle}
          audioFile={s.website.audioFile}
          audioStartOffset={s.website.audioStartOffset}
        />
      </Sequence>

      <Sequence from={s.features.from} durationInFrames={s.features.duration}>
        <FeaturesScene duration={s.features.duration} />
        <MinimalChrome
          totalFrames={total}
          seriesLabel="01 · Ekosistem Fitur"
          activeStep={3}
          mode="light"
          sceneDuration={s.features.duration}
          subtitle={s.features.subtitle}
          audioFile={s.features.audioFile}
          audioStartOffset={s.features.audioStartOffset}
        />
      </Sequence>

      <Sequence from={s.closing.from} durationInFrames={s.closing.duration}>
        <ClosingScene
          duration={s.closing.duration}
          headline="Kenali Tekanan Darahmu, Jaga Kesehatanmu"
          subheadline="Satu portal bersih untuk edukasi, terapi, dan pemantauan harian."
          ctaLabel="TensiCare · Kemenkes RI · PERHI · WHO"
        />
        <MinimalChrome
          totalFrames={total}
          seriesLabel="01 · Tur Portal TensiCare"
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
