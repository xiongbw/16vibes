import type { Reason } from '../contracts/index.js'
import { copy, type Language } from '../report/copy.js'

const pairs = {
  local: ['Running locally', '仅在本机运行'], home: ['Home','返回首页'],
  title: ['16 coding styles.', '16 种风格，'], subtitle: ['Zero questions.', '0 道问题。'],
  intro: ['See how your selected AI coding sessions unfold, from the first message to the tools in the mix.', '开场一篇长文，还是边聊边补？从所选 AI 编程会话里，看看这段时间的协作风格。'],
  styleTitle: ['Explore collaboration style','查看协作风格'],
  makeStyle: ['Generate style report','生成风格报告'],
  sourceHint: ['Choose one or both tools to list local files. Claude Code support is experimental.', '可多选，选择后只列出本地文件。Claude Code 支持为实验性功能。'],
  styleNote: ['The report describes selected records only. Inputs may be automated or shared. Some dimensions may remain open.', '报告仅描述所选记录。输入可能来自自动化程序或多人，证据不足的维度会保留问号。'],
  styleConsent: ['Select “Generate style report” to authorize one local run to read selected files, count inputs and tool pairs, and temporarily measure eligible input lengths. Files stay on this computer and remain unchanged. No transcript text is saved.', '点击「生成风格报告」，仅授权本次在本机读取勾选文件，统计输入数和工具配对次数，并临时计算合格输入的长度。不上传、不修改原文件，不保存会话正文。'],
  highlights: ['Collaboration highlights · Experimental','协作花絮 · 实验版'],
  makeHighlights: ['Generate highlights','生成花絮'],
  highlightNote: ['Look for patterns in local conversations. Inputs may be automated. No personality score.', '从本地会话中寻找有趣的片段。输入可能由程序生成，不做人格评分。'],
  highlightConsent: ['Generate highlights reads the selected files once per authorization on this computer to compare interaction patterns, daily pair counts across sessions and message lengths. No uploads or changes to your files.', '点击「生成花絮」，仅授权本次在本机读取勾选文件，分析互动节奏、跨会话的每日来回次数和消息长短。不上传，不修改原文件。'],
  highlightDates: ['Choose dates','选择日期范围'],
  findingHighlights: ['Finding highlights','寻找花絮'],
  finishingHighlights: ['Putting the reel together','整理花絮'],
  developer: ['Developer tools','开发者工具'],
  save: ['Save offline HTML','保存离线报告'],
  diagnostics: ['Check local files','检查本地文件'],
  experiment: ['Experimental · Check formats, dates and source signals. This tool cannot generate a personal profile.', '实验工具 · 检查文件格式、记录日期和来源线索，无法生成人格报告。'],
  technical: ['Diagnostic details','诊断明细'],
  outside: ['All records fall outside the selected dates', '所有记录都在所选时段之外'],
  changeDates: ['Your files are still selected. Try a different range or All dates.', '已保留勾选的文件。试试其他时段或「全部日期」。'],
  checkFiles: ['Choose supported Claude Code or Codex session files and try again.', '请重新选择支持的 Claude Code 或 Codex 会话文件。'],
  recordsFound: ['File check complete', '文件检查完成'],
  detected: ['Possible inputs found · {n}. Some may be automated.', '找到 {n} 条可能的输入记录，其中可能包含自动生成的内容。'],
  noInput: ['No matching inputs found', '未找到符合条件的输入记录'],
  reviewDetails: ['Check the selected files and dates, or open the diagnostic details.', '请核对所选文件和日期，或展开诊断明细查看原因。'],
  safe: ['No account, upload, model call or telemetry. Your files stay unchanged.', '无需账户，不上传、不调用模型、不收集遥测。原文件保持不变。'],
  source: ['Choose data sources','选择数据来源'],
  addLocal: ['Add local files','添加本地文件'],
  addFiles: ['Choose files','选择文件'], addFolder: ['Choose folder','选择文件夹'],
  noSessions: ['No local sessions found. Add files manually.', '未找到本地会话，可手动添加。'],
  manualHint: ['Choose .jsonl transcripts or the folder containing them. Typical location', '请选择 .jsonl 会话文件或其所在文件夹。常见位置'],
  recursive: ['Include subfolders','包含子文件夹'],
  repeated: ['These files are already listed. Your selection is unchanged.', '这些文件已在列表中，原有选择保持不变。'],
  scope: ['Choose files to read','选择要读取的文件'],
  periodTitle: ['Filter records by date','选择要统计的记录时段'],
  adjustDates: ['Adjust date range', '调整时间范围'],
  cutoff: ['Check the timestamps in your files. Records dated after the check started are excluded.', '请核对文件中的记录时间。晚于本次检查开始时间的记录不会计入。'],
  invalidRange: ['Choose a valid date range ending no later than today.', '请选择有效的起止日期，结束日期不能晚于今天。'],
  pickStart: ['Choose start date', '选择开始日期'], pickEnd: ['Choose end date', '选择结束日期'],
  prevMonth: ['Previous month','上个月'], nextMonth: ['Next month','下个月'],
  month: ['Month','月份'], yearLabel: ['Year','年份'],
  chooseOne: ['Select at least one file below to start.', '请至少勾选一个文件。'],
  metadata: ['Discovery checks only file names and metadata.', '查找时只查看文件名和元数据。'],
  versions: ['Session versions', '会话版本'],
  versionTitle: ['Could not verify session versions', '无法确认会话版本'],
  versionGap: ['Some Codex history was skipped because its version links could not be verified.', '部分 Codex 会话的版本关系无法确认，已跳过相关记录。'],
  versionSelection: ['Some listed versions are unchecked. Review the session versions before retrying.', '同组中有未勾选的版本。可返回核对后重新检查。'],
  affectedFiles: ['Version checks · affected files', '版本核查 · 受影响文件数'],
  rowIssues: ['Reasons by row (may overlap)', '按行统计原因（可重叠）'],
  unchecked: ['Other JSONL names','其他 JSONL 文件名'], standard: ['Standard names','标准命名'],
  oneFile: ['1 file, {n} selected','共 1 个文件，已选 {n} 个'],
  eligible: ['{total} files, {n} selected','共 {total} 个文件，已选 {n} 个'],
  skippedFiles: ['Skipped or repeated entries','已跳过或重复的条目'],
  largest: ['Largest first', '大文件优先'], original: ['Restore original order', '恢复原顺序'],
  perRun: ['Per run', '每次最多'], filesMax: ['files', '个文件'],
  oversize: ['Over the size limit by', '已超出容量上限'],
  tooMany: ['Over the file limit by', '已超出文件数量上限'],
  file: ['file', '个文件'],
  cannotStart: ['Cannot start analysis', '无法开始分析'],
  adjustFiles: ['Adjust file selection', '调整文件选择'],
  reduce: ['Uncheck files or groups below.', '请在下方取消勾选部分文件或文件组。'],
  tooLarge: ['Over the limit even alone', '单个文件已超限'],
  attempted: ['Files attempted', '已尝试处理的文件'],
  discarded: ['No partial results were used.', '本次未采用任何部分结果。'],
  reset: ['Start over','重新选择'],
  consent: ['Start check grants one-time access to the selected files on this computer. We promise never to upload or modify your files.', '点击「开始检查」，仅授权本次在本机读取勾选文件。我们承诺不会上传或修改原文件。'],
  readDetails: ['File access and privacy','读取与隐私详情'],
  run: ['Start check','开始检查'], scopeNote: ['The check scans each selected file twice. Additional checks may reread records. Rollback checks can use structural information outside these dates. Today ends at the start of this run.', '每个勾选的文件会完整扫描两遍，必要时复核部分记录。回退核对可能用到时段外的结构信息。今天只统计到开始检查时。'],
  dateLabel: ['Period','日期范围'], year: ['Past year','过去一年'], all: ['All dates','全部日期'], custom: ['Custom','自定义'],
  '7': ['Last 7 days','最近 7 天'], '30': ['Last 30 days','最近 30 天'], '90': ['Last 90 days','最近 90 天'],
  loading: ['Waiting for selection or checking metadata…','等待选择或检查元数据中…'],
  pickerHint: ['Paste a path in the address bar on Windows or press ⌘⇧G on Mac. The dialog closes after 5 minutes.', 'Windows 可在地址栏粘贴路径，Mac 按 ⌘⇧G 前往路径。窗口将在 5 分钟后关闭。'],
  pickerTimeout: ['Selection timed out after 5 minutes. Try again or paste a path in the terminal.', '选择已超时（5 分钟）。请重试，或改用终端粘贴路径。'],
  pastePath: ['Paste a path in the launch terminal', '在启动终端粘贴路径'],
  filePath: ['Enter file path', '输入文件路径'], folderPath: ['Enter folder path', '输入文件夹路径'],
  pathHint: ['Choose one option, then paste an absolute path in the terminal that started 16Vibes. The folder option uses the subfolder setting above.', '先选下方一项，再到启动 16Vibes 的终端粘贴绝对路径。文件夹沿用上方「包含子文件夹」设置。'],
  terminalHint: ['Paste one absolute path in the launch terminal and press Enter. Press Enter on an empty line to cancel.', '请在启动终端粘贴一个绝对路径并回车。直接回车可取消。'],
  pickerCancelled: ['Selection cancelled. Your file list is unchanged.', '已取消选择，文件列表保持不变。'],
  checking: ['Checking file','检查文件'], verifying: ['Verifying file','核验文件'], resolving: ['Resolving history','核对会话关系'],
  evaluating: ['Analyzing sessions','分析会话'], reporting: ['Preparing report','生成报告'], cancel: ['Cancel','取消'],
  terminal: ['No interactive terminal available. Restart in a terminal.','没有交互式终端，请在终端中重新启动。'],
  unavailablePicker: ['Could not open or read the system picker. Try again or paste a path in the terminal.', '系统选择器打开或返回结果失败。请重试，或改用终端粘贴路径。'],
  changed: ['Dates changed. Review the updated scope.','日期已改变，请重新核对范围。'], failed: ['Operation failed. Review the source or try again.', '操作未完成，请检查来源或重试。'],
  busy: ['A task is already active.','已有任务正在进行。'], limit: ['Selection limit reached. Choose a smaller folder or at most 256 files.', '达到选择上限。请缩小文件夹范围，最多勾选 256 个文件。'],
  empty: ['No eligible files found here. Try choosing session files manually.', '此位置未找到可选文件，请手动选择会话文件或其他文件夹。'],
  missingKey: ['Open 16Vibes again', '请重新打开 16Vibes'],
  recoveryHelp: ['Still running in a terminal?', '启动窗口还开着？'],
  lost: ['Connection interrupted', '本地连接已中断'],
  reconnect: ['If the service is still running, reopen the full private link in the terminal within 90 seconds of disconnecting. Keep the link private.', '如果服务仍在运行，可在断开后 90 秒内重新打开终端里的完整专用链接。请勿分享链接。'],
  restart: ['Restart 16Vibes and use the new tab that opens. Your files won’t be analyzed again automatically.', '重新启动 16Vibes，在新打开的页面继续。不会自动重新分析文件。'],
  idle: ['Idle session ending soon. Stay connected','即将因闲置退出，点击继续体验'],
  adjust: ['Adjust files or dates','调整文件或日期'], sample: ['Synthetic sample','合成样本'],
  question: ['Four preferences','四维协作画像'], link: ['See evidence','查看行为依据'],
  guide: ['Your AI collaboration guide','你的 AI 协作指南'],
  methods: ['How the analysis works', '了解分析方法'],
  limited: ['A small sample gives just a snapshot of this period.', '这次参考的记录较少，只能看出这段时间的倾向。'],
  varied: ['A twist in the story. ', '也有例外。'],
  reviewCaution: ['A final-only review in that missing choice would put this preference in the balanced range.', '那次验收如果选了整包交付，这项倾向就会落入平衡区间。'],
  reviewGap: ['One review choice was left out because its author is unknown. It could change the review result.', '有一次验收安排不确定是谁选的，没算进去。算上它，验收偏好可能会变。'],
  detail: ['Removal details','查看移除复算明细'], calculations: ['View scoring details','查看详细评分过程'], no: ['No eligible choices in this sample','样本没有可计分的选择'],
  privacy: ['Privacy and scoring','隐私与评分透明度'], gates: ['Minimum weight 4, three independent goals, two dates and two independent supports for a winning side. Strong choices start at 1, medium at ½. Shared choices split evenly.', '每轴至少需要权重 4、3 个独立目标和 2 个证据日期，定向还需要优势侧至少 2 份独立支持。强证据起始权重 1，中等为 ½，共享选择均分。'],
  events: ['Events','行为事件'], onlyL: ['Left only','仅左侧目标'], onlyR: ['Right only','仅右侧目标'], mixed: ['Both','两侧都有的目标'],
  raw: ['Raw direction retained before gates','不考虑门槛时方向保留'], lostGate: ['Eligibility lost','失去资格'],
  unstable: ['Leaving out a goal can leave too little evidence to classify a preference.', '少算一个目标时，有些维度的记录就不够判定了。'],
  shift: ['Removing one goal can change this preference.', '少一个目标就可能改变这项倾向。'],
  sensitivity: ['What changes if we leave one out?', '每次少算一个，结论会怎样？'],
  noTest: ['No direction to retest.', '没有已确定的方向可复算。'],
  limits: ['These examples test the scoring rules with specified facts. They cannot validate automatic recognition or predict performance.', '这些案例使用预设事实检验评分规则，无法验证自动识别效果，也无法预测表现。'],
  copyBtn: ['Copy instruction','复制指令'], copied: ['Copied','已复制'], manual: ['Select the text to copy manually.','请选中文字手动复制。'],
  coverageNote: ['Candidate rows may include automated input. Counts cannot establish sessions, personal activity or independent choices.', '候选行可能包含自动化输入。行数无法证明会话数、个人活跃度或独立选择数。'],
  issues: ['File checks and omissions','文件检查与缺口'], reasonsOverlap: ['Counts may overlap. A verified file can still contain unsupported records.', '各原因可能重叠。核验通过的文件仍可能包含不支持的记录。'],
  recognized: ['Recognized format','格式已识别'], consistency: ['File checks passed','文件核验通过'],
  omitted: ['Files omitted','未纳入文件'], unrecognized: ['Verified files with unknown format','核验通过但格式未知'],
  rescanned: ['Files that grew · {grown}. Unavailable or replaced · {skipped}. Review the selection and dates before starting again.', '已增大的文件 · {grown}　无法访问或已替换 · {skipped}。请重新核对勾选范围和日期，再开始分析。'],
  stale: ['Changed · choose again','已变化 · 请重新选择'],
  staleHint: ['Changed files are unchecked. To include them, add them again using the file picker.', '已取消勾选发生变化的文件。如需纳入，请通过添加文件重新选择。'],
  changedFile: ['A file changed. Choose it again under the same tool and confirm the updated selection.', '有文件在选择后发生变化。请在原工具下重新选择该文件，再确认检查。'],
  match: ['Matched','一致'], appended: ['New content appended','有新增内容'], uncheckedFile: ['Unchecked','未核验'],
  unknownFormat: ['Unknown format','未知格式'], unavailableEvidence: ['No attributable choices','没有可归属的选择'],
  activity: ['Dates with eligible choices','有有效选择的日期'], overview: ['Analysis overview','分析概览'], preset: ['Preset facts only · no transcript files', '仅使用预设事实 · 未读取会话文件'],
  insufficient: ['There are too few eligible choices to name a style.', '可用的选择还不够，暂时无法判断协作风格。'],
  even: ['A mix across all four preferences','四个维度都呈现混合偏好'],
  several: ['What stands out so far','已经能看出的偏好'], caveat: ['The two profiles differ on the balanced preference. Either is possible.', '两个角色只在平衡的维度上不同，目前都有可能。'],
  duplicate: ['Duplicates','重复行'], excluded: ['Excluded','已排除'], unsupported: ['Unsupported','暂不支持'], unprocessed: ['Unprocessed','未能处理'], context: ['Context','上下文'],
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
// Role metaphors describe preferences. The four axes can come from different goals.
export const headlines: Record<string, readonly [string, string]> = {
  PCDS: ['You like blueprints and hard-hat tours.', '图纸要看，工地也要逛。'],
  PCDA: ['You draw the plans and call the final inspection.', '图纸你来定，竣工那天见。'],
  PCBS: ['A short opening. Your seat at the chessboard is reserved.', '开场白很短，棋盘边得给你留个座。'],
  PCBA: ['You pick the route. See you at the landing.', '航线你来定，落地见分晓。'],
  PTDS: ['AI gets the camera. You get to yell “Cut!”', '镜头交给 AI，喊「咔」归你！'],
  PTDA: ['A detailed script with room for AI to improvise.', '剧本写得细，也给 AI 留了即兴发挥的戏份。'],
  PTBS: ['A short pitch, room for AI to improvise, and a request for drafts.', '开场白很短，AI 自由发挥，记得分段交稿。'],
  PTBA: ['You set the destination. AI gets the keys.', '你定目的地，车钥匙交给 AI。'],
  VCDS: ['Clay for experiments. A chisel in your hand.', '泥巴拿来试手，刻刀握在自己手里。'],
  VCDA: ['A taste for experiments and a vote you keep for yourself.', '爱做实验，拍板权留给自己。'],
  VCBS: ['A bite-sized brief. You like a peek under the hood.', '需求短小精悍，你还想中途掀开引擎盖看看。'],
  VCBA: ['You pick the course. Save the replay for the finish line.', '赛道自己选，回放留到终点看。'],
  VTDS: ['AI gets to play with the layout. You like a preview before the exhibition.', '布展交给 AI，开幕前你想先逛逛。'],
  VTDA: ['A detailed wish list and room for AI to dream.', '愿望清单写得细，做梦的空间留给 AI。'],
  VTBS: ['A short brief for the expedition. AI picks the route. Send postcards!', '探险任务写得短，路线由 AI 选，记得沿途寄明信片。'],
  VTBA: ['A short spell, room for AI to improvise and a taste for grand reveals.', '咒语要短，魔术由 AI 变，你爱看大揭晓。']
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


const reasons = {
  invalid_json: ['JSON syntax','JSON 语法错误'], invalid_utf8: ['Invalid UTF-8','UTF-8 编码错误'],
  unparsed_tail: ['Unparsed last line','末行未解析'], duplicate_key: ['Duplicate keys','键名重复'],
  invalid_shape: ['Incompatible fields','字段结构不兼容'], size_limit: ['Line size limit','单行超限'],
  depth_limit: ['Nesting limit','嵌套深度超限'], structure_limit: ['Value count limit','结构数量超限'],
  unknown_record: ['Unsupported record type','暂不支持的记录类型'], unknown_event: ['Unsupported event','暂不支持的事件'],
  unsupported_mode: ['Unsupported history mode','不支持的历史模式'], missing_header: ['Header unavailable','缺少可用文件头'],
  unknown_block: ['Unknown content blocks','未知内容块'],
  isolated_metadata: ['Ignored auxiliary fields','已隔离异常辅助字段'],
  metadata: ['Metadata','元数据'], generated: ['Generated context','自动生成的上下文'],
  subagent: ['Subagent','子代理'], automation: ['Automated input','自动化输入'],
  inherited: ['Inherited','继承记录'], withdrawn: ['Withdrawn','已撤回'],
  outside_window: ['Outside dates','时段外'], identity_conflict: ['Conflicting identities','标识冲突'],
  ambiguous_history: ['Ambiguous history','历史关系不确定'], unresolved_version: ['Unverified versions','版本关系未核实'],
  version_unchecked: ['Unchecked versions','同组有未勾选版本'],
  version_incomplete: ['Incomplete or disconnected history','版本链不完整或未连通'],
  version_header: ['Incompatible version header or filename','版本文件头或命名不兼容'],
  version_fork: ['Fork with a separate history base','分叉会话引用其他历史'],
  version_conflict: ['Conflicting copies','同一版本的副本不一致'],
  version_branch: ['Multiple continuations','同一版本存在多个后续分支'],
  version_order: ['Inconsistent record boundaries or order','记录边界或序号不一致'],
  version_offset: ['Prefix byte offset mismatch','历史前缀字节偏移不符'],
  version_record: ['Unprocessed or unsupported version record','版本中含未处理或不支持的记录']
} as const satisfies Partial<Record<Reason,readonly [string,string]>>

export function issueSummary(lang: Language, issues: Partial<Record<Reason,number>>, versions: boolean) {
  return (Object.keys(reasons) as (keyof typeof reasons)[])
    .filter(key => key.startsWith('version_') === versions && issues[key])
    .map(key => reasons[key][lang === 'en' ? 0 : 1] + ' ' + issues[key]).join(' · ')
}
