import { readFile, writeFile } from 'node:fs/promises'
import { ALL_DEX_CARDS } from '../../src/data/dexSets.js'
import { FACTIONS } from '../../src/data/deckRules.js'

const output = process.argv[2]
if (!output) throw new Error('Usage: node previews/card-themes/build-index.mjs OUTPUT.html')
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const types = { character: '角色', event: '事件', sp: 'SP' }
const groups = await Promise.all(Object.entries(FACTIONS).map(async ([faction, info]) => {
  const cards = ALL_DEX_CARDS.filter(card => card.faction === faction)
  const tiles = await Promise.all(cards.map(async card => {
    const file = new URL('../../src/appearance/watercolor/art/' + card.id + '.webp', import.meta.url)
    const bytes = await readFile(file)
    return `<button type="button" aria-label="${escape(card.name)}" data-type="${card.type}" data-id="${card.id}"><img loading="lazy" alt="" src="data:image/webp;base64,${bytes.toString('base64')}"><small>${types[card.type]} · ${card.type === 'sp' ? 'SP' : card.rarity}</small><strong>${escape(card.name)}</strong></button>`
  }))
  return `<section data-faction="${faction}"><h2>${escape(info.name)} <span>${cards.length}</span></h2><div class="cards">${tiles.join('')}</div></section>`
}))
const options = Object.entries(FACTIONS).map(([key, f]) => `<option value="${key}">${escape(f.name)}</option>`).join('')
const doc = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>全卡面索引 · 生物英雄传</title>
<style>*{box-sizing:border-box}body{background:#f6f4ea;color:#30483d;margin:0;font:15px/1.45 system-ui,sans-serif}main{max-width:1150px;margin:auto;padding:24px clamp(14px,3vw,34px) 54px}header{display:flex;align-items:center;justify-content:space-between;gap:10px}h1,h2{font:550 clamp(26px,4vw,38px)/1.3 Georgia,"Songti SC",serif;margin:6px 0}h2{font-size:23px;margin:24px 0 10px}h2 span,output,small{font:500 13px/1.4 system-ui;color:#536b5c}a{color:#365e4d}nav{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:15px;border-block:1px solid #c5cec0;padding:10px 0}input,select{min-height:38px;max-width:100%;border:1px solid #bcc7ba;border-radius:6px;background:#fffdf5;color:inherit;padding:4px 8px;font:inherit}input{width:150px}.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(130px,42vw),1fr));gap:10px}.cards button{display:flex;flex-direction:column;gap:4px;text-align:left;border:1px solid #c7ccbb;padding:0 0 10px;background:#fffdf5;border-radius:9px;overflow:hidden;color:inherit;cursor:zoom-in}.cards img{display:block;width:100%;aspect-ratio:1;object-fit:contain;background:#f9f0dd}.cards small,.cards strong{padding:0 7px}.cards small{margin-top:4px}.cards strong{font-size:14px;font-weight:550}[hidden]{display:none!important}dialog{width:min(94vw,520px);max-height:94dvh;border:1px solid #bdc7ba;border-radius:14px;padding:14px;background:#fffdf5;color:inherit}dialog::backdrop{background:#233429aa}dialog img{width:100%;max-height:65dvh;object-fit:contain}dialog h2{margin:8px 0;font-size:20px}dialog button{display:block;margin:0 0 8px auto;border:0;border-radius:7px;padding:9px 18px;background:#3b624f;color:white;cursor:pointer}</style>
<main><header><h1>全卡面索引</h1><a href="生物英雄传·全游戏试玩.html">进入试玩 ↗</a></header><nav><input type="search" aria-label="查卡名" placeholder="输入卡名"><select aria-label="筛选阵营"><option value="">全部阵营</option>${options}</select><select aria-label="筛选类型"><option value="">所有类型</option><option value="character">角色</option><option value="event">事件</option><option value="sp">SP</option></select><output aria-live="polite"></output></nav>${groups.join('')}</main>
<dialog aria-labelledby="full-name"><button autofocus>关闭</button><img alt=""><h2 id="full-name"></h2></dialog>
<script>const search=document.querySelector('input'),[faction,type]=document.querySelectorAll('select'),sections=[...document.querySelectorAll('section')],dialog=document.querySelector('dialog');
function filter(){let total=0;for(const section of sections){let n=0;for(const card of section.querySelectorAll('button')){const show=(!faction.value||faction.value===section.dataset.faction)&&(!type.value||type.value===card.dataset.type)&&(card.ariaLabel+' '+card.dataset.id).toLowerCase().includes(search.value.trim().toLowerCase());card.hidden=!show;if(show)n++}section.hidden=!n;section.querySelector('h2 span').textContent=n;total+=n}document.querySelector('output').textContent=total+' / ${ALL_DEX_CARDS.length} 张'}
for(const control of [search,type,faction])control.addEventListener('input',filter);filter();
document.querySelector('main').addEventListener('click',event=>{const card=event.target.closest('.cards button');if(!card)return;dialog.querySelector('img').src=card.querySelector('img').src;dialog.querySelector('h2').textContent=card.ariaLabel;dialog.showModal()});
dialog.querySelector('button').onclick=()=>dialog.close();dialog.onclick=event=>{if(event.target===dialog)dialog.close()};</script></html>`
await writeFile(output, doc)
