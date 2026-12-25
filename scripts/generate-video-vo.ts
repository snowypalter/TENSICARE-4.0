import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { GoogleGenAI } from '@google/genai';

const AUDIO_DIR = path.resolve(process.cwd(), 'public/video/audio');
const MANIFEST_PATH = path.resolve(process.cwd(), 'src/remotion/voManifest.json');
const FPS = 30;
const VOICE_NAME = 'Kore'; // Warm, clear, calm neutral voice
const VOICE_STYLE =
  'Calm, warm, reassuring Indonesian health educator. Clear pronunciation, natural modern pacing, gentle pauses at commas and periods. Not rushed, not overly theatrical.';

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface SceneScript {
  id: string;
  file: string;
  text: string;
  leadPadSec?: number;
  tailPadSec?: number;
}

interface VideoScript {
  compositionId: string;
  scenes: SceneScript[];
}

const SCRIPTS: VideoScript[] = [
  {
    compositionId: 'TensiCareIntro',
    scenes: [
      {
        id: 'opening',
        file: 'intro-01-opening',
        text: 'Selamat datang di TensiCare. Portal edukasi hipertensi, panduan obat, dan pemantauan tensi yang ringkas dan nyaman.',
        leadPadSec: 0.35,
        tailPadSec: 0.55,
      },
      {
        id: 'brand',
        file: 'intro-02-brand',
        text: 'Pahami, kendalikan, dan hidup lebih sehat. Tampilan baru yang bersih, mendukung mode terang, mode gelap, dan pilihan ukuran teks.',
        leadPadSec: 0.25,
        tailPadSec: 0.55,
      },
      {
        id: 'website',
        file: 'intro-03-mobile',
        text: 'Kini tersedia Mode Ringkas Lansia serta tab Poster dan Artikel agar layar ponsel tidak perlu digulir terlalu jauh.',
        leadPadSec: 0.25,
        tailPadSec: 0.55,
      },
      {
        id: 'features',
        file: 'intro-04-features',
        text: 'Semua kebutuhan pasien ada di satu tempat: Belajar dan Kuis, Katalog Obat, Pantau dan Alarm, serta Tanya AI terpandu.',
        leadPadSec: 0.25,
        tailPadSec: 0.55,
      },
      {
        id: 'closing',
        file: 'intro-05-closing',
        text: 'TensiCare. Kenali tekanan darahmu, jaga kesehatanmu setiap hari.',
        leadPadSec: 0.25,
        tailPadSec: 1.0,
      },
    ],
  },
  {
    compositionId: 'TensiCarePatientGuide',
    scenes: [
      {
        id: 'opening',
        file: 'patient-01-opening',
        text: 'Panduan harian TensiCare membantu pasien dan keluarga lebih disiplin memantau tensi dan minum obat.',
        leadPadSec: 0.35,
        tailPadSec: 0.55,
      },
      {
        id: 'tabsChecklist',
        file: 'patient-02-checklist',
        text: 'Halaman Pantau kini terbagi tiga tab ringkas. Ceklis obat pagi, siang, dan malam lengkap dengan petunjuk makan.',
        leadPadSec: 0.25,
        tailPadSec: 0.55,
      },
      {
        id: 'alarmCalendar',
        file: 'patient-03-alarm',
        text: 'Pilih sebelas nada alarm lembut, termasuk Alarm Ring Bell dan suara burung. Ekspor juga ke kalender ponsel agar tetap berbunyi.',
        leadPadSec: 0.25,
        tailPadSec: 0.55,
      },
      {
        id: 'hbpmPosture',
        file: 'patient-04-hbpm',
        text: 'Ikuti empat langkah postur ukur tensi yang benar. Meteran empat zona otomatis membaca hasil dan menandai batas bahaya.',
        leadPadSec: 0.25,
        tailPadSec: 0.55,
      },
      {
        id: 'closing',
        file: 'patient-05-closing',
        text: 'Bagikan ringkasan ke keluarga lewat WhatsApp dengan satu ketuk. Tensi terjaga, obat teratur setiap hari.',
        leadPadSec: 0.25,
        tailPadSec: 1.0,
      },
    ],
  },
  {
    compositionId: 'TensiCarePharmacySafety',
    scenes: [
      {
        id: 'opening',
        file: 'pharmacy-01-opening',
        text: 'Pahami keamanan obat antihipertensi dengan panduan farmasi klinis yang sederhana dan mudah dimengerti.',
        leadPadSec: 0.35,
        tailPadSec: 0.55,
      },
      {
        id: 'catalogNineMeds',
        file: 'pharmacy-02-catalog',
        text: 'Jelajahi sembilan monografi obat dalam tiga tab ringkas, lengkap dengan detail empat tab dan simulasi tiga dimensi.',
        leadPadSec: 0.25,
        tailPadSec: 0.55,
      },
      {
        id: 'interactionMissedDose',
        file: 'pharmacy-03-safety',
        text: 'Cek cepat interaksi obat dan jamu sebelum dikonsumsi. Bila lupa minum, cukup satu tablet, jangan digandakan dua tablet sekaligus.',
        leadPadSec: 0.25,
        tailPadSec: 0.55,
      },
      {
        id: 'tanyaAiSafety',
        file: 'pharmacy-04-ai',
        text: 'Tanya AI menjawab berdasarkan pedoman resmi dengan privasi terlindung, serta peringatan darurat 119 untuk kondisi kritis.',
        leadPadSec: 0.25,
        tailPadSec: 0.55,
      },
      {
        id: 'closing',
        file: 'pharmacy-05-closing',
        text: 'Bijak minum obat, selalu konsultasikan dengan dokter atau apoteker sebelum mengubah terapi.',
        leadPadSec: 0.25,
        tailPadSec: 1.0,
      },
    ],
  },
];

function probeDurationSec(filePath: string): number {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' }
  ).trim();
  const val = Number.parseFloat(out);
  if (!Number.isFinite(val) || val <= 0) {
    throw new Error(`Invalid duration for ${filePath}: ${out}`);
  }
  return val;
}

async function synthesizeToMp3(text: string, outMp3: string): Promise<number> {
  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'text',
        text,
        annotations: [
          {
            type: 'speech_metadata',
            style: VOICE_STYLE,
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: 'id-ID',
          voice: VOICE_NAME,
        },
      ],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error(`No audio data returned for text: "${text.slice(0, 40)}..."`);
  }

  const tmpWav = `${outMp3}.tmp.wav`;
  fs.writeFileSync(tmpWav, Buffer.from(audio.data, 'base64'));

  try {
    // Trim leading/trailing silence lightly, normalize loudness to -16 LUFS, export 48kHz stereo MP3
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-i',
        tmpWav,
        '-af',
        'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse,loudnorm=I=-16:TP=-1.5:LRA=11',
        '-ar',
        '48000',
        '-ac',
        '2',
        '-c:a',
        'libmp3lame',
        '-b:a',
        '128k',
        outMp3,
      ],
      { stdio: 'ignore' }
    );
  } finally {
    if (fs.existsSync(tmpWav)) {
      fs.unlinkSync(tmpWav);
    }
  }

  return probeDurationSec(outMp3);
}

async function generateWithRetry(text: string, outMp3: string, maxAttempts = 3): Promise<number> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await synthesizeToMp3(text, outMp3);
    } catch (err) {
      lastErr = err;
      console.warn(`  Attempt ${attempt} failed, retrying...`, err instanceof Error ? err.message : err);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  throw lastErr;
}

async function main() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not set');
  }
  fs.mkdirSync(AUDIO_DIR, { recursive: true });

  const manifest: Record<
    string,
    {
      fps: number;
      durationInFrames: number;
      durationSec: number;
      scenes: Record<
        string,
        {
          from: number;
          duration: number;
          audioFile: string;
          audioStartOffset: number;
          audioDurationFrames: number;
          audioDurationSec: number;
          subtitle: string;
        }
      >;
    }
  > = {};

  for (const video of SCRIPTS) {
    console.log(`\n=== Generating VO for ${video.compositionId} ===`);
    let cursorFrame = 0;
    const scenesOut: Record<
      string,
      {
        from: number;
        duration: number;
        audioFile: string;
        audioStartOffset: number;
        audioDurationFrames: number;
        audioDurationSec: number;
        subtitle: string;
      }
    > = {};

    for (const scene of video.scenes) {
      const mp3Name = `${scene.file}.mp3`;
      const outPath = path.join(AUDIO_DIR, mp3Name);
      console.log(`- [${scene.id}] Synthesizing "${scene.text.slice(0, 56)}..."`);
      const audioSec = await generateWithRetry(scene.text, outPath);
      const leadFrames = Math.round((scene.leadPadSec ?? 0.25) * FPS);
      const tailFrames = Math.round((scene.tailPadSec ?? 0.55) * FPS);
      const audioFrames = Math.ceil(audioSec * FPS);
      const sceneDuration = leadFrames + audioFrames + tailFrames;

      scenesOut[scene.id] = {
        from: cursorFrame,
        duration: sceneDuration,
        audioFile: `video/audio/${mp3Name}`,
        audioStartOffset: leadFrames,
        audioDurationFrames: audioFrames,
        audioDurationSec: Number(audioSec.toFixed(3)),
        subtitle: scene.text,
      };
      console.log(`  -> ${audioSec.toFixed(2)}s audio (${sceneDuration} frames @ ${cursorFrame}..${cursorFrame + sceneDuration})`);
      cursorFrame += sceneDuration;
    }

    manifest[video.compositionId] = {
      fps: FPS,
      durationInFrames: cursorFrame,
      durationSec: Number((cursorFrame / FPS).toFixed(2)),
      scenes: scenesOut,
    };
    console.log(`TOTAL ${video.compositionId}: ${(cursorFrame / FPS).toFixed(2)}s (${cursorFrame} frames)`);
  }

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(`\nSaved manifest to ${MANIFEST_PATH}`);
}

main().catch((err) => {
  console.error('VO generation failed:', err);
  process.exit(1);
});
