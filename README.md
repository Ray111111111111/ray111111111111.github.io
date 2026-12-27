# 蔡宗睿 · 具身智能与人形机器人

[个人主页](https://ray111111111111.github.io/) · [Sense2Rise](https://ray111111111111.github.io/sense2rise/) · [歌手与游戏](https://ray111111111111.github.io/orbit/#mixtape)

个人站用 React、TypeScript 和 Vite 构建，首页与生活页均预渲染为静态 HTML。主页默认英文，页脚可以切换至[中文](https://ray111111111111.github.io/?lang=zh)。支持移动端。深色主页的作者侧栏、导航与主题变量参考 [Academic Pages](https://github.com/academicpages/academicpages.github.io)，按本项目的 React 结构重新实现。[MIT 许可](licenses/AcademicPages-MIT.txt) 随仓库保留。

## 字体与背景

主页与 Sense2Rise 共用 [night.css](public/night.css)，背景采用 Matt Drenth 的[星空与树林剪影](https://unsplash.com/photos/the-night-sky-with-stars-and-trees-silhouetted-against-a-dark-blue-sky-bBSaP-u_BHo)，按 [Unsplash License](https://unsplash.com/license) 使用。

主页「喜欢的歌手」配图为 Thomas Lamars 拍摄的 [Coldplay 阿姆斯特丹演唱会](https://unsplash.com/photos/concert-lights-illuminate-the-packed-stadium-crowd-sxE-aCP1DjQ)，按 [Unsplash License](https://unsplash.com/license) 使用。

英文标题采用 [Newsreader](https://github.com/productiontype/Newsreader)，正文采用 [Inter](https://github.com/rsms/inter)。两套可变字体的 Latin WOFF2 文件由 Fontsource 提供。授权文件随字体保存在 [public/fonts](public/fonts/)。

## 研究

- [Sense2Rise 算法框架](https://ray111111111111.github.io/sense2rise/#system) 与 [训练计划](https://ray111111111111.github.io/sense2rise/#learn) 聚焦 Unitree G1 桌下爬行与侧卧夹缝脱困。共享 S1 在独立核验下调度 S0-Crawl 和 S0-Gap。两套新策略尚未开始训练。
- [ROOF](https://lu-yidan.github.io/ROOF/) 的论文、真机演示和评测结果可从首页打开。演示为团队项目展示，定量数据以论文评测为准。

## 维护与部署

使用 Node.js 22.13 或更新版本。

```sh
npm ci
npm run dev
npm run build
npm run preview
```

推送 main 后，GitHub Actions 从 .github/workflows/pages.yml 构建并部署 dist-pages/。

- app/page.tsx 与 app/globals.css 维护主页布局和双语文案。
- components/life-media.tsx 负责《遇见》演奏视频、[CS2 相册](https://ray111111111111.github.io/#cs2)的游戏截图、上海 Major 照片和香港 BLAST 视频。素材在 public/media/life/ 下，视频仅在点击后加载，游戏截图按 16∶9 展示。
- [留言板](https://ray111111111111.github.io/#guestbook) 由 components/guestbook.tsx 和对应样式维护。页面按需读取[专用 GitHub 留言串](https://github.com/Ray111111111111/ray111111111111.github.io/issues/1)最近四条公开评论，访客可直接去 GitHub 留言，或先写草稿，复制后在 GitHub 粘贴并确认发布。前端无需访问令牌，草稿只保留在当前页面。
- lib/portfolio.ts 维护联系方式、工作经历与 ROOF 资料。
- components/research.tsx 与 components/project-explorer.tsx 负责学术成果列表和详情弹窗。
- public/sense2rise/ 是独立双语研究页。中英文架构图位于 media/architecture-zh.svg 与 media/architecture-en.svg。默认展示英文正文及英文框架图，使用 [?lang=zh](https://ray111111111111.github.io/sense2rise/?lang=zh) 打开中文版本。语言切换保留章节位置。
- orbit/ 保留音乐和游戏的交互展示，使用 [Liquid Glass React](https://github.com/rdev/liquid-glass-react) 与 [Motion](https://github.com/motiondivision/motion)。首页歌手链接通过 artist 参数选中推荐曲目，收听链接指向官方平台。
- 学校标识来自香港大学和浙江大学官网，游戏图片来自 Steam 官方商店。论文、研究图示、视频、学校标识和第三方素材权利归各自作者与权利人所有。

## MECH6045 课程作业 /mech6045/

独立的 NanoFab Studio 互动实验页位于 `public/mech6045/`，构建时原样复制到 GitHub Pages。包含光学分辨、AFM 扫描、NIST 真实数据测量、扫描对比、光刻修正和剂量对比，标注课程与作者。页面提供 12 页演示稿 PDF、PowerPoint、含源码的离线作业包和基准 CSV。模型脚本沿用本地课程项目，保留 NIST 数据来源、字体和图标许可，以及 AI 辅助说明。演示稿的网页入口已改为公开地址。静态资源和下载链接携带内容版本，以便更新后加载最新文件。
