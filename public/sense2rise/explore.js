'use strict';
(()=>{
// User-facing descriptions are paired with the scenario they actually describe.
// Inputs to a proposed check are distinct from the labels collected in simulation.
const flowData = {
  table: [
    {
      title:t("Onboard sensing","机载感知"), short:t("LiDAR + depth + joints","雷达 · 深度 · 关节"),
      state:t("Simulated sensor inputs","仿真输入已验证"), level:"tested",
      input:t("Head LiDAR, a fixed depth camera, gravity from the IMU and 29 joint angles.","头部激光雷达、固定深度相机、IMU 重力方向和 29 个关节角。"),
      process:t("Align the readings in time and transform the first returns into the robot’s frame. A missing return does not prove free space.","把同一时刻的首个回波和深度点转换到机器人坐标系。没有回波的地方仍然未知。"),
      output:t("Synchronized 3D points and body state for one observation.","一帧对齐的三维测量点和身体状态。")
    },
    {
      title:t("Local geometry","局部几何"), short:t("6 × 64 × 64 hit grids","6 × 64 × 64 命中栅格"),
      state:t("Grid encoder tested in simulation","命中栅格已接入仿真"), level:"tested",
      input:t("LiDAR and depth points near the table, plus the current body orientation.","桌下的雷达点、深度点和当前身体朝向。"),
      process:t("Split each sensor’s points into three slices and project each slice onto a 64 × 64 grid. Keep optional P2 estimates separate from observed surfaces.","沿躯干坐标轴把每种传感器的点分成三段，分别投影到 64 × 64 栅格。可选的 P2 补全与实测分开保存。"),
      output:t("Six hit grids per frame for ranking. The checks receive measured geometry directly.","每帧六张命中栅格用于评分。实测几何单独送入核验模块。")
    },
    {
      title:t("S1 · Rank moves","S1 · 动作排序"), short:t("4 possible moves","4 种候选动作"),
      state:t("Two decisions tested in simulation","仿真已测试两次连续决策"), level:"tested",
      input:t("Three observations, 100 ms apart. Each contains six hit grids, joint angles and gravity.","间隔 100 毫秒的三帧观测，每帧包含六张命中栅格、关节角和重力方向。"),
      process:t("A CNN encodes space. A GRU combines the three frames. A shared MLP scores success, clearance, collision avoidance and progress for each move.","CNN 提取空间特征，GRU 整合三帧记忆。共享 MLP 分别预测能否通过、净距是否足够、有无额外碰撞和能否推进。"),
      output:t("Propose holding, crawling straight, or turning left or right before crawling. Invalid input defaults to hold.","建议保持、直爬、左转接爬或右转接爬。输入无效时保持。")
    },
    {
      title:t("Clearance check","通行核验"), short:t("Sweep + stopping room","全身扫掠 · 制动余量"),
      state:t("Full online check pending","完整在线核验待验证"), level:"open",
      input:t("Proposed move, current posture and recent measurements of the table and its legs.","候选动作、当前姿态、桌底与桌腿附近最新的实测数据。"),
      process:t("Check the space every body part sweeps through, including the shoulders during a turn and the distance needed to stop. A predicted opening is insufficient.","检查转弯时肩部、髋部和双脚扫过的空间及制动距离。仅凭补全得到的出口无法放行。"),
      output:t("Release one motion segment, or hold and request fresh evidence.","放行一段动作，或保持姿势并重新观测。")
    },
    {
      title:t("S0 · Whole body","S0 · 全身执行"), short:t("29 joints · 50 Hz","29 关节 · 50 Hz"),
      state:t("Motion sequences tested separately","预设动作序列已复验"), level:"tested",
      input:t("An admitted skill, current joint angles and its reference motion.","已放行的技能指令、当前关节角和该技能的参考动作。"),
      process:t("In the shared PPO experiment, a skill head predicts three correction coefficients per joint once per segment. Feedback tracks the adjusted reference at 50 Hz.","共享 PPO 实验中，每段调用一个技能头，为各关节预测三个修正系数。控制器以 50 Hz 跟踪修正后的参考姿态。"),
      output:t("Joint targets and execution feedback. After a turn or crawl, observe again before choosing the next move.","输出关节目标和执行反馈。每段转向或爬行后，重新观测再决策。")
    },
    {
      title:t("Permission to rise","起身许可"), short:t("Kneel → stand","转跪 → 独立站稳"),
      state:t("Automatic permission pending","自动起身许可待验证"), level:"open",
      input:t("Updated body pose, measured overhead space, nearby obstacles and support state.","最新身体姿态、头顶实测净空、附近障碍和支撑状态。"),
      process:t("Check the whole kneeling and standing path. The head may be outside while the knees or pelvis are still under the table.","单独检查收膝、转跪到站起的全身路径。即使头已越过桌沿，骨盆或膝盖仍可能在桌底。"),
      output:t("Authorize the rise or keep crawling low. The current replay uses a scheduled transition.","允许起身，或继续低姿脱困。现有回放按预设时序切换。")
    }
  ],
  gap: [
    {
      title:t("Onboard sensing","机载感知"), short:t("LiDAR + depth + joints","雷达 · 深度 · 关节"),
      state:t("Onboard handoff pending","机载感知接入待验证"), level:"open",
      input:t("Partial views of the sofa and wall, gravity, joint angles and contact feedback.","沙发、墙面可见部分，重力方向、关节角和接触反馈。"),
      process:t("Use gravity and posture to identify the lower elbow and upper arm. Keep observations of the wall separate from the visible backrest.","结合重力与姿态分清上侧手臂和下侧肘部。区分墙面和靠背的可见部分，保留遮挡范围。"),
      output:t("A proposed estimate of body orientation and visible support surfaces.","身体朝向与可见支撑表面估计，供后续生成扶点。")
    },
    {
      title:t("Support geometry","扶点几何"), short:t("4 offsets × 3 depths","4 个偏移 × 3 个深度"),
      state:t("Offline geometry study","已做离线几何实验"), level:"partial",
      input:t("The visible side of the backrest, its orientation and the arm’s starting posture.","可见靠背侧面、表面朝向和手臂初始姿态。"),
      process:t("Extrapolate the upper edge from the side. Combine four lateral offsets with three reach depths. Mark unseen surfaces as inferred.","由可见侧面推测靠背上沿，将四个侧向偏移与三个探入深度组合。看不到的部分仍标为推测。"),
      output:t("Twelve possible hand placements. Their load capacity is still unknown.","十二个候选扶点。它们是否能承重仍然未知。")
    },
    {
      title:t("Rank handholds","扶点排序"), short:t("12 possible contacts","12 个候选扶点"),
      state:t("Offline comparison · Shared S1 pending","离线对照已完成 · 共享 S1 待验证"), level:"partial",
      input:t("Twelve targets, four geometry values, 29 initial joint angles and two components of the surface normal.","十二个扶点、四个几何量、29 个初始关节角和二维水平法向。"),
      process:t("The offline scorer uses distance-weighted regression on full simulation outcomes from similar starts. A shared online S1 has yet to be tested.","离线评分器用距离加权回归，参考相似起点的完整仿真结果给扶点排序。跨场景共享 S1 尚未验证。"),
      output:t("A suggested first contact. The v37 replay still uses a fixed first offset and one planned repositioning.","推荐首个扶点。v37 回放仍采用固定首次偏移和一次预设换点。")
    },
    {
      title:t("Load check","承重核验"), short:t("Probe → transfer","试触 → 逐步加载"),
      state:t("Online load check pending","在线承重核验待验证"), level:"open",
      input:t("The proposed hand position, measured surface and available joint or contact feedback.","建议扶点、实测表面和可用关节或接触反馈。"),
      process:t("Probe before loading the hand. Check whether the backrest supports the arm and whether the elbow and feet can share the load without slipping.","先试触，再逐渐加载。核实手能否承重、接触是否滑动，以及下侧肘部和双脚能否接力。"),
      output:t("Permit the transfer, or unload the arm and reassess the support.","允许换撑，或让手臂受控卸载，再次评估扶点。")
    },
    {
      title:t("S0 · Transfer","S0 · 换撑执行"), short:t("68 → 24 → 16","68 → 24 → 16"),
      state:t("Separate transfer experiment","已做独立换撑实验"), level:"tested",
      input:t("Four geometry measurements, 64 body values and a reference motion for transferring support.","四个几何量、64 维身体状态和换撑参考动作。"),
      process:t("A small network adjusts the reference with 16 bounded coefficients. In v37 the network stays frozen and the right leg starts 20 ms earlier.","小网络用 16 个限幅系数修正参考动作。v37 冻结该网络，把右腿参考动作提前 20 毫秒。"),
      output:t("The balance controller shifts weight from the elbow toward the feet and returns motion feedback.","平衡控制器配合下肘和双脚转移重心，返回动作反馈。")
    },
    {
      title:t("Permission to rise","起身许可"), short:t("Supported standing","允许扶靠站稳"),
      state:t("Automatic permission pending","自动起身许可待验证"), level:"open",
      input:t("Clearance at the shoulders and hips, foot support, contact state and body orientation.","肩髋净空、双脚支撑、手部接触和身体朝向。"),
      process:t("Check for room to extend the legs and lift the pelvis without losing support. The simulation’s v2 criterion permits one second of supported standing.","检查抬髋伸腿时有没有空间，支撑能否持续。仿真 v2 验收允许扶靠站稳一秒。"),
      output:t("Authorize a supported rise, or maintain support and replan. The replay does not issue this permission autonomously.","许可借力站起，或保持支撑并重规划。现有回放尚未自主签发许可。")
    }
  ]
};

const modelDetails = {
  rank: {
    params: '87,004',
    summary: t('The table selector compares four moves. During training, a second move reveals which first choices leave room to continue.', '桌下选择器比较四个动作。训练时再试第二步，判断哪些首步能给后续动作留出空间。'),
    steps: [
      {
        title: t('Three frames', '三帧观测'),
        metric: t('100 ms apart', '帧间隔 100 ms'),
        input: t('LiDAR and depth returns, 29 joint angles and the direction of gravity.', '雷达与深度相机的回波、29 个关节角和三维重力方向。'),
        process: t('Sample at −200, −100 and 0 ms. Each sensor contributes three slices marking observed surfaces.', '取当前及之前 100、200 ms 的观测。两个传感器各生成三层命中栅格。'),
        output: t('Each frame contains six 64 × 64 grids and 32 body values. Empty cells remain unknown.', '每帧有 6 张 64 × 64 栅格和 32 个本体量。无回波区域仍未知。')
      },
      {
        title: t('Two encoders', '双路编码'),
        metric: t('64 + 32 → 96', '64 + 32 → 96'),
        input: t('Six grids and 32 body values from one frame.', '单帧的六张栅格与 32 个本体量。'),
        process: t('A CNN extracts 64 spatial features. A dense layer encodes the body in 32 features. Join the two vectors.', '卷积网络提取 64 维空间特征，全连接层编码 32 维本体特征，再拼接。'),
        output: t('One vector of 96 features per frame, three vectors in all.', '每帧得到一个 96 维向量，共三个。')
      },
      {
        title: t('Short memory', '时序记忆'),
        metric: t('3 × 96 → 64', '3 × 96 → 64'),
        input: t('Three vectors ordered from the oldest observation to the latest.', '按时间从早到晚排列的三个特征向量。'),
        process: t('The GRU starts from zero for each decision and updates its memory once per frame.', '每次决策从零记忆开始，GRU 每读一帧就更新一次记忆。'),
        output: t('A 64-feature summary of recent body motion and nearby geometry, shared by all four candidates.', '概括近期姿态与周围几何变化的 64 维记忆，四个候选共用。')
      },
      {
        title: t('Score moves', '逐项打分'),
        metric: t('80 → 64 → 4', '80 → 64 → 4'),
        input: t('The 64 memory features plus a 16-value code for each move.', '同一份 64 维记忆，分别拼接每个动作的 16 维编码。'),
        process: t('The same multilayer network evaluates holding, crawling straight, and turning left or right before crawling.', '用同一个多层感知机分别评价保持、直爬、左转接爬和右转接爬。'),
        output: t('Four scores per move for success, clearance, avoiding extra collisions and forward progress.', '每个动作有通过、净距、无额外碰撞和有效推进四项分数，共 4 × 4 项。')
      },
      {
        title: t('Select one', '选择一项'),
        metric: t('4 × 4 → 1', '4 × 4 → 1'),
        input: t('The score matrix and a check that the latest frame contains sensor returns.', '四个动作的评分矩阵和当前帧是否有回波的检查结果。'),
        process: t('Choose the highest weighted total. Hold if the current grid has no hits or values are invalid.', '加权求和后取最高分。当前帧没有命中或数值无效时，选择保持。'),
        output: t('One recommended move. Execution still requires a separate check.', '一个候选动作建议。执行前仍需独立核验。')
      }
    ]
  },
  shared: {
    params: '95,353',
    summary: t('This shared PPO experiment learns a small adjustment for each motion segment. The controller tracks the adjusted reference at 50 Hz.', '这项共享 PPO 实验为每段动作学习一次小幅修正。控制器以 50 Hz 跟踪修正后的参考。'),
    steps: [
      {
        title: t('Skill input', '本体与指令'),
        metric: t('29 + 15 → 44', '29 + 15 → 44'),
        input: t('Joint angles at the start of a segment and the requested skill.', '动作段起始时的关节角和本段技能指令。'),
        process: t('Align left and right poses, then append a 15-value code identifying the skill.', '按左右镜像对齐关节角，再拼接标识当前技能的 15 维指令码。'),
        output: t('A 44-value vector describing the starting pose and the selected skill.', '一个 44 维向量，描述起始姿态与所选技能。')
      },
      {
        title: t('Encode', '共享编码'),
        metric: t('44 → 96 → 64', '44 → 96 → 64'),
        input: t('The 44 pose and command values.', '44 维姿态与指令向量。'),
        process: t('Two dense layers with tanh activations encode the input. All 15 skills share their weights.', '通过两层带 tanh 激活的全连接层，15 种技能共用这组权重。'),
        output: t('A 64-feature description of the current motion segment.', '当前动作段的 64 维特征。')
      },
      {
        title: t('Skill head', '选择技能头'),
        metric: t('1 of 15', '15 选 1'),
        input: t('The shared features and the skill code.', '共享特征和本段技能码。'),
        process: t('The skill code selects one output head. Each head specializes in a particular motion.', '技能码选中对应的输出分支。每个分支只负责一种动作。'),
        output: t('Three correction coefficients for each of the 29 joints, sampled once per segment.', '每个关节获得 3 个修正系数，共 87 个，每段只生成一次。')
      },
      {
        title: t('Adjust motion', '修正参考'),
        metric: t('3 × 29', '3 × 29'),
        input: t('The correction coefficients and a frozen reference motion.', '87 个系数与固定的参考动作。'),
        process: t('Blend three smooth curves per joint and add the resulting adjustment to its reference trajectory.', '每个关节按系数组合三条平滑曲线，将修正量叠加到原参考轨迹。'),
        output: t('A time-varying target for each joint over the segment.', '整段动作中随时间变化的 29 个关节目标。')
      },
      {
        title: t('Track joints', '关节跟踪'),
        metric: t('50 Hz', '50 Hz'),
        input: t('The adjusted reference and current body feedback.', '修正后的参考动作与当前本体反馈。'),
        process: t('The controller updates commands every 20 ms and blends consecutive skills during transitions.', '控制器每 20 ms 更新一次指令，在技能交接时平滑过渡。'),
        output: t('Joint commands for the simulator and fresh body observations for the next control step.', '送入仿真的关节指令，以及供下一控制步使用的新本体观测。')
      }
    ]
  },
  gap: {
    params: '2,056',
    summary: t('This separate network adjusts support transfer behind the sofa. Replay v37 freezes its weights and starts the right leg 20 ms earlier.', '这套独立网络修正背朝沙发时的换撑动作。v37 回放冻结其权重，将右腿参考提前 20 ms。'),
    steps: [
      {
        title: t('Read state', '几何与本体'),
        metric: t('4 + 64 → 68', '4 + 64 → 68'),
        input: t('Gap width, estimated backrest height, shoulder distance, predicted elevation and body feedback.', '缝宽、估计的靠背高度、肩到靠背距离、预测抬升量与本体反馈。'),
        process: t('Combine geometry with joint angles, joint velocities, gravity direction and angular velocity.', '拼接几何量、关节角、关节速度、重力方向与机身角速度。'),
        output: t('A 68-value snapshot at the transfer phase.', '换撑阶段的一组 68 维状态。')
      },
      {
        title: t('Normalize', '归一化'),
        metric: t('68 → 68', '68 → 68'),
        input: t('The state vector and per-feature statistics from training.', '状态向量和训练集内每个特征的统计量。'),
        process: t('Subtract each training mean, divide by its scale and clip the result to the range −3 to 3.', '逐项减去训练均值，除以对应尺度，再限制在 −3 到 3 之间。'),
        output: t('The same 68 features on comparable scales.', '仍为 68 维，各项数值的尺度更接近。')
      },
      {
        title: t('Fuse signals', '隐藏层融合'),
        metric: t('68 → 24', '68 → 24'),
        input: t('The normalized geometry and body features.', '归一化后的几何和本体特征。'),
        process: t('A dense layer combines the signals. A tanh activation bounds each response.', '通过一层全连接网络融合信号，再用 tanh 限制每个单元的输出。'),
        output: t('24 features describing how the body fits in the gap.', '概括身体姿态与夹缝空间关系的 24 维特征。')
      },
      {
        title: t('Corrections', '计算修正量'),
        metric: t('24 → 16', '24 → 16'),
        input: t('The 24 hidden features.', '隐藏层的 24 维特征。'),
        process: t('A linear layer predicts 16 adjustments. Scaled tanh limits each to ±0.35.', '线性层预测 16 个修正量，经 tanh 缩放后各自限制在 ±0.35 内。'),
        output: t('16 bounded adjustments to the transfer motion parameters.', '用于调整换撑动作参数的 16 个有界修正量。')
      },
      {
        title: t('Balance', '平衡控制'),
        metric: t('16 → 29', '16 → 29'),
        input: t('The 16 adjustments, reference parameters and body feedback.', '16 个修正量、原参考参数和本体反馈。'),
        process: t('Add the adjustments to the reference parameters, build smooth joint trajectories and track them with the frozen balance controller.', '把修正量加到原参数上，生成平滑轨迹，由冻结的平衡控制器跟踪。'),
        output: t('Joint commands during support transfer. Hand placement is evaluated separately.', '换撑阶段的关节控制指令。扶点选择单独评估。')
      }
    ]
  }
};

// All diagram labels are native HTML. Only the small symbols and wires use vector strokes.
const symbols = {
  frames:'<path d="M12 27 32 37 52 27M12 20 32 30 52 20"/><path d="M12 13 32 3 52 13 32 23Z" fill="var(--pale)"/><path d="m22 8 20 10m0-10L22 18" class="hot"/>',
  encoders:'<g opacity=".6"><path d="m15 7 17 6-17 7 17 7-17 6m0-26 17 20 17-19-17 5 17 20m-34 0 17-20m0 14 17 6"/></g><g fill="var(--pale)"><circle cx="15" cy="7" r="3"/><circle cx="15" cy="20" r="3"/><circle cx="15" cy="33" r="3"/><circle cx="32" cy="13" r="3" class="accent"/><circle cx="32" cy="27" r="3" class="accent"/><circle cx="49" cy="8" r="3"/><circle cx="49" cy="33" r="3"/></g>',
  memory:'<path d="M8 26h48m-4-4 4 4-4 4M40 18v-7Q40 5 34 5H21q-6 0-6 6v6m-4-4 4 4 4-4"/><rect x="19" y="17" width="24" height="17" rx="5" fill="var(--pale)"/><path d="M26 23v5m5-6v7m5-6v5" class="hot"/>',
  pick:'<path d="M9 7h9l13 13-13 13H9M31 20h12"/><circle cx="10" cy="7" r="3" fill="var(--pale)"/><circle cx="10" cy="33" r="3" fill="var(--pale)"/><circle cx="48" cy="20" r="10" fill="var(--pale)"/><path class="hot" d="m43 20 4 4 6-8"/>',
  adjust:'<path d="M7 20H57" stroke-dasharray="2 4"/><path class="hot" d="M7 21Q18 0 29 21T57 20" stroke-dasharray="3 4"/><path d="M7 21C19 0 23 1 32 20S43 40 57 19" stroke-width="2.6"/>',
  balance:'<path d="M12 9h40M12 20h40M12 31h40"/><g fill="var(--pale)"><circle cx="25" cy="9" r="4"/><circle cx="40" cy="20" r="4" class="accent"/><circle cx="19" cy="31" r="4"/></g>',
  sense:'<circle cx="32" cy="20" r="17" fill="var(--pale)"/><circle cx="32" cy="20" r="10" stroke-dasharray="2 3"/><path d="M32 20 47 4M15 20H9m46 0h-6M32 3V1m0 36v2"/><circle cx="32" cy="20" r="3" fill="currentColor"/><circle cx="20" cy="8" r="2.6" class="accent"/><circle cx="48" cy="25" r="2.4" class="accent"/>',
  room:'<path fill="var(--pale)" d="m6 27 17-9 35 4-16 11Z"/><path d="M7 27V11l16-8 34 4v15M7 11l34 4 16-8M41 15v18M23 3v15" stroke-dasharray="1 3.5" stroke-width="2.8"/><path class="hot" d="M24 28q1-10 10-15m-6 0h6l-1 6"/>',
  surface:'<path d="M6 18v14l37 4 15-11V11" stroke-dasharray="1 3" stroke-width="2.5"/><path d="M6 18 21 7l37 4-15 11Z" fill="var(--pale)"/><path d="m22 12 24 3m-28 1 24 3" stroke-dasharray="1 6" stroke-width="2.5"/><circle cx="31" cy="13.4" r="3" class="accent"/><path d="M31 1v7" class="hot"/>',
  rank:'<path d="M13 7h23M13 16h36M13 25h27M13 34h13" stroke-width="4"/><path d="M13 16h36m5-1 3 3 5-7" class="hot" stroke-width="3"/><path d="M5 7h.1M5 16h.1M5 25h.1M5 34h.1" stroke-width="3"/>',
  gate:'<path d="M5 6h54M5 34h54M8 28l15-4 12 3 11-6" stroke-width="2.6"/><circle cx="50" cy="20" r="4" fill="var(--pale)"/><circle cx="23" cy="24" r="2.4" fill="white"/><circle cx="35" cy="27" r="2.4" fill="white"/><path class="hot" d="M30 10v10m-4-7 4-4 4 4m-8 4 4 4 4-4"/>',
  probe:'<path d="M5 27h54v8H5zm2-17h15l8 6h16q9 0 9 8h-7l-3-3h-9l-5 4H20L13 17H7Z" fill="var(--pale)"/><path class="hot" d="M36 2v10m-4-4 4 4 4-4M19 38V29m26 9V29"/>',
  control:'<path d="M5 33h54" opacity=".4"/><path d="M8 30h7l7-12 12 6 9-15 12 20" stroke-width="3"/><g fill="white"><circle cx="22" cy="18" r="3.4"/><circle cx="34" cy="24" r="3.4"/><circle cx="43" cy="9" r="3.4" class="accent"/><circle cx="55" cy="29" r="3.4"/></g>',
  rise:'<path d="M13 37h37M27 14v9l-7 12m7-12 9 12M16 20l11-7 11 6" stroke-width="2.7"/><circle cx="27" cy="6" r="4.2" fill="var(--pale)"/><path d="M49 25V6m-5 6 5-6 5 6" class="hot" stroke-width="2.7"/>'
};
const query = new URL(location.href).searchParams;
const choice = (name, values, fallback) => values.includes(query.get(name)) ? query.get(name) : fallback;
const getIndex = (name, length, fallback) => {
  const n = Number(query.get(name));
  return Number.isInteger(n) && n>0 && n<=length ? n-1 : fallback;
};
const chart = one("flow-canvas"), wires = chart.querySelector(".wires");
const mainPin = one("inspector").querySelector(".pin");
const layerPin = one("network").querySelector(".pin");
const two = n => String(n).padStart(2,"0");
const compact = matchMedia("(max-width:740px)");
let scene = choice("scene",Object.keys(flowData),"table");
let model = choice("model",Object.keys(modelDetails),"rank");
function fillFields(root, record) {
  root.querySelectorAll("[data-field]").forEach(el => el.textContent=record[el.dataset.field]);
}
function icon(key) {
  return '<svg class="module-icon" aria-hidden="true" viewBox="0 0 64 40" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9">' + symbols[key] + '</svg>';
}
function pressed(els, key, value) {
  els.forEach(b => b.setAttribute("aria-pressed",String(b.dataset[key]===value)));
}
function updatePin(btn,locked) {
  btn.setAttribute("aria-pressed",String(locked));
  btn.querySelector("span").textContent = locked ? t("Unpin","取消固定") : t("Pin","固定");
  btn.title = locked ? t("Release selection (Esc)","取消固定（Esc）") : t("Keep this step visible","固定当前模块");
}
function keepLink() {
  // Selection is shareable without creating a browser history entry for every hover.
  const url = new URL(location.href);
  for (const [key,value,initial] of [["scene",scene,"table"],["step",workflow.current+1,3],["model",model,"rank"],["layer",stack.current+1,1]]) {
    if(compact.matches && (key==="step" || key==="layer")){
      const group=key==="step"?workflow:stack;
      if(group.open) url.searchParams.set(key,value);
      else url.searchParams.delete(key);
    } else if(value===initial) url.searchParams.delete(key);
    else url.searchParams.set(key,value);
  }
  try { if(url.href!==location.href)history.replaceState(null,"",url); } catch {} // file URLs can restrict History.
}
const detailsPanel = one("inspector");
// The detail panel follows the selected row on narrow screens. On a wider
// screen, it keeps a stable reading position while the pointer moves.
function makeExplorer(host,pin,detailBox,n,initial,render) {
  const home=detailBox.parentElement;
  const ticks=detailBox.querySelector(".ticks");
  ticks.innerHTML="<i></i>".repeat(n);
  const group = {current:initial, locked:false, buttons:[], open:true};
  function position() {
    const b=group.buttons[group.current];
    if(compact.matches) {
      if(b.nextElementSibling!==detailBox) b.after(detailBox);
    } else if(detailBox.parentElement!==home) home.append(detailBox);
    detailBox.hidden=compact.matches && !group.open;
    for(const el of group.buttons){
      if(compact.matches) el.setAttribute("aria-expanded", String(el===b && group.open));
      else el.removeAttribute("aria-expanded");
    }
  }
  compact.addEventListener("change",()=>{
    group.open=true;
    group.show(group.current,false);
  });
  group.reveal=()=>{
    if(!compact.matches)return;
    const b=group.buttons[group.current], r=b.getBoundingClientRect();
    const top=document.querySelector("header").offsetHeight+12;
    if(r.top<top || (!detailBox.hidden && detailBox.getBoundingClientRect().bottom>innerHeight-10)){
      window.scrollBy({top:r.top-top,behavior:"instant"});
    }
  };
  for(let i=0;i<n;i++){
    const b=document.createElement("button");
    b.type="button";
    b.className="module";
    b.dataset.i=String(i);
    b.setAttribute("aria-controls",detailBox.id);
    group.buttons.push(b);
    host.append(b);
    b.addEventListener("pointerenter",e=>{
      if(!compact.matches && e.pointerType!=="touch" && !group.locked && group.current!==i) group.show(i);
    });
    b.addEventListener("focus",()=>{
      if(!compact.matches && b.matches(":focus-visible") && !group.locked && group.current!==i) group.show(i);
    });
    b.addEventListener("click",()=>{
      if(compact.matches){
        const expand=!(group.open && group.current===i);
        group.show(i,false,expand);
        group.reveal();
      }else group.show(i,!(group.locked && group.current===i));
    });
    b.addEventListener("keydown",e=>{
      if(!["ArrowRight","ArrowDown","ArrowLeft","ArrowUp","Home","End"].includes(e.key))return;
      e.preventDefault();
      const k=e.key==="Home"?0:e.key==="End"?n-1:(i+(["ArrowRight","ArrowDown"].includes(e.key)?1:n-1))%n;
      group.show(k);
      group.buttons[k].focus();
      group.reveal();
    });
  }
  group.show=(i,locked=group.locked,open=true)=>{
    group.current=(i+n)%n;
    group.locked=locked;
    group.open=open;
    for(const [idx,b] of group.buttons.entries()){
      const on=idx===group.current;
      b.classList.toggle("active",on);
      b.classList.toggle("locked",on && locked);
      b.setAttribute("aria-pressed",String(on && locked));
      if(on)b.setAttribute("aria-current","step");else b.removeAttribute("aria-current");
      ticks.children[idx].classList.toggle("filled",idx<=group.current);
    }
    updatePin(pin,locked);
    position();
    render(group.current);
  };
  pin.onclick=()=>group.show(group.current,!group.locked);
  return group;
}
const stepsForScene = () => ["sense",scene==="gap"?"surface":"room","rank",scene==="gap"?"probe":"gate","control","rise"];
const layerIcons = {
  rank:["frames","encoders","memory","rank","pick"],
  shared:["frames","encoders","pick","adjust","control"],
  gap:["frames","balance","encoders","adjust","control"]
};
function renderStep(i) {
  const item=flowData[scene][i];
  one("step-no").textContent=t("Step ","步骤 ")+two(i+1)+" / 06";
  one("node-title").textContent=item.title;
  one("node-state").textContent=item.state;
  one("node-state").dataset.level=item.level;
  one("step-mark").innerHTML=icon(stepsForScene()[i]);
  fillFields(one("node-detail"),item);
  wires.querySelectorAll("path[data-route]").forEach(path=>{
    const active=path.dataset.route.split("-").includes(String(i));
    path.classList.toggle("lit",active);
    const mode=path.dataset.kind;
    path.setAttribute("marker-end","url(#tip-"+(active && mode==="normal" ? "active" : mode)+")");
  });
  detailsPanel.querySelector('[data-change="1"] span').textContent=i===5?t("Restart","回到开头"):t("Next","下一步");
  keepLink();
}
function renderLayer(i){
  const item=modelDetails[model].steps[i];
  one("layer-no").textContent=t("Layer ","层级 ")+two(i+1)+" / 05";
  one("layer-title").textContent=item.title;
  one("layer-shape").textContent=item.metric;
  one("layer-mark").innerHTML=icon(layerIcons[model][i]);
  fillFields(one("layer-fields"),item);
  keepLink();
}
const workflow=makeExplorer(chart,mainPin,detailsPanel,6,getIndex("step",6,2),renderStep);
const stack=makeExplorer(one("layers"),layerPin,one("layer-panel"),5,getIndex("layer",5,0),renderLayer);
function entry(i,key,title,note){
  return '<span class="module-no">'+two(i+1)+'</span>'+icon(key)+'<strong>'+title+'</strong><small>'+note+'</small><svg class="i chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
}
function setScene(next) {
  scene=next;
  chart.dataset.scene=scene;
  const gap=scene==="gap";
  pressed(all(".segmented button"),"scene",scene);
  const replay=one("scene-replay");
  replay.dataset.cover=scene;
  replay.querySelector(".scene-art").style.backgroundImage='url("'+one(scene).querySelector("img").src+'")';
  one("clip-length").textContent=gap?"00:09":"00:20";
  replay.onclick=()=>one(scene).querySelector(".replay").click();
  replay.setAttribute("aria-label",t("Play simulation · ","播放仿真回放 · ")+one(scene+"-title").textContent);
  one("scene-question").textContent=gap?t("Where can the robot brace its hand?","手撑在哪里，才能把重心移到脚上？"):t("Which turn leaves room to crawl out?","往哪边转，才有空间爬出去？");
  const icons=stepsForScene();
  workflow.buttons.forEach((b,i)=>{
    const s=flowData[scene][i];
    b.innerHTML=entry(i,icons[i],s.title,s.short);
  });
  workflow.show(workflow.current,workflow.locked,!compact.matches || query.has("step"));
  connect();
}
function setModel(next,idx=0) {
  model=next;
  const info=modelDetails[model];
  pressed(all("[data-model]"),"model",model);
  one("model-params").textContent=info.params+t(" parameters"," 个参数");
  one("model-summary").textContent=info.summary;
  stack.buttons.forEach((b,i)=>{
    const item=info.steps[i];
    b.innerHTML=entry(i,layerIcons[model][i],item.title,item.metric);
  });
  stack.show(idx,false,!compact.matches || query.has("layer"));
}
// Routing is based on the actual button bounds. The short arrows occupy the
// central gap, and the two independent paths have dedicated outside lanes.
function connect() {
  const box=chart.getBoundingClientRect();
  if(!box.width || compact.matches)return;
  const nodes=workflow.buttons.map(b=>{
    const r=b.getBoundingClientRect();
    return {x:r.x-box.x+r.width/2,y:r.y-box.y+r.height/2,l:r.left-box.x,r:r.right-box.x,t:r.top-box.y,b:r.bottom-box.y};
  });
  const defs=Object.entries({normal:"#97a9c3",active:"#315ae7",measure:"#436cea",return:"#21887e"})
    .map(([k,color])=>'<marker id="tip-'+k+'" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto" markerUnits="userSpaceOnUse"><path fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" stroke="'+color+'" d="M3 1 7 4.5 3 8"/></marker>').join("");
  let content="<defs>"+defs+"</defs>";
  function line(i,j,d,kind="normal"){
    content+='<path data-route="'+i+'-'+j+'" data-kind="'+kind+'" d="'+d+'"></path>';
  }
  for(let i=0;i<5;i++){
    const a=nodes[i], b=nodes[i+1];
    line(i,i+1,"M"+a.x+" "+(a.b+1)+"V"+(b.t-3));
  }
  const [sense,geo,,gate,skill]=nodes;
  const left=10, right=box.width-10;
  line(4,0,"M"+(skill.l-1)+" "+skill.y+"H"+(left+10)+"q-10 0 -10 -10V"+(sense.y+10)+"q0 -10 10 -10H"+(sense.l-4),"return");
  line(1,3,"M"+(geo.r+1)+" "+geo.y+"H"+(right-10)+"q10 0 10 10V"+(gate.y-10)+"q0 10 -10 10H"+(gate.r+4),"measure");
  chart.querySelector(".direct").style.top=(geo.y+gate.y)/2+"px";
  chart.querySelector(".observe").style.top=(sense.y+skill.y)/2+"px";
  wires.setAttribute("viewBox","0 0 "+box.width+" "+box.height);
  wires.innerHTML=content;
  renderStep(workflow.current);
}
all(".segmented button").forEach(b=>{
  b.onclick=()=>setScene(b.dataset.scene);
});
for(const [key,group] of [["change",workflow],["layer-change",stack]]){
  all("[data-"+key+"]").forEach(b=>b.onclick=()=>{
    group.show(group.current+Number(b.getAttribute("data-"+key)));
    group.reveal();
  });
}
all("[data-model]").forEach(b=>b.onclick=()=>setModel(b.dataset.model));
document.addEventListener("keydown",e=>{
  if(e.key!=="Escape" || player.open)return;
  for(const group of [workflow,stack])if(group.locked)group.show(group.current,false);
});
setModel(model,stack.current);
setScene(scene);
new ResizeObserver(connect).observe(chart);
compact.addEventListener("change",connect);
document.fonts.ready.then(connect);
})();
