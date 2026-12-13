# 项目长期记忆：临沂直聘 / 招工找活通

## 仓库

- GitHub 私有仓库：`git@github.com:yuanyuanlaogong/linyi-zhipin-web.git`（`origin`，分支 `main`）。本地提交直接 push 到该仓库。

## 构建与部署约定

- 前端是 Vite + React + Tailwind 项目，包管理器用 pnpm（node_modules 已装）。
- 线上部署在子路径 `https://zjbsyy.site/job/`，构建时用 `VITE_BASE_PATH=/job/ pnpm build`；本地开发不带该环境变量，`base` 默认为 `/`。
- 静态图片引用必须用 `src/utils/assets.ts` 的 `assetUrl()`，不要硬编码 `/src/assets/...` 绝对路径，否则子路径下 404。
- 服务器：`ubuntu@101.42.65.197`（SSH 免密）。静态站点容器 `linyi-zhipin-web` 挂载 `/home/ubuntu/linyi-zhipin/dist` 与 `/home/ubuntu/linyi-zhipin/nginx.conf`，加入 docker 网络 `recharge-center_recharge_internal`。
- 主站 nginx 配置由宿主机 `/home/ubuntu/recharge-center/apps/web/nginx.conf` 挂载到 `recharge-center-web-1`；`/job/` 走反向代理。改配置前先备份，`docker exec recharge-center-web-1 nginx -t` 通过后再 reload。
- 部署产物更新流程：本地 `VITE_BASE_PATH=/job/ pnpm build` → tar dist（macOS 用 `COPYFILE_DISABLE=1` 避免 `._*` 文件）→ scp 到服务器 → 解压覆盖 `/home/ubuntu/linyi-zhipin/dist`。
- **⚠️ 部署大坑**：`linyi-zhipin-web` 容器 bind mount 的是 `dist` 目录 inode。更新时**禁止 `rm -rf dist && mkdir dist`**（会新建 inode 导致容器看不到新文件、返回 403）。必须用 `rm -rf dist/* dist/.[!.]*` 清空内容再解压，保持目录 inode 不变。若已踩坑，`docker restart linyi-zhipin-web` 可恢复。

## 后端接口联调（2026-12 完成）

- 后端 Base URL：`https://temp.diaodianbao.shop/zd/api`（swagger 里的 `/dev-api` 前缀对应线上的 `/zd/api`）。前端 `src/api/http.ts` 支持 `VITE_API_BASE_URL` 环境变量覆盖，默认值即该地址。
- 鉴权：短信登录返回 `token`，后续请求头 `Authorization: Bearer <token>`。后端已配 CORS，允许 `https://zjbsyy.site` 来源。
- 响应统一格式 `{code, msg, data}`，`code===200` 为成功（`src/api/http.ts` 已封装解包）。
- 前端 API 层在 `src/api/`：`http.ts`(请求封装)、`types.ts`(DTO/VO)、`mappings.ts`(前后端编码映射)、`transform.ts`(VO→前端实体)、`auth/job/content/chat/file.ts`(各模块接口)。
- 关键编码映射：jobCategory 1国内/2出国/3零工；regionType 1本地/2外地；publishType 1文字/2图片/3视频；settlementMethod 1日结/2周结/3月结/4完工结/5面议；salaryUnit 0计件/1月/2天/3小时/4班。
- 提交招聘必填：国内(jobCategory=1)与零工(3)需 regionType + 省市区编码(provinceCode/cityCode/districtCode) + detailAddress；出国(2)只需 detailAddress + countryName，不需省市区。
- 临沂编码：省 370000、市 371300；区县见 `mappings.ts` 的 `LINYI_DISTRICT_CODES`（注意高新区/经开区/临港区无独立编码）。
- 文件上传：`file/presign` 的 `fileToken` 是 32 位 hex（UUID 去连字符），前端 `generateFileToken()` 生成；链路 presign→PUT 上传→complete，封装在 `file.ts` 的 `uploadFile()`。
- 登录验证码是真实短信，测试环境无固定码。
