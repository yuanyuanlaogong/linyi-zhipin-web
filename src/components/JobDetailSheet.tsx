import React, { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Globe,
  MapPin,
  MessageSquare,
  Phone,
  Users,
  X,
} from 'lucide-react';
import { JobListing } from '../types/recruitment';
import { maskPhoneMiddle } from '../utils/phone';

interface JobDetailSheetProps {
  job: JobListing | null;
  onClose: () => void;
  onStartChat: (job: JobListing) => void;
}

export const JobDetailSheet: React.FC<JobDetailSheetProps> = ({
  job,
  onClose,
  onStartChat,
}) => {
  const [copied, setCopied] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  if (!job) return null;

  // 后台未勾选“隐藏手机号中间4位”时展示完整号码，由后台配置决定
  const phoneProtected = job.hidePhonePartial;
  const displayPhone = phoneProtected
    ? maskPhoneMiddle(job.contactPhone)
    : job.contactPhone;

  const handleCopyPhone = async () => {
    // 手机号已加密（打码）时不允许复制，避免复制到无效号码
    if (phoneProtected) return;
    try {
      await navigator.clipboard.writeText(displayPhone);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-5 @[720px]:p-10"
      role="dialog"
      aria-modal="true"
      aria-label="岗位详情"
    >
      <div className="w-full max-w-[92%] @[720px]:max-w-[820px] bg-white rounded-2xl @[720px]:rounded-3xl max-h-[76%] flex flex-col shadow-2xl border border-stone-200/80 overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3 @[720px]:px-8 @[720px]:py-5 border-b border-stone-100 flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="text-xs @[720px]:text-sm text-stone-500 mb-1">
              {job.companyName} · {job.postedAt}
            </div>
            <h2 className="text-base @[720px]:text-2xl font-bold text-zinc-900 leading-snug">
              {job.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭岗位详情"
            className="min-h-[44px] min-w-[44px] rounded-full hover:bg-stone-100 flex items-center justify-center text-stone-500 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 @[720px]:px-8 @[720px]:py-6 space-y-5 @[720px]:space-y-6">
          {/* Salary & Settlement highlight row */}
          <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-stone-100">
            <div>
              <div className="text-xs @[720px]:text-sm text-stone-500">
                薪酬标准
              </div>
              <div className="text-xl @[720px]:text-3xl font-bold text-[#C2410C] tabular-nums mt-0.5">
                {job.salary}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs @[720px]:text-sm text-stone-500">
                结薪方式
              </div>
              <div className="text-base @[720px]:text-xl font-bold text-zinc-900 mt-0.5">
                {job.settlementMethod}
              </div>
            </div>
          </div>

          {/* Media section for image/video */}
          {job.publishType === 'image' && job.mediaImage && !imageFailed && (
            <div className="space-y-1.5">
              <div className="rounded-2xl overflow-hidden bg-stone-100 aspect-[16/9]">
                <img
                  src={job.mediaImage}
                  alt={job.mediaCaption || job.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover"
                />
              </div>
              {job.mediaCaption && (
                <div className="text-xs @[720px]:text-sm text-stone-500">
                  现场图片：{job.mediaCaption}
                </div>
              )}
            </div>
          )}

          {job.publishType === 'video' && job.mediaVideoUrl && (
            <div className="space-y-1.5">
              <video
                src={job.mediaVideoUrl}
                controls
                className="w-full rounded-2xl bg-black max-h-64"
              />
              {job.mediaCaption && (
                <div className="text-xs @[720px]:text-sm text-stone-500">
                  现场视频：{job.mediaCaption}
                </div>
              )}
            </div>
          )}

          {/* Location & Working Hours */}
          <div className="space-y-3 pb-4 border-b border-stone-100 text-xs @[720px]:text-base">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 @[720px]:w-5 @[720px]:h-5 text-[#1E40AF] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-zinc-900">工作地点</div>
                <div className="text-stone-600 mt-0.5">{job.location}</div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 @[720px]:w-5 @[720px]:h-5 text-[#1E40AF] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-zinc-900">工作时间</div>
                <div className="text-stone-600 mt-0.5">{job.workingHours}</div>
              </div>
            </div>

            {job.category === 'overseas' && (
              <div className="flex items-start gap-2.5">
                <Globe className="w-4 h-4 @[720px]:w-5 @[720px]:h-5 text-[#1E40AF] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-zinc-900">出境与合同周期</div>
                  <div className="text-stone-600 mt-0.5">
                    国家：{job.country || job.district} · 合同期：{job.contractTerm || '2年'} · 办理：{job.processingCycle || '按规程办理'}
                  </div>
                </div>
              </div>
            )}

            {job.category === 'temporary' && (
              <div className="flex items-start gap-2.5">
                <Users className="w-4 h-4 @[720px]:w-5 @[720px]:h-5 text-[#C2410C] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-zinc-900">临时用工人数与上岗日期</div>
                  <div className="text-stone-600 mt-0.5 tabular-nums">
                    需求 {job.headcount || 10} 人 · {job.workDate || '当日上岗'}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 工作内容 */}
          <div className="space-y-1.5">
            <h3 className="text-sm @[720px]:text-lg font-bold text-zinc-900">
              工作内容
            </h3>
            <p className="text-xs @[720px]:text-base text-stone-700 leading-relaxed">
              {job.jobContent}
            </p>
          </div>

          {/* 任职要求 */}
          <div className="space-y-1.5">
            <h3 className="text-sm @[720px]:text-lg font-bold text-zinc-900">
              任职要求
            </h3>
            <p className="text-xs @[720px]:text-base text-stone-700 leading-relaxed">
              {job.requirements}
            </p>
          </div>

          {/* 其他说明 & 福利 */}
          <div className="space-y-1.5">
            <h3 className="text-sm @[720px]:text-lg font-bold text-zinc-900">
              其他说明
            </h3>
            {job.benefits.length > 0 && (
              <div className="text-xs @[720px]:text-base font-medium text-[#1E40AF]">
                保障福利：{job.benefits.join(' · ')}
              </div>
            )}
            <p className="text-xs @[720px]:text-base text-stone-700 leading-relaxed">
              {job.otherNotes}
            </p>
          </div>

          {/* 联系方式 */}
          <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 @[720px]:p-5 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs @[720px]:text-sm text-stone-500">
                招工联系方式 · {job.contactName}
              </div>
              <div className="text-base @[720px]:text-xl font-bold text-zinc-900 tabular-nums mt-0.5">
                {displayPhone}
              </div>
              {job.contactWechat && (
                <div className="text-xs @[720px]:text-sm text-stone-600 mt-0.5">
                  微信号：{job.contactWechat}
                </div>
              )}
            </div>
            {!phoneProtected && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white border border-stone-200 text-xs @[720px]:text-sm font-semibold text-zinc-800 hover:bg-stone-100 flex items-center gap-1.5"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span className="text-emerald-700">已复制</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>复制号码</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Sticky bottom CTA bar */}
        <div
          className={`p-4 @[720px]:p-6 border-t border-stone-100 grid gap-3 shrink-0 bg-white ${
            phoneProtected ? 'grid-cols-1' : 'grid-cols-2'
          }`}
        >
          {/* 手机号已加密（打码）时隐藏拨打电话，避免拨打无效号码 */}
          {!phoneProtected && (
            <a
              href={`tel:${job.contactPhone}`}
              className="h-12 @[720px]:h-14 rounded-xl bg-stone-100 hover:bg-stone-200 text-zinc-900 font-semibold text-sm @[720px]:text-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Phone className="w-4 h-4 @[720px]:w-5 @[720px]:h-5" />
              <span>拨打电话</span>
            </a>
          )}

          {job.onlineChatEnabled ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartChat(job);
              }}
              className="h-12 @[720px]:h-14 rounded-xl bg-[#1E40AF] hover:bg-[#1E3A8A] text-white font-semibold text-sm @[720px]:text-lg flex items-center justify-center gap-2 transition-colors"
            >
              <MessageSquare className="w-4 h-4 @[720px]:w-5 @[720px]:h-5" />
              <span>在线沟通</span>
            </button>
          ) : !phoneProtected ? (
            <button
              type="button"
              onClick={handleCopyPhone}
              className="h-12 @[720px]:h-14 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-semibold text-sm @[720px]:text-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Copy className="w-4 h-4 @[720px]:w-5 @[720px]:h-5" />
              <span>{copied ? '号码已复制' : '复制联系电话'}</span>
            </button>
          ) : (
            <div className="h-12 @[720px]:h-14 rounded-xl bg-stone-100 text-stone-500 text-sm flex items-center justify-center">
              手机号已加密，暂不支持复制或拨打
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
