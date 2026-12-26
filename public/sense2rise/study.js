const one = id => document.getElementById(id);
const url = new URL(location.href);
const english = url.searchParams.get("lang") === "en";
if (english) {
  document.documentElement.lang = "en";
  document.title = "Sense2Rise · Humanoid recovery under tables and in narrow gaps";
  document.querySelectorAll("[data-en]").forEach(el => el.textContent = el.dataset.en);
  document.querySelectorAll("[data-alt]").forEach(el => el.alt = el.dataset.alt);
  document.querySelectorAll(".chart").forEach(x => x.src = "media/architecture-en.svg");
  document.querySelectorAll(".vector").forEach(x => x.href = "media/architecture-en.svg");
  one("home").href = "../?lang=en#projects";
  one("author").href = "../?lang=en";
  one("lang").textContent = "中文";
  one("lang").setAttribute("aria-label","切换成中文");
}
one("lang").onclick = () => {
  const dest = new URL(location.href);
  if (english) dest.searchParams.delete("lang");
  else dest.searchParams.set("lang","en");
  location.href = dest.href;
};
const viewer = one("viewer"), scrollArea = one("scroll");
one("zoom").onclick = () => {
  viewer.showModal();
  scrollArea.classList.remove("expanded");
  scrollArea.scrollTo({top:0,left:(scrollArea.scrollWidth-scrollArea.clientWidth)/2});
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
