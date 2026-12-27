import { copy, type Language } from '../report/copy.js'

const pairs = {
  local: ['Local & offline', '本地离线运行'], exit: ['End session','结束体验'], home: ['Home','返回首页'],
  title: ['16 personalities.', '16 种人格，'], subtitle: ['Zero questions.', '0 道问题。'],
  intro: ['How do you build with AI? Follow four choices from the first idea to the final review.', '和 AI 一起写代码时，你是哪种搭档？从第一步怎么开始，到最后怎么验收，看看四个选择背后的协作习惯。'],
  demo: ['Explore a sample report','体验合成报告'], personal: ['Check local coverage','查看本地覆盖情况'],
  experiment: ['Experimental · Local files show coverage only. These formats cannot verify who made a choice, even with more files.', '实验功能 · 本地文件仅能展示覆盖情况。现有格式无法核实是谁做了选择，增加文件也无法解决。'],
  safe: ['No account, upload, model call or telemetry. Your files stay unchanged.', '无需账户，不上传、不调用模型、不收集遥测。原文件保持不变。'],
  source: ['Choose your sources','选择数据来源'], lookup: ['Find standard files','查找标准位置'], addFiles: ['Choose files','选择文件'], addFolder: ['Choose folder','选择文件夹'],
  recursive: ['Include subfolders of a chosen folder','手动选择文件夹时包含子文件夹'],
  scope: ['Confirm file access','确认本次读取范围'],
  periodTitle: ['Report dates','报告统计时段'],
  periodHint: ['Dates filter records in the report. A conversation can span several days, so changing dates keeps your file selection and size unchanged.', '日期只筛选报告中的记录。同一会话可能跨越多天，调整日期不会改变勾选的文件或大小。'],
  advanced: ['Review or change files','查看或调整文件'],
  chooseOne: ['Select at least one file below to start.', '请展开下方列表，至少勾选一个文件。'],
  metadata: ['Choose a tool first. Finding files checks names and metadata only. Add another tool by repeating this step.', '先选择工具。查找仅查看文件名和元数据，可重复此步添加另一个工具。'],
  unchecked: ['Other JSONL names · opt in to backups','其他 JSONL 文件名 · 可选备份'], standard: ['Standard names','标准命名'],
  eligible: ['Files to scan','待扫描文件'], skippedFiles: ['Skipped or repeated entries','已跳过或重复的条目'],
  largest: ['Largest first', '大文件优先'], original: ['Restore original order', '恢复原顺序'],
  deselect: ['Uncheck all files', '取消全部勾选'],
  perRun: ['Per run', '每次最多'], filesMax: ['files', '个文件'],
  oversize: ['Over the size limit by', '已超出容量上限'],
  tooMany: ['Over the file limit by', '已超出文件数量上限'],
  file: ['file', '个文件'],
  cannotStart: ['Cannot start analysis', '无法开始分析'],
  adjustFiles: ['Adjust file selection', '调整文件选择'],
  reduce: ['Open “Review or change files” and uncheck some files.', '展开「查看或调整文件」，取消部分勾选。'],
  tooLarge: ['Over the limit even alone', '单个文件已超限'],
  budgetNote: ['Extra checks or many records in a single conversation or across this run can still interrupt analysis.', '额外核验、单个会话或整批记录过多仍可能中断分析。'],
  attempted: ['Files attempted', '已尝试处理的文件'],
  discarded: ['No partial results were used.', '本次未采用任何部分结果。'],
  check: ['Select this group','全选此组'], uncheck: ['Clear this group','清空此组'], reset: ['Clear selection and start over','清空并重新选择'],
  run: ['Start analysis','开始分析'], scopeNote: ['Starting authorizes two full scans of checked files for this run. Additional checks may reread records. Rollback checks can use structural information outside these dates. Today ends at the start of this run.', '点击「开始分析」后，仅本次可读取勾选文件。将完整扫描两遍，必要时复核部分记录。回退核对可能用到时段外的结构信息。今天只统计到开始分析时。'],
  dateLabel: ['Period','日期范围'], year: ['Past year','过去一年'], all: ['All dates','全部日期'], custom: ['Custom','自定义'],
  '7': ['Last 7 days','最近 7 天'], '30': ['Last 30 days','最近 30 天'], '90': ['Last 90 days','最近 90 天'],
  start: ['From','开始日期'], end: ['Through','结束日期'], loading: ['Waiting for selection or checking metadata…','等待选择或检查元数据中…'],
  checking: ['Checking file','检查文件'], verifying: ['Verifying file','核验文件'], resolving: ['Resolving history','核对会话关系'],
  evaluating: ['Checking eligibility','检查证据资格'], reporting: ['Preparing coverage','生成覆盖报告'], cancel: ['Cancel','取消'],
  fallback: ['Enter a path in the launch terminal','在启动终端输入路径'], terminal: ['No interactive terminal available. Restart in a terminal.','没有交互式终端，请在终端中重新启动。'],
  unavailablePicker: ['System picker unavailable. You can enter one absolute path in the launch terminal.', '系统选择器不可用。可在启动终端输入一个绝对路径。'],
  changed: ['Dates changed. Review the updated scope.','日期已改变，请重新核对范围。'], failed: ['Operation failed. Review the source or try again.', '操作未完成，请检查来源或重试。'],
  busy: ['A task is already active.','已有任务正在进行。'], limit: ['Selection limit reached. Choose a smaller folder or at most 256 files.', '达到选择上限。请缩小文件夹范围，最多勾选 256 个文件。'],
  empty: ['No new eligible files found. Check the tool and location.', '没有找到新的可选文件，请检查工具和位置。'],
  done: ['Session ended. You can close this tab.', '体验已结束，可以关闭此页面。'],
  lost: ['Disconnected. Reopen your private launch link or restart 16Vibes.', '连接已断开。请重新打开终端中的专用链接或重启 16Vibes。'],
  idle: ['Idle session ending soon. Stay connected','即将因闲置退出，点击继续体验'],
  save: ['Save offline HTML','保存离线报告'], confirm: ['Save a private HTML file containing this report, dates and potentially sensitive activity or preference data?','将完整报告保存为独立 HTML 文件？其中包含日期、活动或偏好等可能敏感的信息，请妥善保管。'],
  adjust: ['Adjust scope','调整分析范围'], rerun: ['Analyze again','重新分析'], sample: ['Synthetic demo','合成演示'], sparse: ['Sparse','样本不足'], gapCase: ['Known gap','已知缺口'],
  question: ['Four preferences','四维协作画像'], why: ['Behind the choices','这些判断从哪里来？'], link: ['See evidence','查看行为依据'],
  guide: ['Your AI collaboration guide','你的 AI 协作指南'], patterns: ['Collaboration patterns','协作特点'], friction: ['Possible friction','可能遇到的协作摩擦'], next: ['Try next time','下次可以试试'],
  reliable: ['How reliable is this report?', '这份报告有多可靠？'], detail: ['Calculation and goals','计算依据与逐目标明细'], no: ['No eligible choices in this sample','样本没有可计分的选择'],
  privacy: ['Privacy and scoring','隐私与评分透明度'], gates: ['Minimum weight 4, three independent goals, two dates and two independent supports for a winning side. Strong choices start at 1, medium at ½. Shared choices split evenly.', '每轴至少需要权重 4、3 个独立目标和 2 个证据日期，定向还需要优势侧至少 2 份独立支持。强证据起始权重 1，中等为 ½，共享选择均分。'],
  events: ['Events','行为事件'], onlyL: ['Left only','仅左侧目标'], onlyR: ['Right only','仅右侧目标'], mixed: ['Both','两侧都有的目标'],
  raw: ['Raw direction retained before gates','不考虑门槛时方向保留'], lostGate: ['Eligibility lost','失去资格'],
  unstable: ['Removing one goal can leave too little evidence.', '移除一个目标后，剩余证据可能不够判定。'],
  shift: ['Removing one goal can change this preference.', '少一个目标就可能改变这项倾向。'],
  sensitivity: ['What changes if we leave one out?', '每次少算一个，结论会怎样？'],
  noTest: ['No direction to retest.', '没有已确定的方向可复算。'],
  limits: ['These examples test the scoring rules with specified facts. They cannot validate automatic recognition or predict performance.', '这些案例使用预设事实检验评分规则，无法验证自动识别效果，也无法预测表现。'],
  copyBtn: ['Copy instruction','复制指令'], copied: ['Copied','已复制'], manual: ['Select the text to copy manually.','请选中文字手动复制。'],
  coverage: ['What your files cover','本次文件覆盖情况'], coverageNote: ['Candidate rows may include automated input. Counts cannot establish sessions, personal activity or independent choices.', '候选行可能包含自动化输入。行数无法证明会话数、个人活跃度或独立选择数。'],
  noneFound: ['No candidate rows in this range. Check file formats, exclusions and dates.', '该范围未发现候选行，请检查格式、排除原因和日期。'],
  issues: ['File checks and omissions','文件检查与缺口'], reasonsOverlap: ['Counts may overlap. A verified file can still contain unsupported records.', '各原因可能重叠。核验通过的文件仍可能包含不支持的记录。'],
  recognized: ['Recognized format','格式已识别'], consistency: ['File checks passed','文件核验通过'],
  omitted: ['Files omitted','未纳入文件'], unrecognized: ['Verified files with unknown format','核验通过但格式未知'],
  changedFile: ['A reviewed file changed. Clear the selection and find it again before retrying.', '有文件在选择后发生变化。请清空选择并重新查找，再确认分析。'],
  match: ['Matched','一致'], appended: ['New content appended','有新增内容'], uncheckedFile: ['Unchecked','未核验'],
  unknownFormat: ['Unknown format','未知格式'], unavailableEvidence: ['No attributable choices','没有可归属的选择'],
  activity: ['Dates with eligible choices','有有效选择的日期'], overview: ['Analysis overview','分析概览'], preset: ['Preset facts only · no transcript files', '仅使用预设事实 · 未读取会话文件'],
  insufficient: ['There are too few eligible choices to name a style.', '可用的选择还不够，暂时无法判断协作风格。'],
  even: ['A mix across all four preferences','四个维度都呈现混合偏好'],
  several: ['What stands out so far','已经能看出的偏好'], caveat: ['The two profiles differ on the balanced preference. Both fit equally.', '两个角色只在平衡的维度上不同，目前同等符合。'],
  duplicate: ['Duplicates','重复行'], excluded: ['Excluded','已排除'], unsupported: ['Unsupported','不支持'], damaged: ['Damaged','损坏行'],
  provisional: ['Scanned files and tentative dates are separate from eligible evidence.', '核验文件和候选日期均不能等同于有效证据。'],
  updated: ['Copy version','文案版本'], example: ['Example','示例'], noScore: ['No personal score','不生成人格评分']
} as const
export function words(lang: Language) {
  const i = lang === 'en' ? 0 : 1
  const localized = Object.fromEntries(Object.entries(pairs).map(([key, v]) => [key, v[i]])) as Record<keyof typeof pairs,string>
  return { ...copy[lang], ...localized }
}

export const axesCopy = {
  en: [
    ['How do you get started?', 'Plan', 'Vibe', 'Before the first line'],
    ['Who makes the choice?', 'Control', 'Trust', 'Who has the last word?'],
    ['How much detail comes first?', 'Detailed', 'Brief', 'The opening brief'],
    ['When do you review?', 'Stepwise', 'All at once', 'Time for a checkpoint']
  ],
  'zh-CN': [
    ['你习惯怎样起步？','规划','即兴','第一行代码之前'],
    ['有多种方案时，谁来拍板？','掌控','授权','拍板权在谁手里'],
    ['一开始会说明多少需求细节？','详述','简述','开场白有多长'],
    ['你希望什么时候验收？','分步','整包','什么时候喊一声「停」']
  ]
} as const

// Tag, observed choice, conditional trade-off and a visible, optional experiment.
export const habits = {
  en: {
    P: ['Plan first','You compared options before building.','A long comparison can delay a small trial.', 'Compare two approaches and flag the cheapest reversible test.'],
    V: ['Try it out','You used a trial to pick a direction.','A prototype can outgrow its original scope.', 'Build one small prototype and pause before expanding it.'],
    C: ['Final say','You made a choice between viable options.','Waiting for a decision may block routine steps.', 'Bring me the key decision and list what can proceed independently.'],
    T: ['Room to choose','You explicitly let the assistant choose.','Unstated boundaries may leave a consequential choice open.', 'Choose the implementation. Ask before changing the public interface.'],
    D: ['Specific up front','You volunteered concrete requirements.','A long brief can hide the essential constraint.', 'Summarize my must-haves and separate them from examples before starting.'],
    B: ['Short and clear','You gave a self-contained short brief.','A concise brief can leave edge cases open.', 'List the assumptions that would change the implementation.'],
    S: ['Checkpoints','You arranged an intermediate review.','A checkpoint for every change could interrupt a short task.', 'Show me one working slice before applying the pattern elsewhere.'],
    A: ['One handoff','You asked to review only at the end.','A late review can make a change of direction expensive.', 'Deliver the finished change with a checklist of what you verified.']
  },
  'zh-CN': {
    P: ['先想再做','你在动手前比较过不同方案。','比较得太久，小实验可能迟迟开不了工。','请比较两种方案，指出成本最低、可撤回的验证方式。'],
    V: ['先试一版','你通过试做来确定方向。','原型可能在不知不觉间超出原定范围。','先做一个最小原型，扩展前停下来让我看看。'],
    C: ['亲自拍板','你在多个可行方案中亲自做了选择。','每一步都等待拍板，常规工作也可能被卡住。','把关键选择交给我，并列出哪些工作可以独立推进。'],
    T: ['给足空间','你明确把选择权交给过 AI。','边界没有说清时，重要决定也可能被一并交出去。','实现方式由你决定。改动对外接口前先问我。'],
    D: ['细节先行','你主动说明了具体要求。','需求写得很长时，关键约束可能容易被忽略。','开始前，请把我的硬性要求和举例分开整理。'],
    B: ['言简意赅','你用简短的描述交代了完整要求。','简短的描述有时会留下未说明的边界情况。','请列出会改变实现方式的关键假设。'],
    S: ['分段过目','你安排过中途验收。','小任务如果处处停下来确认，可能打断节奏。','先让我看一个能运行的局部，再把做法推广到其他地方。'],
    A: ['整体交付','你指定过只在最终交付时验收。','如果到最后才调整方向，返工范围可能更大。','请一次性交付完整改动，并附上已验证事项清单。']
  }
} as const
export const lines = {
  en: ['A blueprint before the first brick.', 'The plan is in your hands.', 'A short brief opens the game.', 'A route and a landing point.',
    'You call the scenes. AI picks the angles.', 'A detailed brief, then room to work.', 'A short pitch and a few edits.', 'Set the destination and hand over the keys.',
    'A small trial shapes the next cut.', 'Try the idea and own the decision.', 'Short loops, close inspection.', 'A quick start and one finish line.',
    'Try a cut, then take a look.', 'A trial with room to wander.', 'A few words to start the expedition.', 'A little direction, a lot of magic.'],
  'zh-CN': ['第一块砖落地前，先画蓝图。','方案在手，方向你定。','简短开局，步步看棋。','你定航线，落地见分晓。',
    '你来分镜，镜头交给 AI。','细节写进剧本，给执行留空间。','短短几句开题，分段过稿。','定好目的地，就交出钥匙。',
    '先试一刀，再看怎么雕。','点子先试，方案自己选。','小步试，仔细看。','快速开局，终点见。',
    '先试一版，再看展品。','先做个梦，给它发挥的空间。','几句话就能开始探险。','给点方向，留点魔法。']
}

export const balanceTips = {
  en: {
    PV: 'Suggest one fast trial and one short plan. Let me choose how to start.',
    CT: 'Separate decisions that need my approval from ones you can make independently.',
    DB: 'Ask which constraints matter before expanding my brief.',
    SA: 'Offer a midpoint check and a final-only review as two options.'
  },
  'zh-CN': {
    PV: '请给出一次快速试做和一份短计划，让我选择怎样起步。',
    CT: '请把需要我确认的决定和你能自行处理的决定分开列出。',
    DB: '扩展我的简述前，先问清哪些约束最重要。',
    SA: '请列出中途检查和最终一次验收两种安排，供我选择。'
  }
}
