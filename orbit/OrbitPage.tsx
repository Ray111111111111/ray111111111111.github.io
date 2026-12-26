import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { ArrowDown, ArrowRight, ArrowUpRight, AudioLines, Check, CirclePause, Code2, FileText, Gamepad2, GitFork as Github, Headphones, Mail, Menu, Pause, Play, SkipBack, SkipForward, Volume2, X } from "lucide-react";
import { CONTACT, experiences, projects, ROOF_DEMO, SENSE2RISE } from "../lib/portfolio";
import { games, mixtape } from "./lifestyle";
import { GlassScene } from "./GlassScene";

const media = (path: string) => "../" + path.replace(/^\.?\//, "");
const time = (seconds: number) => Number.isFinite(seconds) && seconds > 0 ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}` : "—:—";

function Cassette({ index, selected, playing, duplicate, onSelect, english }: { index:number; english:boolean; selected:boolean; playing:boolean; duplicate:boolean; onSelect:()=>void }) {
  const track = mixtape[index];
  const artist = english ? track.artistEn : track.artist;
  return <button className={`cassette tape-${track.artwork} ${selected ? "is-selected" : ""} ${playing ? "is-playing" : ""}`} style={{ "--tape":track.color,"--tape-ink":track.ink } as CSSProperties} onClick={onSelect} tabIndex={duplicate ? -1 : 0} aria-label={`${english ? "Select" : "选择"} ${artist} · ${track.song}`} aria-pressed={selected}>
    <span className="tape-screw screw-a"/><span className="tape-screw screw-b"/><span className="tape-screw screw-c"/><span className="tape-screw screw-d"/>
    <span className="tape-label"><span className="tape-label-top">PERSONAL MIX / VOL.0{index + 1}<span>A</span></span><span className="tape-cover-art" aria-hidden="true"><i/><i/><i/><i/></span><strong className="tape-artist">{artist}</strong><span className="tape-song">{track.song}<ArrowUpRight size={13}/></span></span>
    <span className="tape-window"><span className="tape-reel"><i/></span><span className="tape-film"/><span className="tape-reel"><i/></span></span><span className="tape-genre">{track.genre}<span>STEREO / 02</span></span><span className="tape-bottom"/>
  </button>;
}

export default function OrbitPage() {
  const [english, setEnglish] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [calm, setCalm] = useState(false);
  const [projectIndex, setProjectIndex] = useState(0);
  const [gameIndex, setGameIndex] = useState(0);
  const [selectedTrack, setSelectedTrack] = useState(0);
  const [firstTape, setFirstTape] = useState(0);
  const tapeOrder = mixtape.map((_, i) => (i + firstTape) % mixtape.length);
  const [beltPaused, setBeltPaused] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(.6);
  const [audioError, setAudioError] = useState("");
  const [copied, setCopied] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const projectVideo = useRef<HTMLVideoElement>(null);
  const project = projects[0], game = games[gameIndex], track = mixtape[selectedTrack];
  const t = (zh:string,en:string) => english ? en : zh;
  const studyUrl = media(SENSE2RISE.url) + (english ? "" : "?lang=zh");
  const studies = [
    { id: "sense2rise", name: SENSE2RISE.title, label: t("桌下与夹缝脱困", "Under tables and in narrow gaps") },
    { id: project.id, name: project.name, label: t(project.label, project.labelEn) },
  ];
  const { scrollYProgress } = useScroll();
  const scrollProgress = useSpring(scrollYProgress, { stiffness:100, damping:30 });

  useEffect(() => { document.documentElement.lang = english ? "en" : "zh-CN"; }, [english]);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("lang") === "en") setEnglish(true);
    const artist = mixtape.findIndex(track => track.id === params.get("artist"));
    if (artist >= 0) {
      setFirstTape(artist);
      setSelectedTrack(artist);
    }
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setCalm(preference.matches);
    const change = () => setCalm(preference.matches); preference.addEventListener("change",change);
    return () => preference.removeEventListener("change",change);
  }, []);
  // Direct artist links should reveal the selected tape even on narrow screens.
  useEffect(() => {
    if (location.hash !== "#mixtape" || !new URLSearchParams(location.search).has("artist")) return;
    const frame = requestAnimationFrame(() => {
      document.querySelector(".artist-shortcuts")?.scrollIntoView({ block: "center", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => { if(audio.current) audio.current.volume=volume; }, [volume]);
  useEffect(() => { const element=audio.current;return()=>element?.pause(); }, []);

  function playTrack(index:number, toggle=false) {
    const element=audio.current, next=mixtape[index];
    setSelectedTrack(index);setAudioError("");
    if(!element)return;
    if(!next.audio){element.pause();element.removeAttribute("src");element.load();setPosition(0);setDuration(0);setPlaying(false);return;}
    if(toggle && index===selectedTrack && !element.paused){element.pause();return;}
    const url=new URL(next.audio,window.location.href).href;
    if(element.src!==url){element.src=url;element.load();setPosition(0);setDuration(0);}
    projectVideo.current?.pause();
    void element.play().catch(()=>setAudioError(t("暂时无法播放这首歌，请使用官方收听入口。","This track could not be played. Please use the official listening link.")));
  }
  function changeProject(index:number){projectVideo.current?.pause();setProjectIndex(index);}
  async function copyEmail(){try{await navigator.clipboard.writeText(CONTACT.email);setCopied(true);setTimeout(()=>setCopied(false),2000);}catch{window.location.href=`mailto:${CONTACT.email}`;}}

  return <div className={`orbit-page ${calm ? "is-calm" : ""}`}>
    <a className="orbit-skip" href="#orbit-main">{t("跳转到正文","Skip to content")}</a><motion.div className="reading-progress" style={{scaleX:scrollProgress}} aria-hidden="true"/>
    <div className="ambient-background" aria-hidden="true"><span/><span/><span/></div>
    <header className="orbit-header"><a className="orbit-brand" href={english ? "../" : "../?lang=zh"}>{t("返回主页","Home")} <ArrowUpRight size={15}/></a><nav className={menuOpen ? "orbit-nav is-open":"orbit-nav"} aria-label={t("主导航","Main navigation")}>{[["research",t("研究","Research")],["mixtape",t("歌手","Artists")],["games",t("游戏","Games")],["contact",t("联系","Contact")]].map(([id,label],i)=><a href={`#${id}`} key={id} onClick={()=>setMenuOpen(false)}>{label}</a>)}</nav><div className="orbit-header-actions"><button className="orbit-language" onClick={()=>setEnglish(v=>!v)} aria-label={t("Switch to English","切换为中文")}>{english ? "中文":"EN"}</button><button className="orbit-icon orbit-menu" onClick={()=>setMenuOpen(v=>!v)} aria-label={t("展开导航","Toggle navigation")} aria-expanded={menuOpen}>{menuOpen?<X size={20}/>:<Menu size={20}/>}</button></div></header>

    <main id="orbit-main">
      <section className="signal-section orbit-width" id="signal"><div className="signal-copy"><p className="orbit-eyebrow"><span className="signal-light"/> A LITTLE CURIOSITY. A LITTLE EVERYDAY.</p><div className="signal-name">{t("蔡宗睿","Zongrui Cai")}<span>{t("ZONGRUI CAI","蔡宗睿")}</span></div><h1>{t("认真探索，","Stay curious.")}<br/><span>{t("自在生活。","Enjoy the everyday.")}</span></h1><p className="signal-description">{t("我在香港大学读机械工程硕士，目前在智元深圳灵犀团队做运动控制算法实习。实验室之外，我喜欢健身，最近还在学吉他和钢琴。这里有我喜欢的歌手和以前常玩的游戏。","I’m studying mechanical engineering at the University of Hong Kong and interning with AGIBOT’s Lingxi team in Shenzhen. When I’m not in the lab, I’m at the gym or learning guitar and piano. Here are some of my favorite artists and the games I used to play.")}</p><div className="signal-actions"><a className="orbit-button" href="#research">{t("探索我的研究","Explore my research")}<ArrowRight size={17}/></a><a className="orbit-text-link" href="#mixtape"><Headphones size={16}/>{t("我喜欢的歌手","My favorite artists")}</a></div><div className="signal-tags"><span>ROBOT LEARNING</span><i/><span>MUSIC</span><i/><span>GAMES</span></div></div><GlassScene calm={calm} english={english} onToggleCalm={()=>setCalm(v=>!v)}/><a className="signal-scroll" href="#education"><ArrowDown size={14}/><span>SCROLL TO EXPLORE</span></a></section>

      <section className="orbit-width education-orbit" id="education"><div className="orbit-section-label"><span>01 / FOUNDATION</span><span>{t("从机械出发，向智能延伸。","Engineering foundations. Learning forward.")}</span></div><div className="orbit-schools"><article><img src="../education/hku.png" alt={t("香港大学校徽","HKU emblem")} loading="lazy"/><div><span>2026.08 — 2027.08 {t("（预计）","(expected)")}</span><h2>{t("香港大学","The University of Hong Kong")}</h2><p>{t("机械工程 · 硕士在读 / HKU ArcLab","Mechanical Engineering · Master’s student / HKU ArcLab")}</p></div><ArrowUpRight size={19}/></article><article><span className="orbit-zju"><img src="../education/zju.png" alt={t("浙江大学校徽","ZJU emblem")} loading="lazy"/></span><div><span>2022.07 — 2026.06</span><h2>{t("浙江大学","Zhejiang University")}</h2><p>{t("车辆工程 · 工学学士","Vehicle Engineering · Bachelor of Engineering")}</p></div><ArrowUpRight size={19}/></article></div></section>

      <section className="orbit-width orbit-section" id="research">
        <div className="orbit-heading">
          <div><p className="orbit-eyebrow">02 / RESEARCH</p>
            <h2>{t("受困以后，","When a robot falls,")}<br/><span>{t("如何重新站起？","how can it get back up?")}</span></h2>
          </div>
          <p>{t("在桌下，机器人需要找到能通过的出口。侧身卡在沙发与墙之间时，它还要判断哪只手能动、哪里可以借力。","Under a table, a robot needs to find a way out. Wedged between a sofa and a wall, it also needs to work out which hand can move and where it might find support.")}</p>
        </div>
        <div className="research-console">
          <div className="research-switcher" role="tablist" aria-label={t("研究项目","Research projects")}>
            {studies.map((p,i)=><button key={p.id} id={`orbit-tab-${p.id}`} role="tab"
              aria-selected={projectIndex===i} aria-controls="orbit-project-panel" tabIndex={projectIndex===i?0:-1}
              onClick={()=>changeProject(i)}
              onKeyDown={event=>{
                const next = ({
                  ArrowRight: (i+1)%studies.length,
                  ArrowLeft: (i+studies.length-1)%studies.length,
                  ArrowDown: (i+1)%studies.length,
                  ArrowUp: (i+studies.length-1)%studies.length,
                  Home: 0, End: studies.length-1,
                } as Record<string,number>)[event.key];
                if(next===undefined)return;
                event.preventDefault();
                changeProject(next);
                document.getElementById("orbit-tab-"+studies[next].id)?.focus();
              }}>
              <span>0{i+1}</span><div><strong>{p.name}</strong><small>{p.label}</small></div><ArrowUpRight size={18}/>
            </button>)}
          </div>
          <div className="research-panel" role="tabpanel" id="orbit-project-panel" aria-labelledby={`orbit-tab-${studies[projectIndex].id}`}>
            {projectIndex===0 ? <>
              <a className="orbit-research-poster" href={studyUrl}>
                <img src={media(SENSE2RISE.poster)} alt={t("宇树 G1 在桌下受困的场景示意","Illustration of Unitree G1 trapped beneath a table")} loading="lazy"/>
              </a>
              <div className="research-content orbit-research-plan">
                <div>
                  <p className="orbit-eyebrow">{t(SENSE2RISE.status,SENSE2RISE.statusEn)} · UNITREE G1</p>
                  <h3>{t("Sense2Rise · 桌下与夹缝脱困","Sense2Rise · Recovery under tables and in narrow gaps")}</h3>
                  <p>{t(
                    "在这套设计中，两个场景共用 S1 决策网络。它结合头部雷达、深度图和身体反馈，比较出口与候选扶点。两套运动策略将分别训练，S0-Crawl 学习高低两种爬行姿态和切换，S0-Gap 学习沿缝挪动、伸手试触和借力转髋。机器人需要分别确认支撑能否承重、周围是否有空间起身。",
                    "The proposed design uses a shared S1 network to compare exits and possible handholds using LiDAR, depth and body feedback. Two motion policies will train separately. S0-Crawl switches between two crawling heights. S0-Gap covers shuffling, probing a surface and turning the hips with support. Load bearing and room to stand require separate checks."
                  )}</p>
                </div>
                <div className="research-links">
                  <a className="orbit-button" href={studyUrl}>{t("项目主页","Project page")}<ArrowUpRight size={16}/></a>
                  <a className="orbit-text-link" href={studyUrl+"#system"}>{t("算法框架","Architecture")}<ArrowUpRight size={14}/></a>
                  <a className="orbit-text-link" href={studyUrl+"#learn"}>{t("训练方案","Training plan")}<ArrowUpRight size={14}/></a>
                </div>
              </div>
            </> : <>
              <div className="research-video">
                <video ref={projectVideo} src={media(project.video)} poster={media(project.poster)} controls playsInline preload="none" onPlay={()=>audio.current?.pause()} aria-label={t("ROOF 万圣节真机演示","ROOF Halloween hardware demo")}/>
                <span className="video-chip">HARDWARE / HALLOWEEN DEMO</span>
              </div>
              <div className="research-content">
                <div><p className="orbit-eyebrow">{t(project.status,project.statusEn)}</p>
                  <h3>{t(project.subtitle,project.subtitleEn)}</h3><p>{t(project.description,project.descriptionEn)}</p>
                </div>
                <div className="research-result"><strong>{project.result}</strong><span>{t(project.resultLabel,project.resultLabelEn)}</span></div>
                <div className="research-links">
                  <a className="orbit-button" href={ROOF_DEMO.projectUrl} target="_blank" rel="noreferrer">{t("ROOF 项目主页","ROOF project website")}<ArrowUpRight size={16}/></a>
                  <a className="orbit-text-link" href={media(project.paperUrl)} target="_blank" rel="noreferrer"><FileText size={15}/>{t("论文","Manuscript")} PDF</a>
                </div>
                <details className="research-details" key={project.id}><summary>{t("展开方法与评测口径","Method and evaluation details")}<span>+</span></summary><ol>{(english?project.workEn:project.work).map(item=><li key={item}>{item}</li>)}</ol>{project.metrics.length>0&&<div className="orbit-paper-metrics">{project.metrics.map(m=><div key={m.value}><strong>{m.value}</strong><span>{t(m.label,m.labelEn)}</span></div>)}</div>}<p>{t(project.note,project.noteEn)}</p>{project.detailImage&&<img className="orbit-paper-image" src={media(project.detailImage)} alt={t("论文中的桌下及设备箱约束真机恢复过程","Hardware recovery beneath a table and equipment case in the paper")} loading="lazy"/>}</details>
              </div>
            </>}
          </div>
        </div>
        <details className="journey-details"><summary><span>{t("研究与工程经历","Research & engineering experience")}</span><span>{t("展开时间轴","Explore the timeline")} +</span></summary><div>{experiences.map(e=><article key={e.id}><span>{t(e.date,e.dateEn)}</span><div><h3>{t(e.company,e.companyEn)}<small>{t(e.status,e.statusEn)}</small></h3><h4>{t(e.title,e.titleEn)}</h4><p>{t(e.text,e.textEn)}</p></div></article>)}</div></details></section>

      <section className="mixtape-section orbit-section" id="mixtape"><div className="orbit-width orbit-heading"><div><p className="orbit-eyebrow"><AudioLines size={14}/> 03 / PERSONAL FREQUENCIES</p><h2>{t("喜欢的歌手，","Favorite artists.")}<br/><span>{t("一人一首。","One song each.")}</span></h2></div><div className="mixtape-intro"><p>{t("从独立民谣到华语流行，我给每位歌手和乐队挑了一首入门曲。选一张磁带，听听看吧。","From indie folk to Mandopop, these are the voices I keep coming back to. Pick an artist for the first track I’d play you.")}</p><button className="orbit-text-link belt-control" onClick={()=>setBeltPaused(v=>!v)} aria-pressed={beltPaused}>{beltPaused?<Play size={13}/>:<Pause size={13}/>} {beltPaused?t("继续滚动","Resume the belt"):t("暂停滚动","Pause the belt")}</button></div></div><div className={`cassette-belt ${beltPaused||calm ? "is-paused":""}`}><div className="cassette-track">{[0,1].map(group=><div className="cassette-group" key={group} aria-hidden={group===1?true:undefined}>{tapeOrder.map(index=><Cassette english={english} key={index} index={index} selected={selectedTrack===index} playing={playing&&selectedTrack===index} duplicate={group===1} onSelect={()=>playTrack(index,true)}/>)}</div>)}</div></div><div className="orbit-width"><div className="artist-shortcuts" role="group" aria-label={t("选择歌手","Select an artist")}>{mixtape.map((item,index)=><button key={item.id} aria-pressed={index===selectedTrack} onClick={()=>playTrack(index,true)}>{t(item.artist,item.artistEn)}<span>0{index+1}</span></button>)}</div><div className="tape-deck"><div className="deck-track"><span className="deck-symbol" style={{"--track-color":track.color} as CSSProperties}><Headphones size={24}/></span><div><span className="deck-overline">{playing?"NOW PLAYING":"SELECTED TAPE"} / 0{selectedTrack+1}</span><h3>{t(track.artist,track.artistEn)} <span>{track.song}</span></h3><p>{t(track.note,track.noteEn)}</p></div><div className={`deck-meter ${playing?"is-playing":""}`} aria-hidden="true">{Array.from({length:12},(_,i)=><i key={i} style={{"--bar":i} as CSSProperties}/>)}</div></div>{track.audio && <div className="deck-controls"><div className="transport"><button className="orbit-icon" onClick={()=>playTrack((selectedTrack+mixtape.length-1)%mixtape.length)} aria-label={t("上一张磁带","Previous tape")}><SkipBack size={18}/></button><button className="deck-play" onClick={()=>playTrack(selectedTrack,true)} aria-label={playing?t("暂停音乐","Pause music"):t("播放音乐","Play music")} >{playing?<Pause size={20}/>:<Play size={20} fill="currentColor"/>}</button><button className="orbit-icon" onClick={()=>playTrack((selectedTrack+1)%mixtape.length)} aria-label={t("下一张磁带","Next tape")}><SkipForward size={18}/></button></div><span className="deck-time">{time(position)}</span><input className="deck-seek" aria-label={t("播放进度","Playback position")} type="range" min="0" max={duration||1} step=".1" value={Math.min(position,duration||1)} disabled={!duration} onChange={e=>{if(audio.current){audio.current.currentTime=Number(e.target.value);setPosition(Number(e.target.value));}}}/><span className="deck-time">{time(duration)}</span><label className="deck-volume"><Volume2 size={16}/><span className="orbit-sr">{t("音量","Volume")}</span><input type="range" min="0" max="1" step=".05" value={volume} onChange={e=>setVolume(Number(e.target.value))}/></label></div>}<div className="deck-bottom"><span className="audio-state"><span className={playing?"signal-light":"waiting-light"}/>{track.audio?(playing?t("正在播放","Playing"):t("点击磁带开始播放","Select a tape to play")):track.genre}</span><a href={track.listen} target="_blank" rel="noreferrer">{t("前往 ","Listen on ")}{track.listen.includes("spotify.com") ? "Spotify" : "Apple Music"}{t(" 收听","")}<ArrowUpRight size={14}/></a></div>{audioError&&<p className="audio-error" role="alert">{audioError}</p>}<audio ref={audio} preload="none" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} onTimeUpdate={()=>setPosition(audio.current?.currentTime||0)} onLoadedMetadata={()=>setDuration(audio.current?.duration||0)} onError={()=>setAudioError(t("音源暂时不可用，请使用官方收听入口。","Audio is unavailable. Please use the official listening link."))}/></div></div></section>

      <section className="orbit-width orbit-section" id="games"><div className="orbit-heading"><div><p className="orbit-eyebrow"><Gamepad2 size={14}/> 04 / OFFLINE, IN GAME</p><h2>{t("留在记忆里的","A few games")}<br/><span>{t("那些游戏。","I remember fondly.")}</span></h2></div><p>{t("以前很爱打 CS2，已经很久没玩了。游戏库里还有几款喜欢的策略和建造游戏。","I used to love CS2, though I haven’t played it in a long time. I also have a soft spot for strategy and building games.")}</p></div><div className="game-console" style={{"--game-color":game.color} as CSSProperties}><div className="game-tabs" role="tablist" aria-label={t("选择游戏","Select a game")}>{games.map((g,i)=><button key={g.id} role="tab" aria-selected={gameIndex===i} aria-controls="game-panel" id={`game-tab-${g.id}`} onClick={()=>setGameIndex(i)}><span className="game-tab-number">0{i+1}</span><img src={g.image} alt="" loading="lazy"/><div><strong>{g.name}</strong><small>{t(g.zh,g.genre)}</small></div><ArrowUpRight size={17}/></button>)}</div><div className="game-panel" id="game-panel" role="tabpanel" aria-labelledby={`game-tab-${game.id}`}><AnimatePresence mode="wait"><motion.div key={game.id} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:calm?0:.2}}><div className="game-art"><img src={game.image} alt={game.name}/><span>STEAM LIBRARY / PERSONAL FAVORITES</span></div><div className="game-info"><div><p className="orbit-eyebrow">{game.genre}</p><h3>{game.name}</h3><p>{t(game.description,game.descriptionEn)}</p><a className="orbit-text-link" href={`https://store.steampowered.com/app/${game.id}/`} target="_blank" rel="noreferrer">{t("在 Steam 查看","View on Steam")}<ArrowUpRight size={15}/></a></div><div className={`game-stat ${game.id===730?"hours-stat":""}`}><strong>{game.number}</strong><span>{t(game.unit,game.unitEn)}</span>{game.id===730&&<small>{t("个人累计游玩","PERSONAL PLAYTIME")}</small>}</div></div></motion.div></AnimatePresence></div></div></section>

      <section className="orbit-width orbit-contact" id="contact"><div><p className="orbit-eyebrow">LET’S KEEP IN TOUCH</p><h2>{t("聊聊研究，","Talk research.")}<br/><span>{t("也聊聊热爱。","Share what you love.")}</span></h2><p>{t("聊研究、机器人，或者分享一首歌。","Talk research, robots, or share a song.")}</p></div><div className="orbit-contact-links"><a href={`mailto:${CONTACT.email}`}><Mail size={20}/><span>{CONTACT.email}</span><ArrowUpRight size={22}/></a><a href={CONTACT.github} target="_blank" rel="noreferrer"><Github size={20}/><span>GitHub</span><ArrowUpRight size={22}/></a><button onClick={()=>void copyEmail()}>{copied?<Check size={14}/>:<Code2 size={14}/>} {copied?t("邮箱已复制","Email copied"):t("复制邮箱","Copy email")}</button></div></section>
    </main>

    <footer className="orbit-footer orbit-width"><span>{t("蔡宗睿 · 个人网站","Zongrui Cai · Personal website")}<small>© 2026 / PERSONAL SPACE</small></span><div><a href="../">{t("返回个人主页","Back to my homepage")}<ArrowUpRight size={13}/></a><details><summary>{t("开源鸣谢","Open-source credits")}</summary><p><a href="https://github.com/rdev/liquid-glass-react" target="_blank" rel="noreferrer">Liquid Glass React</a> · <a href="https://github.com/motiondivision/motion" target="_blank" rel="noreferrer">Motion</a> · Lucide · <a href="./licenses.txt" target="_blank" rel="noreferrer">{t("许可文本","License texts")}</a><br/>{t("游戏图片来自 Steam 商店，磁带封面为本网站原创设计。","Game imagery from Steam. Original cassette artwork for this site.")}</p></details></div></footer>
  </div>;
}
