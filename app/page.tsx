"use client";

import { useEffect, useState } from "react";
import { ArrowUp, ArrowUpRight, Check, ChevronDown, Copy, Headphones, Languages, Mail, Menu, X } from "lucide-react";
import { CONTACT, experiences, type Language } from "@/lib/portfolio";
import { mixtape } from "../orbit/lifestyle";
import { Research } from "@/components/research";
import { Cover, Flight, Wordmark } from "@/components/illustrations";

const links = [
  ["home", "关于我", "About"],
  ["projects", "学术成果", "Research"],
  ["experience", "教育与经历", "Experience"],
  ["life", "生活", "Life"],
];
const schools = [
  { id: "hku", name: "香港大学", en: "The University of Hong Kong", course: "机械工程硕士在读", courseEn: "Master’s in Mechanical Engineering", dates: "2026.08 — 2027.08" },
  { id: "zju", name: "浙江大学", en: "Zhejiang University", course: "车辆工程 · 工学学士", courseEn: "BEng in Vehicle Engineering", dates: "2022.07 — 2026.06" },
];

export default function Home() {
  const [lang, setLang] = useState<Language>("zh");
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState("home");
  const [filter, setFilter] = useState("all");
  const [copied, setCopied] = useState(false);
  const t = (zh: string, en: string) => lang === "zh" ? zh : en;

  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    document.title = lang === "zh" ? "蔡宗睿 Zongrui Cai · 具身智能" : "Zongrui Cai · Embodied AI";
  }, [lang]);

  useEffect(() => {
    const sections = links.map(([id]) => document.getElementById(id)!);
    function update() {
      const last = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3;
      const visible = sections.filter(section => section.getBoundingClientRect().top <= 145);
      setActive(last ? "life" : visible.at(-1)?.id || "home");
    }
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setMenu(false); };
    window.addEventListener("keydown", escape);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("keydown", escape);
    };
  }, []);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(CONTACT.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = "mailto:" + CONTACT.email;
    }
  }

  function heading(zh: string, en: string) {
    return <h2 className="section-title">{t(zh, en)}<em>{t(en, zh)}</em></h2>;
  }

  return <>
    <a className="skip-link" href="#main">{t("跳到正文", "Skip to content")}</a>
    <header>
      <div className="wrap topbar">
        <a className="signature" href="#home" aria-label={t("蔡宗睿首页", "Zongrui Cai home")} onClick={() => setMenu(false)}><Wordmark/></a>
        <nav id="nav" className={menu ? "open" : ""} aria-label={t("主导航","Main navigation")}>
          {links.map(([id, zh, en]) =>
            <a key={id} href={"#" + id} aria-current={active === id ? "location" : undefined} onClick={() => setMenu(false)}>{t(zh, en)}</a>
          )}
        </nav>
        <button className="language" onClick={() => {setLang(lang === "zh" ? "en" : "zh"); setMenu(false);}} aria-label={t("Switch to English", "切换成中文")}><Languages size={16}/>{t("EN","中文")}</button>
        <button className="menu" aria-label={t("切换导航", "Toggle navigation")} aria-expanded={menu} aria-controls="nav" onClick={() => setMenu(!menu)}>{menu ? <X/> : <Menu/>}</button>
      </div>
    </header>
    <main className="wrap" id="main" onClick={() => setMenu(false)}>
      <section id="home">
        <div className="intro">
          <h1>{t("蔡宗睿", "Zongrui Cai")}<span>{t("Zongrui Cai", "蔡宗睿")}</span></h1>
          <p>{t("你好，我是宗睿。我在香港大学读机械工程硕士，本科在浙江大学学车辆工程。","Hi, I’m Zongrui. I’m pursuing a master’s in Mechanical Engineering at the University of Hong Kong. I studied Vehicle Engineering at Zhejiang University.")}</p>
          <p><strong>{t("具身智能", "Embodied AI")}</strong>{t("是我热爱并想长期投入的方向。在 HKU ArcLab，我用强化学习研究人形机器人的运动控制。最近我一直在想，机器人跌倒在桌子底下时，怎么才能找到出口，给自己腾出站起来的空间？"," is where I want to build my career. At HKU ArcLab, I study humanoid movement through reinforcement learning. Lately I’ve been wondering how a robot that falls under a table can find its way out and make room to stand.")}</p>
          <div className="social">
            <span><a href={"mailto:" + CONTACT.email}><Mail size={17}/>{CONTACT.email}</a>
              <button className="copy" onClick={copyEmail} title={t("复制邮箱","Copy email")} aria-label={t("复制邮箱","Copy email")}>{copied ? <Check size={15}/> : <Copy size={14}/>}</button>
              <small role="status">{copied && t("已复制", "Copied")}</small>
            </span>
            <a href={CONTACT.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={16}/></a>
          </div>
        </div>
        <figure className="portrait">
          <img src="./media/zongrui-cai.jpg" width="960" height="1440" alt={t("蔡宗睿在浙江大学校门前的毕业照","Zongrui in graduation robes at Zhejiang University")} fetchPriority="high"/>
          <Flight/>
        </figure>
      </section>

      <section id="projects">
        {heading("学术成果", "Research")}
        <Research language={lang}/>
      </section>

      <section id="experience">
        {heading("教育与经历", "Experience")}
        <div id="education">{schools.map(s => <article key={s.id}>
          <img loading="lazy" width="53" height="56" src={"./education/" + s.id + ".png"} alt=""/>
          <div>
            <h3>{t(s.name, s.en)}</h3><p>{t(s.course, s.courseEn)}</p>
            <small>{s.dates}{s.id === "hku" && t("（预计）", " (expected)")}</small>
          </div>
        </article>)}</div>
        <div className="filter" role="group" aria-label={t("筛选经历","Filter experience")}>
          {[["all","全部","All"],["research","研究","Research"],["internship","实习","Internships"]].map(([key,zh,en]) =>
            <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>{t(zh,en)}</button>
          )}
        </div>
        {experiences.filter(e => filter === "all" || e.kind === filter).map(e =>
          <details key={e.id}>
            <summary>
              <strong>{t(e.company,e.companyEn)}</strong>
              <span>{t(e.title,e.titleEn)}</span>
              <small>{t(e.date,e.dateEn)}</small>
              <ChevronDown size={16}/>
            </summary>
            <p>{t(e.text,e.textEn)}</p>
          </details>
        )}
      </section>

      <section id="life">
        {heading("生活", "Beyond research")}
        <div className="personal">
          <div className="notes">
            <h3>{t("在学吉他，也在学钢琴","Guitar and piano")}</h3>
            <p>{t("听惯了周杰伦的《晴天》和孙燕姿的《遇见》，现在也想试着自己弹。吉他和钢琴都还在学，我很好奇，同一段旋律换一种乐器，会听出什么不同。","I’ve listened to Jay Chou’s 晴天 and Stefanie Sun’s 遇见 so often that I’d love to play them myself. I’m learning guitar and piano, curious about how the same melody changes between them.")}</p>
            <h3>{t("我的长期主义", "Thinking long term")}</h3>
            <p>{t("我喜欢健身，也关注价值投资。认真做完今天的每一组动作，耐心读懂一家公司的生意，这两件事都让我学着把眼光放远一点。","I enjoy working out and studying value investing. Getting through today’s sets and taking the time to understand a business both teach me patience.")}</p>
            <h3>{t("想去环游世界","A trip around the world")}</h3>
            <p>{t("我性格随和，喜欢听别人聊自己热爱的事。我的梦想是环游世界，去不同的城市走走，也听听当地人爱听的歌。","I’m easygoing and like hearing people talk about what they love. I dream of travelling around the world, wandering through new cities and hearing the songs people love there.")}</p>
          </div>
          <div className="music">
            <h3><Headphones size={19}/>{t("我喜欢的歌","Songs I love")}</h3>
            {mixtape.map(track =>
              <a key={track.id} href={track.listen} target="_blank" rel="noreferrer" title={track.listen.includes("spotify") ? "Spotify" : "Apple Music"}>
                <Cover track={track}/><span>{track.song}<small>{track.artist}</small></span><ArrowUpRight size={16}/>
              </a>
            )}
            <a className="more" href="./orbit/#mixtape">{t("看看我的音乐和游戏","More music and games")}<ArrowUpRight size={15}/></a>
          </div>
        </div>
      </section>
    </main>
    <footer id="contact">
      <div className="wrap"><span>© 2026 {t("蔡宗睿", "Zongrui Cai")}</span>
        <a href={"mailto:" + CONTACT.email}>{t("给我写信", "Email me")}<Mail size={15}/></a>
        <a href="#home">{t("回到顶部","Back to top")}<ArrowUp size={15}/></a>
      </div>
    </footer>
  </>;
}
