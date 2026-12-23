# 蔡宗睿 · 具身智能与人形机器人

中英文个人主页，集中展示 Sense2Rise、ROOF、AMP 与 HoST，保留论文、项目演示和评测详情。教育和经历按时间整理，生活部分使用个人照片、原创插画和五首歌的官方收听链接。

React 19.2.6、Tailwind CSS 4.2.1、Lucide，使用 Vite 构建。页面预渲染为静态 HTML，交互由 React 接管，无 AI 对话、后端或密钥要求。

## 本地运行

需要 Node.js 22.13 或更新版本。

```sh
npm ci
npm run dev
npm run build
npm run preview
```

构建输出为 `dist-pages/`。媒体与论文使用相对路径，支持 GitHub 用户网站、项目网站及自定义域名。

## 发布

仓库 Settings → Pages → Source 选择 GitHub Actions。推送 main 后，由 `.github/workflows/pages.yml` 构建并部署。

## 内容维护

- `lib/portfolio.ts`：联系信息、实习与项目事实。
- `app/page.tsx`：页面结构、中英文、项目详情。
- `app/globals.css`：样式与响应式布局。
- `public/media/`：项目视频与封面。
- `public/paper/`：最终论文及论文图片。

ROOF 的定量结果以最终论文评测为准，万圣节 Demo 为团队项目展示。论文状态为在投；超维动力沿用原计划日期，尚未更新实际任职状态。素材与论文版权归原作者及团队所有；仓库公开不代表授予研究素材再分发许可。

## Sense2Rise 项目页

`public/sense2rise/` 随个人站发布。v6.0 聚焦智元灵犀 X2 桌下脱困，用单桌、箱椅封堵、局部限高与连桌通道检验技能交接预测、主动调姿观察和长期出口记忆。页面提供双语图与视频、支撑配对、抬胸对照和边界判断示意。尚无动态策略成绩。

[框架图](https://ray111111111111.github.io/sense2rise/#system) · [地图课程](https://ray111111111111.github.io/sense2rise/#curriculum) · [策略训练](https://ray111111111111.github.io/sense2rise/#learn) · [双语视频](https://ray111111111111.github.io/sense2rise/#film)

示意图基于 [AgibotTech X2](https://github.com/AgibotTech/agibot_x2_urdf) 模型渲染，使用 [FigGenie](https://github.com/Sleepy-Avacado/FigGenie-paper-diagram-skill) 排版。模型、图标和字体许可随附于 [项目页](public/sense2rise/licenses/)。

- `components/research.tsx` 管理主页学术成果和项目入口。
- `components/illustrations.tsx` 绘制手写字标、纸飞机和歌单插画。
- `orbit/lifestyle.ts` 为两版网页提供相同的歌单和收听链接。

## 官方项目与学校标识

ROOF 项目主页：https://lu-yidan.github.io/ROOF/

学校标识仅用于如实说明教育经历，保留原始配色和比例。香港大学校徽来自 https://www.hku.hk/ 的官方图标；浙江大学校徽来自 https://www.zju.edu.cn/ 的学校标识页面。标识版权归各学校所有。

## 清新毛玻璃生活版 /orbit/

新版本使用 Liquid Glass React（弹性与玻璃高光）和 Motion（界面过渡），保留简洁版 /。两个页面分别构建和预渲染，共用现有研究资料。可切换研究项目、展开评测、切换兴趣卡片、暂停磁带滚动、选择歌手和 Steam 游戏，以及切换低动态模式。

音乐磁带为原创 HTML/CSS 视觉设计。代表曲目及官方链接由 Apple Music / Spotify 核对；并非声称某首歌在所有平台均排名第一。尚未收到用户提供的 MP3，因此 audio 字段为空，页面明确显示音源待添加，仅提供官方收听入口，不自动请求不存在的音频。收到可用于公开播放的文件后，将文件放到 public/orbit/music/，并在 orbit/lifestyle.ts 的 audio 填写对应 URL。

游戏与 CS2 2000＋小时由本人提供，其他游戏不填写时长；游戏图片来自各自的 Steam 官方商店页面。Steam 应用 ID：730、105600、289070、413150。

开源来源：https://github.com/rdev/liquid-glass-react ，https://github.com/motiondivision/motion 。许可全文位于 licenses/。游戏、学校和音乐名称及素材权利归各权利人。

视觉参考与组件来源：rdev/liquid-glass-react（MIT）。使用浅色渐层、通透玻璃卡片、柔和阴影与圆角分段控件。保留组件的悬停弹性与高光，以原生 CSS backdrop-filter 实现磨砂效果，避免 SVG 位移滤镜在部分浏览器出现发灰或溢出。玻璃组件仅在客户端挂载，服务器预渲染时使用静态玻璃卡片。

## 交互与演示维护

简洁版项目弹窗由 components/project-explorer.tsx 管理，支持前后项目切换，以及概览、方法、评测三个页签；页签支持方向键、Home / End 导航。首页导航随滚动更新当前章节。

生活版的全屏雾色背景使用 CSS 渐层与缓慢位移动画，配色与玻璃卡片、字体、按钮共用青绿主题变量。低动态开关和系统减少动态效果偏好都能暂停背景；不加载额外的背景视频或外部素材。

两个版本共享 public/media/amp-guided-four-windows.mp4（用户提供的 model_22899 guided 四窗口回放，10 秒、2560 × 1440、H.264）。视频只调整了网页渐进加载所需的封装顺序，没有重新压缩画质；封面取自该视频第 2 秒。

## MECH6045 课程作业 /mech6045/

独立的 NanoFab Studio 互动实验页位于 `public/mech6045/`，构建时原样复制到 GitHub Pages。包含光学分辨、AFM 扫描、NIST 真实数据测量、扫描对比、光刻修正和剂量对比，标注课程与作者。页面提供 12 页演示稿 PDF、PowerPoint、含源码的离线作业包和基准 CSV。模型脚本沿用本地课程项目，保留 NIST 数据来源、字体和图标许可，以及 AI 辅助说明。演示稿的网页入口已改为公开地址。静态资源和下载链接携带内容版本，以便更新后加载最新文件。
