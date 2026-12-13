import request from '@/utils/request'

// 分页查询首页 Banner
export function listAd(query) {
  return request({
    url: '/recruit/content/ad/list',
    method: 'get',
    params: query
  })
}

// 查询 Banner 详情
export function getAd(adId) {
  return request({
    url: '/recruit/content/ad/' + adId,
    method: 'get'
  })
}

// 新增 Banner
export function addAd(data) {
  return request({
    url: '/recruit/content/ad',
    method: 'post',
    data
  })
}

// 编辑 Banner
export function updateAd(data) {
  return request({
    url: '/recruit/content/ad',
    method: 'put',
    data
  })
}

// 修改 Banner 状态 0启用 1停用
export function changeAdStatus(adId, status) {
  return request({
    url: '/recruit/content/ad/status',
    method: 'put',
    data: { adId, status }
  })
}

// 删除 Banner
export function delAd(adIds) {
  return request({
    url: '/recruit/content/ad/' + adIds,
    method: 'delete'
  })
}
