const one = id => document.getElementById(id);
const all = sel => document.querySelectorAll(sel);
const chinese = new URLSearchParams(location.search).get("lang") === "zh";
const t = (en, zh) => chinese ? zh : en;
const root = location.protocol === "file:" ? "https://ray111111111111.github.io/" : "../";
one("author").href = root + t("", "?lang=zh");
one("home").href = one("author").href + "#projects";
if (chinese) {
  document.documentElement.lang = "zh-CN";
  document.title = "Sense2Rise · 人形机器人桌下与夹缝脱困";
  document.querySelector('meta[name="description"]').content = "蔡宗睿的 Sense2Rise 研究项目。了解宇树 G1 如何在桌下转向爬出，或在沙发与墙之间换撑站起。含算法框架、网络结构与两段仿真回放。";
  all("[data-zh]").forEach(el => el.textContent = el.dataset.zh);
  all("[data-alt-zh]").forEach(el => el.alt = el.dataset.altZh);
  all("[data-aria-zh]").forEach(el => el.setAttribute("aria-label",el.dataset.ariaZh));
  one("lang").textContent = "English";
  one("lang").lang = "en";
  one("lang").setAttribute("aria-label","Switch to English");
}
one("lang").onclick = () => {
  const dest = new URL(location.href);
  if (chinese) dest.searchParams.delete("lang");
  else dest.searchParams.set("lang","zh");
  location.href = dest.href;
};

const player = one("player"), video = player.querySelector("video");
const clips = {
  table: {
    steps: [[0,"First turn","首次转向"],[3,"Crawl","连续爬行"],[10.5,"Second turn","再次转向"],[16.7,"Rise","起身站稳"]],
    note: t("55 cm clearance. The clip shows 40.88 s of simulation at 2× speed. The chapter times refer to video playback.",
      "桌底净高 55 cm。40.88 秒仿真以 2 倍速播放，章节时间按视频进度计算。")
  },
  gap: {
    steps: [[0,"Brace","支撑"],[0.8,"Reach","搭手"],[3.6,"Push","蹬伸"],[6.6,"Hold","站稳"]],
    note: t("38 cm gap. G1 faces the sofa in a preset crouch. The side and overhead views show the same trial. The cover illustration depicts the wider research scenario.",
      "夹缝宽 38 cm。侧视和俯视来自同一次试验。封面展示侧卧受困场景，视频从面朝沙发的预设屈膝支撑姿态开始。")
  }
};
all(".replay").forEach(button => button.onclick = () => {
  const id = button.dataset.case, clip = clips[id];
  one("clip-name").textContent = one(id+"-title").textContent;
  one("clip-info").textContent = clip.note;
  video.dataset.scene = id;
  video.src = one(id).querySelector(".direct").href;
  video.setAttribute("aria-label",one("clip-name").textContent);
  one("chapters").replaceChildren(...clip.steps.map(([seconds,en,zh]) => {
    const mark = document.createElement("button");
    mark.textContent = seconds.toFixed(1) + "s　" + t(en,zh);
    mark.onclick = () => {
      video.currentTime = seconds;
      video.play().catch(() => {});
    };
    return mark;
  }));
  player.showModal();
  video.play().catch(() => {});
});
video.ontimeupdate = () => {
  const id = video.dataset.scene || "table";
  const steps = clips[id].steps;
  all("#chapters button").forEach((b,i) => {
    const active = steps[i] && video.currentTime >= steps[i][0] && video.currentTime < (steps[i+1]?.[0] ?? Infinity);
    b.setAttribute("aria-current",active ? "step" : "false");
  });
};
player.onclose = () => { video.pause(); video.removeAttribute("src"); video.load(); };
all("dialog").forEach(dialog => {
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  };
});
const aliases = {film:"system", ablation:"progress", geometry:"curriculum", training:"learn", method:"learn"};
if (Object.hasOwn(aliases,location.hash.slice(1))) location.replace("#"+aliases[location.hash.slice(1)]);

const sections = [...all('.toc a')].map(link => [link,one(link.hash.slice(1))]);
function markSection() {
  const current = sections.filter(([,section]) => section.getBoundingClientRect().top <= 110).pop() || sections[0];
  for(const pair of sections) {
    const link = pair[0];
    if (pair === current) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
markSection();
window.addEventListener('scroll',markSection,{passive:true});
window.addEventListener('resize',markSection,{passive:true});
