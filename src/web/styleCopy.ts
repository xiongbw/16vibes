export const styleAxes = {
  en: [
    ['Session span','Short','Long','Short: 1–4 eligible inputs. Long: 8 or more. With 5–7 the span stays open.'],
    ['Input distribution','Front-loaded','Back-loaded','Compare the first input with the median length of the rest. One must be at least twice the other. Requires 3 inputs.'],
    ['Follow-up rhythm','Even','Varied','After the first input, over half of neighboring lengths differ by a factor of at most 1.5 or at least 3. Requires 4 inputs.'],
    ['Tool events','Dialogue','Tools','No recorded calls or at least as many matched calls as inputs. Requires 4 inputs. Searches and completion mirrors add no pairs. Incomplete matches stay open.']
  ],
  'zh-CN': [
    ['会话篇幅','短篇','长篇','时段内有 1–4 条合格输入为短篇，至少 8 条为长篇，5–7 条暂不判定。'],
    ['信息分布','前置','后展','比较时段内首条合格输入的长度与后续长度中位数，一方至少为另一方的 2 倍。至少需要 3 条输入。'],
    ['表达节奏','匀拍','变拍','跳过首条，比较后续相邻输入的长短。过半长短比不超过 1.5 倍为匀拍，过半达到 3 倍为变拍。至少需要 4 条输入。'],
    ['工具参与','对话场','工具场','未记录到工具调用，或已配对的调用次数至少等于输入数。至少需要 4 条输入，搜索和完成项镜像不增加配对数，配对不完整时留空。']
  ]
} as const

export const styleNames = {
  SFED:['The Minimalist','极简策划师'], SFET:['Lightning Commander','闪电指挥官'],
  SFVD:['Flash Fiction Writer','闪小说家'], SFVT:['Quick Cut Editor','快剪师'],
  SBED:['Postcard Poet','明信片诗人'], SBET:['Pocket Mechanic','口袋机械师'],
  SBVD:['Plot Twister','反转编剧'], SBVT:['Spark Maker','火花制造师'],
  LFED:['Opening Narrator','开篇旁白'], LFET:['Orchestra Conductor','乐团指挥'],
  LFVD:['Jazz Soloist','爵士独奏家'], LFVT:['Studio Mixer','录音棚混音师'],
  LBED:['Serial Novelist','连载小说家'], LBET:['Clockmaker','钟表匠'],
  LBVD:['Improv Storyteller','即兴说书人'], LBVT:['Film Director','片场总导演']
} as const

export const styleText = {
  en: {
    failed:'No verified sessions', insufficient:'More sessions needed', unresolved:'No clear pattern yet',
    check:'Check the file breakdown below and select original session files from the matching client.',
    expand:'Include more independent sessions with several follow-ups, or widen the date range.',
    noInput:'Choose main sessions with user messages. Widen the dates if inputs fall outside the window.',
    unlock:'All four dimensions must resolve to unlock a character and share card.',
    clear:'Directional votes', agreement:'Votes needed on one side at this turnout',
    damaged:'Malformed records · choose complete originals', unsupported:'Unsupported records · check the client and format',
    unidentified:'Unknown session · choose original JSONL files', versions:'Multiple or unresolved versions · use independent sessions',
    uncertain:'History or order in dispute · check for conflicting copies',
    title:'Collaboration style · Experimental', open:'Some dimensions are open', empty:'No eligible inputs in this window',
    changed:'Files changed after selection. No result was retained. Adjust the selection to review the remaining files or choose the changed files again.',
    blocked:'Verification stopped or exceeded a limit. No result was retained. Try a smaller selection.',
    sessions:'Contributing sessions', selected:'Selected files', withheld:'Excluded by verification or version checks',
    emptyFile:'No eligible input in this window', duplicate:'Repeated selection', details:'File breakdown',
    outside:'Of these, files with candidates outside the selected dates',
    subagent:'Of these, subagent-only files', single:'Of these, single-input sessions (span only)',
    required:'Minimum votes excluding open sessions on this dimension', split:'Neither direction reached two thirds of the votes cast.', votes:'Session votes', unknown:'Open',
    conflict:'The two clients point in different directions.', basis:'How to read the result',
    rules:'Each session gets one vote per dimension. At least three sessions and at least half of all contributing sessions must choose a direction. One direction needs at least two thirds of those votes. Opposite client trends stay open. A character needs four directions.',
    caveat:'Only selected records are described. Automation, pasted text and client settings can affect the result. Thresholds are experimental.',
    note:'Only verified independent histories count. Damaged records and multiple versions can exclude files.'
  },
  'zh-CN': {
    failed:'没有通过核验的会话', insufficient:'有效会话还不够', unresolved:'四个维度尚未确定',
    check:'请查看下方文件去向，按来源选择对应工具的原始会话文件。',
    expand:'可以增加有多轮跟进的独立会话，或扩大日期范围。',
    noInput:'请选择有用户输入的主会话。如果输入在时段外，可以扩大日期范围。',
    unlock:'四个维度都确定后，才能生成角色和分享卡。',
    clear:'当前明确票数', agreement:'按当前明确票数，同一方向至少需要',
    damaged:'记录格式异常，请选择完整原件', unsupported:'记录格式暂不支持，请核对来源和格式',
    unidentified:'无法识别会话，请选择原始 JSONL 文件', versions:'多版本或版本关系未明，请选择独立会话',
    uncertain:'会话关系或顺序存疑，请检查是否有冲突副本',
    title:'协作风格 · 实验版', open:'还有维度未定', empty:'所选时段没有合格输入',
    changed:'部分文件在选择后发生变化，本次未保留结果。请调整文件，核对剩余选择或重新添加变化的文件。',
    blocked:'核验中断或超出处理上限，本次未保留结果。可以减少文件后再试。',
    sessions:'参与统计的会话', selected:'已选文件', withheld:'核验或版本原因未纳入',
    emptyFile:'时段内无合格输入', duplicate:'重复选择', details:'查看文件去向',
    outside:'其中，时段外有候选输入的文件',
    subagent:'其中，仅包含子代理记录的文件', single:'其中，仅参与篇幅判断的单条输入会话',
    required:'该维度所需明确票数', split:'两个方向都未达到明确票数的三分之二。', votes:'会话票数', unknown:'未定',
    conflict:'两个工具的记录指向不同方向。', basis:'怎么看这份报告',
    rules:'每个会话每维一票。至少 3 个会话有明确方向，且占参与会话的一半或以上，才比较票数。同一方向需获得至少三分之二的明确票。两个工具方向相反时保留问号。四维都确定才会出现角色。',
    caveat:'仅描述所选记录。自动化输入、粘贴内容和工具设置都会影响结果。当前阈值仍在验证中。',
    note:'只统计核验通过的独立会话。记录损坏、会话版本重复等情况可能导致文件未纳入。'
  }
} as const

// Editorial metaphors for complete styles. Each axis below has a separate factual explanation.
export const styleLines = {
  SFED:['A pocket-sized plan, then a few lines in perfect step.','开场把长话说完，后面几句像排好队的小纸条。'],
  SFET:['One big cue, a few small signals, and the tools are in motion.','开头一声令下，接着几个短拍，工具就忙开了。'],
  SFVD:['A whole world in the first paragraph. A twist in the next few lines.','第一段铺开世界，短短几句，长短还有转折。'],
  SFVT:['A big opening, a handful of jump cuts and a busy editing desk.','开篇一个长镜头，后面长短切换，剪辑台也没闲着。'],
  SBED:['A tiny greeting on the front. The story fits neatly on the back.','正面打个招呼，背面把故事写得整整齐齐。'],
  SBET:['A small opening, a few measured turns and a very full toolbox.','开头轻轻拧一下，接着一圈又一圈，工具箱里挺热闹。'],
  SBVD:['The opening barely hints at the size of the next line.','开头像个伏笔，后面几句忽长忽短，自带反转。'],
  SBVT:['A small spark, a burst of detail and a flurry of tools.','一点火星，几句长短交错的补充，工具跟着登场。'],
  LFED:['The opening gets a whole page. The conversation settles into a steady beat.','开篇就占了一整页，后面的对话慢慢走成了齐步。'],
  LFET:['The overture takes its time. Follow-ups keep the beat while the tools play along.','序曲铺得很长，后续输入稳稳打拍，工具也有自己的声部。'],
  LFVD:['A long opening theme, then a solo that keeps changing the beat.','长长的主题奏完，后面一会儿长音，一会儿短促切分。'],
  LFVT:['A big intro, shifting phrases and a mixing desk full of tool activity.','前奏拉满，长句短句轮流上场，工具在调音台上忙个不停。'],
  LBED:['A short teaser opens a long series of evenly sized chapters.','预告只有一小段，后面却连载了许多篇幅相近的章节。'],
  LBET:['A small first click, then a long run of steady ticks and turning gears.','开头轻轻一响，之后滴答声和工具齿轮一起转了好久。'],
  LBVD:['A brief opening grows into a long conversation of pauses and flourishes.','开场只留一句引子，往后有长篇铺陈，也有短句停顿。'],
  LBVT:['A small opening cue sets up a long shoot with close-ups, wide shots and a busy crew.','开场口令很短，后面却是一场长戏，远景、特写和工具组轮番上阵。']
} as const

export const observations = {
  S:['Short chapters','Short sessions have one to four eligible inputs.','短篇开场','短篇会话里有一到四条合格输入。'],
  L:['Long conversations','Long sessions have at least eight eligible inputs.','长篇连载','长篇会话里有至少八条合格输入。'],
  F:['A big opening','The first input was at least twice the median follow-up length.','开场相对更长','首条输入的长度至少是后续输入长度中位数的两倍。'],
  B:['Longer follow-ups','The median follow-up was at least twice as long as the opening.','后续输入更长','后续输入长度的中位数至少是首条的两倍。'],
  E:['A steady beat','Most neighboring follow-ups were close in length.','跟进有节拍','后续相邻输入里，超过一半的组合长短接近。'],
  V:['A changing beat','Most neighboring follow-ups differed at least threefold in length.','长短变化大','后续相邻输入里，超过一半的组合长短相差至少三倍。'],
  D:['Just dialogue','No tool calls were observed in these sessions.','对话是主角','对话场会话中没有观察到工具调用。'],
  T:['Tools in the mix','Matched tool calls were at least as numerous as inputs.','工具也上场','在工具场会话中，配对成功的工具调用次数至少与输入条数一样多。']
} as const

export const reading = {
  en: {
    partial:'A few clues, no character yet', noTrend:'There is no clear direction yet. See what each dimension is missing below.',
    basis:'Inside the sessions', rules:'How votes work', evidence:'Votes and rule', tip:'Try this next time',
    scale:'The dot moves toward the side with more votes. Only directional votes set its position.',
    one:'Every contributing session had a single eligible input. Only session span can be assessed.'
  },
  'zh-CN': {
    partial:'这段协作，先看几个线索', noTrend:'暂时没有明确倾向，下面可以查看每个维度的原因。',
    basis:'会话里有哪些线索', rules:'票数怎么算', evidence:'查看判断依据', tip:'下次可以试试',
    scale:'圆点越靠近一端，该方向的明确票占比越高。未定票不参与定位。',
    one:'每个参与会话都只有一条合格输入，目前只能判断篇幅。'
  }
} as const

export const prompts = {
  en: {
    T:['When the tools finish running','Summarize what changed and how you verified it. Separate checks that passed from checks you didn’t run. Give me one way to verify the most important change.'],
    B:['When the requirements keep changing','Restate the latest goal, what changed and which earlier requests no longer apply. Flag any conflict before continuing.'],
    F:['Before starting from a long brief','Turn my brief into three testable acceptance criteria. If any requirement is ambiguous, ask the one question that would change your approach most.'],
    L:['When you pause a long session','Write a short handoff with decisions, open questions and the next concrete step. Leave out options we discarded.'],
    S:['When you want a quick first pass','Show me the smallest working example and how to check it. Leave optional improvements for later.'],
    D:['When an explanation feels abstract','Walk me through one concrete example from input to output. Then show a similar case where the same approach fails.'],
    E:['When you are iterating in small steps','For the next round, focus on one change. Tell me what changed, what stayed the same and how I can check the difference.'],
    V:['When a quick follow-up changes the plan','Compare my latest message with the original request. List only the parts of the plan that need to change.']
  },
  'zh-CN': {
    T:['工具跑完，准备验收时','请列出这次实际改了什么、怎么验证的。把已通过和还没做的检查分开写，再给我一个能亲手验证关键改动的方法。'],
    B:['需求补了好几轮，怕改漏时','请用三句话说清现在的目标、新增的要求和已经作废的旧要求。如果还有冲突，先指出来再继续。'],
    F:['写完一大段需求，准备开工时','请把上面的需求整理成三条可以逐项验证的验收标准。如果有歧义，先问我一个最影响实现方案的问题。'],
    L:['聊了很久，准备下次接着做时','请写一份简短的交接，列出已经定下来的事、还没解决的问题和下一步具体要做什么。已经否决的方案就省略吧。'],
    S:['想快速看到第一版时','请先给我一个能跑起来的最小示例，告诉我怎么验证。可选的优化留到下一轮。'],
    D:['听懂了原理，还不知道怎么用时','请用一个具体例子，从输入到输出走一遍，再举一个看起来相似、但这个办法会失效的例子。'],
    E:['一轮轮微调，想看清差别时','这轮只处理一个改动。请告诉我哪里变了、哪里保持原样，以及怎么对比前后的效果。'],
    V:['临时补了一句新要求时','请对照最初的需求和我刚才的补充，只列出计划里需要跟着调整的部分。']
  }
} as const

export const diagnosticLabels = {
  details:['Input coverage and record diagnostics','输入覆盖与记录诊断'],
  candidates:['Parsed candidates','解析候选输入'],
  participating:['Parsed candidates in contributing files','参与文件中的解析候选'],
  eligible:['Eligible in window before group checks','整组核验前的时段内合格输入'],
  used:['Inputs used','最终参与输入'],
  short:['Tool abstentions · fewer than four inputs','工具弃权 · 输入不足四条'],
  queueContent:['Unexpected queue content structure','队列内容格式异常'],
  queueScope:['Missing queue session identity','队列缺少会话标识'],
  queueFields:['Queue scope conflict or unexpected fields','队列归属冲突或含额外字段'],
  opaqueSearch:['Opaque abstentions with searches','活动不明弃权会话中含搜索'],
  opaqueCompletion:['Opaque abstentions with completion items','活动不明弃权会话中含工具完成项'],
  opaqueBlock:['Opaque abstentions with unknown blocks','活动不明弃权会话中含未知块'],
  opaqueUndated:['Opaque abstentions with undated activity','活动不明弃权会话中含无日期活动'],
  pairs:['Confirmed pairs in contributing sessions','参与会话中的确认配对'],
  opaque:['Tool abstentions · opaque activity or unknown blocks','工具弃权 · 工具活动不明或含未知块'],
  incomplete:['Tool abstentions · pairing incomplete','工具弃权 · 配对不完整'],
  sparse:['Tool abstentions · some pairs, fewer than inputs','工具弃权 · 有配对但少于输入数'],
  subagent:['Subagent records do not represent user input. Choose main sessions.','子代理记录不代表用户输入，请选择主会话。'],
  rows:['Counts can overlap. Inputs are eligible inputs in files containing the category, not necessarily lost. Tool activity uses the selected period. Unknown events and invalid records block related histories.','按记录计数，类别可重叠。合格输入指含该类记录的文件中时段内的合格输入，不代表全部损失。工具活动按时段统计。未知事件和无效记录会阻止相关会话参与。'],
  requestCopy:['Request snapshots','请求快照'],
  requestShape:['Request shapes','请求结构快照'],
  requestBlob:['Request message copies','请求消息副本'],
  permission:['Permission settings','权限模式'],
  sessionMode:['Session modes','会话模式'],
  costState:['Cost summaries','用量汇总'],
  flagState:['Client flags','客户端标志'],
  historyDelta:['File history deltas','文件历史增量'],
  queueRemoval:['Queue removal or flush','队列移除或清空'],
  queueBody:['Queue entries with structured content','结构化队列内容'],
  metadataLink:['Unexpected message or chain fields','元数据含额外消息或链路字段'],
  metadataShape:['Other auxiliary envelope errors','其他辅助记录结构异常'],
  promptIssue:['Last prompt issues','末条提示元数据异常'],
  queueAction:['Unrecognized queue operation','未知队列操作'],
  queueIssue:['Queue envelope issues','队列结构异常'],
  withMessage:['Other issues with message bodies','其他异常含消息字段'],
  withChain:['Other issues with chain keys only','其他异常仅含链路标识'],
  withSession:['Other detached issues with session fields','其他独立异常含会话标识'],
  noSession:['Other detached issues without session fields','其他独立异常无会话标识'],
  continuation:['Continuation or rewrite events','续接或重写事件'],
  bridge:['Bridge events','桥接事件'],
  aborted:['Recognized turn interruptions','已识别的轮次中断'],
  abortIssue:['Turn interruption issues','中断结构异常'],
  rollbackIssue:['Rollback issues','回滚结构异常'],
  searchActivity:['Search activity','搜索活动'],
  executionItem:['Command completions','命令完成项'],
  fileItem:['File change completions','文件变更完成项'],
  mcpItem:['MCP completions','MCP 完成项'],
  imageItem:['Image views','图片查看项'],
  externalBlock:['Unsupported tool blocks','不支持的工具块'],
  unscopedItem:['Tool completions missing scope or item identity','工具完成项缺少归属或标识'],
  outputMirror:['Possible output mirrors','可能的输出镜像'],
  badJson:['Unreadable JSON or encoding','JSON 或编码异常'],
  structureLimit:['Structural limits exceeded','超出结构上限'],
  files:['Files','文件'],
  inputs:['Eligible inputs','合格输入'],
  snapshots:['File history snapshots','文件历史快照'],
  titles:['Generated titles','自动标题'],
  reasoning:['Reasoning records','推理记录'],
  isolated:['Isolated auxiliary field errors','已隔离的辅助字段异常'],
  large:['Lines over 4 MiB within the limit','超过 4 MiB 且未超限的行'],
  sizeLimit:['Lines exceeding the limit','超过单行上限'],
  unknownEvent:['Unknown events or records','未知事件或记录'],
  invalidShape:['Invalid shapes','字段结构异常'],
  unknownBlock:['Rows with unknown blocks','含未知块的记录'],
  snapshotIssue:['Snapshot or title conflicts','快照或标题结构冲突'],
  attribution:['Attribution snapshots','归属快照'],
  summary:['Summary events','摘要事件'],
  clientState:['Client state events','客户端状态事件'],
  toolEvent:['Tool event issues','工具事件异常'],
  turnEvent:['Turn or rollback issues','轮次或回滚异常'],
  identityFields:['Missing or unusable message or session IDs','消息或会话标识缺失或不可用'],
  roleFields:['Missing or mismatched roles','角色缺失或不符'],
  contentFields:['Missing message content','缺少消息内容'],
  queue:['Queue or prompt metadata issues','队列或提示元数据异常'],
  user:['User message issues','用户消息异常'],
  assistant:['Assistant message issues','助手消息异常'],
  system:['System, progress or attachment issues','系统、进度或附件异常'],
  linked:['Other issues with message or link fields','带消息或关联字段的其他异常'],
  unlinked:['Other issues without message or link fields','无消息或关联字段的其他异常'],
  event:['Event payload issues','事件载荷异常'],
  completed:['Completed item issues','完成项异常'],
  response:['Response item issues','响应项异常'],
  header:['Session header issues','会话头异常'],
  other:['Other record issues','其他记录异常'],
  inputBlock:['Unknown blocks in user records','用户记录含未知块'],
  toolBlock:['Unknown blocks with tool activity','工具记录含未知块'],
  otherBlock:['Other unknown block rows','其他含未知块的记录']
} as const
