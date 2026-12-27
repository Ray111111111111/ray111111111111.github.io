import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, Gamepad2, Piano, Play, X } from "lucide-react";
import type { Language } from "@/lib/portfolio";

const folder = "./media/life/";
const poster = folder + "yu-jian.jpg";

export function LifeMedia({ language }: { language: Language }) {
  const t = (zh: string, en: string) => language === "zh" ? zh : en;
  const gallery = [
    {
      id: "shanghai", kind: "photo", title: t("2024 上海 Major", "Shanghai Major 2024"),
      preview: folder + "shanghai.jpg", ratio: 4/3,
      alt: t("从上海 Major 观众席望向大屏幕，前排是两杯饮料和一桶爆米花", "The Shanghai Major stage from my seat, with two drinks and popcorn in the foreground"),
    },
    {
      id: "hong-kong", kind: "video", title: t("2026 香港 BLAST", "BLAST Hong Kong 2026"),
      preview: folder + "hong-kong.jpg", ratio: 9/16,
      alt: t("香港 BLAST Rivals 的选手登场，台下观众举起手机", "Players walking on stage at BLAST Rivals in Hong Kong"),
    },
    {
      id: "nuke", kind: "screen", preview: folder + "nuke-preview.webp", ratio: 16/9, title: t("核子危机 · 外场", "Nuke · Outside"),
      alt: t("核子危机外场，紫色手套和蓝绿色蝴蝶刀", "Purple gloves and a turquoise butterfly knife outside on Nuke"),
    },
    {
      id: "silver", kind: "screen", preview: folder + "silver-preview.webp", ratio: 16/9, title: t("银色搭配", "Silver loadout"),
      alt: t("夜色下的银色蝴蝶刀和手套", "A silver butterfly knife and matching gloves against the night sky"),
    },
  ];
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<"piano" | number | null>(null);
  const [preview, setPreview] = useState<{src: string; width: number; left: number; top: number} | null>(null);
  const item = typeof active === "number" ? gallery[active] : null;
  const clip = active === "piano" ? "yu-jian" : item?.kind === "video" ? item.id : null;
  const title = t("孙燕姿《遇见》", "Yu Jian (遇见) · Stefanie Sun");

  function showPreview(button: HTMLButtonElement, src: string) {
    if (dialog.current?.open) return;
    const rect = button.getBoundingClientRect();
    const ratio = gallery.find(entry => entry.preview === src)?.ratio ?? 9/16;
    const above = rect.top - 26;
    const below = window.innerHeight - rect.bottom - 26;
    const width = Math.min(ratio < 1 ? 162 : 336, window.innerWidth - 32, Math.max(above, below) * ratio);
    if (width < 90) return;
    const height = width / ratio;
    const left = Math.min(window.innerWidth - width - 16, Math.max(16, rect.left + (rect.width - width)/2));
    const top = above >= height ? rect.top - height - 12 : rect.bottom + 12;
    // Anchor to the trigger so the preview follows the page while scrolling.
    setPreview({src, width, left: left - rect.left, top: top - rect.top});
  }

  function trigger(item: "piano" | number, src: string) {
    return {
      "aria-haspopup": "dialog" as const,
      onPointerEnter: (event: React.PointerEvent<HTMLButtonElement>) => {
        if (event.pointerType === "mouse") showPreview(event.currentTarget, src);
      },
      onFocus: (event: React.FocusEvent<HTMLButtonElement>) => {
        if (event.currentTarget.matches(":focus-visible")) showPreview(event.currentTarget, src);
      },
      onBlur: () => setPreview(null),
      onPointerLeave: () => setPreview(null),
      onKeyDown: (event: React.KeyboardEvent) => { if (event.key === "Escape") setPreview(null); },
      onClick: () => {
        setPreview(null);
        setActive(item);
        dialog.current?.showModal();
      },
    };
  }

  function thumbnail(src: string) {
    return <>
      <img className="memory-thumb" loading="lazy" src={src} alt=""/>
      {preview?.src === src && <img className="memory-preview" src={src} alt=""
        style={{width: preview.width, left: preview.left, top: preview.top}}/>}
    </>;
  }

  function changeMedia(step: number) {
    if (typeof active === "number") setActive((active + step + gallery.length) % gallery.length);
  }

  return <div className="notes memories">
    <h3><Piano size={18}/>{t("钢琴初学者", "Beginner pianist")}</h3>
    <p>{t("最近在学钢琴和吉他。这段弹的是孙燕姿的《遇见》，如果节奏忽快忽慢，就当是我的即兴发挥吧。", "I’m learning both piano and guitar. Here’s my take on Stefanie Sun’s “Yu Jian.” If the tempo wanders, let’s call it artistic license.")}</p>
    <button className="memory-button piano-clip" {...trigger("piano", poster)}
      aria-label={t("播放钢琴翻弹《遇见》","Play my piano cover of Yu Jian")}>
      {thumbnail(poster)}
      <span className="play-mark"><Play size={15} fill="currentColor"/></span>
      <span>{title}<small>{t("钢琴翻弹", "Piano cover")} · 1:35</small></span>
    </button>
    <h3 id="cs2"><Gamepad2 size={18}/>{t("CS2 观众席首发", "CS2, now on spectator duty")}</h3>
    <p>{t("CS2 玩了两千多个小时，已经很久没上线了。后来去上海和香港看比赛，我的准星总算稳了。每次伸手都能精准命中爆米花桶。", "I’ve logged 2,000+ hours in CS2 but haven’t played in ages. At the Shanghai and Hong Kong tournaments, I finally found my best position. In the stands, next to the popcorn.")}</p>
    <div className="cs-shots">
      {gallery.map((shot, index) => {
        const video = shot.kind === "video";
        return <button key={shot.id} className="memory-button cs-shot" data-kind={shot.kind}
          {...trigger(index, shot.preview)}
          aria-label={(video ? t("播放现场视频", "Play live video") : t("查看大图", "Enlarge photo")) + " · " + shot.title}>
          {thumbnail(shot.preview)}
          {video && <span className="clip-badge"><Play size={11} fill="currentColor"/>0:48</span>}
          <span className="shot-title">{shot.title}{video ? <Play size={13}/> : <Expand size={13}/>}</span>
        </button>;
      })}
    </div>

    <dialog ref={dialog} className="memory-viewer" data-kind={clip ? "video" : item?.kind}
      aria-labelledby="memory-title" onClose={() => { setActive(null); setPreview(null); }}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}
      onKeyDown={e => {
        if (!item || e.target instanceof HTMLVideoElement || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
        e.preventDefault();
        changeMedia(e.key === "ArrowLeft" ? -1 : 1);
      }}>
      <div className="memory-tools">
        <span id="memory-title" aria-live="polite">{item?.title ?? title}</span>
        {item && <>
          <button onClick={() => changeMedia(-1)} aria-label={t("上一个","Previous item")}><ChevronLeft/></button>
          <span>{Number(active) + 1} / {gallery.length}</span>
          <button onClick={() => changeMedia(1)} aria-label={t("下一个","Next item")}><ChevronRight/></button>
        </>}
        <button onClick={() => dialog.current?.close()} aria-label={t("关闭","Close")}><X/></button>
      </div>
      {clip && <video key={clip} src={folder + clip + ".mp4"} poster={item?.preview ?? poster}
        controls autoPlay playsInline aria-label={item?.title ?? title}/>}
      {item && !clip && <img key={item.id} src={item.kind === "screen" ? folder + item.id + ".webp" : item.preview} alt={item.alt}/>}
    </dialog>
  </div>;
}
