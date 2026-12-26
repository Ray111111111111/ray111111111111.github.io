import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, Gamepad2, Piano, Play, X } from "lucide-react";
import type { Language } from "@/lib/portfolio";

const folder = "./media/life/";
const poster = folder + "yu-jian.jpg";

export function LifeMedia({ language }: { language: Language }) {
  const t = (zh: string, en: string) => language === "zh" ? zh : en;
  const screenshots = [
    {
      id: "nuke", title: t("核子危机 · 外场", "Nuke · Outside"),
      alt: t("核子危机外场，紫色手套和蓝绿色蝴蝶刀", "Purple gloves and a turquoise butterfly knife outside on Nuke"),
    },
    {
      id: "silver", title: t("银色搭配", "Silver loadout"),
      alt: t("夜色下的银色蝴蝶刀和手套", "A silver butterfly knife and matching gloves against the night sky"),
    },
  ];
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<"piano" | number | null>(null);
  const [preview, setPreview] = useState<{src: string; width: number; left: number; top: number} | null>(null);
  const photo = typeof active === "number" ? screenshots[active] : null;
  const title = t("孙燕姿《遇见》", "Yu Jian (遇见) · Stefanie Sun");

  function showPreview(button: HTMLButtonElement, src: string) {
    if (dialog.current?.open) return;
    const rect = button.getBoundingClientRect();
    const ratio = src === poster ? 9/16 : 16/9;
    const above = rect.top - 26;
    const below = window.innerHeight - rect.bottom - 26;
    const width = Math.min(src === poster ? 162 : 336, window.innerWidth - 32, Math.max(above, below) * ratio);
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

  function changePhoto(step: number) {
    if (typeof active === "number") setActive((active + step + screenshots.length) % screenshots.length);
  }

  return <div className="notes memories">
    <h3><Piano size={18}/>{t("钢琴初学者", "Beginner pianist")}</h3>
    <p>{t("最近在学钢琴和吉他。这段弹的是孙燕姿的《遇见》，如果节奏忽快忽慢，就当是我的即兴发挥吧。", "I’m learning both piano and guitar. Here’s my take on Stefanie Sun’s “Yu Jian.” If the tempo wanders, let’s call it artistic license.")}</p>
    <button className="memory-button piano-clip" {...trigger("piano", poster)}
      aria-label={t("播放钢琴翻弹《遇见》","Play my piano cover of Yu Jian")}>
      {thumbnail(poster)}
      <span className="play-mark"><Play size={15} fill="currentColor"/></span>
      <span>{title}<small>{t("钢琴翻弹", "Piano cover")} · 1:34</small></span>
    </button>
    <h3><Gamepad2 size={18}/>{t("以前常玩 CS2", "A former CS2 regular")}</h3>
    <p>{t("以前断断续续玩了两千多个小时的 CS2。已经很久没打了，倒是还留着几张当时的截图。", "I’ve logged over 2,000 hours in CS2. It’s been a long time since my last match, but I still have the screenshots.")}</p>
    <div className="cs-shots">
      {screenshots.map((shot, index) => {
        const src = folder + shot.id + "-preview.webp";
        return <button key={shot.id} className="memory-button cs-shot" {...trigger(index, src)}
          aria-label={t("放大截图 · ", "Enlarge screenshot · ") + shot.title}>
          {thumbnail(src)}
          <span>{shot.title}<Expand size={13}/></span>
        </button>;
      })}
    </div>

    <dialog ref={dialog} className="memory-viewer" data-kind={active === "piano" ? "piano" : "photo"}
      aria-labelledby="memory-title" onClose={() => { setActive(null); setPreview(null); }}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}
      onKeyDown={e => {
        if (!photo || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
        e.preventDefault();
        changePhoto(e.key === "ArrowLeft" ? -1 : 1);
      }}>
      <div className="memory-tools">
        <span id="memory-title" aria-live="polite">{photo?.title ?? title}</span>
        {photo && <>
          <button onClick={() => changePhoto(-1)} aria-label={t("上一张","Previous screenshot")}><ChevronLeft/></button>
          <span>{Number(active) + 1} / {screenshots.length}</span>
          <button onClick={() => changePhoto(1)} aria-label={t("下一张","Next screenshot")}><ChevronRight/></button>
        </>}
        <button onClick={() => dialog.current?.close()} aria-label={t("关闭","Close")}><X/></button>
      </div>
      {active === "piano" && <video src={folder + "yu-jian.mp4"} poster={poster} controls autoPlay playsInline aria-label={title}/>}
      {photo && <img key={photo.id} src={folder + photo.id + ".webp"} alt={photo.alt}/>}
    </dialog>
  </div>;
}
