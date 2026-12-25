import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { PATIENT_GUIDE_WINDOWS, TENSI_COLORS, VIDEO_SPECS } from './theme';
import { GlobalProgressHairline, MinimalChrome } from './components/MinimalChrome';
import { OpeningScene } from './scenes/OpeningScene';
import { PatientLearningQuizScene } from './scenes/PatientLearningQuizScene';
import { PatientAlarmIcsScene } from './scenes/PatientAlarmIcsScene';
import { PatientHbpmScene } from './scenes/PatientHbpmScene';
import { ClosingScene } from './scenes/ClosingScene';

export const PatientCareVideo: React.FC = () => {
  const total = VIDEO_SPECS.patientFrames;
  const s = PATIENT_GUIDE_WINDOWS;

  return (
    <AbsoluteFill style={{ backgroundColor: TENSI_COLORS.blueberryNight }}>
      <Sequence from={0} durationInFrames={54} layout="none">
        <Audio src={staticFile('video/audio/soft-chime.mp3')} volume={0.28} />
      </Sequence>

      <Sequence from={s.opening.from} durationInFrames={s.opening.duration}>
        <OpeningScene
          duration={s.opening.duration}
          title="Panduan Harian Pasien & Keluarga"
          subtitle="Pantau Tensi · Checklist Obat · 11 Nada Alarm"
          tags={['3 Tab Ringkas', 'Alarm Ring Bell & Burung', 'WhatsApp Keluarga']}
        />
        <MinimalChrome
          totalFrames={total}
          seriesLabel="02 · Panduan Pasien & Alarm"
          activeStep={0}
          mode="dark"
          sceneDuration={s.opening.duration}
          subtitle={s.opening.subtitle}
          audioFile={s.opening.audioFile}
          audioStartOffset={s.opening.audioStartOffset}
        />
      </Sequence>

      <Sequence from={s.tabsChecklist.from} durationInFrames={s.tabsChecklist.duration}>
        <PatientLearningQuizScene duration={s.tabsChecklist.duration} />
        <MinimalChrome
          totalFrames={total}
          seriesLabel="02 · Checklist Harian"
          activeStep={1}
          mode="light"
          sceneDuration={s.tabsChecklist.duration}
          subtitle={s.tabsChecklist.subtitle}
          audioFile={s.tabsChecklist.audioFile}
          audioStartOffset={s.tabsChecklist.audioStartOffset}
        />
      </Sequence>

      <Sequence from={s.alarmCalendar.from} durationInFrames={s.alarmCalendar.duration}>
        <PatientAlarmIcsScene duration={s.alarmCalendar.duration} />
        <MinimalChrome
          totalFrames={total}
          seriesLabel="02 · 11 Alarm & Kalender"
          activeStep={2}
          mode="dark"
          sceneDuration={s.alarmCalendar.duration}
          subtitle={s.alarmCalendar.subtitle}
          audioFile={s.alarmCalendar.audioFile}
          audioStartOffset={s.alarmCalendar.audioStartOffset}
        />
      </Sequence>

      <Sequence from={s.hbpmPosture.from} durationInFrames={s.hbpmPosture.duration}>
        <PatientHbpmScene duration={s.hbpmPosture.duration} />
        <MinimalChrome
          totalFrames={total}
          seriesLabel="02 · Postur & Zona Tensi"
          activeStep={3}
          mode="light"
          sceneDuration={s.hbpmPosture.duration}
          subtitle={s.hbpmPosture.subtitle}
          audioFile={s.hbpmPosture.audioFile}
          audioStartOffset={s.hbpmPosture.audioStartOffset}
        />
      </Sequence>

      <Sequence from={s.closing.from} durationInFrames={s.closing.duration}>
        <ClosingScene
          duration={s.closing.duration}
          headline="Tensi Terjaga, Obat Teratur Setiap Hari"
          subheadline="Bagikan ringkasan ke keluarga lewat WhatsApp dengan satu ketuk."
          badgeText="1-Ketuk Ringkasan WhatsApp & Baca Suara Lansia"
          ctaLabel="TensiCare · Menu Pantau & Alarm"
        />
        <MinimalChrome
          totalFrames={total}
          seriesLabel="02 · Panduan Pasien & Alarm"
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
