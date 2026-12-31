import type { Highlight } from '../highlights/index.js'
import type { DailyCard } from '../highlights/daily.js'
import type { Card, LengthKind } from '../highlights/cards.js'

export const reelWords = {
  en: {
    title:'Behind the scenes', label:'Experimental · No personality score',
    evidence:'See the evidence', take:'Take ', input:'Input', more:'See more', back:'Back to highlights',
    note:'In file order. Inputs may be automated. Tool returns do not establish success.',
    empty:'No usable inputs in this date range.', dates:'Change dates',
    quiet:'A little white space', quietNote:'Nothing stood out this time.',
    records:'Some records could not be used.', history:'Some session histories could not be verified.',
    both:'Some records and their history could not be verified.',
    partial:'Only independent sessions are shown.', none:'No highlights are available from the remaining sessions.',
    withheld:'No independent session passed the checks. Changing dates alone won’t fix this.',
    noInputs:'The verified sessions have no usable inputs in this date range.',
    noMatch:'The verified sessions contain inputs, but no single session matched a highlight pattern. Cross-day highlights require a complete check.',
    incomplete:'The files could not be verified. Select them again.',
    limit:'Reading limit reached. Try fewer or smaller files.'
  },
  'zh-CN': {
    title:'协作花絮', label:'实验版 · 不做人格评分',
    evidence:'查看依据', take:'第 ', input:'输入', more:'再看一组', back:'返回精选',
    note:'仅按文件顺序，输入可能由程序生成。工具返回不代表执行成功。',
    empty:'这段时间没有可用的输入记录。', dates:'调整日期',
    quiet:'这一段，留白。', quietNote:'这几段对话里，没找到特别的节奏。',
    records:'部分记录无法使用。', history:'部分会话关系无法核实。', both:'部分记录和会话关系无法核实。',
    partial:'以下花絮仅来自其他独立会话。', none:'其余会话中没有可展示的花絮。',
    withheld:'没有可独立核实的会话。仅调整日期无法解决这个问题。',
    noInputs:'通过核验的会话在所选时段内没有可用输入。',
    noMatch:'通过核验的会话中有输入，但没匹配到单会话花絮。跨日花絮需要完整核验，本次已跳过。',
    incomplete:'文件未能通过核验，请重新选择。', limit:'达到读取上限，请减少文件数量或选择更小的文件。'
  }
}

function dialogueCopy(kind: LengthKind, en: boolean){
 const guide=kind==='balance'
  ? en?' Length counts Unicode code points after trimming.':' 去掉首尾空白后按 Unicode 码点计数。'
  : en?'Three consecutive records in file order. Bubble widths illustrate the contrast. Length counts Unicode code points after trimming.':
 '按文件顺序取连续三条记录。气泡仅示意长短，去掉首尾空白后按 Unicode 码点计数。'
 const stories=en?{
  balance:['The bill adds up','The first input puts down a few coins.','The AI slides over the bill.','The next input empties its pockets. Exact change.','The two inputs together have exactly as many characters as the AI reply between them.'],
  tie:['One mark on the doorframe','The first input stands against the doorframe. Pencil mark.','The AI reply stands there too. Same mark.','The next input asks for a stool.','The first two records have equal length. The third is at most half as long.'],
  mirror:['One size fits two','The first input checks a coat at the door.','The AI reply needs at least twice the room.','The next input fits right back into that coat.','The two inputs have equal length. The AI reply is at least twice as long as either.'],
  middle:['Could the one in the middle step back?','Two inputs pose for a picture.','The AI steps in between.','In the photo, the inputs are the frame.','The AI reply is at least twice as long as both inputs combined.'],
  bookmark:['Found the AI. It’s the bookmark.','One input. Then, a few pages over, another.','Where did the AI go?','Right there, tucked between the two.', 'Each input is at least three times as long as the AI reply between them.'],
  landing:['The closing credits ran short','The first input gets a full line on the poster.','So does the AI.','The last input fits on the ticket stub.', 'The second input is at most a quarter the length of each preceding message.']
 }:{
  balance:['不用找了','第一条输入先掏了点零钱。','AI 把账单往桌上一放。','下一条输入摸了摸兜。嘿，刚好凑齐。','前后两条输入的长度加起来，恰好等于中间那条 AI 回复的长度。'],
  tie:['门框上只多了一道杠','第一条输入靠墙站好，量身高，画一道杠。','AI 回复往那儿一站。巧了，描一遍就行。','第三条搬了个小板凳。','第一条输入和 AI 回复等长，下一条输入最多只有它们各自的一半长。'],
  mirror:['外套不用换','第一条输入进门，把外套挂好。','AI 回复来试了试，得穿两件起步。','下一条输入穿上，嘿，量身定做。','两条输入等长，中间的 AI 回复长度至少是其中一条的两倍。'],
  middle:['中间那位，往后站站','两条输入，一左一右，准备合影。','AI 往中间一站。','照片洗出来，两边成了相框。','中间的 AI 回复，长度至少是前后两条输入加起来的两倍。'],
  bookmark:['找到 AI 了，夹在书里','翻到一条输入。','再翻几页，又是一条输入。','等等，刚才那枚书签是 AI 的回复。','前后两条输入的长度，各自至少是中间那条 AI 回复的三倍。'],
  landing:['最后一条，印在票根上','第一条输入，海报上占一行。','AI 的回复，也占一行。','最后那条输入，撕票的时候一起带走了。','第三条是输入，长度不超过前两条中任意一条的四分之一。']
 }
 const lines=stories[kind]
 lines[4]+=' '+guide
 return lines
}

function caption([a,b,c]: [number,number,number], en: boolean){
 const high=b>a
 const why=en
  ? 'Each dot is a matched tool call and return. Each line covers the gap between two input records, even if several AI messages appear in it.'
  : '连续三段，每段取相邻两条输入之间的记录。一个圆点代表一次配对的工具往返，AI 多说几句也只算一段。'
 if(!high&&!b)return en
  ? ['Still tying its shoes','The first leg took '+a+' laps.','The second runner bent down to tie a shoe.','By the time they looked up, the third had run '+c+' laps.',why]
  : ['第二棒还在系鞋带','第一棒，跑了 '+a+' 趟。','第二棒，刚蹲下系鞋带。','一抬头，第三棒已经跑了 '+c+' 趟。',why]
 if(en)return [high?'Who booked the entire orchestra?':'A quieter middle',
  high?(a===0?'The first act went a cappella.':'The first act brought a small band.'):'The first act brought the band.',
  high?'The second brought the whole orchestra.':'The second pared it down.',
  high?(c===0?'The third went a cappella.':c===1?'The third brought a triangle.':'Back to a small band for the third.'):'And the band came right back.',
  why]
 return [high?'第二幕请了整支交响乐团':'中间那段，轻一点',
  high?(a===0?'第一幕，清唱。':'第一幕，带了个小乐队。'):'第一幕，乐队伴奏。',
  high?'第二幕，交响乐团全员到齐。':'第二幕，只留了几件乐器。',
  high?(c===0?'第三幕，清唱。':c===1?'第三幕，留了个敲三角铁的。':'第三幕，又换回了小乐队。'):'第三幕，乐队又回来了。',
  why]
}

function rhythm(r: Extract<Card,{trace:string}>, en: boolean) {
 const n = r.trace.length
 const lang = Number(en)
 if(r.kind==='cut')return [[n===4?'插播一条':'插播 '+(n-3)+' 条','工具出门了。','又来了'+(n===4?'一':n-3)+'条输入。','工具这才回来。','从第一条输入往下看，调用和它对应的返回之间夹着 '+(n-3)+' 条输入。'],
 ['A quick intermission','The tool went out.',n===4?'Another input slipped in.':(n-3)+' more inputs slipped in.','Then the tool came back.','After the opening input, '+(n-3)+' input record(s) appear between a call and its matching return.']][lang]!
 if(r.kind==='run')return [['话筒先别递','一条。又一条。再来一条。','连着 '+(n-1)+' 条输入。','终于轮到 AI 接话。','这段记录里，连续 '+(n-1)+' 条输入后出现了一条 AI 文字回复。'],
 ['Hold the mic','One. Another. And another.',(n-1)+' inputs in a row.','Finally, the AI gets a line.',(n-1)+' consecutive inputs are followed by an AI text reply.']][lang]!
 return [['这局没掉球','一条输入，一条回复。','一来一回，连打 '+n/2+' 轮。','乒。乓。','选出的 '+n+' 条对话记录里，输入与 AI 文字回复逐条交替。'],
 ['A perfect rally','One input. One reply.',n/2+' rounds, back and forth.','Ping. Pong.',n+' selected dialogue records alternate between inputs and AI text replies.']][lang]!
}

function reprise(en: boolean, {pattern:p,peak}: Extract<Card,{pattern:number[]}>){
 const [first,...rest]=p
 const zero=first===0
 return en?[
 zero?'Zero took one shift off':'Just covering for '+first,
 'First roll call. '+p.join(', ')+'. All present.',
 'Next shift, '+first+' was out. '+peak+' showed up to cover. '+rest.join(', ')+' didn’t budge.',
 'When '+first+' got back, it had one question. “Do I usually take up THAT much room?”',
 'Each number counts paired tool calls and returns between adjacent inputs. Read across, then down. Across these '+p.length*3+' intervals, only the first spot in the middle row changed.',
 ]:[
 zero?'零就请了一次假':first+' 号的替班',
 '第一排报数。'+p.join('、')+'。全员到齐。',
 '第二排，'+first+' 号请假。来了 '+peak+' 个顶班的。'+rest.join('、')+' 原地没动。',
 '第三排，'+first+' 号回来了。\n“我平时占这么大地方？”',
 '从左到右、从上到下，每格是相邻两条输入之间配对的工具往返次数。连续 '+p.length*3+' 段，只有第二排开头换了数字。',
 ]
}

function dailyCopy(card: DailyCard, en: boolean) {
 const why=en
  ? 'Across three consecutive calendar dates in the selection, each pair is an input immediately followed by AI text in the same file on the same date. Recorded dates may differ from activity dates.'
  : '按所选记录中连续三个日期统计。同一文件同一天内，一条输入紧接一条 AI 文字回复算一个来回。记录日期可能与实际互动日期不同。'
 if(card.kind==='solo')return en
  ? ['The busiest cast member? The credits.','Day one. One input, one AI reply.','Day two. One input, one AI reply.','Day three. The AI finishes its line. Roll credits. Again.',why]
  : ['片尾曲比正片还忙','第一天，一条输入，AI 接一句。','第二天，一条输入，AI 接一句。','第三天，AI 刚接完那句。片尾曲又响了。',why]
 if(card.kind==='stairs')return en
  ? ['Mic check','Day one, one pair. Day two, two pairs.','Day three, three pairs.','“One, two, three. Can you hear me?”',why]
  : ['原来在试麦','第一天，一个来回。第二天，两个来回。','第三天，三个来回。','“一、二、三。听得见吗？”',why]
 const {outer:a,middle:b}=card
 const pairs=(n:number)=>n+(n===1?' pair':' pairs')
 if(card.kind==='extra')return en
  ? ['Who put the outtakes back in?','Day one, '+pairs(a)+'. Day two, '+pairs(b)+'.','Day three, back to '+pairs(a)+'.','Day two was still filming during the credits.',why]
  : ['谁把花絮剪进正片了？','第一天，'+a+' 个来回。第二天，'+b+' 个来回。','第三天，又是 '+a+' 个。','片尾字幕里，第二天还在加戏。',why]
 return en
  ? ['One episode per elevator ride','Episode one, '+pairs(a)+'. Episode two, just '+pairs(b)+'.','Episode three, '+pairs(a)+'.','The doors open. Better take the stairs.',why]
  : ['中间那集，电梯里就能看完','第一集，'+a+' 个来回。第二集，才 '+b+' 个。','第三集，'+a+' 个来回。','电梯门开了。还是走楼梯吧。',why]
}

export function isDaily(card: Highlight): card is DailyCard {
 return card.kind==='solo'||card.kind==='stairs'||'outer' in card
}

export function story(card: Highlight, en: boolean) {
 if(isDaily(card))return dailyCopy(card,en)
 if ('pattern' in card) return reprise(en,card)
 if ('counts' in card) return caption(card.counts,en)
 if ('trace' in card) return rhythm(card,en)
 if (!('count' in card)) return dialogueCopy(card.kind,en)
 const n=card.count
 if(card.kind==='catch')return en
  ? ['Catch practice','An input goes up. An AI reply catches it.',
     'That happened in '+n+' different turns.',
     'Someone get this chat a baseball glove.',
     'In one file, '+n+' distinct turns each contain an input immediately followed by AI text in the same turn. Turns need not be consecutive. File order does not measure speed.']
  : ['接球练习','输入抛过来，下一条就是 AI 文字回复。',
     '这一接，就在 '+n+' 个不同轮次里出现过。',
     '聊天框里是不是藏了只棒球手套？',
     '同一个文件里，有 '+n+' 个不同轮次各自出现了紧邻的输入和 AI 文字回复。每轮只算一次，轮次不必连续。记录顺序不能说明回复速度。']
 if(card.kind==='reverse'){
  const order=Array.from({length:n},(_,i)=>i+1)
  const out=order.join(en?', ':'、'), back=order.reverse().join(en?', ':'、')
  return en
   ? ['Me again?','Number one opened the door. Out they went. '+out+'.','Back they came. '+back+'.','Guess who had to lock up.','The next AI text follows '+n+' consecutive calls and their returns in exactly the opposite order. Numbers show file order, not elapsed time.']
   : ['怎么又是我？','一号开门。'+out+'，出发。','原班人马回来了。'+back+'。','“一号，走最后的记得关门。”','AI 文字回复前，连续 '+n+' 次工具调用的返回顺序刚好完全相反。编号按文件中的调用顺序排列。']
 }
 const why=en ? n+' consecutive matched tool pairs before an AI text reply.'
  : '这条 AI 文字回复前，连续出现 '+n+' 对工具调用和返回。'
 if(n===8)return en
  ? ['Right on cue','Five, six, seven, eight.','The tools finish their eight-count.','The AI comes in on nine.',why]
  : ['踩点上班','五、六、七、八。','工具刚好跳完一个八拍。','第九拍，AI 拿起了话筒。',why]
 if(n>10)return en
  ? ['Out of fingers','One finger per round trip.','All ten fingers up. Time for the AI?','The tools had '+(n-10)+' more to go.',why]
  : ['手指不够用了','工具每跑一趟，就掰一根手指。','两只手都数完了。该 AI 说话了吧？','工具又跑了 '+(n-10)+' 趟。',why]
 return en?['Backstage metronome','Call. Return.','Call. Return.',n+' beats later, the AI gets a line.',why]:
 ['后台自带节拍器','调用，返回。','调用，返回。','打了 '+n+' 拍，AI 才开口。',why]
}
