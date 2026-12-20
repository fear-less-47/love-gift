/* Drawn flowers (SVG) — no image files needed.
   A flower "spec" is either:
     "d:rose:pink"      drawn flower (type:color)
     any other string   an image URL                                   */
(function () {
"use strict";
const PRESETS = {
  pink:{base:'#e9809a',light:'#fcd2dc',dark:'#b9506a'},  peach:{base:'#d98a66',light:'#f7d0b6',dark:'#a95d40'},
  cream:{base:'#f1e8d2',light:'#ffffff',dark:'#cdbd98'}, red:{base:'#c0283e',light:'#f2808d',dark:'#7a1020'},
  white:{base:'#f7f5f0',light:'#ffffff',dark:'#cfc9bd'}, purple:{base:'#9b6cc9',light:'#e2ccf6',dark:'#5f3a8a'},
  yellow:{base:'#f2c14e',light:'#fde8ad',dark:'#c08f1d'},lilac:{base:'#c7a6e0',light:'#f1e4fb',dark:'#8e6bb0'},
  coral:{base:'#f2766b',light:'#ffd0c9',dark:'#b9473e'}, blue:{base:'#7fa7e0',light:'#d8e6fb',dark:'#4a6fa8'}
};
const C = c => PRESETS[c] || PRESETS.pink;
function rgb(h){h=h.replace('#','');const n=parseInt(h,16);return[n>>16,n>>8&255,n&255];}
function mix(a,b,t){const A=rgb(a),B=rgb(b);return 'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')+')';}
const uri = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
const svg = (vb, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${inner}</svg>`;
const f2 = n => n.toFixed(2);

/* ---- flower heads (centred at 0,0, radius ~48) ---- */
function roseG(c){
  const ring=(n,r,d,rot,fill,sw)=>{let s='';for(let i=0;i<n;i++){const a=(rot+i*360/n)*Math.PI/180;
    s+=`<circle cx="${f2(d*Math.cos(a))}" cy="${f2(d*Math.sin(a))}" r="${r}" fill="${fill}" stroke="${c.light}" stroke-width="${sw}"/>`;}return s;};
  return ring(5,24,21,-90,mix(c.base,c.light,.15),1.8)+ring(5,18,13,-54,c.base,1.5)+ring(5,13,7,-20,mix(c.base,c.dark,.3),1.3)
    +ring(3,8,3,30,mix(c.base,c.dark,.55),1.1)+`<circle r="5" fill="${c.dark}"/>`
    +`<path d="M-2,1 a2.5,2.5 0 1,1 4,-2 a4.5,4.5 0 1,1 -8,3 a6.5,6.5 0 1,1 12,-3" fill="none" stroke="${c.light}" stroke-width="1.3" stroke-linecap="round"/>`;
}
function sakuraG(c){
  const p='M0,-4 C-13,-10 -17,-32 -8,-44 L0,-38 L8,-44 C17,-32 13,-10 0,-4Z';
  let s='';
  for(let i=0;i<5;i++) s+=`<path d="${p}" fill="${c.base}" stroke="${c.dark}" stroke-opacity=".35" stroke-width="1.2" transform="rotate(${i*72})"/>`
    + `<path d="M0,-6 C-6,-12 -7,-24 -3,-32 L0,-29 L3,-32 C7,-24 6,-12 0,-6Z" fill="${c.light}" opacity=".7" transform="rotate(${i*72})"/>`;
  for(let i=0;i<10;i++){const a=i*36*Math.PI/180,r=11+(i%2)*3;
    s+=`<line x1="0" y1="0" x2="${f2(r*Math.cos(a))}" y2="${f2(r*Math.sin(a))}" stroke="${c.dark}" stroke-width="1"/><circle cx="${f2(r*Math.cos(a))}" cy="${f2(r*Math.sin(a))}" r="1.8" fill="#f2c94c"/>`;}
  return s+`<circle r="4" fill="${mix(c.dark,'#f2c94c',.4)}"/>`;
}
function daisyG(c){
  const p='M0,-8 C6,-16 6,-40 0,-46 C-6,-40 -6,-16 0,-8Z';let s='';
  for(let i=0;i<18;i++) s+=`<path d="${p}" fill="${i%2?c.base:mix(c.base,c.light,.5)}" stroke="${c.dark}" stroke-opacity=".35" stroke-width="1" transform="rotate(${i*20+(i%2)*4})"/>`;
  s+='<circle r="13" fill="#f5c518"/><circle r="9" fill="#e7a90c"/>';
  for(let k=0;k<22;k++){const a=k*2.4,r=1.9*Math.sqrt(k);s+=`<circle cx="${f2(r*Math.cos(a))}" cy="${f2(r*Math.sin(a))}" r="1" fill="#b57b06"/>`;}
  return s;
}
function sunflowerG(){
  const p=(L,W)=>`M0,-14 C${W},-${L*.5} ${W*.6},-${L} 0,-${L+4} C-${W*.6},-${L} -${W},-${L*.5} 0,-14Z`;let s='';
  for(let i=0;i<20;i++) s+=`<path d="${p(42,8)}" fill="#e9a91f" transform="rotate(${i*18+9})"/>`;
  for(let i=0;i<20;i++) s+=`<path d="${p(36,7)}" fill="#f7c935" stroke="#d89512" stroke-width=".8" transform="rotate(${i*18})"/>`;
  s+='<circle r="20" fill="#5b3a1a"/>';
  for(let k=0;k<70;k++){const a=k*2.4,r=2.2*Math.sqrt(k);s+=`<circle cx="${f2(r*Math.cos(a))}" cy="${f2(r*Math.sin(a))}" r="1.3" fill="#2a1608"/>`;}
  return s;
}
const HEADS = { rose: roseG, sakura: sakuraG, daisy: daisyG, sunflower: sunflowerG };
const head = (type, col) => (HEADS[type] || roseG)(C(col));

/* ---- branches for the top-left corner (viewBox 200x190) ---- */
function roseBranch(col){
  const c=C(col), r=(x,y,s,a)=>`<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${roseG(c)}</g>`;
  return `<g fill="none" stroke="#4d6b3a" stroke-width="3" stroke-linecap="round"><path d="M20,0 C24,40 34,80 52,118"/><path d="M50,0 C62,36 82,70 108,92"/><path d="M8,0 C6,30 8,60 14,80" stroke-width="2.4"/></g>
   <g fill="#5d7f45"><path d="M30,52 C14,48 8,60 6,70 C20,70 30,62 30,52Z"/><path d="M70,40 C84,30 96,36 102,44 C88,50 76,48 70,40Z"/><path d="M40,82 C54,76 64,84 66,94 C54,96 44,92 40,82Z"/></g>
   ${r(55,133,.66,-20)}${r(109,97,.58,25)}${r(14,90,.38,0)}`;
}
function blossomBranch(col){
  const c=C(col), b=(x,y,s,a)=>`<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${sakuraG(c)}</g>`;
  const bud=(x,y)=>`<ellipse cx="${x}" cy="${y}" rx="4" ry="6" fill="${c.base}" stroke="${c.dark}" stroke-opacity=".4"/>`;
  return `<g fill="none" stroke="#5a3b2a" stroke-linecap="round"><path d="M0,6 C50,20 100,40 190,120" stroke-width="6"/><path d="M60,26 C70,50 72,70 66,96" stroke-width="3.5"/><path d="M120,58 C140,50 160,52 180,60" stroke-width="3"/><path d="M150,88 C152,110 146,130 136,150" stroke-width="3"/></g>
   ${b(66,98,.42,10)}${b(36,22,.36,-20)}${b(118,58,.4,30)}${b(182,60,.32,0)}${b(190,122,.44,15)}${b(136,152,.38,-10)}${b(92,44,.26,40)}
   ${bud(70,60)}${bud(160,52)}${bud(150,112)}${bud(14,10)}`;
}
const BRANCHES = { roses: roseBranch, blossom: blossomBranch };

const cache = new Map();
function bloom(spec){
  if (!spec || !spec.startsWith('d:')) return spec || '';
  if (cache.has(spec)) return cache.get(spec);
  const [, type, col] = spec.split(':');
  const out = uri(svg('-50 -50 100 100', `<circle cy="3" r="46" fill="#3a1a1a" opacity=".07"/>${head(type, col)}`));
  cache.set(spec, out); return out;
}
function deco(spec){
  if (!spec || spec === 'none') return '';
  if (!spec.startsWith('d:')) return spec;
  if (cache.has('deco' + spec)) return cache.get('deco' + spec);
  const [, type, col] = spec.split(':');
  const out = uri(svg('0 0 200 190', (BRANCHES[type] || roseBranch)(col)));
  cache.set('deco' + spec, out); return out;
}

window.Flowers = {
  PRESETS, COLORS: Object.keys(PRESETS), bloom, deco,
  TYPES: [ {id:'rose',name:'Rose',colors:true}, {id:'sakura',name:'Blossom',colors:true},
           {id:'daisy',name:'Daisy',colors:true}, {id:'sunflower',name:'Sunflower',colors:false} ],
  BRANCH_TYPES: [ {id:'roses',name:'Rose branch'}, {id:'blossom',name:'Blossom branch'} ]
};
})();
