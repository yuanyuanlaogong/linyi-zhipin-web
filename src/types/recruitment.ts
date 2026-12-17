export type AppPage = 'home' | 'hire' | 'find' | 'messages';

export type HireTab = 'quick_local' | 'overseas' | 'temporary';

export type FindTab = 'local' | 'out_of_town' | 'overseas' | 'temporary';

export type PublishType = 'text' | 'image' | 'video';

export type SettlementMethod = '日结' | '周结' | '月结' | '完工结' | '面议';

export interface JobListing {
  id: string;
  category: FindTab;
  publishType: PublishType;
  title: string;
  companyName: string;
  jobContent: string;
  workingHours: string;
  location: string;
  district: string;
  salary: string;
  settlementMethod: SettlementMethod;
  requirements: string;
  otherNotes: string;
  benefits: string[];
  onlineChatEnabled: boolean;
  contactName: string;
  contactPhone: string;
  contactWechat?: string;
  hidePhonePartial?: boolean;
  mediaImage?: string;
  mediaVideoUrl?: string;
  mediaCaption?: string;
  postedAt: string;
  // Overseas specific fields
  country?: string;
  contractTerm?: string;
  processingCycle?: string;
  // Temporary worker specific fields
  headcount?: number;
  workDate?: string;
}

export interface BannerItem {
  id: string;
  title: string;
  subtitle: string;
  actionLabel: string;
  /** 后台是否配置了有效跳转路由；未配置时不展示、不跳转 */
  hasTarget: boolean;
  targetCategory: FindTab;
  imageUrl: string;
  fallbackGradient: string;
}

export type AnnouncementCategory = '系统通知' | '招工政策' | '重要公告';

export interface AnnouncementItem {
  id: string;
  category: AnnouncementCategory;
  title: string;
  publishedAt: string;
  summary: string;
  content: string[];
  department: string;
}

export interface BigScreenSlide {
  id: string;
  title: string;
  copy: string;
  imageUrl: string;
  /** 媒体类型：1图片，2视频；决定用 <img> 还是 <video> 渲染 */
  mediaType?: number;
  /** 轮播时长（秒），视频可据此控制切换节奏 */
  durationSec?: number;
}

export interface ChatMessage {
  id: string;
  sender: 'worker' | 'employer';
  text: string;
  timestamp: string;
  /** 发送中/失败，仅本地乐观消息使用 */
  sending?: boolean;
  failed?: boolean;
}

export interface ChatThread {
  id: string;
  jobId: string;
  /** 后端会话 ID（数字），接入后端后使用 */
  sessionId?: number;
  /** 增量轮询游标：已收到的最大 messageId */
  lastMessageId?: number;
  jobTitle: string;
  employerName: string;
  contactPhone: string;
  salary: string;
  location: string;
  messages: ChatMessage[];
  unreadCount: number;
}
