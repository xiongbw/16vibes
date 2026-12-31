import type { StartCounts } from '../contracts/index.js'

export type Language = 'en' | 'zh-CN'
const en = {
  gap: 'One review answer lacks attribution. Hypothetical choices only',
  sensitive: 'This gap could change the direction. Neither scenario counts.',
  usage: 'Usage (after pnpm build)',
  invalid: 'Invalid arguments. Check mode, selected files, time zone and date range.',
  synthetic: 'Synthetic demonstration · manually specified facts only',
  selected: 'Selected transcripts · coverage only. These formats cannot verify human authorship.',
  unknown: 'Missing information has an unknown effect. Unattributed inputs supply no choices.',
  version: 'Rule version', zone: 'Time zone', through: 'through', asOf: 'as of',
  files: 'Files', status: 'Status', rows: 'Verified rows', candidates: 'Candidate rows',
  unknownAuthor: 'Unverified author', unresolvedDay: 'Unverified date', writeFallback: 'Write time',
  answers: 'Unresolved answer fragments', days: 'Candidate dates (may be provisional)',
  complete: 'Complete', partial: 'Partial', exploratory: 'Exploratory',
  BALANCED: 'Balanced', INSUFFICIENT: 'Insufficient evidence', neighbors: 'Possible profiles',
  weight: 'weight < 4', goals: 'independent goals < 3', dates: 'dates < 2', support: 'winning support < 2',
  PV: 'Opening · plan / experiment', CT: 'Authority · choose / delegate',
  DB: 'Initial detail · detailed / brief', SA: 'Review · staged / final',
  evidence: 'Weight', independent: 'Independent goals', dateCount: 'Evidence dates',
  sides: 'Support by side', goal: 'Remove one goal', session: 'Remove one session',
  same: 'Same direction', balanced: 'Back to balance', opposite: 'Opposite direction', unavailable: 'unavailable',
  formula: 'Per goal and axis, divide both weights by max(1, sum). Left share = (L + 1) / (E + 2). Cutoffs 45% and 55%.',
  caution: 'Shares describe this period only. They do not measure correctness or ability.',
  broad: 'Goals removed after broad follow-up answers', trace: 'Evidence by goal',
  strong: 'strong', medium: 'medium', event: 'event', write: 'original write',
  P: 'compare before building', V: 'trial to choose a direction', C: 'personal choice', T: 'explicit delegation',
  D: 'volunteered requirements', B: 'self-contained brief', S: 'intermediate review', A: 'final review only',
  unitsLimit: 'Too many records and related details in a single conversation or across this run. Try a smaller selection or exclude a dense conversation.',
  readBytesLimit: 'Reading and verification used up the read budget. Choose smaller files. Shortening the date range still requires full scans.',
  filesLimit: 'Too many files were selected.',
  narrow_selection: 'Analysis interrupted. Select fewer files.', retry: 'Verification interrupted. Retry with stable files.',
  verified: 'verified', skipped: 'skipped', rejected: 'rejected',
  none: 'none', reasons: 'Reason codes (may overlap)', noFiles: 'No verified file. Check the selection.'
}
const zh: typeof en = {
  gap: '有一条验收安排的回答归属不明。以下仅为假设',
  sensitive: '该缺口可能改变方向，两种假设都不计分。',
  usage: '用法（先运行 pnpm build）',
  invalid: '参数无效。请检查模式、所选文件、时区和日期范围。',
  synthetic: '合成演示 · 使用预设行为事实，未自动识别会话',
  selected: '所选会话 · 仅展示覆盖情况。当前格式无法确认输入者是本人。',
  unknown: '信息缺失的影响未知。归属未确认的输入不计分。',
  version: '规则版本', zone: '时区', through: '至', asOf: '运行时刻',
  files: '文件', status: '状态', rows: '已核验行数', candidates: '候选行',
  unknownAuthor: '归属未确认', unresolvedDay: '日期未确认', writeFallback: '采用写入时间',
  answers: '未确认的回答片段', days: '候选日期（可能未经核实）',
  complete: '完整报告', partial: '部分报告', exploratory: '探索报告',
  BALANCED: '倾向平衡', INSUFFICIENT: '证据不足', neighbors: '可能的角色',
  weight: '权重不足 4', goals: '独立目标不足 3 个', dates: '证据日期不足 2 天', support: '优势方向独立支持不足 2 个',
  PV: '起步 · 规划 / 即兴', CT: '决策 · 掌控 / 授权',
  DB: '初始需求 · 详述 / 简述', SA: '验收 · 分步 / 整包',
  evidence: '权重', independent: '独立目标', dateCount: '证据日期',
  sides: '两侧独立支持', goal: '逐个移除目标', session: '逐个移除会话',
  same: '保持原方向', balanced: '回到平衡', opposite: '转向另一侧', unavailable: '无法评估',
  formula: '每个目标每轴的两侧权重同除以 max(1, 权重和)。左侧占比 = (L + 1) / (E + 2)。界线为 45% 和 55%。',
  caution: '占比只描述所选时段的倾向，不能反映准确率或能力。',
  broad: '排除开工前已回答开放式需求追问的目标', trace: '按目标追溯证据',
  strong: '强', medium: '中', event: '事件', write: '原始写入',
  P: '实施前比较', V: '试做后定方向', C: '自主选择', T: '明确授权',
  D: '主动提出具体条件', B: '独立完整的简述', S: '中途验收', A: '仅最终验收',
  unitsLimit: '单个会话或整批文件的记录及其关联信息过多。请减少文件或排除记录特别多的会话。',
  readBytesLimit: '读取和核验的累计数据量超过上限。请改选较小的文件，缩短日期范围仍需扫描完整文件。',
  filesLimit: '所选文件数量超过上限。',
  narrow_selection: '分析中断，请缩小文件范围。', retry: '核验中断。请在文件稳定后重试。',
  verified: '已核验', skipped: '已跳过', rejected: '已拒绝',
  none: '无', reasons: '原因码（可能重叠）', noFiles: '没有通过核验的文件，请检查选择。'
}
const startLabels = {
  en: { exec: 'exec', heartbeat: 'Scheduled heartbeat', missing: 'No attribution field', unset: 'No trigger',
    other: 'Other trigger', conflict: 'Turn ID mismatch', unreadable: 'Unreadable attribution',
    lineage: 'With parent or initiating agent (overlap)' },
  'zh-CN': { exec: 'exec', heartbeat: '定时心跳', missing: '无来源信息', unset: '未指定触发方式',
    other: '其他触发方式', conflict: '轮次标识冲突', unreadable: '来源信息无法解析',
    lineage: '含父轮或发起代理（可重叠）' }
}
export function startSummary(counts: StartCounts, lang: Language) {
  const keys = Object.keys(startLabels[lang]) as (keyof StartCounts)[]
  const total = keys.reduce((n, k) => k === 'lineage' ? n : n + counts[k], 0)
  if (!total) return ''
  const title = lang === 'en' ? 'Codex start records' : 'Codex 轮次开始记录'
  const note = lang === 'en' ? 'Input authors remain unknown' : '不能据此确认输入者'
  return [title + ' ' + total, ...keys.filter(k => counts[k]).map(k => startLabels[lang][k] + ' ' + counts[k]),
    note].join(' · ')
}

export const copy = { en, 'zh-CN': zh }
const names: Record<string, [string, string]> = {
  PC: ['Architects','建构者'], PT: ['Directors','导演者'], VC: ['Makers','创造者'], VT: ['Mavericks','自由派'],
  PCDS: ['Architect','建筑师'], PCDA: ['Commander','指挥官'], PCBS: ['Strategist','棋手'], PCBA: ['Captain','机长'],
  PTDS: ['Director','总导演'], PTDA: ['Producer','制片人'], PTBS: ['Editor-in-Chief','主编'], PTBA: ['CEO','掌柜'],
  VCDS: ['Sculptor','雕刻家'], VCDA: ['Inventor','发明家'], VCBS: ['Debugger','捉虫大师'], VCBA: ['Speedrunner','速通玩家'],
  VTDS: ['Curator','策展人'], VTDA: ['Dreamer','造梦家'], VTBS: ['Explorer','探险家'], VTBA: ['Vibe Wizard','氛围法师']
}
export function label(code: string, lang: Language) {
  return names[code]?.[lang === 'en' ? 0 : 1]
}
