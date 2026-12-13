/**
 * 招聘信息相关接口
 */
import { http, PageResult } from './http';
import {
  AppJobDetailVo,
  AppJobListVo,
  AppJobPageRequest,
  AppJobSubmitRequest,
  AppJobSubmitResult,
} from './types';

/** 分页查询招聘信息 */
export function fetchJobPage(params: AppJobPageRequest) {
  return http.post<PageResult<AppJobListVo>>('/app/recruit/job/page', params);
}

/** 查询招聘详情 */
export function fetchJobDetail(jobId: number) {
  return http.post<AppJobDetailVo>('/app/recruit/job/detail', { jobId });
}

/** 提交招聘信息 */
export function submitJob(body: AppJobSubmitRequest) {
  return http.post<AppJobSubmitResult>('/app/recruit/job/submit', body);
}
