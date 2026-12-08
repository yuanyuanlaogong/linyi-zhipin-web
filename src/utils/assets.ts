/**
 * 生成跟随 Vite base 的资源地址，保证部署到子路径（如 /job/）时图片仍能加载。
 */
export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  return `${base}${path.replace(/^\/+/, '')}`;
}
