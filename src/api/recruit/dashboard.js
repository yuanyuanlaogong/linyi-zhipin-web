import request from '@/utils/request'

// 查询数据总览
export function getDashboardOverview(days) {
  return request({
    url: '/recruit/dashboard/overview',
    method: 'get',
    params: days === undefined || days === null ? {} : { days }
  })
}
