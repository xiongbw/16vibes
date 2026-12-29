import type { styleNames } from './styleCopy.js'

export const shareText = {
  en: {
    preview:'Preview share card', save:'Save PNG', sample:'SAMPLE',
    scope:'Selected sessions · Experimental style',
    failed:'Could not draw the card. Close the preview and try again.'
  },
  'zh-CN': {
    preview:'预览分享卡', save:'保存 PNG', sample:'示例',
    scope:'所选会话的协作风格 · 实验版',
    failed:'卡片生成失败，请收起预览后重试。'
  }
}

export type StyleCode = keyof typeof styleNames
type Headline = readonly [string,string]
export const jokes: Record<StyleCode, readonly [Headline,Headline]> = {
  SFED:[['The brief is long.','The sequel is a haiku.'],['开场像份策划案，','续集写成了便签。']],
  SFET:[['One big opening.','Tools, you’re up!'],['开场白刚念完，','工具已经开工了。']],
  SFVD:[['Chapter one is epic.','Plot twist. The end.'],['第一章气势磅礴，','一转折，全剧终。']],
  SFVT:[['Roll the epic intro.','Cut. Cut! Export.'],['片头拍成大片，','正片全是跳剪。']],
  SBED:[['A tiny hello.','Fine print on the back.'],['正面只有你好，','背面密密麻麻。']],
  SBET:[['A tiny loose screw.','Out comes the garage.'],['本来只想拧颗螺丝，','掏出了整个车间。']],
  SBVD:[['It starts with “Hi.”','Then comes the lore.'],['开场轻描淡写，','反转自带说明书。']],
  SBVT:[['Just a little spark.','Cue the fireworks.'],['起手一粒火星，','收尾一场烟花。']],
  LFED:[['A feature-length intro.','Now for the series.'],['序言快写完一本书，','正文刚刚开头。']],
  LFET:[['Others write code.','You conduct a symphony!'],['别人都在敲代码，','你在指挥交响乐！']],
  LFVD:[['A very long intro.','Then it goes offbeat.'],['开场照谱子来，','后面全靠即兴。']],
  LFVT:[['Start with a solo.','Now turn up the tools.'],['开场是段独白，','后来混进了工具声。']],
  LBED:[['A modest prologue.','Season ten is loading.'],['开头就几个字，','转眼连载到第十季。']],
  LBET:[['A gentle wind-up.','Then it’s clockwork.'],['开场轻轻一拧，','工具准点报时。']],
  LBVD:[['Once upon a time…','Wait, there’s more.'],['话说从前……','且听下回分解！']],
  LBVT:[['A quiet opening.','Cue the entire crew!'],['开场一声轻轻的咔，','整个剧组都来了。']]
}

export const conductorCopy = {
  en: { cue:'Tools, keep up!', stamp:'BEAT BOSS', highlight:'symphony!' },
  'zh-CN': { cue:'工具组，跟上！', stamp:'控场大师', highlight:'交响乐！' }
} as const
