import React, { useEffect, useMemo, useState } from 'react';
import {
  Image as ImageIcon,
  LogOut,
  MessageSquare,
  RotateCcw,
  Search,
  Smartphone,
  Video,
  X,
} from 'lucide-react';
import { LINYI_DISTRICTS } from '../data/seedData';
import { fetchRegionTree } from '../api/file';
import { linyiDistrictsFromTree } from '../api/mappings';
import {
  FindTab,
  JobListing,
  PublishType,
  SettlementMethod,
} from '../types/recruitment';
import { maskPhoneMiddle } from '../utils/phone';

interface FindJobPageProps {
  activeTab: FindTab;
  onChangeTab: (tab: FindTab) => void;
  jobs: JobListing[];
  jobsLoading?: boolean;
  onSelectJob: (job: JobListing) => void;
  onStartChat: (job: JobListing) => void;
  loggedInPhone: string | null;
  onOpenLogin: () => void;
  onLogout: () => void;
}

const TAB_ITEMS: { id: FindTab; label: string }[] = [
  { id: 'local', label: '本地招聘信息' },
  { id: 'out_of_town', label: '外地招聘信息' },
  { id: 'overseas', label: '国外劳务信息' },
  { id: 'temporary', label: '临时工' },
];

export const FindJobPage: React.FC<FindJobPageProps> = ({
  activeTab,
  onChangeTab,
  jobs,
  jobsLoading,
  onSelectJob,
  onStartChat,
  loggedInPhone,
  onOpenLogin,
  onLogout,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [districtFilter, setDistrictFilter] = useState('全部区域');
  const [settlementFilter, setSettlementFilter] = useState<
    '全部' | SettlementMethod
  >('全部');
  const [typeFilter, setTypeFilter] = useState<'all' | PublishType>('all');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  /** 临沂区县筛选项：以 /app/region/tree 接口返回为准，未加载时用内置 12 个兜底 */
  const [linyiDistrictNames, setLinyiDistrictNames] =
    useState<string[]>(LINYI_DISTRICTS);
  useEffect(() => {
    fetchRegionTree()
      .then((tree) => {
        const names = linyiDistrictsFromTree(tree).map((d) => d.name);
        if (names.length > 0) setLinyiDistrictNames(names);
      })
      .catch(() => {
        // 接口失败时保留内置兜底
      });
  }, []);

  const showLinyiDistricts =
    activeTab === 'local' || activeTab === 'temporary';

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (job.category !== activeTab) return false;

      if (
        showLinyiDistricts &&
        districtFilter !== '全部区域' &&
        job.district !== districtFilter
      ) {
        return false;
      }

      if (
        settlementFilter !== '全部' &&
        job.settlementMethod !== settlementFilter
      ) {
        return false;
      }

      if (typeFilter !== 'all' && job.publishType !== typeFilter) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const haystack =
          `${job.title} ${job.companyName} ${job.jobContent} ${job.location} ${job.district} ${job.salary}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [
    jobs,
    activeTab,
    showLinyiDistricts,
    districtFilter,
    settlementFilter,
    typeFilter,
    searchQuery,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setDistrictFilter('全部区域');
    setSettlementFilter('全部');
    setTypeFilter('all');
  };

  const maskedUserPhone = loggedInPhone
    ? maskPhoneMiddle(loggedInPhone)
    : null;

  return (
    <div className="px-4 @[720px]:px-8 pt-3 @[720px]:pt-6 pb-8 @[720px]:pb-12 space-y-4 @[720px]:space-y-6">
      {/* 登录状态与退出账号操作栏 */}
      <div className="rounded-xl bg-white border border-stone-200 px-3.5 py-2.5 @[720px]:px-5 @[720px]:py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0 text-xs @[720px]:text-base">
          <Smartphone className="w-4 h-4 @[720px]:w-5 @[720px]:h-5 text-[#1E40AF] shrink-0" />
          {maskedUserPhone ? (
            <span className="text-zinc-800 font-medium truncate tabular-nums">
              已登录：{maskedUserPhone}
            </span>
          ) : (
            <span className="text-stone-500 truncate">
              在线沟通前需先验证登录手机号
            </span>
          )}
        </div>

        {maskedUserPhone ? (
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[36px] @[720px]:min-h-[42px] px-3 @[720px]:px-4 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs @[720px]:text-sm font-semibold text-zinc-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>退出账号</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenLogin}
            className="min-h-[36px] @[720px]:min-h-[42px] px-3 @[720px]:px-4 rounded-lg bg-[#1E40AF] hover:bg-[#1E3A8A] text-white text-xs @[720px]:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            手机号登录
          </button>
        )}
      </div>

      {/* 搜索框 */}
      <div className="relative">
        <Search className="w-4 h-4 @[720px]:w-5 @[720px]:h-5 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="搜索工种、厂名、临沂区县或薪资关键词..."
          className="w-full h-12 @[720px]:h-14 pl-10 @[720px]:pl-12 pr-10 rounded-xl @[720px]:rounded-2xl bg-white border border-stone-200 text-sm @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="清空搜索"
            className="min-h-[40px] min-w-[40px] absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center text-stone-400 hover:text-zinc-700"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* 4个核心找工作分类 Tab */}
      <div className="bg-[#EFECE4] p-1 rounded-xl @[720px]:rounded-2xl grid grid-cols-4 gap-1">
        {TAB_ITEMS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                onChangeTab(tab.id);
                setDistrictFilter('全部区域');
              }}
              className={`min-h-[44px] @[720px]:min-h-[54px] px-1.5 py-2 rounded-lg @[720px]:rounded-xl text-[11px] @[720px]:text-base font-semibold transition-all whitespace-nowrap truncate ${
                active
                  ? 'bg-white text-[#1E40AF] shadow-sm'
                  : 'text-stone-600 hover:text-zinc-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 筛选控件条 */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {showLinyiDistricts && (
          <select
            aria-label="按临沂区县筛选"
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="h-10 @[720px]:h-12 px-3 rounded-xl bg-white border border-stone-200 text-xs @[720px]:text-sm font-medium text-zinc-800 shrink-0 focus:outline-none focus:border-[#1E40AF]"
          >
            <option value="全部区域">临沂全部区域</option>
            {linyiDistrictNames.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="按结薪方式筛选"
          value={settlementFilter}
          onChange={(e) =>
            setSettlementFilter(e.target.value as '全部' | SettlementMethod)
          }
          className="h-10 @[720px]:h-12 px-3 rounded-xl bg-white border border-stone-200 text-xs @[720px]:text-sm font-medium text-zinc-800 shrink-0 focus:outline-none focus:border-[#1E40AF]"
        >
          <option value="全部">结薪方式不限</option>
          <option value="日结">日结</option>
          <option value="周结">周结</option>
          <option value="月结">月结</option>
          <option value="完工结">完工结</option>
        </select>

        <select
          aria-label="按发布类型筛选"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | PublishType)}
          className="h-10 @[720px]:h-12 px-3 rounded-xl bg-white border border-stone-200 text-xs @[720px]:text-sm font-medium text-zinc-800 shrink-0 focus:outline-none focus:border-[#1E40AF]"
        >
          <option value="all">全部发布类型</option>
          <option value="text">文案招聘</option>
          <option value="image">图片招聘</option>
          <option value="video">视频招聘</option>
        </select>

        <span className="ml-auto text-xs @[720px]:text-sm text-stone-500 whitespace-nowrap shrink-0 tabular-nums pl-2">
          共 {filteredJobs.length} 条
        </span>
      </div>

      {/* 岗位列表 */}
      {jobsLoading && filteredJobs.length === 0 ? (
        <div className="rounded-2xl bg-white border border-stone-200 p-8 @[720px]:p-12 text-center space-y-3">
          <div className="text-sm @[720px]:text-lg font-semibold text-zinc-800">
            正在加载招工信息...
          </div>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="rounded-2xl bg-white border border-stone-200 p-8 @[720px]:p-12 text-center space-y-3">
          <div className="text-sm @[720px]:text-lg font-semibold text-zinc-800">
            当前筛选条件下暂无匹配招工信息
          </div>
          <p className="text-xs @[720px]:text-base text-stone-500">
            可尝试清空关键词或切换临沂其他区县查看最新岗位
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs @[720px]:text-base font-semibold text-zinc-800 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>重置筛选条件</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3.5 @[720px]:space-y-5">
          {filteredJobs.map((job) => (
            <article
              key={job.id}
              className="rounded-2xl bg-white border border-stone-200 overflow-hidden hover:border-stone-300 transition-colors"
            >
              <div
                onClick={() => onSelectJob(job)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectJob(job);
                  }
                }}
                className="p-4 @[720px]:p-6 cursor-pointer text-left space-y-2.5 @[720px]:space-y-3"
              >
                {/* Title + Salary */}
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm @[720px]:text-xl font-bold text-zinc-900 leading-snug line-clamp-2 flex-1">
                    {job.title}
                  </h3>
                  <div className="text-right shrink-0">
                    <div className="text-sm @[720px]:text-xl font-bold text-[#C2410C] tabular-nums whitespace-nowrap">
                      {job.salary}
                    </div>
                    <div className="text-[11px] @[720px]:text-sm text-stone-500 font-medium">
                      {job.settlementMethod}
                    </div>
                  </div>
                </div>

                {/* Unboxed metadata row with middot separators */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs @[720px]:text-sm text-stone-500">
                  <span>
                    {job.category === 'local' || job.category === 'temporary'
                      ? `临沂 · ${job.district}`
                      : job.category === 'overseas'
                      ? `${job.country || job.district || '—'}`
                      : job.district}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{job.companyName}</span>
                  {job.publishType !== 'text' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#1E40AF] font-medium">
                        {job.publishType === 'image' ? (
                          <ImageIcon className="w-3.5 h-3.5" />
                        ) : (
                          <Video className="w-3.5 h-3.5" />
                        )}
                        <span>{job.publishType === 'image' ? '实拍图片' : '现场视频'}</span>
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{job.postedAt}</span>
                </div>

                {/* Media preview for Image or Video jobs */}
                {job.publishType === 'image' && job.mediaImage && !failedImages[job.id] && (
                  <div className="rounded-xl overflow-hidden bg-stone-100 aspect-[16/9] max-h-44 @[720px]:max-h-64">
                    <img
                      src={job.mediaImage}
                      alt={job.mediaCaption || job.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [job.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {job.publishType === 'video' && job.mediaVideoUrl && (
                  <div
                    className="rounded-xl overflow-hidden bg-black"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <video
                      src={job.mediaVideoUrl}
                      controls
                      className="w-full max-h-48"
                    />
                  </div>
                )}

                <p className="text-xs @[720px]:text-base text-stone-600 line-clamp-2 leading-relaxed">
                  {job.jobContent}
                </p>

                {/* Extra contextual info for Overseas / Temporary */}
                {job.category === 'overseas' && job.contractTerm && (
                  <div className="text-xs @[720px]:text-sm text-[#1E40AF] font-medium">
                    合同期：{job.contractTerm} · 办理周期：{job.processingCycle}
                  </div>
                )}

                {job.category === 'temporary' && (
                  <div className="text-xs @[720px]:text-sm text-[#C2410C] font-medium tabular-nums">
                    急招 {job.headcount || 10} 人 · {job.workDate || '即刻上岗'} · {job.workingHours}
                  </div>
                )}

                {/* Unboxed benefits line */}
                {job.benefits.length > 0 && (
                  <div className="text-xs @[720px]:text-sm text-stone-500">
                    待遇：{job.benefits.join(' · ')}
                  </div>
                )}
              </div>

              {/* Card bottom action bar */}
              <div className="px-4 py-2.5 @[720px]:px-6 @[720px]:py-3.5 bg-stone-50/70 border-t border-stone-100 flex items-center justify-between gap-3">
                <span className="text-xs @[720px]:text-sm text-stone-600 truncate tabular-nums">
                  联系人：{job.contactName} ·{' '}
                  {job.hidePhonePartial
                    ? maskPhoneMiddle(job.contactPhone)
                    : job.contactPhone}
                </span>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectJob(job)}
                    className="min-h-[40px] @[720px]:min-h-[48px] px-3.5 @[720px]:px-5 rounded-xl bg-white border border-stone-200 text-xs @[720px]:text-base font-semibold text-zinc-800 hover:bg-stone-100 transition-colors whitespace-nowrap"
                  >
                    查看详情
                  </button>
                  {job.onlineChatEnabled && (
                    <button
                      type="button"
                      onClick={() => onStartChat(job)}
                      className="min-h-[40px] @[720px]:min-h-[48px] px-3.5 @[720px]:px-5 rounded-xl bg-[#1E40AF] text-white text-xs @[720px]:text-base font-semibold hover:bg-[#1E3A8A] transition-colors flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <MessageSquare className="w-3.5 h-3.5 @[720px]:w-4 @[720px]:h-4" />
                      <span>在线沟通</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
