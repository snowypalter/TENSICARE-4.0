import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, ImageUp, Loader2, QrCode, X, AlertCircle } from 'lucide-react';
import { extractRespondentCodeFromQr } from '../utils/whatsappHelper';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  onDetectedCode: (code: string) => void;
}

export const QrScannerModal: React.FC<QrScannerModalProps> = ({
  open,
  onClose,
  onDetectedCode,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'error'>('starting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [decodingImage, setDecodingImage] = useState(false);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }

    let cancelled = false;
    setCameraState('starting');
    setErrorMsg(null);

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (!cancelled) {
          setCameraState('error');
          setErrorMsg(
            'Browser tidak mendukung akses kamera langsung. Silakan unggah foto kartu QR di bawah atau ketik kode peserta.'
          );
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          for (const t of stream.getTracks()) t.stop();
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraState('active');

        const scanFrame = () => {
          if (cancelled) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (video && canvas && video.readyState >= video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const result = jsQR(imgData.data, imgData.width, imgData.height, {
                inversionAttempts: 'dontInvert',
              });
              if (result?.data) {
                const parsed = extractRespondentCodeFromQr(result.data);
                if (parsed) {
                  stopCamera();
                  onDetectedCode(parsed);
                  return;
                }
              }
            }
          }
          rafRef.current = window.requestAnimationFrame(scanFrame);
        };
        rafRef.current = window.requestAnimationFrame(scanFrame);
      } catch {
        if (!cancelled) {
          setCameraState('error');
          setErrorMsg(
            'Izin kamera tidak tersedia atau kamera sedang digunakan aplikasi lain. Anda dapat memilih foto QR dari galeri ponsel.'
          );
        }
      }
    };

    startCamera();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelled = true;
      window.removeEventListener('keydown', onKeyDown);
      stopCamera();
    };
  }, [open, onClose, onDetectedCode]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setDecodingImage(true);
    setErrorMsg(null);
    try {
      const bitmapUrl = URL.createObjectURL(file);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('load failed'));
        img.src = bitmapUrl;
      });

      const canvas = document.createElement('canvas');
      const maxDim = 1024;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no canvas');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(bitmapUrl);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const result = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      });
      if (!result?.data) {
        setErrorMsg('QR Code tidak terbaca di gambar tersebut. Pastikan gambar jelas dan tidak terpotong.');
        return;
      }

      const parsed = extractRespondentCodeFromQr(result.data);
      if (!parsed) {
        setErrorMsg('QR terbaca, tetapi tidak berisi kode peserta TensiCare yang valid.');
        return;
      }

      stopCamera();
      onDetectedCode(parsed);
    } catch {
      setErrorMsg('Gagal memproses gambar QR. Silakan coba foto lain atau ketik kode peserta secara manual.');
    } finally {
      setDecodingImage(false);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2F3A55]/55 dark:bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#161E2E] rounded-3xl p-5 sm:p-6 border border-[#2F3A55]/14 dark:border-white/15 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-[#2F3A55]/10 dark:bg-[#8DA5D1]/20 text-[#2F3A55] dark:text-[#8DA5D1] flex items-center justify-center">
              <QrCode className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="qr-scanner-title"
                className="text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]"
              >
                Pindai QR Kartu Peserta
              </h2>
              <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7]">
                Arahkan kamera ke kotak QR di kartu peserta Anda
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemindai QR"
            className="w-10 h-10 rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative rounded-2xl overflow-hidden bg-[#0E1420] aspect-[4/3] flex items-center justify-center border border-[#2F3A55]/15 dark:border-white/15">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`w-full h-full object-cover ${cameraState === 'active' ? 'block' : 'hidden'}`}
          />
          <canvas ref={canvasRef} className="hidden" />

          {cameraState === 'active' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-48 h-48 rounded-2xl border-2 border-[#DCE6F7]/90 shadow-[0_0_0_9999px_rgba(14,20,32,0.45)]" />
            </div>
          )}

          {cameraState === 'starting' && (
            <div className="text-center text-[#E7E2DE] space-y-2 p-4">
              <Loader2 className="w-7 h-7 animate-spin mx-auto text-[#8DA5D1]" />
              <p className="text-xs">Membuka kamera perangkat...</p>
            </div>
          )}

          {cameraState === 'error' && (
            <div className="text-center text-[#E7E2DE] space-y-2 p-5">
              <Camera className="w-8 h-8 mx-auto text-[#8DA5D1]/80" />
              <p className="text-xs leading-relaxed">
                Kamera tidak aktif. Gunakan tombol unggah foto QR di bawah.
              </p>
            </div>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3 rounded-xl bg-[#2F3A55]/8 dark:bg-[#1E293D] border border-[#2F3A55]/15 dark:border-white/10 text-xs text-[#2F3A55] dark:text-[#EBF0F7] leading-relaxed"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#5C6B8A] dark:text-[#8DA5D1]" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5">
          <label className="flex-1 min-h-[46px] px-4 rounded-2xl bg-[#E7E2DE] hover:bg-[#DDD6D0] dark:bg-[#1E293D] dark:hover:bg-[#27354D] text-[#2F3A55] dark:text-[#EBF0F7] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors">
            {decodingImage ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ImageUp className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{decodingImage ? 'Membaca Foto...' : 'Pilih Foto QR dari Galeri'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] px-5 rounded-2xl bg-[#2F3A55] hover:bg-[#5C6B8A] dark:bg-[#8DA5D1] dark:hover:bg-[#A6BAE0] text-white dark:text-[#0E1420] text-sm font-semibold cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
