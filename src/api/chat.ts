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
