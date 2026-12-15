# 项目长期记忆：临沂直聘 / 招工找活通

## 仓库与分支（重要）

- GitHub 私有仓库：`git@github.com:yuanyuanlaogong/linyi-zhipin-web.git`（`origin`）。本地提交直接 push 到该仓库。
- **分支分工**：
  - `main` = **C 端**（React + Vite + Tailwind 的招工找活 App 前端，历史代码）。
  - `linyi-admin` = **管理后台**（RuoYi-Vue3 + Element Plus 的运营后台，当前工作区所在分支；2026-12-13 由 `linyi-zhaopin-template` 重命名而来，避免 "template" 造成"只是模板"的误解）。
- 两套代码完全不同，注意别把后台改动提到 main、也别把 C 端改动提到后台分支；提交前先 `git branch --show-current` 确认。

## 构建与部署约定

- 前端是 Vite + React + Tailwind 项目，包管理器用 pnpm（node_modules 已装）。
- 线上部署在子路径 `https://zjbsyy.site/job/`，构建时用 `VITE_BASE_PATH=/job/ pnpm build`；本地开发不带该环境变量，`base` 默认为 `/`。
- 静态图片引用必须用 `src/utils/assets.ts` 的 `assetUrl()`，不要硬编码 `/src/assets/...` 绝对路径，否则子路径下 404。
- 服务器：`ubuntu@101.42.65.197`（SSH 免密）。静态站点容器 `linyi-zhipin-web` 挂载 `/home/ubuntu/linyi-zhipin/dist` 与 `/home/ubuntu/linyi-zhipin/nginx.conf`，加入 docker 网络 `recharge-center_recharge_internal`。
- 主站 nginx 配置由宿主机 `/home/ubuntu/recharge-center/apps/web/nginx.conf` 挂载到 `recharge-center-web-1`；`/job/` 走反向代理。改配置前先备份，`docker exec recharge-center-web-1 nginx -t` 通过后再 reload。
- 部署产物更新流程：本地 `VITE_BASE_PATH=/job/ pnpm build` → tar dist（macOS 用 `COPYFILE_DISABLE=1` 避免 `._*` 文件）→ scp 到服务器 → 解压覆盖 `/home/ubuntu/linyi-zhipin/dist`。
- **⚠️ 部署大坑（旧服务器 101.42.65.197）**：`linyi-zhipin-web` 容器 bind mount 的是 `dist` 目录 inode。更新时**禁止 `rm -rf dist && mkdir dist`**（会新建 inode 导致容器看不到新文件、返回 403）。必须用 `rm -rf dist/* dist/.[!.]*` 清空内容再解压，保持目录 inode 不变。若已踩坑，`docker restart linyi-zhipin-web` 可恢复。

## 新服务器部署（2026-12-13，当前主力）

- 服务器 `119.45.33.190`（root，密码登录；CentOS 8，无 docker/node，nginx 直接托管静态文件）。域名 `temp.diaodianbao.shop` 指向该机，SSL 证书在 `/opt/nginx/cert/temp.diaodianbao.shop/`。
- 后端 java 服务（11618）在同机，`/zd/api/` 反代已在 `/opt/nginx/conf/temp.diaodianbao.shop.conf` 配好；`location /` 默认返回 403。
- **两套前端同域部署**：C 端 `https://temp.diaodianbao.shop/job/`（目录 `/opt/www/job`），后台 `https://temp.diaodianbao.shop/admin/`（目录 `/opt/www/admin`）。
- nginx 在 `location /` 前加了 `/job/`、`/admin/` 两段：`root /opt/www; try_files $uri $uri/ /xx/index.html;`（用 root 不用 alias，避免 alias+try_files 陷阱），另有 `= /job`/`= /admin` 的 301；后台段开了 `gzip_static on`。改配置前先备份 `*.bak.*`，`nginx -t` 通过后 `nginx -s reload`。
- 构建：后台 `VITE_BASE_PATH=/admin/ npm run build:prod`；C 端在 main 分支 `VITE_BASE_PATH=/job/ npm run build`。C 端 API 默认即 `https://temp.diaodianbao.shop/zd/api`，无需改。
- C 端构建坑：pnpm install 在此机报 `ERR_PNPM_EIO`（added 180/181 卡住），改用 `npm install --legacy-peer-deps` 成功。SSH/SCP 用 expect 自动输密码（本机无 sshpass）；macOS tar 打包加 `COPYFILE_DISABLE=1` 避免 `._*` 垃圾文件。
- 后台 `.env.production` 的 `VITE_APP_TITLE` 已改为「临沂直聘管理后台」。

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

## 管理后台（RuoYi-Vue3 模板，2026-12-13 接入）

- 当前工作区分支 `linyi-zhaopin-template` 是 RuoYi-Vue3 + Element Plus 后台模板（npm/Vite），与历史 React C 端代码不同；C 端历史记录在上方章节。
- 管理后台接口前缀：`VITE_APP_BASE_API = https://temp.diaodianbao.shop/zd/api`，dev/staging/prod 三个 env 均直连该地址；后端 CORS 已放行 localhost，响应沿用若依 `{code,msg,data}`、code=200 成功。
- 业务 API 在 `src/api/recruit/`（job、appUser、banner、notice、splash、chat、file、dashboard、screen）；业务页面在 `src/views/recruit/`，路由前缀 `/recruit/`，首页 `/index` 调 `/recruit/dashboard/overview`。
- 招聘文件必须先上传拿 `data.fileId` 再绑定：`/recruit/file/upload?uploadScene=`（1招聘图片、2招聘视频、3广告图片、4启动页图片）。
- 管理端登录仍是若依账号密码 + 图形验证码链路 `/captchaImage` → `/login` → `/getInfo` → `/getRouters`；真实数据级联调需管理员账号（admin/admin123，验证码是算式图，如 `3-0=3`）。
- Apifox 分享文档可用 `{详情页 URL}.data` 拿结构化数据；文档对响应 VO 字段描述不完整，页面按 C 端 VO 字段与返回对象动态渲染。

## 后台菜单结构（后端 sys_menu 数据库，非 git，2026-12-15 更新）

- 菜单**在数据库**，通过后端 `/system/menu` 接口改库（操作脚本 `/tmp/menu_ops.py`，token 存 `/tmp/token.txt`，过期需重新登录拿新 token）。
- 一级目录 ID：`2044`后台首页(已删)、`2000`用户管理、`2045`招工信息、`2046`在线沟通、`2047`广告位管理、`2052`公告栏管理、`1`系统管理。
- **招聘 4 页直接挂在招工信息（2045）下**（已去掉中间「招聘管理」目录层，2053 已删除），component 均 `recruit/job/index`，用 query 区分：
  - 招聘信息列表（2055）`path=domestic` query=`{"jobCategory":1}` icon=`job`
  - 国外劳务信息列表（2056）`path=overseas` query=`{"jobCategory":2}` icon=`international`
  - 临时工信息列表（2057）`path=temp` query=`{"jobCategory":3}` icon=`peoples`
  - 审核列表（2058）`path=audit` query=`{"status":0}` icon=`checkbox`
- **大屏管理（2059）** 挂在公告栏管理（2052）下，component=`recruit/screen/index`，path=`screen`，perms=`content:screen:list`。前端已建页面+API，但**后端 `/recruit/content/screen/*` 接口尚未实现**（大屏页列表会走 catch 降级为空）。
- 招聘相关按钮（2009-2014，权限标识 recruit:job:list/add/edit/audit/offline/remove）parent 指向国内招聘（2055）。
- 前端若依 SVG 图标库在 `src/assets/icons/svg/`，菜单 icon 字段必须用库内已有文件名（无 `location.svg`，勿用）。
- 超级管理员 roleId=1 `admin=true` 自动放行全部菜单，无需配 menuIds；普通角色 roleId=2 需手动配。
- 前端 job 页通过 `watch(() => route.query)` 响应菜单 query 切换筛选，`routeCategory`/`routeStatus` 是 computed。
