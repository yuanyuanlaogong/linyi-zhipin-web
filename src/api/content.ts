/**
 * 公告、Banner、启动页相关接口
 */
import { http, PageResult } from './http';
import {
  AppAdVo,
  AppBigScreenVo,
  AppNoticeDetailVo,
  AppNoticeListVo,
  AppNoticePageRequest,
  AppSplashVo,
} from './types';

/** 查询当前首页 Banner */
export function fetchAdList() {
  return http.post<AppAdVo[]>('/app/content/ad/list', {});
}

/** 分页查询公告 */
export function fetchNoticePage(params: AppNoticePageRequest) {
  return http.post<PageResult<AppNoticeListVo>>(
    '/app/content/notice/page',
    params
  );
}

/** 查询公告详情 */
export function fetchNoticeDetail(noticeId: number) {
  return http.post<AppNoticeDetailVo>('/app/content/notice/detail', {
    noticeId,
  });
}

/** 查询当前启动页 */
export function fetchSplashCurrent() {
  return http.post<AppSplashVo | null>('/app/content/splash/current', {});
}

/** 分页查询展示中的大屏 */
export function fetchBigScreenPage(params: { pageNum: number; pageSize: number }) {
  return http.post<PageResult<AppBigScreenVo>>(
    '/app/content/bigScreen/page',
    params
  );
}
