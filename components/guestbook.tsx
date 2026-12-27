import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, RefreshCw, Sparkles } from "lucide-react";
import type { Language } from "@/lib/portfolio";
import "./guestbook.css";

const thread = "Ray111111111111/ray111111111111.github.io/issues/1";
const guestbook = "https://github.com/" + thread;
const comments = "https://api.github.com/repos/" + thread + "/comments?per_page=100";
type Note = { id: number; body: string; created_at: string; user?: {login: string} };

async function recentNotes(signal: AbortSignal) {
  const getPage = async (page: number) => {
    const response = await fetch(comments + (page === 1 ? "" : "&page=" + page), {
      credentials: "omit", cache: "no-cache", signal,
    });
    if (!response.ok) throw new Error("Guestbook unavailable");
    const notes: Note[] = await response.json();
    return {notes, links: response.headers.get("Link") || ""};
  };
  const first = await getPage(1);
  // GitHub lists comments oldest first. Skip to the final page on busy threads.
  const last = Number(first.links.match(/[?&]page=(\d+)[^>]*>;\s*rel="last"/)?.[1] ?? 1);
  let notes = first.notes;
  if (last > 1) {
    notes = (await getPage(last)).notes;
    if (notes.length < 4) {
      const previous = last === 2 ? first : await getPage(last - 1);
      notes = previous.notes.concat(notes);
    }
  }
  return notes.slice(-4).reverse();
}

function LittleBot() {
  return <svg viewBox="0 0 106 94" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="50" cy="86" rx="30" ry="4" fill="#6eb2f5" opacity=".15"/>
    <g fill="#bccfe4" stroke="#162d48" strokeWidth="2.4">
      <path d="M33 70v12q7 7 15 0V71M55 70v12q7 7 15 0V71"/>
      <path d="M34 57Q19 56 17 68q0 8 7 6l12-9"/>
      <g className="bot-arm">
        <path d="M68 58q13 2 17-7l6 4q-5 18-24 13Z"/>
        <path d="M83 51c-5-5-2-9 2-6l1-6q2-4 5 0l1 5 4-3q5-2 3 5l-6 9q-7 3-10-4Z" fill="#edf5ff"/>
      </g>
      <rect x="30" y="51" width="43" height="26" rx="11" fill="#d7e9fb"/>
      <rect x="38" y="58" width="27" height="14" rx="3" fill="#7da9c8" stroke="none"/>
      <path d="m40 60 11.5 8L63 60" fill="none" stroke="#e5f6ff" strokeWidth="1.6"/>
      <g className="bot-head">
        <path d="M51 22V10" stroke="#90bbdb" strokeWidth="3"/>
        <circle cx="51" cy="8" r="4.6" fill="#ffce81" stroke="#f4dfae" strokeWidth="1.5"/>
        <rect x="12" y="31" width="75" height="17" rx="7" fill="#8bb2cd"/>
        <rect x="17" y="17" width="65" height="41" rx="17" fill="#e2f1ff"/>
        <rect x="23" y="23" width="53" height="29" rx="12" fill="#102941"/>
        <g className="bot-eyes" stroke="#bafeef" strokeWidth="4.2">
          <path d="M37 33v5M62 33v5"/>
        </g>
        <path d="M46 40q4 5 8 0" stroke="#aff2ff" strokeWidth="2" fill="none"/>
        <path d="M30 42h4m31 0h4" stroke="#ffb9b6" strokeWidth="2.4"/>
      </g>
    </g>
    <path className="bot-star" d="m92 8 2.2 7.5 7.8 2.4-7.8 2L92 28l-2.4-8-7-2.1 7-2.4Z" fill="#ffdc9e" stroke="none"/>
  </svg>;
}

export function Guestbook({language}: {language: Language}) {
  const t = (zh: string, en: string) => language === "zh" ? zh : en;
  const section = useRef<HTMLElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const [topic, setTopic] = useState(0);
  const [draft, setDraft] = useState("");
  const [copy, setCopy] = useState<"none" | "done" | "manual">("none");
  const [notes, setNotes] = useState<Note[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [revision, refresh] = useState(0);
  const ideas = [
    t("来都来了，留句话吧。咖啡还得等一等，负责端咖啡的机器人正在学起身。", "I’d offer you coffee, but the robot bringing it is still learning to stand up."),
    t("下一首钢琴曲想听什么？先说好，我的左手还在试用期。", "What should I learn on piano next? My left hand is still on probation."),
    t("如果机器人只能替你干一件家务，你会选哪件？我先投洗碗一票。", "If a robot could do one chore for you, what would it be? My vote goes to the dishes."),
    t("你在哪座城市看到这个网页？顺便推荐一家值得我专程飞去吃的小店吧。", "Where are you reading this from? Tell me about a meal in your city worth catching a flight for."),
    t("CS2 里最怀念哪张图？我保证这次只听，不指挥。", "Which CS2 map do you miss most? I promise to listen without backseat gaming."),
  ];

  useEffect(() => {
    if (revision || !section.current) return;
    if (!("IntersectionObserver" in window)) { refresh(1); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) refresh(1);
    }, {rootMargin: "300px"});
    observer.observe(section.current);
    return () => observer.disconnect();
  }, [revision]);

  useEffect(() => {
    if (!revision) return;
    const controller = new AbortController();
    let cancelled = false;
    setState("loading");
    const timer = window.setTimeout(() => controller.abort(), 10000);
    recentNotes(controller.signal).then(items => {
      if (!cancelled) { setNotes(items); setState("ready"); }
    }).catch(() => {
      if (!cancelled) setState("error");
    }).finally(() => window.clearTimeout(timer));
    return () => { cancelled = true; clearTimeout(timer); controller.abort(); };
  }, [revision]);

  function prepareNote() {
    if (draft.trim()) {
      const manual = () => { setCopy("manual"); input.current?.select(); };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(draft.trim()).then(() => setCopy("done"), manual);
      } else manual();
    }
    window.addEventListener("focus", () => refresh(n => n + 1), { once: true });
  }

  return <section id="guestbook" ref={section} aria-labelledby="book-title">
    <h2 className="section-title" id="book-title">{t("留言板", "Guestbook")}</h2>
    <div className="book-intro">
      <button type="button" className="book-bot" aria-label={t("点我换个话题","Tap for another conversation starter")}
        onClick={() => setTopic(i => (i + 1) % ideas.length)}>
        <LittleBot/><span><Sparkles size={12}/>{t("换个话题", "New prompt")}</span>
      </button>
      <div className="book-copy">
        <p key={topic} aria-live="polite">{ideas[topic]}</p>
        <textarea ref={input} rows={2} value={draft} maxLength={800} aria-label={t("留言草稿","Guestbook draft")}
          placeholder={t("在这里打个草稿，或者直接去 GitHub 留言…", "Draft a note here, or say hi directly on GitHub…")}
          onChange={e => { setDraft(e.target.value); setCopy("none"); }}/>
        <div className="book-actions">
          <a href={guestbook + "#issuecomment-new"} target="_blank" rel="noreferrer" onClick={prepareNote}>
            {draft.trim() ? t("复制草稿并打开 GitHub","Copy & open GitHub") : t("去 GitHub 留言","Sign on GitHub")}<ArrowUpRight size={15}/>
          </a>
          <small role="status">
            {copy === "manual" ? t("请手动复制草稿，粘贴到 GitHub 后发布。","Copy the draft manually, then paste and post on GitHub.")
              : copy === "done" ? t("草稿已复制。请在 GitHub 粘贴并发布。", "Copied. Paste it in the GitHub comment box and post.")
              : draft.trim() ? t("请在 GitHub 登录、粘贴并公开发布。","Sign in, paste and post publicly on GitHub.")
              : t("留言公开可见，发布需登录 GitHub。","Public comments. GitHub sign-in required to post.")}
          </small>
        </div>
      </div>
    </div>
    <div className="book-feed">
      <div className="book-heading">
        <h3>{t("最近留言","Recent notes")}</h3>
        <button type="button" onClick={() => refresh(n => n + 1)} disabled={state === "loading"}
          aria-label={t("刷新留言","Refresh notes")}><RefreshCw size={14}/></button>
        <a href={guestbook} target="_blank" rel="noreferrer">{t("查看全部","Read all")}<ArrowUpRight size={14}/></a>
      </div>
      <p className="book-status" role="status">
        {state === "error" ? t("暂时没能刷新，点「查看全部」可以直接读 GitHub 上的留言。","Couldn’t refresh just now. Open “Read all” to see the conversation on GitHub.")
          : state === "loading" ? t("正在取信…","Checking the mailbox…")
          : state === "ready" && !notes.length ? t("第一条留言还在等你。小机器人已经把板凳搬好了。","First note still up for grabs. The little guy saved you a seat.") : null}
      </p>
      {notes.map(note => <article className="book-note" key={note.id}>
        <a href={guestbook + "#issuecomment-" + note.id} target="_blank" rel="noreferrer">
          <strong dir="auto">{note.user?.login || "Ghost"}</strong>
          <time dateTime={note.created_at}>{note.created_at.slice(0,10)}</time>
        </a>
        <p dir="auto">{note.body.trim().slice(0,350)}{note.body.trim().length > 350 ? "…" : ""}</p>
      </article>)}
    </div>
  </section>;
}
