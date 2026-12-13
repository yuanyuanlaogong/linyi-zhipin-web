import request from '@/utils/request'

// 分页查询 App 启动页
export function listSplash(query) {
  return request({
    url: '/recruit/content/splash/list',
    method: 'get',
    params: query
  })
}

// 查询启动页详情
export function getSplash(splashId) {
  return request({
    url: '/recruit/content/splash/' + splashId,
    method: 'get'
  })
}

// 新增启动页
export function addSplash(data) {
  return request({
    url: '/recruit/content/splash',
    method: 'post',
    data
  })
}

// 编辑启动页
export function updateSplash(data) {
  return request({
    url: '/recruit/content/splash',
    method: 'put',
    data
  })
}

// 发布启动页
export function publishSplash(splashId) {
  return request({
    url: '/recruit/content/splash/publish',
    method: 'put',
    data: { splashId }
  })
}
