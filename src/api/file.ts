/**
 * 文件上传、行政区相关接口
 */
import { http } from './http';
import {
  AnonymousPresignRequest,
  AnonymousPresignResult,
  FileCompletionResult,
  FilePollResult,
  FileTokenRequest,
  RegionTreeNode,
} from './types';

/** 创建匿名上传预签名 */
export function presignFile(params: AnonymousPresignRequest) {
  return http.post<AnonymousPresignResult>('/app/file/presign', params);
}

/** 确认匿名上传完成 */
export function completeFile(fileToken: string) {
  const body: FileTokenRequest = { fileToken };
  return http.post<FileCompletionResult>('/app/file/complete', body);
}

/** 查询扫码上传结果 */
export function pollFile(fileToken: string) {
  const body: FileTokenRequest = { fileToken };
  return http.post<FilePollResult>('/app/file/qr/poll', body);
}

/** 查询行政区树 */
export function fetchRegionTree() {
  return http.post<RegionTreeNode[]>('/app/region/tree', {});
}

/** 生成 32 位十六进制 fileToken（UUID 去连字符） */
export function generateFileToken(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().replace(/-/g, '');
  }
  // 降级：手动生成
  let token = '';
  const hex = '0123456789abcdef';
  for (let i = 0; i < 32; i++) {
    token += hex[Math.floor(Math.random() * 16)];
  }
  return token;
}

/**
 * 完整匿名上传流程：presign -> 上传文件 -> complete
 * 返回最终的 fileUrl 与 fileToken
 */
export async function uploadFile(
  file: File,
  uploadScene: number
): Promise<{ fileToken: string; fileUrl: string }> {
  const fileToken = generateFileToken();
  // 1. 预签名
  const presign = await presignFile({
    fileToken,
    originalFileName: file.name || 'upload.bin',
    uploadScene,
  });

  // 2. 上传文件到预签名地址
  const method = (presign.method || 'PUT').toUpperCase();
  const headers: Record<string, string> = { ...(presign.headers ?? {}) };
  const uploadRes = await fetch(presign.presignedUrl, {
    method,
    headers,
    body: file,
  });
  if (!uploadRes.ok) {
    throw new Error(`上传到存储服务失败（HTTP ${uploadRes.status}）`);
  }

  // 3. 确认完成，返回最终 fileUrl
  const completed = await completeFile(fileToken);
  return {
    fileToken,
    fileUrl: completed.fileUrl || presign.fileUrl,
  };
}
