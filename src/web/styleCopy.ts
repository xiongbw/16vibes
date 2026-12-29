export const styleAxes = {
  en: [
    ['Session span','Short','Long','Short: 1–4 eligible inputs. Long: 8 or more. With 5–7 the span stays open.'],
    ['Input distribution','Front-loaded','Back-loaded','Compare the first input with the median length of the rest. One must be at least twice the other. Requires 3 inputs.'],
    ['Follow-up rhythm','Even','Varied','After the first input, over half of neighboring lengths differ by a factor of at most 1.5 or at least 3. Requires 4 inputs.'],
    ['Tool events','Dialogue','Tools','No recorded calls or at least as many matched calls as inputs. Requires 4 inputs. Incomplete matches stay open.']
  ],
  'zh-CN': [
    ['会话篇幅','短篇','长篇','时段内有 1–4 条合格输入为短篇，至少 8 条为长篇，5–7 条暂不判定。'],
    ['信息分布','前置','后展','比较时段内首条合格输入的长度与后续长度中位数，一方至少为另一方的 2 倍。至少需要 3 条输入。'],
    ['表达节奏','匀拍','变拍','跳过首条，比较后续相邻输入的长短。过半长短比不超过 1.5 倍为匀拍，过半达到 3 倍为变拍。至少需要 4 条输入。'],
    ['工具参与','对话场','工具场','未记录到工具调用，或已配对的调用次数至少等于输入数。至少需要 4 条输入，配对不完整时留空。']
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
    title:'Collaboration style · Experimental', open:'Some dimensions are open', empty:'No eligible inputs in this window',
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
    title:'协作风格 · 实验版', open:'还有维度未定', empty:'所选时段没有合格输入',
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
  S:['Short chapters','These sessions fit into one to four inputs.','短篇开场','这些会话用一到四条输入串起了对话。'],
  L:['Long conversations','These sessions have at least eight inputs each.','长篇连载','这些会话里，每段都有至少八条合格输入。'],
  F:['A big opening','The first input was at least twice the median follow-up length.','开场相对更长','首条输入的长度至少是后续输入长度中位数的两倍。'],
  B:['Longer follow-ups','The median follow-up was at least twice as long as the opening.','后续输入更长','后续输入长度的中位数至少是首条的两倍。'],
  E:['A steady beat','Most neighboring follow-ups were close in length.','跟进有节拍','后续相邻输入里，超过一半的组合长短接近。'],
  V:['A changing beat','Most neighboring follow-ups differed at least threefold in length.','长短变化大','后续相邻输入里，超过一半的组合长短相差至少三倍。'],
  D:['Just dialogue','No tool calls were observed in these sessions.','对话是主角','这些会话的记录里没有观察到工具调用。'],
  T:['Tools in the mix','Matched tool calls were at least as numerous as inputs.','工具也上场','这些会话里，配对成功的工具调用次数至少与输入条数一样多。']
} as const

export const reading = {
  en: {
    partial:'A few clues, no character yet', noTrend:(n:number,s:number,l:number) => `Across ${n} sessions, ${s} had 1–4 inputs, ${n-s-l} had 5–7 and ${l} had 8 or more.`,
    basis:'Inside the sessions', rules:'How votes work', evidence:'Votes and rule', tip:'Try this next time',
    front:'Try ending the opening message with one line describing what a finished result should look like.',
    back:'When the details pile up, ask for a short recap of what changed before the next step.',
    long:'For a long conversation, ask for a checkpoint with decisions and open questions.',
    short:'For a short exchange, put one concrete example of the desired result in the opening message.',
    tools:'Ask for a short list of what the tools changed and what still needs checking.',
    dialogue:'Try asking for one concrete example alongside the explanation.',
    support:(n:number,total:number) => n+' of '+total+' sessions',
    one:'Every contributing session had a single eligible input. Only session span can be assessed.'
  },
  'zh-CN': {
    partial:'这段协作，先看几个线索', noTrend:(n:number,s:number,l:number) => `这 ${n} 个会话里，${s} 个有 1 到 4 条输入，${n-s-l} 个有 5 到 7 条，${l} 个有 8 条以上（含 8 条）。`,
    basis:'会话里有哪些线索', rules:'票数怎么算', evidence:'查看判断依据', tip:'下次可以试试',
    front:'在开场的最后补一句「做到什么样算完成」，让长段说明有个落点。',
    back:'补充几轮细节后，试着让 AI 用三句话复述最新需求，再继续往下做。',
    long:'长对话中途停一拍，让 AI 列出已经定下来的事和还没解决的问题。',
    short:'短对话里，试着在第一句就放一个你想要的结果示例。',
    tools:'让 AI 在结束时列出工具改了什么、还有哪些结果需要核对。',
    dialogue:'让 AI 在解释之后附一个具体例子，看看它和你的预期是否一致。',
    support:(n:number,total:number) => n+' / '+total+' 个会话',
    one:'每个参与会话都只有一条合格输入，目前只能判断篇幅。'
  }
} as const
