# Magic Resume Lite

从 [`magic-resume`](https://github.com/JOYCEQL/magic-resume) 抽出的**纯本地静态版**简历编辑器：没有 SSR、没有 Node 后端、没有网络请求（AI 除外，见 M3）。

## 为什么不直接用原版

实测原版的问题（Vite 8 + TanStack Start）：

| 项 | 原版 | Lite |
|---|---|---|
| `vite dev` 首启 | 38.5 s（依赖预构建 + SSR 插件链） | **1.9 s** |
| `pnpm build` | ~13.6 s | **2.1 s** |
| 生产启动 | 0.62 s（Node SSR 进程） | **0.66 s**（纯静态服务器） |
| 首屏 JS | 399 KB（`main` 364 KB，含整页落地页） | **320 KB**（无落地页） |
| 首屏 CSS | 390 KB | **353 KB**（字体 CSS 204 KB） |
| 字体体积 | 78.8 MB / 60 个 `@font-face` | **35.1 MB / 30 个**（只留 MiSans + 思源宋体） |
| Heroui | 2 个日期组件依赖整套 `@react-aria` | **已移除**（自写 `MonthInput`） |
| 产物总大小 | 204 MB | **55.5 MB** |

## 用法

```powershell
corepack pnpm install
corepack pnpm build        # 产物在 dist/
node scripts/serve.mjs     # 或双击 启动简历.bat
```

默认地址 `http://127.0.0.1:5178/`，关闭窗口即停止服务。

静态服务器按**脚本自身位置**定位 `dist/`，在任意目录调用都可以；端口与监听地址走环境变量：

```powershell
$env:PORT = 8080; node scripts/serve.mjs              # 换端口（默认 5178）
$env:APP_HOST = "0.0.0.0"; node scripts/serve.mjs     # 局域网可访问（默认仅 127.0.0.1）
```

双击 `启动简历.bat` 时：找不到 `dist\index.html` 会自动 `pnpm install` + `pnpm build`
（实测 5.4 s），随后启动静态服务并自动打开浏览器；加 `--no-open` 则不打开浏览器。
脚本用 `pushd "%~dp0"` 切到自身目录，全程只用相对路径，项目目录可随意移动/改名。
脚本使用 CRLF 换行 —— cmd.exe 解析多行 `if (...)` 块时要求 CRLF，LF 会导致语法错乱。

开发模式：`corepack pnpm dev`（端口 5178）。

## 结构

```
src/
  main.tsx            入口（挂载 RouterProvider）
  router.tsx          TanStack Router 客户端路由
  routes/             文件式路由（/app/dashboard/*、/app/workbench/$id）
  app/app/            页面组件（dashboard / workbench / settings / templates）
  components/         编辑器面板、9 套模板、Radix UI 基元
  store/              zustand + localStorage 持久化（键：resume-storage / ai-config-storage）
  i18n/               自建 i18n（zh / en，cookie 记忆）
  generated/          字体分片清单（导出时内联用）
public/fonts/resume   MiSans + 思源宋体 的 woff2 分片（35 MB）
scripts/serve.mjs     零依赖静态服务器（SPA 回退 + 资源缓存头 + /__relay 同源转发；按脚本位置定位 dist）
```

## 里程碑

- [x] **M0** 旧数据导出：从原站点的 localStorage 导出为 JSON，再在本地导入
- [x] **M1** 骨架 + 编辑器：去 Start、本地静态服务、dashboard/workbench/settings/templates、9 套模板、localStorage、i18n、去 Heroui、字体精简
- [x] **M2** 导出：分页 PDF（第三方渲染服务，不可达时自动降级为长页 PDF）、长页 PDF、PNG 长图、浏览器打印、JSON、Markdown
- [x] **M3** AI 直连：OpenAI 兼容族 / Gemini / Anthropic / OrcaRouter（手填 Key）；润色、语法检查、连接测试、模型列表、PDF/Markdown 智能导入全部改为浏览器直连
- [x] **M4** 数据迁移：旧 JSON 一键导入（`导入简历 → 导入 JSON`），校徽改为内置本地库

## AI 直连是怎么实现的

原版的服务端只是 CORS/协议适配层，因此把 `src/lib/server/*` 原样搬到 `src/lib/ai/*`，
再用 `src/lib/ai/local-ai.ts` 在浏览器里模拟 `fetch("/api/…")`：构造真实 `Request`、
跑同一套 handler、返回同样的 `Response`。业务代码只多传了一个 `localAIFetch` 参数。

### 接入任意自定义 API

「AI 服务商 → 自定义服务商」内填 **Base URL + API Key + 模型 ID** 即可：

1. Base URL 填 OpenAI 兼容地址（一般以 `/v1` 结尾），例如 `https://api.example.com/v1`
2. 填 Key 后点「获取模型列表」，从返回列表里「添加」；接口没有 `/models` 时，可在「手动添加模型 ID」里直接输入
3. 卡片上的 `PDF` 按钮切换该模型是否支持图片输入（决定能否做 PDF/Markdown 智能导入）
4. 「检测连接」会用一句话请求验证连通性

`custom` 服务商使用 `chat-completions` 协议；若目标网关是 Anthropic/Gemini 原生协议，需要自行加一层兼容转换。

### 本地网关不支持 CORS 怎么办

`启动简历.bat` 启动的静态服务器内置了同源转发 `/__relay?url=<目标地址>`：
页面把 AI 请求发给 `127.0.0.1:5178`（同源，无预检），由本地服务代发到你的网关，
再把响应（含 SSE 流）原样转发回来。因此 **agent2api、LM Studio、one-api 等不返回
`Access-Control-Allow-Origin` 的本地服务也能直接用**。

- 转发只在"页面由 `scripts/serve.mjs` 提供"时启用；用其它静态托管时会自动退回直连（受 CORS 限制）。
- 转发仅接受本应用自身 origin 的请求（`Origin` 校验），避免被其它网页当成探测本地网络的跳板。

浏览器直连的 CORS 实测（2026-11-30）：

| 服务商 | 直连 | 备注 |
|---|---|---|
| OpenAI / DeepSeek / Qwen / OrcaRouter | ✅ | 预检与响应均回显 CORS 头 |
| Gemini | ✅ | 只发 `content-type` + `x-goog-api-key` 即可 |
| Anthropic | ✅ | 需要 `anthropic-dangerous-direct-browser-access: true` |
| 豆包（火山方舟） | ❌ | 响应无 CORS 头，直连必失败（已移除引导） |

## 已知取舍

- 落地页（`/zh`、`/en`）、「AI 面试助手」入口、GitHub stars、赞助位全部移除 —— 个人使用不需要。
- OrcaRouter OAuth 登录移除：上游换 token 接口无 CORS 头，纯前端无法读取；只保留手填 API Key。
- 院校 Logo 在线搜索移除（上游要求伪造 `Origin`/`Referer`），示例只保留中南林业科技大学。
- `pdfjs-dist` 仍在依赖里（M3 的 PDF 导入要用）。

## 数据与隐私

- 简历数据、AI 配置（含 API Key）只写进使用者的浏览器 `localStorage`，**不经过任何服务器**，仓库里也不包含任何个人简历或密钥。
- 仓库里没有 `.env`、没有内置 Key；AI 能力需要使用者自己在「AI 服务商」里填入自己的 Key。
- 备份文件（导出的 JSON）与同步目录由使用者自行选择路径，默认不在项目目录内。

## 协议与署名

本项目是 [Magic Resume](https://github.com/JOYCEQL/magic-resume)（作者：JOYCEQL 及贡献者）的**修改版本（衍生作品）**，
沿用原项目的授权协议：**Apache License 2.0 + 附加商业使用限制**，全文见 [`LICENSE`](./LICENSE)，修改说明见 [`NOTICE`](./NOTICE)。

- 个人非商业用途（学习交流、制作个人简历）免费使用。
- 未经原作者授权，**不得**将本软件或其衍生版本用于 SaaS / 收费 / 广告 / 商业产品集成 / 商业二次开发。
- 如需商业授权，请联系原作者。

`public/fonts` 下的 MiSans 与思源宋体按各自许可分发（MiSans 依据其许可免费商用，使用时需保留字体说明；
思源宋体为 SIL Open Font License 1.1）。

