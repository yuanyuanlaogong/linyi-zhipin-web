import request from '@/utils/request'

// 分页查询 C 端公告
export function listAppNotice(query) {
  return request({
    url: '/recruit/content/notice/list',
    method: 'get',
    params: query
  })
}

// 查询 C 端公告详情
export function getAppNotice(noticeId) {
  return request({
    url: '/recruit/content/notice/' + noticeId,
    method: 'get'
  })
}

// 新增 C 端公告
export function addAppNotice(data) {
  return request({
    url: '/recruit/content/notice',
    method: 'post',
    data
  })
}

// 编辑 C 端公告
export function updateAppNotice(data) {
  return request({
    url: '/recruit/content/notice',
    method: 'put',
    data
  })
}

// 修改公告状态 0正常 1关闭
export function changeAppNoticeStatus(noticeId, status) {
  return request({
    url: '/recruit/content/notice/status',
    method: 'put',
    data: { noticeId, status }
  })
}

// 修改公告置顶状态
export function changeAppNoticePin(noticeId, isPinned) {
  return request({
    url: '/recruit/content/notice/pin',
    method: 'put',
    data: { noticeId, isPinned }
  })
}

// 删除 C 端公告
export function delAppNotice(noticeIds) {
  return request({
    url: '/recruit/content/notice/' + noticeIds,
    method: 'delete'
  })
}
