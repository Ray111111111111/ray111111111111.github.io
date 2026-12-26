import { useRef, useState } from "react";
import { ArrowUpRight, FileText, Play } from "lucide-react";
import { projects, ROOF_DEMO, SENSE2RISE, type Language } from "../lib/portfolio";
import { ProjectExplorer } from "./project-explorer";

export function Research({ language }: { language: Language }) {
  const t = (zh: string, en: string) => language === "zh" ? zh : en;
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  const projectUrl = SENSE2RISE.url + (language === "en" ? "?lang=en" : "");
  const roof = projects.find(p => p.id === "roof")!;
  const showDetails = () => {
    setOpened(true);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  };
  return <>
    <article className="study" id="sense2rise">
      <a className="preview concept" href={projectUrl} aria-label={t("打开 Sense2Rise 项目页","Open Sense2Rise")}>
        <img src={SENSE2RISE.poster} width="1088" height="633" alt={t("G1 在桌下以前臂支撑身体","A G1 bracing on its forearms beneath a table")} />
      </a>
      <div>
        <div className="study-line">
          <h3><a href={projectUrl}>Sense2Rise</a></h3>
          <span className="ongoing">{t("进行中", "In progress")}</span>
        </div>
        <h4>{t("桌下与夹缝中的人形机器人自主脱困","Humanoid recovery under tables and in narrow gaps")}</h4>
        <p>{t("桌下需要选择爬行高度，夹缝里则要判断能否沿缝退出，或借助支撑转髋脱身。我正在设计一个共享决策策略，利用局部三维观测和上一步的执行反馈，调度两套独立的运动策略。","Under a table, a robot needs to choose how low to crawl. In a gap, it may need to slide out or brace and turn its hips. I’m designing a shared policy that uses partial 3D observations and motion feedback to select between two specialist controllers.")}</p>
        <div className="study-actions">
          <a href={projectUrl}>{t("项目主页","Project page")} <ArrowUpRight/></a>
          <a href={projectUrl + "#system"}>{t("算法框架","Architecture")} <ArrowUpRight/></a>
          <a href={projectUrl + "#learn"}>{t("训练计划","Training plan")} <ArrowUpRight/></a>
        </div>
      </div>
    </article>
    <article className="study" id="roof-demo">
      <button className="preview" onClick={showDetails} aria-label={t("打开 ROOF 真机演示","Open ROOF hardware demo")}>
        <img src={roof.poster} width="1280" height="720" alt=""/>
        <span><Play size={15} fill="currentColor"/></span>
      </button>
      <div>
        <div className="study-line">
          <h3><button onClick={showDetails}>ROOF</button></h3>
          <span>{t("IEEE RA-L 在投", "Submitted to IEEE RA-L")}</span>
        </div>
        <h4>{ROOF_DEMO.paperTitle}</h4>
        <p>{t("让人形机器人仅凭本体感知调整支撑，移出头顶障碍后再站起。团队在七类真实障碍中进行了 150 次测试，其中 95 次成功。","Using proprioception alone, a humanoid adjusts its support and moves clear of overhead obstacles before standing. Our team recorded 95 successful recoveries in 150 hardware trials across seven obstacle settings.")}</p>
        <div className="study-actions">
          <a href={ROOF_DEMO.paperUrl} target="_blank" rel="noreferrer"><FileText/>{t("论文 PDF","Paper PDF")}</a>
          <a href={ROOF_DEMO.projectUrl} target="_blank" rel="noreferrer">{t("项目主页","Project page")} <ArrowUpRight/></a>
          <button onClick={showDetails}><Play/>{t("真机演示与详情","Hardware demo & details")}</button>
        </div>
      </div>
    </article>
    <dialog ref={dialog} className="project-dialog" aria-label="ROOF"
      onClose={() => setOpened(false)} onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      {opened && <ProjectExplorer project={roof} language={language} onClose={() => dialog.current?.close()}/>}
    </dialog>
  </>;
}
