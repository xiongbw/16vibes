import type { CSSProperties } from 'react'
import { styleNames } from './styleCopy.js'

export const roles = ['PCDS','PCDA','PCBS','PCBA','PTDS','PTDA','PTBS','PTBA',
  'VCDS','VCDA','VCBS','VCBA','VTDS','VTDA','VTBS','VTBA']
const props = ['△','★','♟','✈','▸','◎','¶','♛','◆','✦','⌕','ϟ','✿','☽','✧','✶']

export function stylePortrait(code: string) {
  return roles[Object.keys(styleNames).indexOf(code)]
}

// Facets share a palette by group. Costume, props and expression are stable per role.
export function Character({ code }: { code: string }) {
  const role = roles.indexOf(code)
  const dark = role === 10 || role === 5 || role === 12
  const hair = role === 15 ? '#aab4cc' : role < 4 ? '#68204e' : '#322337'
  const skin = dark ? '#c57149' : '#ffbc95'
  const light = dark ? '#e49259' : '#ffd5ac'
  const shade = dark ? '#984132' : '#ef8968'
  const base = 'var(--accent)', deep = 'var(--deep)', tint = 'var(--tint)'
  const director = code === 'PTDS'
  const curls = role === 10 || role === 12
  const wizard = role === 15
  const styles = { '--skin': skin } as CSSProperties
  return <svg className={'character ' + code.slice(0,2)} data-role={code.toLowerCase()} style={styles}
    aria-hidden="true" viewBox="0 0 340 420">
    <ellipse cx="170" cy="398" rx="135" ry="10" fill="#eacfad" opacity=".72"/>
    <path fill={deep} d="M121 207 76 268 49 340 134 359 235 337 268 310 219 200Z"/>
    <path fill={base} d="m132 225-51 41-32 74 66-14 34-65Z"/>
    <path fill="#202038" d="M114 284 217 280 225 372 178 376 165 322 144 378 90 372Z"/>
    <path fill="#35324d" d="m114 284 50 38-74 50Zm58 18 45-22-32 77Z"/>
    <path fill="#11142a" d="m92 362 56 8-4 28H59l3-14Zm86 6 47-8 34 25 2 13h-77Z"/>
    <path fill={base} d="m94 360 42 8-18 16-57 3 15-14Zm91 8 39-10 31 22-50 6Z"/>
    <path fill="ivory" d="m60 386 62-3 22 7-1 5H58Zm122 2 29-6 44-2 7 13-78 2Z"/>
    <path fill="#fff6e5" d="m88 367 8-3 12 9-7 3Zm132-2 9 3-11 8-8-3Z"/>
    <path fill={base} d="m99 220 36-21 66-2 34 20-8 86-57 12-72-16Z"/>
    <path fill={deep} d="m99 220 71 94-72-15Zm128 83-40-30 48-56Z"/>
    <path fill={tint} d="m125 207 64 10-24 65Z"/>
    <path fill="#fef1dc" d="m147 220 41 4-17 52Z"/>
    <path fill="#20213b" d="m104 285 118 4 3 15-117-3Z"/>
    <path fill="#ffb726" d="m157 284 29 1-2 20-28-1Z"/>
    <path fill="#553849" d="m163 289 16 1-1 9-16-1Z"/>
    <path fill={base} d="m107 215-24 8-30 51 29 23 44-36Zm116-4 38 30 20-27 26 26-31 42-24 1-37-28Z"/>
    <path fill={deep} d="m53 274 29 23 20-48Zm173-23 50 31-24 1-37-28Z"/>
    <path fill={tint} d="m83 223 24-8-45 45Zm140-12 38 30 15 41Z"/>
    <path fill="#ffc233" d="m123 196 92-7 10 28-69 16-43-17Z"/>
    <path fill="#f87c26" d="m113 216 43 17 69-16-55 28Z"/>
    <path fill={hair} d="M89 184 63 164 66 92 97 52 183 37 242 67 254 127 239 177 197 208 123 199Z"/>
    {(role < 4 || wizard) && <path fill={hair} d="M77 89 26 189 100 206 127 121Zm136-8 59 100-44 12Z"/>}
    {curls && [61,242].map(x => <g key={x} transform={'translate('+x+' 66)'}>
      <path fill={hair} d="M-39-12-25-36 6-47 36-28 47 2 35 34-7 47-43 22Z"/>
      <path fill="#553344" d="M-39-12-25-36 6-47 20-16-10-4Z"/>
    </g>)}
    <path fill={skin} d="m100 120 42-42 87 14 16 53-10 39-30 20-48 4-51-23-22-4-16-18 6-19 22-4Z"/>
    <path fill={light} d="m128 124 60-35 42 12 15 44-11 35-46 16-66-23Z"/>
    <path fill={shade} d="m102 171 60 27 43 6-48 4-51-23Zm-21-17 14-2 8 17-17-3Z"/>
    <path fill={hair} d="m79 137 13-47 69-31 68 21 14 35-42-22-27 26-24 4 15-23-35 30-23 6-3 20Z"/>
    <path fill="#ffffff" opacity=".16" d="m107 136 22-44 36 8-35 30Zm67-17 12-37 15 11Z"/>
    <path fill="#fffaf0" d="m123 139 37 1 4 10-9 12-15-1Zm80-5 28-6-4 18-14 7-8-6Z"/>
    <path stroke="#2c1b31" strokeWidth="6" d="m122 128 38 6m40-6 26-10" fill="none"/>
    {wizard ? <path d="M128 151q18-23 31 1m47-9q9-21 20-6" stroke="#2f1d2e" strokeWidth="6" fill="none"/> :
      <g fill="#28162b"><ellipse cx="153" cy="149" rx="8" ry="12"/><ellipse cx="219" cy="140" rx="7" ry="11"/>
        <path d="m122 138 42-1-3 7Zm80-5 31-8-3 7Z"/></g>}
    <path fill={shade} d="m185 148 9 12-10 2Zm-61 16 17 1-10 6Zm99-6 14-5-5 8Z"/>
    <path d="M173 174q16 10 31-6" stroke="#9d382f" strokeWidth="3.6" strokeLinecap="round" fill="none"/>
    {(director || role === 7 || role === 10) && <g stroke="#222337" strokeWidth="6" fill="none">
      <path d="m96 138 18 5m60-2 18-3"/>
      <ellipse cx="144" cy="147" rx="30" ry="25"/><ellipse cx="220" cy="139" rx="27" ry="24"/>
    </g>}
    {wizard ? <g><path fill={deep} d="m24 138 104-68L93 31 46 45 92 6 179 18 235 58 300 42 254 94Z"/>
      <path fill={base} d="m24 138 135-70-67-62 87 12 56 40 65-16Z"/>
      <path fill="#ffc33a" d="m126 64 80-27 17 13-87 25Z"/></g> :
    !curls && <g transform={'rotate('+ (role % 2 ? 6 : -6) +' 160 70)'}>
      <path fill={deep} d="M66 100 57 75 80 51 125 37 188 32 237 62 229 83 139 86Z"/>
      <path fill={base} d="M57 75 85 44 151 28 188 32 237 62 160 68 93 86Z"/>
      <path fill={tint} d="m85 44 66-16-29 39-65 8Z"/>
      <path fill={hair} opacity=".25" d="m151 28 37 4 49 30-77 6Z"/>
      <path fill={deep} d="m145 26 11-9 13 5-4 10Z"/>
      <path fill="#ffd146" d="m98 72 10-15 13 10-9 14Z"/>
    </g>}
    {director ? <g transform="rotate(-11 128 279)">
      <path fill="#202239" d="M63 245h117v74H63Z"/><path fill="#383950" d="M64 260h114l-67 58H64Z"/>
      <path fill="#202239" d="M63 245 71 226 186 195 190 211Z"/>
      <path stroke="ivory" strokeWidth="12" d="M75 231l12 10m14-20 12 12m14-20 12 12m15-19 11 11M75 247l12 11m14-11 12 11m14-11 12 11m14-11 12 11"/>
      <path stroke="#fff6df" strokeWidth="2" d="M76 278h93m-93 18h93m-56-31v47m31-47v31"/>
    </g> : <g transform="rotate(-14 111 270)">
      <path fill={deep} d="M68 228h93v94H68Z"/><path fill={tint} d="M75 222h94v92H75Z"/>
      <path fill="ivory" d="M83 229h78v78H83Z"/>
      <text x="122" y="288" fontSize="54" fill={deep} textAnchor="middle">{props[role]}</text>
    </g>}
    <path fill={skin} d="M55 272 77 263 90 270 83 277 95 280 89 297 68 304 57 297Zm218-48 5-22 13-13 5 5-4 16 16-7 10 12-7 19-19 5Z"/>
    <path fill={shade} d="m57 297 29-9 3 9-21 7Zm216-73 28 4 10 6-19 5Z"/>
    {director && <g transform="rotate(-23 288 201)">
      <path fill="#25263a" d="m276 183 16-4 3 37h-12Z"/>
      <path fill="#ffad21" d="M252 159 318 134v62l-66-11Z"/>
      <path fill="#ffe078" d="m252 159 66-25v22Z"/>
      <ellipse cx="318" cy="165" rx="13" ry="31" fill="#e87c24"/>
      <ellipse cx="318" cy="165" rx="9" ry="25" fill="#723333"/>
    </g>}
    <path fill={base} d="m267 104 5-26 9 3Zm12 5 18-22 8 9Zm5 9 26-8 2 9Z"/>
  </svg>
}
