import request from '@/utils/request'

// 分页查询大屏展示素材
export function listScreen(query) {
  return request({
    url: '/recruit/content/screen/list',
    method: 'get',
    params: query
  })
}

// 查询大屏素材详情
export function getScreen(screenId) {
  return request({
    url: '/recruit/content/screen/' + screenId,
    method: 'get'
  })
}

// 新增大屏素材
export function addScreen(data) {
  return request({
    url: '/recruit/content/screen',
    method: 'post',
    data
  })
}

// 编辑大屏素材
export function updateScreen(data) {
  return request({
    url: '/recruit/content/screen',
    method: 'put',
    data
  })
}

// 修改大屏素材状态 0展示中 1已关闭
export function changeScreenStatus(screenId, status) {
  return request({
    url: '/recruit/content/screen/status',
    method: 'put',
    data: { screenId, status }
  })
}

// 修改大屏素材置顶状态
export function changeScreenPin(screenId, isPinned) {
  return request({
    url: '/recruit/content/screen/pin',
    method: 'put',
    data: { screenId, isPinned }
  })
}

// 删除大屏素材
export function delScreen(screenIds) {
  return request({
    url: '/recruit/content/screen/' + screenIds,
    method: 'delete'
  })
}
