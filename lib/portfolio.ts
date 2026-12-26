export type Language = "zh" | "en";
export const CONTACT = {
  "email": "ray1sg0d0712@gmail.com",
  "github": "https://github.com/Ray111111111111"
};
export const SENSE2RISE = {
  url: "./sense2rise/",
  poster: "./sense2rise/media/g1_table.png",
  title: "Sense2Rise",
  status: "进行中",
  statusEn: "In progress",
};
export const ROOF_DEMO = {
  "projectUrl": "https://lu-yidan.github.io/ROOF/",
  "video": "./media/roof-public-demo.mp4",
  "poster": "./media/roof-public-demo.jpg",
  "title": "ROOF · 项目万圣节 Demo",
  "titleEn": "ROOF · Halloween project demo",
  "paperTitle": "Learning Humanoid Recovery Under Overhead Constraints",
  "paperUrl": "./paper/roof-paper.pdf"
};
export const experiences = [
  {
    "id": "agibot",
    "kind": "internship",
    "company": "智元机器人 · 深圳灵犀团队",
    "companyEn": "AGIBOT · Lingxi team, Shenzhen",
    "title": "运动控制算法实习生",
    "titleEn": "Motion control algorithms intern",
    "date": "至今",
    "dateEn": "Present",
    "status": "实习中",
    "statusEn": "Current internship",
    "text": "目前在深圳的灵犀团队实习，方向是人形机器人运动控制算法。",
    "textEn": "I’m interning with the Lingxi team in Shenzhen, focusing on motion control for humanoid robots.",
    "tags": ["Humanoid robotics", "Motion control"]
  },
  {
    "id": "hku",
    "kind": "research",
    "company": "HKU ArcLab",
    "companyEn": "HKU ArcLab",
    "title": "人形机器人脱困与恢复研究",
    "titleEn": "Humanoid recovery research",
    "date": "2026.08 — 至今",
    "dateEn": "Aug 2026 — Present",
    "status": "硕士研究课题",
    "statusEn": "Master’s research",
    "text": "围绕持续外部约束下的人形机器人恢复，开展几何奖励设计、运动先验适配、训练诊断与仿真/真机验证。研究成果形成最终论文，相关工作在投 IEEE RA-L。",
    "textEn": "Geometric reward design, motion-prior adaptation, training diagnostics, and sim-to-real evaluation for humanoid recovery under persistent constraints. The work is documented in the final manuscript, submitted to IEEE RA-L.",
    "tags": [
      "SMP / AMP",
      "PPO",
      "Sim-to-Real"
    ]
  },
  {
    "id": "xiaomi",
    "kind": "internship",
    "company": "小米移动软件有限公司",
    "companyEn": "Xiaomi",
    "title": "后端开发实习",
    "titleEn": "Backend engineering intern",
    "date": "2025.04 — 2025.08",
    "dateEn": "Apr — Aug 2025",
    "status": "软件工程",
    "statusEn": "Software engineering",
    "text": "参与智能汽车 Virtual ECU 搭建与测试，用 Python 开发 AUTOSAR ARXML 自动解析工具，结构化处理 6 类配置文件和 100+ 个节点/接口信息。",
    "textEn": "Supported Virtual ECU setup and testing. Built a Python AUTOSAR ARXML parser covering six configuration types and 100+ nodes and interfaces.",
    "tags": [
      "Python",
      "AUTOSAR / ARXML",
      "Virtual ECU"
    ]
  },
  {
    "id": "dahua",
    "kind": "internship",
    "company": "浙江大华股份有限公司",
    "companyEn": "Dahua Technology",
    "title": "结构工程师实习",
    "titleEn": "Mechanical engineering intern",
    "date": "2025.02 — 2025.04",
    "dateEn": "Feb — Apr 2025",
    "status": "机械工程",
    "statusEn": "Mechanical engineering",
    "text": "使用 Creo 完成 100+ 个连接器与结构零部件建模及工程图整理，开展尺寸链、公差与 5 类关键尺寸参数校核。",
    "textEn": "Created Creo models and drawings for 100+ connectors and structural parts, and checked dimensional chains, tolerances, and five categories of critical dimensions.",
    "tags": [
      "Creo",
      "CAD",
      "Tolerance analysis"
    ]
  }
];
export const projects = [
  {
    "id": "roof",
    "category": "rl",
    "name": "ROOF",
    "subtitle": "先创造空间，再恢复站立。",
    "subtitleEn": "Create space. Recover standing.",
    "label": "论文研究 · 受约束恢复",
    "labelEn": "Research · Recovery under constraints",
    "description": "以接触支持的几何反馈、运动先验与执行成本，学习一个仅依赖本体感知的人形机器人恢复策略。",
    "descriptionEn": "A single proprioceptive recovery policy combining contact-supported geometric feedback, a motion prior, and execution costs.",
    "status": "仿真与真机验证",
    "statusEn": "Simulation & hardware",
    "tags": [
      "SMP + PPO",
      "Geometric guidance",
      "Sim-to-Real"
    ],
    "video": "./media/roof-public-demo.mp4",
    "poster": "./media/roof-public-demo.jpg",
    "goal": "头顶障碍占据起身空间时，直接抬高身体可能加剧卡滞。研究目标是在保持起身动机的同时，通过低位调整和接触交互创造可恢复空间。",
    "goalEn": "An overhead obstacle can turn upward motion into further obstruction. The goal is to create room through low-posture adjustments and contact while retaining the incentive to stand.",
    "work": [
      "构建覆盖深度、水平净空与根部分离等几何反馈，主进展项结合低姿态和手部支撑；不指定逃离方向或动作轨迹。",
      "结合冻结的 SMP 运动先验、脚部运动成本与关节停滞成本，通过三阶段课程训练单一 PPO actor。",
      "部署时仅使用 93 维本体观测，输出 29 维关节目标；在家具和多物体场景检验从单板训练到真实约束的迁移。"
    ],
    "workEn": [
      "Designed coverage-depth, clearance and root-separation feedback; the main progress term is gated by low posture and hand support without prescribing a path.",
      "Combined a frozen SMP motion prior, foot-motion and joint-stall costs with a three-stage curriculum for one PPO actor.",
      "Deployed with 93-D proprioception and 29-D joint targets, testing transfer from single-board training to furniture and multi-object scenes."
    ],
    "result": "95 / 150",
    "resultLabel": "七类真实障碍中的恢复成功",
    "resultLabelEn": "Successful recoveries across seven hardware obstacle scenes",
    "note": "论文报告的导向板和随机自由板成功率分别为 88.5% 和 98.6%。去掉几何奖励后，导向板成功率降至 18.9%。真机障碍场景 95/150（63.3%），另有平地对照 20/20。成功要求 20 秒内站起并连续保持 3 秒。万圣节 demo 是团队项目展示，定量成绩依据论文独立评测。",
    "noteEn": "The paper reports 88.5% success on guided plates and 98.6% on randomized free plates. Removing geometric guidance reduces guided success to 18.9%. Hardware obstacle success is 95/150 (63.3%), plus a separate 20/20 flat-ground control. Success requires standing within 20 seconds and holding for 3 seconds. The Halloween demo presents the team project; quantitative results come from the paper evaluation.",
    "paperUrl": "./paper/roof-paper.pdf",
    "detailImage": "./paper/roof-hardware.png",
    "metrics": [
      {
        "value": "88.5%",
        "label": "导向板 · 仿真",
        "labelEn": "Guided plate · simulation"
      },
      {
        "value": "98.6%",
        "label": "随机自由板 · 仿真",
        "labelEn": "Randomized free plate · simulation"
      },
      {
        "value": "95/150",
        "label": "七类障碍 · 真机",
        "labelEn": "Seven obstacle scenes · hardware"
      }
    ]
  }
];
