const one = id => document.getElementById(id);
const chinese = new URLSearchParams(location.search).get("lang") === "zh";
if (chinese) {
  document.documentElement.lang = "zh-CN";
  document.title = "Sense2Rise · 人形机器人桌下与夹缝脱困";
  document.querySelector('meta[name="description"]').content = "蔡宗睿的 Sense2Rise 研究项目。用共享 S1 和独立的 S0-Crawl、S0-Gap 研究 G1 如何从桌下爬出，或从沙发与墙之间脱身。";
  document.querySelectorAll("[data-zh]").forEach(el => el.textContent = el.dataset.zh);
  document.querySelectorAll("[data-alt-zh]").forEach(el => el.alt = el.dataset.altZh);
  document.querySelectorAll(".chart").forEach(x => x.src = "media/architecture-zh.svg");
  document.querySelectorAll(".vector").forEach(x => x.href = "media/architecture-zh.svg");
  one("home").href = "../?lang=zh#projects";
  one("author").href = "../?lang=zh";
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
const viewer = one("viewer"), scrollArea = one("scroll");
one("zoom").onclick = () => {
  viewer.showModal();
  scrollArea.classList.remove("expanded");
  scrollArea.scrollTo({top:0,left:0});
};
one("close").onclick = () => viewer.close();
viewer.onclick = e => { if(e.target === viewer) viewer.close(); };
one("scale").onclick = scrollArea.querySelector("img").onclick = () => {
  const x = (scrollArea.scrollLeft + scrollArea.clientWidth / 2) / scrollArea.scrollWidth;
  const y = (scrollArea.scrollTop + scrollArea.clientHeight / 2) / scrollArea.scrollHeight;
  scrollArea.classList.toggle("expanded");
  scrollArea.scrollTo({left:x*scrollArea.scrollWidth-scrollArea.clientWidth/2,top:y*scrollArea.scrollHeight-scrollArea.clientHeight/2});
};
// Preserve old research bookmarks without serving the former walkthrough.
const aliases = {film:"system", ablation:"progress", geometry:"curriculum", training:"learn"};
if (Object.hasOwn(aliases,location.hash.slice(1))) location.replace("#"+aliases[location.hash.slice(1)]);
