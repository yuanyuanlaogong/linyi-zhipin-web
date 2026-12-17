/**
 * 后端接口 DTO / VO 类型定义
 * 对应 swagger 文档 components.schemas 中的 C 端实体
 */

// ===== 通用 =====
export interface PageRequest {
  pageNum: number;
  pageSize: number;
}

// ===== 登录 =====
export interface AppLoginResult {
  userId: number;
  phone: string;
  nickname: string;
  token: string;
  expiresIn: number;
}

export interface SmsSendRequest {
  phone: string;
}

export interface SmsLoginRequest {
  phone: string;
  code: string;
  clientType: number; // 1网页，2一体机
}

// ===== Banner =====
export interface AppAdVo {
  adId: number;
  title: string;
  subtitle: string;
  actionLabel: string;
  linkRoute: string;
  imageUrl: string;
}

// ===== 启动页 =====
export interface AppSplashVo {
  splashId: number;
  imageUrl: string;
  durationSec: number;
  allowSkip: boolean;
}

// ===== 公告 =====
export interface AppNoticeListVo {
  noticeId: number;
  noticeType: number; // 1系统公告，2招聘政策，3重要通知
  noticeTitle: string;
  summary: string;
  publisherName: string;
  noticeTime: string;
  isPinned: boolean;
}

export interface AppNoticeDetailVo extends AppNoticeListVo {
  noticeContent: string;
}

export interface AppNoticePageRequest extends PageRequest {
  noticeType?: number;
}

// ===== 大屏展示 =====
export interface AppBigScreenVo {
  mediaUrl: string;
  mediaObjectKey: string;
  screenId: number;
  mediaType: number; // 1图片，2视频
  mediaFileId: number;
  title: string;
  bottomDescription: string;
  durationSec: number; // 轮播时长（秒）
  sortOrder: number; // 排序权重，越小越靠前
  status: number; // 0展示中，1隐藏
}

// ===== 招聘 =====
export interface AppJobListVo {
  jobId: number;
  jobTitle: string;
  jobCategory: number; // 1国内，2出国，3零工
  regionType: number; // 1本地，2外地
  publishType: number; // 1文字，2图片，3视频
  employerName: string;
  contactPerson: string;
  contactPhone: string;
  salaryMin: number;
  salaryMax: number;
  salaryUnit: number; // 0不适用，1月，2天，3小时，4班
  settlementMethod: number; // 1日结，2周结，3月结，4完工结，5面议
  recruitCount: number;
  workDateText: string;
  mediaUrl: string;
  mediaCaption: string;
  contractTerm: string;
  processingCycle: string;
  countryName: string;
  provinceName: string;
  cityName: string;
  districtName: string;
  detailAddress: string;
  provinceCode: number;
  cityCode: number;
  districtCode: number;
  publishedAt: string;
  /** 福利码数组；列表接口当前不返回，兼容后端后续补充 */
  welfareCodes?: number[];
  /** 是否开启在线沟通（后端实际字段；兼容早期文档的 onlineChat） */
  onlineChatEnabled?: boolean | number | string;
  /** 兼容早期文档命名 */
  onlineChat?: boolean | number | string;
  /** 是否隐藏手机号中间 4 位（后端若返回则以后端为准） */
  maskPhone?: boolean | number | string;
}

export interface AppJobDetailVo extends AppJobListVo {
  contactWechat: string;
  workContent: string;
  workTime: string;
  requirements: string;
  otherNotes: string;
  welfareCodes: number[]; // 1包吃，2包住，3社保，4白班，5空调车间，6交通补贴，7按时发薪，8带薪培训
}

export interface AppJobPageRequest extends PageRequest {
  keyword?: string;
  jobCategory?: number;
  regionType?: number;
  publishType?: number;
  settlementMethod?: number;
  provinceCode?: number;
  cityCode?: number;
  districtCode?: number;
  startTime?: string;
  endTime?: string;
}

export interface AppJobSubmitRequest {
  jobTitle: string;
  jobCategory: number;
  regionType?: number;
  publishType: number;
  employerName: string;
  contactPerson: string;
  contactPhone: string;
  contactWechat?: string;
  salaryMin: number;
  salaryMax: number;
  salaryUnit: number;
  settlementMethod: number;
  workContent: string;
  workTime: string;
  requirements: string;
  otherNotes?: string;
  welfareCodes: number[];
  recruitCount?: number;
  workDateText?: string;
  countryName?: string;
  contractTerm?: string;
  processingCycle?: string;
  provinceCode?: number;
  cityCode?: number;
  districtCode?: number;
  detailAddress?: string;
  mediaFileToken?: string;
  mediaCaption?: string;
  /** 是否开启在线沟通（后端实际字段名，要求整数 0/1） */
  onlineChatEnabled?: number;
  /** 兼容文档命名，整数 0/1 */
  onlineChat?: number;
  /** 是否隐藏手机号中间 4 位，整数 0/1 */
  maskPhone?: number;
}

export interface AppJobSubmitResult {
  jobId: number;
  status: string;
}

// ===== 聊天 =====
export interface AppChatSessionVo {
  sessionId: number;
  jobId: number;
  jobTitle: string;
  employerName: string;
  jobCategory: number;
  latestMessageId: number;
  latestMessageContent: string;
  latestSenderType: number; // 1应用用户，2管理员
  latestMessageAt: string;
  createdAt: string;
  /** 后端返回的未读消息数 */
  unreadCount?: number;
}

/** C端上报已读位置 */
export interface AppChatReadRequest {
  sessionId: number;
  lastReadMessageId: number;
}

export interface AppChatMessageVo {
  messageId: number;
  content: string;
  senderType: number; // 1应用用户，2管理员
  senderName: string;
  sentAt: string;
}

export interface AppChatSessionPageRequest extends PageRequest {
  startTime?: string;
  endTime?: string;
}

export interface AppChatSessionByJobRequest {
  jobId: number;
}

export interface AppChatMessagePageRequest {
  sessionId: number;
  pageSize: number;
  beforeMessageId?: number;
}

export interface AppChatMessagePageResult {
  records: AppChatMessageVo[];
  hasMore: boolean;
  nextBeforeMessageId: number;
}

export interface AppChatMessagePollRequest {
  sessionId: number;
  afterMessageId: number;
}

export interface AppChatMessagePollResult {
  records: AppChatMessageVo[];
  lastMessageId: number;
}

export interface AppChatSendRequest {
  jobId: number;
  content: string;
}

export interface AppChatSendResult {
  sessionId: number;
  messageId: number;
  sentAt: string;
}

// ===== 文件上传 =====
export interface AnonymousPresignRequest {
  fileToken: string;
  originalFileName: string;
  uploadScene: number; // 1招聘图片，2招聘视频，3广告图片，4启动页图片
}

export interface AnonymousPresignResult {
  fileToken: string;
  fileUrl: string;
  presignedUrl: string;
  method: string;
  headers: Record<string, string>;
  expiresInSeconds: number;
  uploadStatus: string;
}

export interface FileTokenRequest {
  fileToken: string;
}

export interface FileCompletionResult {
  fileToken: string;
  fileUrl: string;
  uploadStatus: string;
}

export interface FilePollResult {
  fileUrl: string;
  pollStatus: string; // WAITING/UPLOADING/SUCCESS/FAILED
}

// ===== 行政区 =====
export interface RegionTreeNode {
  code: number;
  name: string;
  children?: RegionTreeNode[];
}
