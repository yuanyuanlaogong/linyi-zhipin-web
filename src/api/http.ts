/**
 * API 请求层基础工具
 * - base URL: 后端真实地址（线上通过 HTTPS 直连）
 * - 统一解包 ApiResult{code, msg, data}
 * - 自动注入 Bearer token
 */

export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  'https://temp.diaodianbao.shop/zd/api';

const TOKEN_STORAGE_KEY = 'linyi_zhipin_token_v1';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage write errors
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage remove errors
  }
}

/** token 失效事件：由请求层广播，UI 层统一重置登录态 */
export const AUTH_EXPIRED_EVENT = 'linyi:auth-expired';

/** 清除本地凭据并通知 UI；所有 401 的唯一处理入口 */
export function notifyAuthExpired(): void {
  clearToken();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
  }
}

/** 后端统一响应结构 */
export interface ApiResult<T = unknown> {
  code: number;
  msg: string;
  data: T;
}

/** 分页响应 */
export interface PageResult<T> {
  records: T[];
  total: number;
  pageNum: number;
  pageSize: number;
}

export class ApiError extends Error {
  code: number;
  constructor(code: number, message: string) {
    super(message);
    this.code = code;
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  /** 是否携带 token，默认 true */
  auth?: boolean;
  /** 是否为文件上传（multipart），此时不序列化 body 为 JSON */
  formData?: FormData;
}

/**
 * 发起请求并解包 ApiResult。
 * code === 200 时返回 data，否则抛出 ApiError。
 */
export async function request<T = unknown>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = 'POST', body, auth = true, formData } = options;

  const headers: Record<string, string> = {};
  if (formData) {
    // fetch 会自动设置 multipart boundary，不要手动设置 Content-Type
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const token = auth ? getToken() : null;
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });

  let json: ApiResult<T>;
  try {
    json = (await res.json()) as ApiResult<T>;
  } catch {
    if (res.status === 401) notifyAuthExpired();
    throw new ApiError(res.status, `请求失败（HTTP ${res.status}）`);
  }

  // 网关层 401 与业务层 code=401 都视为登录失效，统一清 token + 广播
  if (res.status === 401 || json.code === 401) {
    notifyAuthExpired();
  }

  if (json.code !== 200) {
    throw new ApiError(json.code, json.msg || '请求失败');
  }

  return json.data;
}

/** 快捷方法 */
export const http = {
  get: <T = unknown>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'GET' }),
  post: <T = unknown>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'POST', body }),
  put: <T = unknown>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'PUT', body }),
  delete: <T = unknown>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'DELETE' }),
};
