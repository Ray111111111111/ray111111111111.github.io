"use client";

import { useEffect, useState } from "react";
import { ArrowUp, ArrowUpRight, Check, ChevronDown, Copy, MicVocal, Mail, MapPin, GraduationCap, Gamepad2 } from "lucide-react";
import { CONTACT, experiences, type Language } from "@/lib/portfolio";
import { mixtape } from "../orbit/lifestyle";
import { Research } from "@/components/research";

const schools = [
  { id: "hku", name: "香港大学", en: "The University of Hong Kong", course: "机械工程硕士在读", courseEn: "Master’s in Mechanical Engineering", dates: "2026.08 — 2027.08" },
  { id: "zju", name: "浙江大学", en: "Zhejiang University", course: "车辆工程 · 工学学士", courseEn: "BEng in Vehicle Engineering", dates: "2022.07 — 2026.06" },
];

export default function Home() {
  const [lang, setLang] = useState<Language>("en");
  const [filter, setFilter] = useState("all");
  const [copied, setCopied] = useState(false);
  const t = (zh: string, en: string) => lang === "zh" ? zh : en;

  useEffect(() => {
    if (new URLSearchParams(location.search).get("lang") === "zh") setLang("zh");
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    document.title = lang === "zh" ? "蔡宗睿 · 个人主页" : "Zongrui Cai";
  }, [lang]);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(CONTACT.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = "mailto:" + CONTACT.email;
    }
  }

  function artist(id: typeof mixtape[number]["id"]) {
    const item = mixtape.find(track => track.id === id)!;
    const query = new URLSearchParams({ lang, artist: id });
    return <a href={"./orbit/?" + query + "#mixtape"}>{t(item.artist, item.artistEn)}</a>;
  }

  function heading(zh: string, en: string) {
    return <h2 className="section-title">{t(zh, en)}</h2>;
  }

  return <>
    <a className="skip-link" href="#main">{t("跳到正文", "Skip to content")}</a>
    <main className="wrap" id="main">
      <aside className="sidebar" aria-label={t("个人资料","Profile")}>
        <img className="portrait" src="./media/zongrui-cai.jpg" width="960" height="1440" alt={t("在浙江大学校门前的毕业照","At the gates of Zhejiang University on graduation day")} fetchPriority="high"/>
        <div className="identity">
          <h1>{t("蔡宗睿", "Zongrui Cai")}</h1>
          <p className="alias">{t("Zongrui Cai", "蔡宗睿")}</p>
          <div className="bio-links">
            <span><GraduationCap/>{t("香港大学 · 机械工程","Mechanical Engineering, HKU")}</span>
            <span><MapPin/>{t("深圳 / 香港","Shenzhen / Hong Kong")}</span>
          </div>
          <div className="social">
            <span><a href={"mailto:" + CONTACT.email}><Mail/>{CONTACT.email}</a>
              <button className="copy" onClick={copyEmail} title={t("复制邮箱","Copy email")} aria-label={t("复制邮箱","Copy email")}>{copied ? <Check/> : <Copy/>}</button>
              <small role="status">{copied && t("已复制", "Copied")}</small>
            </span>
            <a href={CONTACT.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight/></a>
          </div>
        </div>
      </aside>
      <div className="content">
      <section id="home">
        <p className="hello">
          <span>{t("你好，我是宗睿。", "Hi, I’m Zongrui.")}</span>
          {t("希望你看到这个网站的时候，我还没被 AI 取代。仔细想想，我每天忙着教它走路，对自己的职业安全可能不太有利。", "I hope AI hasn’t replaced me by the time you read this. Teaching it to walk might have been a risky career move.")}
        </p>
        <p>{t("我在香港大学读机械工程硕士，目前在", "I’m a master’s student in mechanical engineering at the University of Hong Kong and a motion control intern with ")}<strong>{t("智元机器人深圳灵犀团队", "AGIBOT’s Lingxi team in Shenzhen")}</strong>{t("做运动控制算法实习。平时喜欢健身，也在学吉他和钢琴。", ". Outside the lab, I lift weights and try to find time for both guitar and piano.")}</p>
        <p>{t("我想长期做具身智能，用强化学习把机器人的感知和运动控制连起来。一起把 AI 带进物理世界，让它帮人们把日子过得轻松一点吧。", "I’m building a career in embodied AI, using reinforcement learning to connect what robots sense with how they move. Let’s bring AI into the physical world and make everyday life a little easier.")}</p>
      </section>

      <section id="projects">
        {heading("学术成果", "Research")}
        <Research language={lang}/>
      </section>

      <section id="experience">
        {heading("教育与经历", "Education & experience")}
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
              <small>{e.id === "agibot" ? t("实习中", "Current") : t(e.date,e.dateEn)}</small>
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
            <p>{t("吉他和钢琴都在学。同一段旋律，我已经能弹出两种不同的感觉了。偶尔是故意的。","I’m learning guitar and piano. I can already make the same melody sound completely different each time I play it. Sometimes that’s even intentional.")}</p>
            <h3>{t("我的长期主义", "Thinking long term")}</h3>
            <p>{t("我喜欢健身，也关注价值投资。认真做完今天的每一组动作，耐心读懂一家公司的生意，这两件事都让我学着把眼光放远一点。","I enjoy working out and studying value investing. Getting through today’s sets and taking the time to understand a business both teach me patience.")}</p>
            <h3><Gamepad2 size={18}/> {t("CS2", "A former CS2 regular")}</h3>
            <p>{t("以前很爱打 CS2，断断续续玩了两千多个小时。现在已经很久没打了。", "I used to love CS2 and clocked up over 2,000 hours. It’s been a long time since my last match.")}</p>
            <h3>{t("想去环游世界","A trip around the world")}</h3>
            <p>{t("我性格随和，到了陌生的城市，随便走走也能很开心。至于开头那句话，我改主意了。希望 AI 早点把我替了，这样我就有时间环游世界了。工资还打我卡上就行。","I’m pretty easygoing. Give me a new city to wander around and I’m happy. Remember what I said about AI taking my job? On second thought, I hope AI replaces me soon so I have time to travel the world. Just don’t tell payroll.")}</p>
          </div>
          <div className="music">
            <h3><MicVocal size={18}/>{t("喜欢的歌手","My favorite artists")}</h3>
            <figure>
              <img loading="lazy" src="./media/coldplay-amsterdam.jpg" width="1080" height="810"
                alt={t("Coldplay 阿姆斯特丹演唱会，蓝色灯光点亮了整座体育场","Blue lights across the crowd at a Coldplay concert in Amsterdam")}/>
              <figcaption>
                <span>{t("Coldplay · 阿姆斯特丹", "Coldplay in Amsterdam")}</span>
                <a href="https://unsplash.com/photos/concert-lights-illuminate-the-packed-stadium-crowd-sxE-aCP1DjQ" target="_blank" rel="noreferrer">© Thomas Lamars</a>
              </figcaption>
            </figure>
            <p>{lang === "zh" ? <>
              想静一静就听 {artist("trent")}，想把客厅变成演唱会就放 {artist("coldplay")}。至于{artist("sun")}、{artist("jay")}和{artist("landy")}，前奏一响，我就开始找遥控器当麦克风了。
            </> : <>
              For a quiet evening, it’s {artist("trent")}. For a stadium concert in my living room, {artist("coldplay")}. If you hear me singing off-key, I’m probably trying to keep up with {artist("sun")}, {artist("jay")} or {artist("landy")}.
            </>}</p>
            <a className="more" href={lang === "en" ? "./orbit/?lang=en#mixtape" : "./orbit/#mixtape"}>{t("听听他们的歌，也看看我玩过的游戏","Explore the artists and games")}<ArrowUpRight size={15}/></a>
          </div>
        </div>
      </section>
      </div>
    </main>
    <footer id="contact">
      <div className="wrap"><span>© 2026 {t("蔡宗睿", "Zongrui Cai")}</span>
        <a href={"mailto:" + CONTACT.email}>{t("给我写信", "Email me")}<Mail size={15}/></a>
        <a className="language" href={lang === "en" ? "?lang=zh" : "./"} hrefLang={t("en","zh-CN")}>{t("English","中文")}</a>
        <a href="#main">{t("回到顶部","Back to top")}<ArrowUp size={15}/></a>
      </div>
    </footer>
  </>;
}
