# Open Roads · 山海公路

独立的程序化风景驾驶游戏，原创几何、配色、界面和车辆。首版无音频、账号系统或第三方素材请求。静态部署即可运行。

## 开发与构建

使用 Node 24 和 npm，在解压目录运行以下命令。首次安装需要访问 npm 公共仓库。

```sh
npm ci
npm run typecheck
npm test
npm run build
npm run dev
```

打开 Vite 输出的本地 URL。生产环境把 dist 目录部署在站点根路径，使用 HTTPS 以便复制链接。源码包不含托管绑定。优先使用支持 WebGL 2 的浏览器，无 WebGL 2 时切到 Canvas 透视绘制，两种视效有差异。

## 操作

- W 或上加速，S 或下刹车，A/D 或左右转向。空格手刹，C 切换追尾、远景、引擎盖，P 或 Esc 暂停，R 重开。
- F 或「自动驾驶」在自由驾驶中巡航，手动干预即接管。触屏可同时按住油门和方向。暂停菜单可重开。
- 「路线」配置地貌、光照、天气、车型、模式、视角与种子。「出发」从零开始。「复制链接」复制当前选择，不会授予站点访问权限。无 seed 的入口读取本机上次设置。分享配置不包含进度和成绩。
- 计时赛从第一次起步计时，包含中途停车时间，暂停和失焦不计。高速过弯需反打修正偏移，驶上路肩会降速。1 km 后锁定结果。最佳成绩按路线、天气和车辆等设置保存在浏览器本地，不区分镜头。

详见 [架构、算法和路线图](DESIGN.md)。

## 回归测试

npm test 运行 Node 内置测试。开发时打开 /phone.html 可用 390 × 844 iframe 检查手机布局。先在「路线」选择计时并出发。该页专门在按下 W 一秒后抢走焦点，持续按住三秒后松开应显示外部松键，继续后车速应下降。长按屏幕油门时该页会在 750 ms 模拟 pointercancel，车辆应滑行停止。此测试页不参与生产打包。普通驾驶请使用首页。

## 第二版回归

- 原版完整链接与本地配置保留原中心线，改种子和随机生成会使用 v=2。新旧版本按各自路线保存本机成绩。
- npm test 包含真实 Three.js 几何的 100.8 km 场景测试。用 node --expose-gc test/soak.mjs 可在三个采样点先回收垃圾再记录内存。该测试不创建 WebGL 上下文，无法衡量显存。
- 开发时 /check.html 提供 WebGL 能力检查与 320 × 568、680 × 320 两个浏览器视口。测试页会在本机开发站点写入测试路线配置，请用独立开发浏览器环境。生产构建只使用 index.html。

## 示例路线

开发服务器运行后，可打开以下本地示例。端口以 Vite 实际输出为准。

- [翡翠湖 · 晴天巡航](http://localhost:5173/?seed=Sierra&v=2&region=0&time=0&weather=0&car=0&mode=0&view=0) 按 F 开始自动驾驶。
- [暮色薄雾 · 1 km](http://localhost:5173/?seed=84&v=2&region=0&time=1&weather=1&car=2&mode=1&view=1) 使用奶油跑车，远景视角。
- [雪松岭 · 雨夜](http://localhost:5173/?seed=Frost&v=2&region=2&time=2&weather=2&car=1&mode=0&view=2) 使用旅行车，引擎盖视角。

## GitHub Pages

在仓库 Settings → Pages 中选择 GitHub Actions。main 推送或手动触发工作流时，使用 Node 24 安装锁定依赖、检查类型、运行测试、构建并验证静态路径。通过后只上传 dist。拉取请求只执行检查。相对资源路径同时支持域名根路径和项目子路径。可用 npm run build 后执行 node test/check-dist.js 进行本地校验。

## 开源许可

项目原创代码和程序生成的美术按 [MIT](LICENSE) 发布。运行时依赖遵循各自的许可，详见 [第三方声明](public/THIRD-PARTY-NOTICES.txt)。package.json 的 private 字段用于防止误发 npm 包。
