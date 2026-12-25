export type SpeechReaderListener = (activeId: string | null) => void;

let activeSpeechId: string | null = null;
let stopRequested = false;
const listeners = new Set<SpeechReaderListener>();

function notifyListeners() {
  for (const listener of listeners) {
    try {
      listener(activeSpeechId);
    } catch {
      // Ignore subscriber errors
    }
  }
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

export function getActiveSpeechId(): string | null {
  return activeSpeechId;
}

export function subscribeSpeechStatus(listener: SpeechReaderListener): () => void {
  listeners.add(listener);
  listener(activeSpeechId);
  return () => {
    listeners.delete(listener);
  };
}

export function stopSpeech(): void {
  stopRequested = true;
  activeSpeechId = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors
    }
  }
  notifyListeners();
}

function splitIntoSpeakableChunks(rawText: string): string[] {
  const cleaned = rawText.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const sentences = cleaned.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let buffer = '';

  for (const sentence of sentences) {
    if (!sentence) continue;
    if ((buffer + ' ' + sentence).trim().length <= 210) {
      buffer = (buffer + ' ' + sentence).trim();
    } else {
      if (buffer) chunks.push(buffer);
      if (sentence.length <= 210) {
        buffer = sentence;
      } else {
        // Hard wrap long clauses cleanly on spaces
        const words = sentence.split(' ');
        let part = '';
        for (const w of words) {
          if ((part + ' ' + w).trim().length <= 200) {
            part = (part + ' ' + w).trim();
          } else {
            if (part) chunks.push(part);
            part = w;
          }
        }
        buffer = part;
      }
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

function pickIndonesianVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;
  return (
    voices.find((v) => v.lang.toLowerCase() === 'id-id') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('id')) ||
    voices.find((v) => v.name.toLowerCase().includes('indonesia')) ||
    null
  );
}

export function toggleIndonesianSpeech(id: string, text: string): boolean {
  if (!isSpeechSupported()) return false;

  if (activeSpeechId === id) {
    stopSpeech();
    return false;
  }

  stopSpeech();
  const chunks = splitIntoSpeakableChunks(text);
  if (chunks.length === 0) return false;

  stopRequested = false;
  activeSpeechId = id;
  notifyListeners();

  const voice = pickIndonesianVoice();
  let index = 0;

  const speakNext = () => {
    if (stopRequested || activeSpeechId !== id || index >= chunks.length) {
      if (activeSpeechId === id) {
        activeSpeechId = null;
        notifyListeners();
      }
      return;
    }

    const utterance = new window.SpeechSynthesisUtterance(chunks[index]);
    utterance.lang = 'id-ID';
    utterance.rate = 0.92;
    utterance.pitch = 1.0;
    if (voice) {
      utterance.voice = voice;
    }

    utterance.onend = () => {
      if (stopRequested || activeSpeechId !== id) return;
      index += 1;
      if (index < chunks.length) {
        speakNext();
      } else {
        activeSpeechId = null;
        notifyListeners();
      }
    };

    utterance.onerror = () => {
      if (activeSpeechId === id) {
        activeSpeechId = null;
        notifyListeners();
      }
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      activeSpeechId = null;
      notifyListeners();
    }
  };

  speakNext();
  return true;
}
