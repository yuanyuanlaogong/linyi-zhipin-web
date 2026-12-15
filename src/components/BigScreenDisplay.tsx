import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  LogOut,
  Pause,
  Play,
} from 'lucide-react';
import { BigScreenSlide } from '../types/recruitment';

interface BigScreenDisplayProps {
  open: boolean;
  slides: BigScreenSlide[];
  onExit: () => void;
}

/** 单张幻灯片自动停留时长（秒）：视频用 durationSec，图片用固定值 */
const IMAGE_DWELL_SEC = 6;

export const BigScreenDisplay: React.FC<BigScreenDisplayProps> = ({
  open,
  slides,
  onExit,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [videoFailed, setVideoFailed] = useState<Record<string, boolean>>({});
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!open) {
      setCurrentIndex(0);
    }
  }, [open]);

  useEffect(() => {
    if (currentIndex >= slides.length && slides.length > 0) {
      setCurrentIndex(0);
    }
  }, [currentIndex, slides.length]);

  // 当前幻灯片切换时长：视频优先取 durationSec，图片用固定值
  const currentSlide = slides[currentIndex] || null;
  const currentIsVideo = currentSlide?.mediaType === 2;
  const dwellMs =
    (currentIsVideo && currentSlide?.durationSec
      ? Math.max(2, Math.min(currentSlide.durationSec, 60))
      : IMAGE_DWELL_SEC) * 1000;

  useEffect(() => {
    if (!open || !autoPlay || slides.length <= 1) return;
    const timer = window.setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, dwellMs);
    return () => window.clearTimeout(timer);
  }, [open, autoPlay, currentIndex, slides.length, dwellMs]);

  // 视频切换时自动从头播放
  useEffect(() => {
    if (currentIsVideo && videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {
        // 自动播放被拦截时忽略，用户可手动点击播放
      });
    }
  }, [currentIndex, currentIsVideo]);

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-50 bg-zinc-950 text-white flex flex-col select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="大屏展示"
    >
      {/* Top Floating Bar: only top-right controls, nothing on top-left */}
      <div className="absolute inset-x-0 top-0 z-30 px-4 py-4 @[720px]:px-8 @[720px]:py-6 bg-gradient-to-b from-black/70 via-black/30 to-transparent flex items-center justify-end gap-2">
        {slides.length > 1 && (
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            className="min-h-[40px] @[720px]:min-h-[48px] px-3 @[720px]:px-4 rounded-xl bg-white/12 hover:bg-white/22 backdrop-blur-md border border-white/15 text-xs @[720px]:text-sm font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            {autoPlay ? (
              <>
                <Pause className="w-3.5 h-3.5 @[720px]:w-4 @[720px]:h-4" />
                <span>暂停轮播</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 @[720px]:w-4 @[720px]:h-4" />
                <span>继续轮播</span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onExit}
          className="min-h-[40px] @[720px]:min-h-[48px] px-3.5 @[720px]:px-5 rounded-xl bg-white text-zinc-900 hover:bg-stone-100 text-xs @[720px]:text-base font-bold flex items-center gap-1.5 shadow-lg transition-colors whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5 @[720px]:w-5 @[720px]:h-5" />
          <span>退出大屏</span>
        </button>
      </div>

      {/* Main Image Display Stage */}
      <div className="relative flex-1 flex items-center justify-center bg-zinc-950 overflow-hidden">
        {!currentSlide ? (
          <div className="text-center px-6 space-y-3">
            <ImageIcon className="w-14 h-14 text-white/30 mx-auto" />
            <div className="text-lg @[720px]:text-2xl font-bold text-white">
              暂无后台上传的展示图片
            </div>
            <p className="text-sm @[720px]:text-base text-white/60">
              请在后台上传大屏展示图片及标题文案
            </p>
          </div>
        ) : currentIsVideo ? (
          !videoFailed[currentSlide.id] ? (
            <video
              key={currentSlide.id}
              ref={videoRef}
              src={currentSlide.imageUrl}
              muted
              playsInline
              controls
              autoPlay
              loop
              onError={() =>
                setVideoFailed((prev) => ({ ...prev, [currentSlide.id]: true }))
              }
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-900 to-zinc-900">
              <ImageIcon className="w-16 h-16 text-white/25" />
            </div>
          )
        ) : !failedImages[currentSlide.id] ? (
          <img
            key={currentSlide.id}
            src={currentSlide.imageUrl}
            alt={currentSlide.title}
            referrerPolicy="no-referrer"
            onError={() =>
              setFailedImages((prev) => ({ ...prev, [currentSlide.id]: true }))
            }
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-900 to-zinc-900">
            <ImageIcon className="w-16 h-16 text-white/25" />
          </div>
        )}

        {/* Left / Right Slide Navigation */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              aria-label="上一张展示图片"
              onClick={() =>
                setCurrentIndex(
                  (prev) => (prev - 1 + slides.length) % slides.length
                )
              }
              className="absolute left-3 @[720px]:left-6 top-1/2 -translate-y-1/2 z-20 min-h-[44px] min-w-[44px] @[720px]:min-h-[56px] @[720px]:min-w-[56px] rounded-full bg-black/50 hover:bg-black/75 border border-white/15 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
            >
              <ChevronLeft className="w-5 h-5 @[720px]:w-6 @[720px]:h-6" />
            </button>
            <button
              type="button"
              aria-label="下一张展示图片"
              onClick={() =>
                setCurrentIndex((prev) => (prev + 1) % slides.length)
              }
              className="absolute right-3 @[720px]:right-6 top-1/2 -translate-y-1/2 z-20 min-h-[44px] min-w-[44px] @[720px]:min-h-[56px] @[720px]:min-w-[56px] rounded-full bg-black/50 hover:bg-black/75 border border-white/15 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
            >
              <ChevronRight className="w-5 h-5 @[720px]:w-6 @[720px]:h-6" />
            </button>
          </>
        )}
      </div>

      {/* Bottom Overlay Scrim: ONLY Title and Copy */}
      {currentSlide && (
        <div className="absolute inset-x-0 bottom-0 z-20 px-5 pt-14 pb-6 @[720px]:px-9 @[720px]:pb-9 bg-gradient-to-t from-black/90 via-black/65 to-transparent pointer-events-none">
          <div className="space-y-2 pointer-events-auto">
            <h2 className="text-lg @[720px]:text-3xl font-bold text-white leading-snug">
              {currentSlide.title}
            </h2>
            <p className="text-sm @[720px]:text-lg text-white/85 leading-relaxed">
              {currentSlide.copy}
            </p>

            {slides.length > 1 && (
              <div className="flex items-center gap-2 pt-2">
                {slides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === currentIndex
                        ? 'w-8 bg-white'
                        : 'w-2.5 bg-white/35 hover:bg-white/60'
                    }`}
                    aria-label={`切换到第 ${idx + 1} 张图片`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
