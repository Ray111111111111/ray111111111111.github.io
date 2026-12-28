import { useRef, useState } from "react";
import { ArrowUpRight, FileText, Play } from "lucide-react";
import { projects, ROOF_DEMO, type Language } from "../lib/portfolio";
import { ProjectExplorer } from "./project-explorer";

export function Research({ language }: { language: Language }) {
  const t = (zh: string, en: string) => language === "zh" ? zh : en;
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  const roof = projects.find(p => p.id === "roof")!;
  const showDetails = () => {
    setOpened(true);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  };
  return <>
    <article className="study">
      <div className="concept" style={{ borderRadius: 8, overflow: "hidden" }}>
        <img src="./media/g1-table.png" width="648" height="432" loading="lazy"
          alt={t("G1 在桌下用前臂支撑的示意图", "Illustration of a G1 bracing under a table")} style={{ width: "100%", height: "auto" }}/>
      </div>
      <div>
        <div className="study-line">
          <h3>Sense2Rise</h3>
          <span className="ongoing">{t("硕士毕业设计 · 在研", "Master’s project in progress")}</span>
        </div>
        <h4>{t("受限空间中的人形机器人脱困与起身", "Humanoid recovery under tables and in narrow gaps")}</h4>
        <p>{t("机器人转过桌腿后，还有空间收膝吗？我在 MuJoCo 中用宇树 G1 研究如何结合激光雷达、深度图和关节反馈选择下一步动作，并通过残差强化学习改善转向、爬行和借力起身之间的衔接。", "After turning past a table leg, does the robot still have room to tuck its knees? I use a simulated Unitree G1 in MuJoCo to study how LiDAR, depth and joint feedback guide action selection, and how residual reinforcement learning connects turns, crawls and supported rises.")}</p>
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
