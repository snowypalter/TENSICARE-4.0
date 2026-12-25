import React from 'react';
import { Composition } from 'remotion';
import { MainVideo } from './MainVideo';
import { PatientCareVideo } from './PatientCareVideo';
import { PharmacySafetyVideo } from './PharmacySafetyVideo';
import { VIDEO_SPECS } from './theme';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="TensiCareIntro"
        component={MainVideo}
        durationInFrames={VIDEO_SPECS.introFrames}
        fps={VIDEO_SPECS.fps}
        width={VIDEO_SPECS.width}
        height={VIDEO_SPECS.height}
      />

      <Composition
        id="TensiCarePatientGuide"
        component={PatientCareVideo}
        durationInFrames={VIDEO_SPECS.patientFrames}
        fps={VIDEO_SPECS.fps}
        width={VIDEO_SPECS.width}
        height={VIDEO_SPECS.height}
      />

      <Composition
        id="TensiCarePharmacySafety"
        component={PharmacySafetyVideo}
        durationInFrames={VIDEO_SPECS.pharmacyFrames}
        fps={VIDEO_SPECS.fps}
        width={VIDEO_SPECS.width}
        height={VIDEO_SPECS.height}
      />

      <Composition
        id="TensiCareIntroVertical"
        component={MainVideo}
        durationInFrames={VIDEO_SPECS.introFrames}
        fps={VIDEO_SPECS.fps}
        width={VIDEO_SPECS.verticalWidth}
        height={VIDEO_SPECS.verticalHeight}
      />
    </>
  );
};
