# 构建与部署（EdgeOne Pages）

本仓库在 `WENGENG-boop/fx991cnx-web` 基础上追加了嵌入模式、大按键外观与渲染性能改动，改动说明见 [frontend/WEBVIEW.md](./frontend/WEBVIEW.md)。本文件说明如何把站点构建出来并部署到 EdgeOne Pages。

## 为什么不能用「Git 仓库自动构建」

`tools/build-site.mjs` 在构建前会检查两份输入，缺任何一份都会直接报错退出：

| 输入 | 路径 | 来源 |
| --- | --- | --- |
| 原机固件 | `release/fx991cnx/rom.bin` | 卡西欧固件，按上游约定不进 Git（已由 `.gitignore` 排除） |
| 模拟器内核产物 | `CasioEmuNeo-master/web/dist/casioemu_web.js` 与 `casioemu_web.wasm` | C++ 内核经 Emscripten 编译的产物，同样不进 Git |

EdgeOne Pages 的 Git 自动构建只会拉到仓库里的文件，云端第一步就会停在「缺少 release/fx991cnx/rom.bin」。因此这里只能使用**直接上传**类型的项目：在本机构建出 `dist/`，再用 CLI 上传。团队若想改成自动化，需要在 CI 里自行准备上述两份输入后再构建，本仓库没有内置这类流水线。

## 准备构建输入

### 固件 rom.bin

从本仓库的 Releases 页面下载 `rom.bin`，放到 `release/fx991cnx/rom.bin`。也可以从自有正版设备或其他合规渠道取得。

- 文件大小必须是 262144 字节。代理中断导致截断的文件（例如 221184 字节）会让模拟器启动失败，报 `Invalid ROM region: base 30000, size 10000`，`node CasioEmuNeo-master/web/test/run_node.js --model fx991cnx` 可以直接复现。
- ROM 版权归卡西欧所有，不属于本仓库的 GPL-3.0 许可。仅用于本机或经授权的自托管；公开部署前请自行确认固件与面板素材的再分发权限。

### 内核产物 WASM

两种办法任选其一：

1. 已有同版产物：把 `casioemu_web.js` 与 `casioemu_web.wasm` 放进 `CasioEmuNeo-master/web/dist/`。
2. 自行编译：安装并激活 [Emscripten SDK](https://github.com/emscripten-core/emsdk)，在仓库根目录执行 `node CasioEmuNeo-master/web/build.mjs`，产物写入同一目录。

## 构建

需要 Node.js（本次使用 22.x）。在仓库根目录执行：

```powershell
node tools/build-site.mjs
```

脚本先调用 `frontend/package.mjs` 生成 `website-dist/`，再组装 `dist/`，约 2.6 MB：

| 路径 | 内容 |
| --- | --- |
| `dist/` | 展示页（showcase） |
| `dist/app/` | 计算器，嵌入入口为 `/app/?embed=1` |
| `dist/app/runtime/` | WASM 与 JS 客户端 |
| `dist/app/model/` | 机型定义、面板图与 `rom.bin` |

`dist/`、`website-dist/`、`rom.bin` 与 `CasioEmuNeo-master/web/dist/` 均被 `.gitignore` 排除，不会随提交进入仓库。

## 部署到 EdgeOne Pages

命令行工具 `edgeone` 需要先登录腾讯云账号：

```powershell
edgeone login
edgeone makers deploy ./dist -n pear-calc
```

- `-n` 是 EdgeOne 项目名。本仓库维护者使用的项目名是 `pear-calc`，同名再次执行会更新生产环境；换成自己的名字第一次执行会新建直接上传类型的项目。
- 默认部署到 `production` 环境与 `global` 区域，要海外节点可加 `-a overseas`。
- 直接上传类型项目的默认域名（`*.edgeone.run`）带访问控制：不带令牌访问返回 401，控制台生成的预览链接带 `eo_token` 参数且会过期。需要长期访问时，在 EdgeOne 控制台为该 Pages 项目绑定自定义域名（国内线路通常要求域名已完成 ICP 备案）。
- 部署完成后核对 `curl -I https://<域名>/app/runtime/casioemu_web.wasm` 的 `Content-Type` 是否为 `application/wasm`，并打开 `https://<域名>/app/?embed=1` 确认默认是大按键外观、页面里没有「返回 991 首页」链接。
- `dist/_headers` 是 Cloudflare Pages 的格式，EdgeOne 不读取，不影响功能。

## 接到 App

计算器页 `lib/views/calculator_page.dart` 中的 `CalculatorPage.calculatorUrl` 指向部署后的 `/app/` 目录（页面加载时会自动追加 `embed=1`）。线上地址变更后只需改这一处。

## 常见问题

- **构建报「缺少 release/fx991cnx/rom.bin」**：没有准备固件，见上文。
- **构建报「缺少 CasioEmuNeo-master/web/dist/casioemu_web.wasm」**：没有内核产物，先编译或放入同版产物。
- **页面打开后参数不生效**：确认访问的是带本次改动的构建（页面里有写实机身与大按键切换按钮）。
- **本地预览**：`node frontend/server.mjs --dist --port 5174` 会直接提供 `website-dist/`，不必经过 EdgeOne。
