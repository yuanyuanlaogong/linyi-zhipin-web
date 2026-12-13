import request from '@/utils/request'

// 分页查询招聘信息
export function listJob(query) {
  return request({
    url: '/recruit/job/list',
    method: 'get',
    params: query
  })
}

// 查询招聘详情
export function getJob(jobId) {
  return request({
    url: '/recruit/job/' + jobId,
    method: 'get'
  })
}

// 新增招聘信息
export function addJob(data) {
  return request({
    url: '/recruit/job',
    method: 'post',
    data
  })
}

// 编辑招聘信息
export function updateJob(data) {
  return request({
    url: '/recruit/job',
    method: 'put',
    data
  })
}

// 审核招聘信息 decision: APPROVE / REJECT
export function auditJob(data) {
  return request({
    url: '/recruit/job/audit',
    method: 'put',
    data
  })
}

// 下架招聘信息
export function offlineJob(jobId) {
  return request({
    url: '/recruit/job/offline',
    method: 'put',
    data: { jobId }
  })
}

// 删除招聘信息
export function delJob(jobIds) {
  return request({
    url: '/recruit/job/' + jobIds,
    method: 'delete'
  })
}
