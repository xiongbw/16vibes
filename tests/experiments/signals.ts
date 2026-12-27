// Deliberately narrow, whole-request lexical experiment. No transcript
// attribution, goal discovery, grading or path into src/scoring.
const noun = '(?:[a-z]+(?: [a-z]+){0,2}|[一-龥]{2,8})'
const patterns = [
  ['P', 'compare ' + noun + ' before (?:building|coding|implementation)|先比较' + noun + '再(?:实现|开发)'],
  ['V', 'try (?:a )?' + noun + ' first to (?:choose|decide) the direction|先试做' + noun + '再定方向'],
  ['C', 'i (?:choose|select) ' + noun + ' myself|我自己(?:选|决定)' + noun],
  ['T', '(?:choose|select) ' + noun + ' yourself|' + noun + '由你(?:选|决定)'],
  ['D', 'build (?:a |an )?' + noun + ' app with offline (?:search|access) and (?:undo|sync)|做一个' + noun + '应用，支持离线(?:搜索|访问)和(?:撤销|同步)'],
  ['B', 'build (?:a |an )?' + noun + ' app|做一个' + noun + '应用'],
  ['S', 'pause after each (?:stage|milestone) for my review|每个阶段完成后停下等我验收'],
  ['A', 'complete all (?:stages|milestones) and report only at the end|全部阶段做完后再统一汇报']
].map(([pole, pattern]) => ({ pole: pole!, regex: new RegExp('^(?:' + pattern + ')[.!。！]?$','iu') }))

export function signal(body: string) {
  if (body.length > 160 || /\b(?:not|no|never|without|don.t|ignore)\b|不|别|勿|禁止|无需|\n/iu.test(body)) return '?'
  const hits = patterns.filter(p => p.regex.test(body))
  return hits.length === 1 ? hits[0]!.pole : '?'
}
