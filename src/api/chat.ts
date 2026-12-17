/**
 * 在线沟通相关接口
 */
import { http, PageResult } from './http';
import {
  AppChatMessagePageRequest,
  AppChatMessagePageResult,
  AppChatMessagePollRequest,
  AppChatMessagePollResult,
  AppChatSendRequest,
  AppChatReadRequest,
  AppChatSendResult,
  AppChatSessionByJobRequest,
  AppChatSessionPageRequest,
  AppChatSessionVo,
} from './types';

/** 分页查询聊天会话 */
export function fetchSessionPage(params: AppChatSessionPageRequest) {
  return http.post<PageResult<AppChatSessionVo>>(
    '/app/chat/session/page',
    params
  );
}

/** 按招聘信息查询会话 */
export function fetchSessionByJob(jobId: number) {
  const body: AppChatSessionByJobRequest = { jobId };
  return http.post<AppChatSessionVo>('/app/chat/session/by-job', body);
}

/** 分页查询聊天消息 */
export function fetchMessagePage(params: AppChatMessagePageRequest) {
  return http.post<AppChatMessagePageResult>(
    '/app/chat/message/page',
    params
  );
}

/** 增量轮询聊天消息 */
export function pollMessages(params: AppChatMessagePollRequest) {
  return http.post<AppChatMessagePollResult>(
    '/app/chat/message/poll',
    params
  );
}

/** 发送聊天消息 */
export function sendMessage(jobId: number, content: string) {
  const body: AppChatSendRequest = { jobId, content };
  return http.post<AppChatSendResult>('/app/chat/message/send', body);
}

/** 上报会话已读位置（展示消息后调用） */
export function markMessageRead(sessionId: number, lastReadMessageId: number) {
  const body: AppChatReadRequest = { sessionId, lastReadMessageId };
  return http.post<void>('/app/chat/message/read', body);
}

// ===== 本地已读游标 =====
// 后端会话 VO 没有未读数字段，前端用「已读到的最大 messageId」自行计算未读。
const READ_MAP_STORAGE_KEY = 'linyi:app:chat:read-map';

/** 读取各会话已读游标：{ [sessionId]: 已读到的最大 messageId } */
export function getChatReadMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(READ_MAP_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, number> = {};
    for (const [key, value] of Object.entries(parsed)) {
      const num = Number(value);
      if (Number.isFinite(num) && num > 0) result[key] = num;
    }
    return result;
  } catch {
    return {};
  }
}

/** 更新某个会话的已读游标（只前进，不后退） */
export function setChatReadCursor(sessionId: number, messageId: number): void {
  if (!sessionId || !messageId || messageId <= 0) return;
  try {
    const map = getChatReadMap();
    const key = String(sessionId);
    if ((map[key] ?? 0) >= messageId) return;
    map[key] = messageId;
    localStorage.setItem(READ_MAP_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

/** 清空全部聊天已读游标（登出 / 空闲退出时调用） */
export function clearChatReadMap(): void {
  try {
    localStorage.removeItem(READ_MAP_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
