import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  MapPin,
  Megaphone,
  MonitorPlay,
  PlusCircle,
  Search,
  Users,
} from 'lucide-react';
import {
  AnnouncementItem,
  BannerItem,
  FindTab,
  HireTab,
  JobListing,
} from '../types/recruitment';

interface HomePageProps {
  banners: BannerItem[];
  announcements: AnnouncementItem[];
  jobs: JobListing[];
  bigScreenCount: number;
  onNavigateHire: (initialTab?: HireTab) => void;
  onNavigateFind: (initialTab?: FindTab) => void;
  onSelectNotice: (notice: AnnouncementItem) => void;
  onOpenBigScreen: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  banners,
  announcements,
  jobs,
  bigScreenCount,
  onNavigateHire,
  onNavigateFind,
  onSelectNotice,
  onOpenBigScreen,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [noticePage, setNoticePage] = useState(0);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  // 公告数据刷新后回到第一页
  useEffect(() => {
    setNoticePage(0);
  }, [announcements]);
  const autoTimerRef = useRef<number | null>(null);
  const dragRef = useRef<{ startX: number; dragging: boolean }>({
    startX: 0,
    dragging: false,
  });

  const total = banners.length;
  const safeIndex = total === 0 ? 0 : activeSlide % total;
  const currentBanner = banners[safeIndex];

  // 公告栏每屏固定 3 条，用翻页代替卡片内滚动条
  const NOTICE_PAGE_SIZE = 3;
  const noticeTotalPages = Math.max(
    1,
    Math.ceil(announcements.length / NOTICE_PAGE_SIZE)
  );
  const safeNoticePage = Math.min(noticePage, noticeTotalPages - 1);
  const visibleNotices = announcements.slice(
    safeNoticePage * NOTICE_PAGE_SIZE,
    (safeNoticePage + 1) * NOTICE_PAGE_SIZE
  );

  const stopAuto = useCallback(() => {
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  }, []);

  // 无操作时 15s 自动轮播；任何切换都会重新计时
  const startAuto = useCallback(() => {
    stopAuto();
    if (total <= 1) return;
    autoTimerRef.current = window.setTimeout(() => {
      setActiveSlide((prev) => (prev + 1) % total);
    }, 15000);
  }, [stopAuto, total]);

  useEffect(() => {
    startAuto();
    return stopAuto;
  }, [safeIndex, total, startAuto, stopAuto]);

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    setActiveSlide((prev) => (prev - 1 + total) % total);
  }, [total]);

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setActiveSlide((prev) => (prev + 1) % total);
  }, [total]);

  // 触摸 / 鼠标拖拽切换 Banner
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    // 交互控件（跳转按钮、指示点）不触发拖拽
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = { startX: e.clientX, dragging: true };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    stopAuto();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const { startX, dragging } = dragRef.current;
    if (!dragging) return;
    dragRef.current.dragging = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const delta = e.clientX - startX;
    if (Math.abs(delta) > 40) {
      if (delta < 0) goNext();
      else goPrev();
    } else {
      startAuto();
    }
  };

  const handlePointerCancel = () => {
    dragRef.current.dragging = false;
    startAuto();
  };

  const localCount = jobs.filter((j) => j.category === 'local').length;
  const tempCount = jobs.filter((j) => j.category === 'temporary').length;
  const outCount = jobs.filter((j) => j.category === 'out_of_town').length;
  const overseasCount = jobs.filter((j) => j.category === 'overseas').length;

  return (
    <div className="min-h-full px-4 @[720px]:px-8 py-4 @[720px]:py-7 flex flex-col justify-between gap-5 @[720px]:gap-7">
      {/* 1. 首页 -> Banner（广告位）：手势 / 拖拽切换 + 15s 自动轮播，数据全部来自后台 */}
      <section aria-label="广告位横幅" className="shrink-0">
        {total === 0 ? (
          // 后台暂无广告：展示中性空态，不使用任何本地写死的 Banner
          <div className="relative rounded-2xl @[720px]:rounded-3xl overflow-hidden bg-gradient-to-br from-slate-800 via-slate-700 to-blue-900 aspect-[16/10] @[720px]:aspect-[16/9] border border-stone-200/80 shadow-sm flex flex-col items-center justify-center gap-2">
            <Megaphone className="w-9 h-9 @[720px]:w-11 @[720px]:h-11 text-white/45" />
            <span className="text-sm @[720px]:text-base text-white/80 font-medium">
              暂无广告位
            </span>
          </div>
        ) : (
          <>
            <div
              className="relative rounded-2xl @[720px]:rounded-3xl overflow-hidden bg-stone-900 aspect-[16/10] @[720px]:aspect-[16/9] border border-stone-200/80 shadow-sm select-none cursor-grab active:cursor-grabbing touch-pan-y"
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
            >
              {!imageErrors[currentBanner.id] ? (
                <img
                  src={currentBanner.imageUrl}
                  alt={currentBanner.title}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onError={() =>
                    setImageErrors((prev) => ({ ...prev, [currentBanner.id]: true }))
                  }
                  className="w-full h-full object-cover transition-opacity duration-300 pointer-events-none"
                />
              ) : (
                <div
                  className={`w-full h-full bg-gradient-to-br ${currentBanner.fallbackGradient} flex items-center justify-center`}
                >
                  <Briefcase className="w-12 h-12 text-white/30" />
                </div>
              )}

              {/* Measured contrast scrim */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10 pointer-events-none" />

              <div className="absolute inset-x-0 bottom-0 p-4 @[720px]:p-7 flex items-end justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] @[720px]:text-sm text-white/80 font-medium mb-1">
                    广告专场 · 临沂直聘服务
                  </div>
                  <h2 className="text-base @[720px]:text-2xl font-bold text-white leading-snug text-balance line-clamp-2">
                    {currentBanner.title}
                  </h2>
                  <p className="text-xs @[720px]:text-base text-white/85 mt-1 line-clamp-1">
                    {currentBanner.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateFind(currentBanner.targetCategory)}
                  className="shrink-0 min-h-[44px] px-4 @[720px]:px-6 py-2 @[720px]:py-3 rounded-xl bg-white text-zinc-900 font-semibold text-xs @[720px]:text-base hover:bg-stone-100 active:scale-[0.98] transition-all whitespace-nowrap flex items-center gap-1.5"
                >
                  <span>{currentBanner.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 @[720px]:w-4 @[720px]:h-4" />
                </button>
              </div>
            </div>

            {/* Clean pagination bar below banner：可点击切换，也是切换后的视觉指示 */}
            <div className="flex items-center justify-between mt-2.5 px-1">
              <div className="flex items-center gap-2">
                {banners.map((b, idx) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-label={`切换到广告 ${idx + 1}`}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === safeIndex
                        ? 'w-6 bg-[#1E40AF]'
                        : 'w-2 bg-stone-300 hover:bg-stone-400'
                    }`}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </section>

      {/* 2. 首页 -> 功能区（我要招工 / 我找工作） */}
      <section aria-label="核心功能区" className="shrink-0 space-y-3 @[720px]:space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base @[720px]:text-xl font-bold text-zinc-900">
            功能区
          </h2>
          <span className="text-xs @[720px]:text-sm text-stone-500">
            默认服务区域：临沂市
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3.5 @[720px]:gap-5">
          {/* 我要招工 */}
          <button
            type="button"
            onClick={() => onNavigateHire('quick_local')}
            className="group text-left rounded-2xl @[720px]:rounded-3xl bg-[#1E40AF] text-white p-4 @[720px]:p-7 hover:bg-[#1E3A8A] active:scale-[0.99] transition-all shadow-sm flex flex-col justify-between min-h-[168px] @[720px]:min-h-[240px]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="w-11 h-11 @[720px]:w-14 @[720px]:h-14 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <PlusCircle className="w-6 h-6 @[720px]:w-8 @[720px]:h-8 text-white" />
              </div>
              <ArrowRight className="w-5 h-5 text-white/75 group-hover:translate-x-0.5 transition-transform" />
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="text-lg @[720px]:text-2xl font-bold tracking-tight">
                我要招工
              </div>
              <p className="text-xs @[720px]:text-base text-blue-100 leading-relaxed">
                快捷发布招聘 · 国外劳务 · 临时工
              </p>
              <div className="pt-1 text-[11px] @[720px]:text-sm text-white/85 font-medium">
                支持文案 / 图片 / 视频直发
              </div>
            </div>
          </button>

          {/* 我找工作 */}
          <button
            type="button"
            onClick={() => onNavigateFind('local')}
            className="group text-left rounded-2xl @[720px]:rounded-3xl bg-white border border-stone-200 text-zinc-900 p-4 @[720px]:p-7 hover:border-stone-300 hover:bg-stone-50/70 active:scale-[0.99] transition-all shadow-sm flex flex-col justify-between min-h-[168px] @[720px]:min-h-[240px]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="w-11 h-11 @[720px]:w-14 @[720px]:h-14 rounded-xl bg-[#C2410C]/10 flex items-center justify-center shrink-0">
                <Search className="w-6 h-6 @[720px]:w-8 @[720px]:h-8 text-[#C2410C]" />
              </div>
              <ArrowRight className="w-5 h-5 text-stone-400 group-hover:translate-x-0.5 transition-transform" />
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="text-lg @[720px]:text-2xl font-bold tracking-tight">
                我找工作
              </div>
              <p className="text-xs @[720px]:text-base text-stone-600 leading-relaxed">
                本地招聘 · 外地招聘 · 国外劳务 · 临时工
              </p>
              <div className="pt-1 text-[11px] @[720px]:text-sm text-[#C2410C] font-semibold tabular-nums">
                当前在招 {jobs.length} 个岗位
              </div>
            </div>
          </button>
        </div>

        {/* 4个求职分类直达入口 */}
        <div className="grid grid-cols-4 gap-2 @[720px]:gap-3.5">
          <button
            type="button"
            onClick={() => onNavigateFind('local')}
            className="min-h-[68px] @[720px]:min-h-[92px] rounded-xl @[720px]:rounded-2xl bg-white border border-stone-200/90 px-2 py-2.5 flex flex-col items-center justify-center gap-1 hover:border-[#1E40AF]/40 transition-colors"
          >
            <MapPin className="w-4 h-4 @[720px]:w-5 @[720px]:h-5 text-[#1E40AF]" />
            <span className="text-xs @[720px]:text-sm font-semibold text-zinc-800 whitespace-nowrap">
              本地招聘
            </span>
            <span className="text-[11px] @[720px]:text-xs text-stone-500 tabular-nums">
              {localCount}条
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateFind('temporary')}
            className="min-h-[68px] @[720px]:min-h-[92px] rounded-xl @[720px]:rounded-2xl bg-white border border-stone-200/90 px-2 py-2.5 flex flex-col items-center justify-center gap-1 hover:border-[#C2410C]/40 transition-colors"
          >
            <Clock className="w-4 h-4 @[720px]:w-5 @[720px]:h-5 text-[#C2410C]" />
            <span className="text-xs @[720px]:text-sm font-semibold text-zinc-800 whitespace-nowrap">
              临时工
            </span>
            <span className="text-[11px] @[720px]:text-xs text-stone-500 tabular-nums">
              {tempCount}条
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateFind('out_of_town')}
            className="min-h-[68px] @[720px]:min-h-[92px] rounded-xl @[720px]:rounded-2xl bg-white border border-stone-200/90 px-2 py-2.5 flex flex-col items-center justify-center gap-1 hover:border-[#1E40AF]/40 transition-colors"
          >
            <Users className="w-4 h-4 @[720px]:w-5 @[720px]:h-5 text-zinc-700" />
            <span className="text-xs @[720px]:text-sm font-semibold text-zinc-800 whitespace-nowrap">
              外地招聘
            </span>
            <span className="text-[11px] @[720px]:text-xs text-stone-500 tabular-nums">
              {outCount}条
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateFind('overseas')}
            className="min-h-[68px] @[720px]:min-h-[92px] rounded-xl @[720px]:rounded-2xl bg-white border border-stone-200/90 px-2 py-2.5 flex flex-col items-center justify-center gap-1 hover:border-[#1E40AF]/40 transition-colors"
          >
            <Globe className="w-4 h-4 @[720px]:w-5 @[720px]:h-5 text-zinc-700" />
            <span className="text-xs @[720px]:text-sm font-semibold text-zinc-800 whitespace-nowrap">
              国外劳务
            </span>
            <span className="text-[11px] @[720px]:text-xs text-stone-500 tabular-nums">
              {overseasCount}条
            </span>
          </button>
        </div>
      </section>

      {/* 3. 首页 -> 公告栏（固定紧凑高度，不随屏幕自动延展） */}
      <section aria-label="公告栏" className="shrink-0 flex flex-col">
        <div className="flex items-center justify-between mb-3 @[720px]:mb-4">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 @[720px]:w-5 @[720px]:h-5 text-[#C2410C]" />
            <h2 className="text-base @[720px]:text-xl font-bold text-zinc-900">
              公告栏
            </h2>
          </div>
          {announcements.length > 0 && (
            <span className="text-xs @[720px]:text-sm text-stone-500 tabular-nums">
              {safeNoticePage + 1} / {noticeTotalPages} 页
            </span>
          )}
        </div>

        <div className="rounded-2xl @[720px]:rounded-3xl bg-white border border-stone-200 divide-y divide-stone-100 overflow-hidden">
          {visibleNotices.length === 0 ? (
            <div className="min-h-[112px] flex flex-col items-center justify-center gap-1.5 text-stone-400">
              <Megaphone className="w-6 h-6" />
              <span className="text-xs @[720px]:text-sm">暂无公告</span>
            </div>
          ) : (
            visibleNotices.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNotice(item)}
                className="w-full text-left px-4 py-3 @[720px]:px-6 @[720px]:py-4 hover:bg-stone-50 transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 text-xs @[720px]:text-sm text-stone-500">
                    <span className="font-semibold text-[#C2410C]">
                      {item.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{item.publishedAt}</span>
                  </div>
                  <div className="text-sm @[720px]:text-lg font-semibold text-zinc-900 line-clamp-1">
                    {item.title}
                  </div>
                  <p className="text-xs @[720px]:text-base text-stone-600 line-clamp-1 leading-relaxed">
                    {item.summary}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 @[720px]:w-5 @[720px]:h-5 text-stone-400 shrink-0" />
              </button>
            ))
          )}

          {noticeTotalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-2 @[720px]:px-6 @[720px]:py-2.5 bg-stone-50/70 text-xs @[720px]:text-sm">
              <span className="text-stone-500 tabular-nums">
                共 {announcements.length} 条公告
              </span>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  disabled={safeNoticePage === 0}
                  onClick={() => setNoticePage((p) => Math.max(0, p - 1))}
                  className="inline-flex items-center gap-0.5 text-stone-600 hover:text-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  上一页
                </button>
                <button
                  type="button"
                  disabled={safeNoticePage >= noticeTotalPages - 1}
                  onClick={() =>
                    setNoticePage((p) => Math.min(noticeTotalPages - 1, p + 1))
                  }
                  className="inline-flex items-center gap-0.5 text-stone-600 hover:text-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  下一页
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. 首页底部 -> 大屏展示功能栏 */}
      <section aria-label="大屏展示功能栏" className="shrink-0">
        <button
          type="button"
          onClick={onOpenBigScreen}
          className="group w-full rounded-2xl @[720px]:rounded-3xl bg-zinc-900 hover:bg-zinc-800 text-white px-4 py-3.5 @[720px]:px-7 @[720px]:py-5 flex items-center justify-between gap-4 shadow-sm active:scale-[0.99] transition-all"
        >
          <div className="flex items-center gap-3.5 @[720px]:gap-5 min-w-0 text-left">
            <div className="w-11 h-11 @[720px]:w-14 @[720px]:h-14 rounded-xl bg-white/12 flex items-center justify-center shrink-0">
              <MonitorPlay className="w-6 h-6 @[720px]:w-7 @[720px]:h-7 text-amber-400" />
            </div>
            <div className="min-w-0">
              <div className="text-sm @[720px]:text-xl font-bold text-white">
                大屏展示
              </div>
              <p className="text-xs @[720px]:text-sm text-stone-300 mt-0.5 truncate tabular-nums">
                展示后台上传的宣传图片与标题文案 · 当前 {bigScreenCount} 组内容
              </p>
            </div>
          </div>
          <div className="shrink-0 px-3.5 py-2 @[720px]:px-5 @[720px]:py-2.5 rounded-xl bg-white text-zinc-900 text-xs @[720px]:text-base font-bold flex items-center gap-1 whitespace-nowrap">
            <span>进入大屏</span>
            <ArrowRight className="w-3.5 h-3.5 @[720px]:w-4 @[720px]:h-4 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>
      </section>
    </div>
  );
};
