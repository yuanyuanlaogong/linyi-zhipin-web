import request from '@/utils/request'

// 分页查询沟通会话
export function listChatSession(query) {
  return request({
    url: '/recruit/chat/session/list',
    method: 'get',
    params: query
  })
}

// 导出沟通会话
export function exportChatSession(query) {
  return request({
    url: '/recruit/chat/session/export',
    method: 'post',
    params: query,
    responseType: 'blob'
  })
}

// 查询沟通会话详情
export function getChatSession(sessionId) {
  return request({
    url: '/recruit/chat/session/' + sessionId,
    method: 'get'
  })
}

// 分页查询沟通消息
export function listChatMessage(query) {
  return request({
    url: '/recruit/chat/message/list',
    method: 'get',
    params: query
  })
}

// 增量轮询沟通消息
export function pollChatMessage(sessionId, afterMessageId) {
  return request({
    url: '/recruit/chat/message/poll',
    method: 'get',
    params: { sessionId, afterMessageId }
  })
}

// 发送客服消息
export function sendChatMessage(sessionId, content) {
  return request({
    url: '/recruit/chat/message/send',
    method: 'post',
    data: { sessionId, content }
  })
}
