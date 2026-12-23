import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, FileText, Play, CodeXml } from "lucide-react";
import { CONTACT, projects, ROOF_DEMO, SENSE2RISE, type Language } from "../lib/portfolio";
import { ProjectExplorer } from "./project-explorer";

type Project = typeof projects[number];

export function Research({ language }: { language: Language }) {
  const t = (zh: string, en: string) => language === "zh" ? zh : en;
  const [selected, setSelected] = useState<Project | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const projectUrl = SENSE2RISE.url + (language === "en" ? "?lang=en" : "");

  useEffect(() => {
    if (selected) {
      if (!dialog.current?.open) dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    } else dialog.current?.close();
  }, [selected]);

  return <>
    <article className="study" id="sense2rise">
      <a className="preview concept" href={projectUrl} aria-label={t("打开 Sense2Rise 项目页","Open Sense2Rise")}>
        <img src={SENSE2RISE.poster} alt={t("灵犀 X2 桌下受困示意，出口被纸箱挡住","AgiBot X2 concept with a box blocking the way out")} />
      </a>
      <div>
        <div className="study-line">
          <h3><a href={projectUrl}>Sense2Rise</a></h3>
          <span className="ongoing">{t(SENSE2RISE.status, SENSE2RISE.statusEn)}</span>
        </div>
        <h4>{t("受限空间中的人形机器人自主脱困与起身","Humanoid self-recovery in confined spaces")}</h4>
        <p>{t("桌下出口被挡住时，往哪边转才能接着爬？我正在为智元灵犀 X2 设计只用前视双目与本体感知的脱困系统。上层比较候选出口和动作交接条件，下层用同一策略学习直爬、原地转向与弧线爬行。","Which turn leaves room for the next crawl? I’m designing a recovery system for AgiBot X2 using only front stereo and proprioception. A planner compares exits and skill handoffs. One whole-body policy is designed to learn straight crawls, pivots and curved crawls.")}</p>
        <div className="study-actions">
          <a href={projectUrl}>{t("项目主页","Project page")} <ArrowUpRight/></a>
          <a href={projectUrl + "#system"}>{t("算法框架","Architecture")} <ArrowUpRight/></a>
          <a href={projectUrl + "#film"}><Play/>{t("流程视频","Walkthrough")}</a>
          <a href={projectUrl + "#curriculum"}>{t("高程地图课程","Map curriculum")} <ArrowUpRight/></a>
          <a href={projectUrl + "#learn"}>{t("策略训练方案","Policy training")} <ArrowUpRight/></a>
        </div>
      </div>
    </article>

    {projects.map(p => {
      const roof = p.id === "roof";
      const watch = roof ? t("真机演示", "Hardware demo") : t("仿真回放", "Simulation");
      return <article className="study" id={roof ? "roof-demo" : p.id} key={p.id}>
        <button className="preview" onClick={() => setSelected(p)} aria-label={p.name + " " + watch}>
          <img src={p.poster} alt="" loading="lazy"/>
          <span><Play size={16} fill="currentColor"/></span>
        </button>
        <div>
          <div className="study-line">
            <h3><button onClick={() => setSelected(p)}>{p.name}</button></h3>
            <span>{roof ? t("IEEE RA-L 在投", "Submitted to IEEE RA-L") : t(p.status, p.statusEn)}</span>
          </div>
          <h4>{roof ? ROOF_DEMO.paperTitle : t(p.label, p.labelEn)}</h4>
          <p>{roof ? t("让人形机器人仅凭本体感知，在头顶受限时调整支撑、移出障碍，再恢复站立。团队在七类真实障碍中完成了 150 次测试，其中 95 次成功。","Using proprioception alone to adjust support, move clear of overhead obstacles and stand up. Our team recorded 95 successful recoveries in 150 hardware trials across seven obstacle settings.") : t(p.description, p.descriptionEn)}</p>
          <div className="study-actions">
            {roof && <>
              <a href={ROOF_DEMO.paperUrl} target="_blank" rel="noreferrer"><FileText/>{t("论文","Paper")} PDF</a>
              <a href={ROOF_DEMO.projectUrl} target="_blank" rel="noreferrer">{t("项目主页","Project page")} <ArrowUpRight/></a>
            </>}
            {p.id === "amp" && <a href={CONTACT.repository} target="_blank" rel="noreferrer"><CodeXml/>{t("源代码","Code")}</a>}
            <button onClick={() => setSelected(p)}><Play/>{watch}{t("与详情", " & details")}</button>
          </div>
        </div>
      </article>;
    })}
    <dialog ref={dialog} className="project-dialog" aria-labelledby="project-dialog-title"
      onClose={() => setSelected(null)} onClick={e => { if (e.target === e.currentTarget) setSelected(null); }}>
      {selected && <ProjectExplorer project={selected} language={language} onProjectChange={setSelected} onClose={() => setSelected(null)}/>}
    </dialog>
  </>;
}
