import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Image as ImageIcon,
  QrCode,
  RefreshCw,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { assetUrl } from '../utils/assets';

interface ScanUploadModalProps {
  mode: 'image' | 'video' | null;
  onClose: () => void;
  onSyncImage: (imageUrl: string, caption: string) => void;
  onSyncVideo: (videoUrl: string, caption: string) => void;
}

const QR_SIZE = 21;

function buildQrMatrix(seed: number): boolean[][] {
  const matrix: boolean[][] = Array.from({ length: QR_SIZE }, () =>
    Array.from({ length: QR_SIZE }, () => false)
  );

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isEdge = r === 0 || r === 6 || c === 0 || c === 6;
        const isCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        matrix[r0 + r][c0 + c] = isEdge || isCore;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, QR_SIZE - 7);
  drawFinder(QR_SIZE - 7, 0);

  let state = seed || 13579;
  for (let r = 0; r < QR_SIZE; r++) {
    for (let c = 0; c < QR_SIZE; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= QR_SIZE - 8;
      const inBottomLeft = r >= QR_SIZE - 8 && c < 8;
      const inCenterLogo = r >= 8 && r <= 12 && c >= 8 && c <= 12;
      if (inTopLeft || inTopRight || inBottomLeft || inCenterLogo) continue;

      state = (state * 1103515245 + 12345) & 0x7fffffff;
      matrix[r][c] = (state % 100) < 48;
    }
  }
  return matrix;
}

export const ScanUploadModal: React.FC<ScanUploadModalProps> = ({
  mode,
  onClose,
  onSyncImage,
  onSyncVideo,
}) => {
  const [sessionSeed, setSessionSeed] = useState(() =>
    Math.floor(1000 + Math.random() * 9000)
  );
  const [syncDone, setSyncDone] = useState(false);

  const matrix = useMemo(() => buildQrMatrix(sessionSeed), [sessionSeed]);

  if (!mode) return null;

  const isImage = mode === 'image';

  const handleRefresh = () => {
    setSessionSeed(Math.floor(1000 + Math.random() * 9000));
    setSyncDone(false);
  };

  const handleFileFromPhoneSim = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const cleanName = file.name.replace(/\.[^/.]+$/, '');
    setSyncDone(true);
    window.setTimeout(() => {
      if (isImage) {
        onSyncImage(objectUrl, cleanName || '手机扫码上传现场图');
      } else {
        onSyncVideo(objectUrl, cleanName || '手机扫码上传现场视频');
      }
      setSyncDone(false);
      onClose();
    }, 350);
  };

  const handleQuickDemoSync = () => {
    setSyncDone(true);
    window.setTimeout(() => {
      if (isImage) {
        onSyncImage(
          assetUrl('/src/assets/images/banner_linyi_logistics_1796272516017.jpg'),
          `手机扫码同步 · 现场照片 #${sessionSeed}`
        );
      } else {
        // Generate a short valid in-memory video blob via canvas if supported, or fallback caption
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 640;
          canvas.height = 360;
          const ctx = canvas.getContext('2d');
          if (ctx && typeof canvas.captureStream === 'function' && typeof MediaRecorder !== 'undefined') {
            ctx.fillStyle = '#1E293B';
            ctx.fillRect(0, 0, 640, 360);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 28px sans-serif';
            ctx.fillText('临沂招工现场实拍视频（手机扫码回传）', 64, 175);
            ctx.fillStyle = '#93C5FD';
            ctx.font = '20px sans-serif';
            ctx.fillText(`通道编号：LY-${sessionSeed}`, 210, 225);

            const stream = canvas.captureStream(15);
            const recorder = new MediaRecorder(stream);
            const chunks: BlobPart[] = [];
            recorder.ondataavailable = (ev) => {
              if (ev.data.size > 0) chunks.push(ev.data);
            };
            recorder.onstop = () => {
              const blob = new Blob(chunks, { type: 'video/webm' });
              const url = URL.createObjectURL(blob);
              onSyncVideo(url, `手机扫码同步 · 现场短视频 #${sessionSeed}`);
              setSyncDone(false);
              onClose();
            };
            recorder.start();
            window.setTimeout(() => recorder.stop(), 300);
            return;
          }
        } catch {
          // Fallback below
        }
        onSyncVideo('', `手机扫码同步 · 现场短视频 #${sessionSeed}`);
      }
      setSyncDone(false);
      onClose();
    }, 350);
  };

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-5 @[720px]:p-10"
      role="dialog"
      aria-modal="true"
      aria-label={isImage ? '扫码上传图片' : '扫码上传视频'}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[92%] @[720px]:max-w-[640px] bg-white rounded-2xl @[720px]:rounded-3xl shadow-2xl border border-stone-200/80 overflow-hidden"
      >
        <div className="px-5 py-4 @[720px]:px-8 @[720px]:py-6 border-b border-stone-100 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#1E40AF]/10 text-[#1E40AF] flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base @[720px]:text-xl font-bold text-zinc-900">
                {isImage ? '手机扫码上传图片' : '手机扫码上传视频'}
              </h3>
              <p className="text-xs @[720px]:text-sm text-stone-500 mt-0.5 tabular-nums">
                传输通道编号：LY-{sessionSeed}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭扫码弹窗"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 rounded-full hover:bg-stone-100 flex items-center justify-center text-stone-500 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 @[720px]:p-8 flex flex-col items-center text-center space-y-4">
          {/* QR Code Canvas */}
          <div className="relative p-4 rounded-2xl bg-white border border-stone-200 shadow-xs">
            <svg
              viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`}
              className="w-44 h-44 @[720px]:w-56 @[720px]:h-56"
              aria-hidden="true"
            >
              <rect width={QR_SIZE} height={QR_SIZE} fill="#FFFFFF" />
              {matrix.map((row, r) =>
                row.map((filled, c) =>
                  filled ? (
                    <rect
                      key={`${r}-${c}`}
                      x={c}
                      y={r}
                      width={1}
                      height={1}
                      fill="#18181B"
                    />
                  ) : null
                )
              )}
            </svg>

            {/* Center Emblem */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-10 h-10 @[720px]:w-12 @[720px]:h-12 rounded-xl bg-white border border-stone-200 shadow-sm flex items-center justify-center text-[#1E40AF]">
                {syncDone ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                ) : isImage ? (
                  <ImageIcon className="w-5 h-5" />
                ) : (
                  <Video className="w-5 h-5" />
                )}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-sm @[720px]:text-lg font-semibold text-zinc-900">
              {syncDone
                ? '已接收手机端传回内容，正在同步...'
                : '请使用微信或手机相机扫一扫'}
            </div>
            <p className="text-xs @[720px]:text-sm text-stone-500 max-w-sm leading-relaxed">
              {isImage
                ? '扫码后可在手机端直接拍摄或从相册选择车间、宿舍环境照片，传回后自动显示在当前岗位中'
                : '扫码后可在手机端直接录制或从相册选择工作现场短视频，传回后自动同步至当前岗位'}
            </p>
          </div>

          <div className="w-full pt-1 space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleRefresh}
                className="min-h-[44px] @[720px]:min-h-[52px] px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs @[720px]:text-base font-semibold text-zinc-800 flex items-center justify-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                <span>刷新二维码</span>
              </button>

              <label className="min-h-[44px] @[720px]:min-h-[52px] px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs @[720px]:text-base font-semibold text-zinc-800 flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                <Upload className="w-4 h-4 text-[#1E40AF]" />
                <span>选文件模拟回传</span>
                <input
                  type="file"
                  accept={isImage ? 'image/*' : 'video/*'}
                  onChange={handleFileFromPhoneSim}
                  className="hidden"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={handleQuickDemoSync}
              className="w-full min-h-[46px] @[720px]:min-h-[54px] rounded-xl bg-[#1E40AF] hover:bg-[#1E3A8A] text-white text-xs @[720px]:text-base font-semibold transition-colors"
            >
              {isImage ? '模拟手机扫码传回现场照片' : '模拟手机扫码传回现场视频'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
