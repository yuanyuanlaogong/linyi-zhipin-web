/**
 * 后端 VO -> 前端业务实体 的转换
 * 让现有组件尽量少改动，前端类型字段语义保持不变
 */
import {
  AppAdVo,
  AppBigScreenVo,
  AppJobDetailVo,
  AppJobListVo,
  AppNoticeDetailVo,
  AppNoticeListVo,
  AppSplashVo,
} from './types';
import {
  CODE_TO_NOTICE_CATEGORY,
  CODE_TO_PUBLISH_TYPE,
  CODE_TO_SETTLEMENT,
  CODE_TO_SALARY_UNIT,
  formatSalary,
  toFindTab,
  WELFARE_CODE_TO_LABEL,
} from './mappings';
import {
  AnnouncementItem,
  BannerItem,
  BigScreenSlide,
  FindTab,
  JobListing,
} from '../types/recruitment';

/**
 * 扩展福利码：后端没有独立的在线沟通/隐私开关字段，后台把这两个配置
 * 随 welfareCodes 一起持久化（90=关闭在线沟通，91=手机号中间4位打码）。
 */
export const WELFARE_FLAG_CHAT_OFF = 90;
export const WELFARE_FLAG_MASK_PHONE = 91;

function hasWelfareFlag(codes: unknown, flag: number): boolean {
  if (!Array.isArray(codes)) return false;
  return codes.some((c) => Number(c) === flag);
}

function isExplicitlyDisabled(value: unknown): boolean {
  return value === false || value === 0 || String(value) === '0' || String(value) === 'false';
}

function isExplicitlyEnabled(value: unknown): boolean {
  return value === true || value === 1 || String(value) === '1' || String(value) === 'true';
}

/** 后端 AppJobListVo -> 前端 JobListing */
export function jobListVoToJobListing(vo: AppJobListVo): JobListing {
  const publishType = CODE_TO_PUBLISH_TYPE[vo.publishType] ?? 'text';
  const category = toFindTab(vo.jobCategory, vo.regionType);
  const welfareCodes = vo.welfareCodes ?? [];
  return {
    id: String(vo.jobId),
    category,
    publishType,
    title: vo.jobTitle,
    companyName: vo.employerName,
    jobContent: '', // 列表接口不含正文，详情需单独拉取
    workingHours: '', // 列表接口不含
    location: vo.detailAddress,
    // 外地招聘展示完整「省 · 市 · 区」，本地/临时工仍只显示区县
    district:
      vo.regionType === 2
        ? [vo.provinceName, vo.cityName, vo.districtName]
            .filter((name, idx, arr) => name && arr.indexOf(name) === idx)
            .join(' · ')
        : vo.districtName || vo.cityName || vo.provinceName || '',
    salary: formatSalary(vo.salaryMin, vo.salaryMax, vo.salaryUnit),
    settlementMethod: CODE_TO_SETTLEMENT[vo.settlementMethod] ?? '面议',
    requirements: '',
    otherNotes: '',
    benefits: [],
    // 后台配置优先：未配置时保持默认开启；显式关闭或携带关闭标记时隐藏在线沟通
    onlineChatEnabled:
      !isExplicitlyDisabled(vo.onlineChat) &&
      !hasWelfareFlag(welfareCodes, WELFARE_FLAG_CHAT_OFF),
    hidePhonePartial:
      isExplicitlyEnabled(vo.maskPhone) ||
      hasWelfareFlag(welfareCodes, WELFARE_FLAG_MASK_PHONE),
    contactName: vo.contactPerson,
    contactPhone: vo.contactPhone,
    mediaImage: vo.publishType === 2 ? vo.mediaUrl : undefined,
    mediaVideoUrl: vo.publishType === 3 ? vo.mediaUrl : undefined,
    mediaCaption: vo.mediaCaption,
    postedAt: formatPostedAt(vo.publishedAt),
    country: vo.countryName,
    contractTerm: vo.contractTerm,
    processingCycle: vo.processingCycle,
    headcount: vo.recruitCount,
    workDate: vo.workDateText,
  };
}

/** 后端 AppJobDetailVo -> 前端 JobListing（含完整字段） */
export function jobDetailVoToJobListing(vo: AppJobDetailVo): JobListing {
  const base = jobListVoToJobListing(vo);
  return {
    ...base,
    jobContent: vo.workContent,
    workingHours: vo.workTime,
    requirements: vo.requirements,
    otherNotes: vo.otherNotes,
    contactWechat: vo.contactWechat,
    benefits: (vo.welfareCodes ?? []).map(
      (c) => WELFARE_CODE_TO_LABEL[c] ?? ''
    ).filter(Boolean),
    mediaImage: vo.publishType === 2 ? vo.mediaUrl : undefined,
    mediaVideoUrl: vo.publishType === 3 ? vo.mediaUrl : undefined,
  };
}

/** 后端 AppNoticeListVo -> 前端 AnnouncementItem */
export function noticeListVoToAnnouncement(
  vo: AppNoticeListVo
): AnnouncementItem {
  return {
    id: String(vo.noticeId),
    category:
      (CODE_TO_NOTICE_CATEGORY[vo.noticeType] as AnnouncementItem['category']) ??
      '系统通知',
    title: vo.noticeTitle,
    publishedAt: vo.noticeTime?.slice(0, 10) ?? '',
    summary: vo.summary,
    content: [],
    // 发布方名称不在 C 端公告栏展示
    department: '',
  };
}

/** 后端 AppNoticeDetailVo -> 前端 AnnouncementItem（含正文） */
export function noticeDetailVoToAnnouncement(
  vo: AppNoticeDetailVo
): AnnouncementItem {
  const base = noticeListVoToAnnouncement(vo);
  return {
    ...base,
    content: splitParagraphs(vo.noticeContent),
  };
}

/** 后端 AppAdVo -> 前端 BannerItem */
export function adVoToBanner(vo: AppAdVo): BannerItem {
  return {
    id: String(vo.adId),
    title: vo.title,
    subtitle: vo.subtitle,
    actionLabel: vo.actionLabel,
    // 后台未配置（或无法识别）跳转路由时，按钮不展示也不跳转
    targetCategory: parseBannerTarget(vo.linkRoute) ?? 'local',
    hasTarget: parseBannerTarget(vo.linkRoute) !== null,
    imageUrl: vo.imageUrl,
    fallbackGradient: 'from-slate-800 via-slate-700 to-blue-900',
  };
}

/**
 * 把后台广告跳转标识解析为前端求职分类。
 * 未配置或无法识别时返回 null，前端据此隐藏“查看详情”按钮且不跳转。
 */
function parseBannerTarget(linkRoute: string | undefined): FindTab | null {
  const route = (linkRoute ?? '').trim().toLowerCase();
  if (!route) return null;
  if (/temporar|零工|临时|day|daily/.test(route)) return 'temporary';
  if (/oversea|abroad|国外|出境|海外|global/.test(route)) return 'overseas';
  if (/out.?of.?town|外地|other.?city/.test(route)) return 'out_of_town';
  if (/local|本地|招聘|job|recruit/.test(route)) return 'local';
  return null;
}

/** 后端 AppSplashVo -> 前端启动页数据（预留） */
export interface SplashData {
  id: string;
  imageUrl: string;
  durationSec: number;
  allowSkip: boolean;
}
export function splashVoToData(vo: AppSplashVo): SplashData {
  return {
    id: String(vo.splashId),
    imageUrl: vo.imageUrl,
    durationSec: vo.durationSec,
    allowSkip: vo.allowSkip,
  };
}

/** 后端大屏数据（若有，这里暂用 Banner 近似；实际大屏可能用独立接口，留空实现） */
export function adsToBigScreenSlides(_ads: AppAdVo[]): BigScreenSlide[] {
  // 大屏展示目前沿用本地 INITIAL_BIG_SCREEN_SLIDES，这里保留扩展点
  return [];
}

/** 后端 AppBigScreenVo -> 前端大屏幻灯片 */
export function bigScreenVoToSlide(vo: AppBigScreenVo): BigScreenSlide {
  return {
    id: String(vo.screenId),
    title: vo.title || '',
    copy: vo.bottomDescription || '',
    imageUrl: vo.mediaUrl || '',
    mediaType: vo.mediaType ?? 1,
    durationSec: vo.durationSec,
  };
}

// ===== 工具函数 =====

function splitParagraphs(text: string | undefined | null): string[] {
  if (!text) return [];
  return text
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function formatPostedAt(publishedAt: string | undefined | null): string {
  if (!publishedAt) return '';
  // 后端可能是 ISO 时间，简单格式化
  const d = new Date(publishedAt);
  if (Number.isNaN(d.getTime())) return publishedAt;
  const now = Date.now();
  const diffMin = Math.floor((now - d.getTime()) / 60000);
  if (diffMin < 1) return '刚刚';
  if (diffMin < 60) return `${diffMin}分钟前`;
  if (diffMin < 60 * 24) return `${Math.floor(diffMin / 60)}小时前`;
  if (diffMin < 60 * 24 * 7) return `${Math.floor(diffMin / (60 * 24))}天前`;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export { CODE_TO_SALARY_UNIT };
