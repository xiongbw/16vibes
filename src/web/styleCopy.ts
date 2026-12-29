export const styleAxes = {
  en: [
    ['Session span','Short','Long','1–4 inputs or at least 8.'],
    ['Input distribution','Front-loaded','Back-loaded','Compare the first input with the median length of the rest. One must be at least twice the other. Requires 3 inputs.'],
    ['Follow-up rhythm','Even','Varied','After the first input, over half of neighboring lengths differ by a factor of at most 1.5 or at least 3. Requires 4 inputs.'],
    ['Tool events','Dialogue','Tools','No recorded calls or at least as many matched calls as inputs. Requires 4 inputs. Incomplete matches stay open.']
  ],
  'zh-CN': [
    ['会话篇幅','短篇','长篇','时段内有 1–4 条合格输入，或至少 8 条。'],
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
    outside:'Files with input candidates outside the selected dates and no eligible input inside',
    subagent:'Files containing only subagent records', single:'Sessions with just one eligible input can only vote on span',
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
    outside:'时段内无合格输入，但时段外有候选输入的文件',
    subagent:'仅包含子代理记录的文件', single:'只有一条合格输入的会话仅参与篇幅判断，共计',
    required:'该维度所需明确票数', split:'两个方向都未达到明确票数的三分之二。', votes:'会话票数', unknown:'未定',
    conflict:'两个工具的记录指向不同方向。', basis:'怎么看这份报告',
    rules:'每个会话每维一票。至少 3 个会话有明确方向，且占参与会话的一半或以上，才比较票数。同一方向需获得至少三分之二的明确票。两个工具方向相反时保留问号。四维都确定才会出现角色。',
    caveat:'仅描述所选记录。自动化输入、粘贴内容和工具设置都会影响结果。当前阈值仍在验证中。',
    note:'只统计核验通过的独立会话。记录损坏、会话版本重复等情况可能导致文件未纳入。'
  }
} as const
