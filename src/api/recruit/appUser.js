import request from '@/utils/request'

// 分页查询 C 端用户
export function listAppUser(query) {
  return request({
    url: '/recruit/app-user/list',
    method: 'get',
    params: query
  })
}

// 查询 C 端用户详情
export function getAppUser(userId) {
  return request({
    url: '/recruit/app-user/' + userId,
    method: 'get'
  })
}

// 新增 C 端用户
export function addAppUser(data) {
  return request({
    url: '/recruit/app-user',
    method: 'post',
    data
  })
}

// 编辑 C 端用户
export function updateAppUser(data) {
  return request({
    url: '/recruit/app-user',
    method: 'put',
    data
  })
}

// 修改 C 端用户状态 0正常 1停用
export function changeAppUserStatus(userId, status) {
  return request({
    url: '/recruit/app-user/status',
    method: 'put',
    data: { userId, status }
  })
}
