import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clipboard,
  Image as ImageIcon,
  QrCode,
  RefreshCw,
  Video,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import { API_BASE_URL } from '../api/http';
import { generateFileToken, pollFile } from '../api/file';

interface ScanUploadModalProps {
  mode: 'image' | 'video' | null;
  onClose: () => void;
  onSyncImage: (imageUrl: string, caption: string, fileToken: string) => void;
  onSyncVideo: (videoUrl: string, caption: string, fileToken: string) => void;
}

/** 扫码进入的手机上传页：与前端同域部署，二维码里带上匿名上传通道 token */
function buildUploadUrl(token: string, scene: number): string {
  const base = typeof window === 'undefined' ? '' : window.location.origin;
  const basePath = import.meta.env.BASE_URL || '/';
  const url = new URL(
    `${base}${basePath.replace(/\/$/, '')}/scan-upload.html`,
    typeof window === 'undefined' ? undefined : window.location.href
  );
  url.searchParams.set('token', token);
  url.searchParams.set('scene', String(scene));
  url.searchParams.set('api', API_BASE_URL);
  return url.toString();
}

export const ScanUploadModal: React.FC<ScanUploadModalProps> = ({
  mode,
  onClose,
  onSyncImage,
  onSyncVideo,
}) => {
  const [token, setToken] = useState(() => generateFileToken());
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [status, setStatus] = useState<'waiting' | 'uploading' | 'done' | 'error'>('waiting');
  const [statusText, setStatusText] = useState('请使用微信或手机相机扫一扫');
  const [copied, setCopied] = useState(false);
  const finishedRef = useRef(false);

  const isImage = mode === 'image';
  const uploadUrl = useMemo(
    () => buildUploadUrl(token, isImage ? 1 : 2),
    [token, isImage]
  );

  // 每次打开/切换模式都换一条新的匿名上传通道
  useEffect(() => {
    if (!mode) return;
    finishedRef.current = false;
    setToken(generateFileToken());
    setStatus('waiting');
    setStatusText('请使用微信或手机相机扫一扫');
    setCopied(false);
  }, [mode]);

  // 用真实二维码编码手机上传链接
  useEffect(() => {
    if (!mode) return;
    let cancelled = false;
    QRCode.toDataURL(uploadUrl, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#18181b', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setStatusText('二维码生成失败，请刷新后重试');
      });
    return () => {
      cancelled = true;
    };
  }, [uploadUrl, mode]);

  const handleRefresh = useCallback(() => {
    finishedRef.current = false;
    setToken(generateFileToken());
    setStatus('waiting');
    setStatusText('已生成新通道，请重新扫码');
    setCopied(false);
  }, []);

  // 一体机侧轮询上传结果；手机端 presign -> PUT -> complete 后这里会拿到 fileUrl
  useEffect(() => {
    if (!mode || status === 'done') return;
    let stopped = false;
    let inFlight = false;

    const tick = async () => {
      if (stopped || inFlight || finishedRef.current) return;
      inFlight = true;
      try {
        const result = await pollFile(token);
        if (stopped) return;
        if (result.pollStatus === 'SUCCESS' && result.fileUrl) {
          finishedRef.current = true;
          setStatus('done');
          setStatusText('已收到手机上传的内容，正在同步到岗位…');
          const caption = isImage ? '手机扫码上传现场图' : '手机扫码上传现场视频';
          if (isImage) onSyncImage(result.fileUrl, caption, token);
          else onSyncVideo(result.fileUrl, caption, token);
          window.setTimeout(() => onClose(), 400);
          return;
        }
        if (result.pollStatus === 'FAILED') {
          setStatus('error');
          setStatusText('上传失败，请刷新二维码后重试');
          return;
        }
        if (result.pollStatus === 'UPLOADING') {
          setStatus('uploading');
          setStatusText('手机端正在上传，请稍候…');
        } else {
          setStatus('waiting');
          setStatusText('请使用微信或手机相机扫一扫');
        }
      } catch {
        // 网络抖动时静默重试，不打断扫码流程
      } finally {
        inFlight = false;
      }
    };

    void tick();
    const timer = window.setInterval(tick, 2000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [token, mode, status, isImage, onSyncImage, onSyncVideo, onClose]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(uploadUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusText('复制失败，请直接扫描二维码');
    }
  };

  if (!mode) return null;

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
              <p className="text-xs @[720px]:text-sm text-stone-500 mt-0.5">
                上传后自动同步到当前岗位，无需手动回传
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
          <div className="relative p-4 rounded-2xl bg-white border border-stone-200 shadow-xs">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="手机上传二维码"
                className="w-44 h-44 @[720px]:w-56 @[720px]:h-56"
              />
            ) : (
              <div className="w-44 h-44 @[720px]:w-56 @[720px]:h-56 flex items-center justify-center text-sm text-stone-400">
                二维码生成中…
              </div>
            )}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-10 h-10 @[720px]:w-12 @[720px]:h-12 rounded-xl bg-white border border-stone-200 shadow-sm flex items-center justify-center text-[#1E40AF]">
                {status === 'done' ? (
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
              {statusText}
            </div>
            <p className="text-xs @[720px]:text-sm text-stone-500 max-w-sm leading-relaxed">
              手机扫码后可直接拍照或从相册选择{isImage ? '车间、宿舍现场照片' : '工作现场短视频'}，上传完成后本页会自动同步。
            </p>
          </div>

          <div className="w-full pt-1 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleRefresh}
              className="min-h-[44px] @[720px]:min-h-[52px] px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs @[720px]:text-base font-semibold text-zinc-800 flex items-center justify-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>刷新二维码</span>
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="min-h-[44px] @[720px]:min-h-[52px] px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs @[720px]:text-base font-semibold text-zinc-800 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Clipboard className="w-4 h-4" />
              <span>{copied ? '链接已复制' : '复制手机链接'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
