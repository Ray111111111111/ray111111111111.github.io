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
  all(".diagram .chart").forEach(el => el.src = el.src.replace("-en.svg","-zh.svg"));
  all(".diagram .vector").forEach(el => el.href = el.href.replace("-en.","-zh."));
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

const network = document.querySelector("#network .zoom");
const focusButtons = all("[data-focus]");
function focusNetwork(id) {
  network.dataset.active = id;
  network.parentElement.scrollLeft = 0;
  focusButtons.forEach(b => b.setAttribute("aria-pressed",String(b.dataset.focus === id)));
  all("[data-detail]").forEach(p => p.hidden = p.dataset.detail !== id);
}
focusButtons.forEach(b => b.onclick = () => {
  focusNetwork(b.dataset.focus);
  const controls = b.parentElement;
  if (one("explain").getBoundingClientRect().bottom > innerHeight || controls.getBoundingClientRect().top < 72) {
    controls.scrollIntoView({block:"start"});
  }
});

const viewer = one("viewer"), area = one("scroll"), canvas = area.querySelector("img");
all(".diagram").forEach(fig => {
  const button = fig.querySelector(".zoom");
  button.onclick = fig.querySelector(".open").onclick = () => {
    const img = fig.querySelector(".chart");
    canvas.src = one("full").href = img.src;
    canvas.alt = img.alt;
    canvas.width = img.width;
    area.classList.remove("expanded");
    viewer.showModal();
    area.scrollTo({top:0,left:0});
    if (button.dataset.active && button.dataset.active !== "all") {
      const y = {rank:.235,shared:.62,gap:.89}[button.dataset.active];
      area.scrollTop = area.scrollHeight * y - area.clientHeight / 2;
    }
  };
});
one("scale").onclick = canvas.onclick = () => {
  const x = (area.scrollLeft + area.clientWidth / 2) / area.scrollWidth;
  const y = (area.scrollTop + area.clientHeight / 2) / area.scrollHeight;
  area.classList.toggle("expanded");
  area.scrollTo({left:x * area.scrollWidth - area.clientWidth/2,top:y * area.scrollHeight - area.clientHeight/2});
};

const player = one("player"), video = player.querySelector("video");
const clips = {
  table: {
    steps: [[0,"Turn","转向"],[4,"Crawl","前爬"],[28.16,"Kneel","转跪"],[32.92,"Rise","站起"]],
    note: t("38 cm clearance. The cover is an illustration. The replay begins with forearm support. The turn, five crawls and rise follow a preset order.",
      "封面为生成的场景示意图。桌底净高 38 cm，从前臂支撑开始。转向、五段前爬和起身的顺序预先指定。")
  },
  gap: {
    steps: [[0,"Brace","撑住靠背"],[7,"Tuck legs","收腿"],[11,"Transfer","换撑"],[14,"Stand","站稳"]],
    note: t("The cover is an illustration. The replay hides the near wall for visibility. Red flags mark contact or limit events. The v2 test allows a supported finish.",
      "封面为生成的场景示意图。回放隐藏近侧墙体，方便观察换撑。红色提示标记接触或越限事件，v2 判据允许扶靠站稳。")
  }
};
all(".replay").forEach(button => button.onclick = () => {
  const id = button.dataset.case, clip = clips[id];
  one("clip-name").textContent = one(id+"-title").textContent;
  one("clip-info").textContent = clip.note;
  video.src = "media/" + id + "-sequence.mp4";
  video.setAttribute("aria-label",one("clip-name").textContent);
  one("chapters").replaceChildren(...clip.steps.map(([seconds,en,zh]) => {
    const mark = document.createElement("button");
    mark.textContent = "00:" + String(Math.floor(seconds)).padStart(2,"0") + "　" + t(en,zh);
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
  const id = video.getAttribute("src")?.includes("gap-") ? "gap" : "table";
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
