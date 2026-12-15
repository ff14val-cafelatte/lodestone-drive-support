// ==UserScript==
// @name         ロドスト画像サポート Drive版
// @namespace    https://ff14val-cafelatte.github.io/lodestone-drive-support/
// @version      0.1.6
// @description  Googleドライブ版からの画像転送時のみロドストの一括参照パネルを自動起動
// @match        https://jp.finalfantasyxiv.com/lodestone/my/image*
// @run-at       document-end
// @updateURL    https://ff14val-cafelatte.github.io/lodestone-drive-support/lodestone-drive-auto.user.js
// @downloadURL  https://ff14val-cafelatte.github.io/lodestone-drive-support/lodestone-drive-auto.user.js
// @grant        none
// @inject-into  page
// ==/UserScript==

(()=>{
'use strict';
function launch(){
 if(!document.body||location.origin!=='https://jp.finalfantasyxiv.com'||!/^\/lodestone\/my\/image\/?$/.test(location.pathname))return;
 const direct=location.hash.startsWith('#ld-drive-transfer=');
 if(!direct){
   if(location.hash||document.getElementById('ld-image-support'))return;
   try{if(sessionStorage.getItem('ld_drive_auto_return_v010')!=='1'||sessionStorage.getItem('ld_return_tab_v160')==='1')return;}catch{return;}
 }
 if(document.getElementById('ld-drive-panel-v08')||document.getElementById('ld-image-support'))return;
(()=>{'use strict';
if(location.origin!=='https://jp.finalfantasyxiv.com'||!/^\/lodestone\/my\/image\/?$/.test(location.pathname)){alert('Googleドライブ版からロドスト画像管理を開いてください。');return;}
const panelId='ld-drive-panel-v08',prefix='#ld-drive-transfer=',returnUrl='https://ff14val-cafelatte.github.io/lodestone-drive-support/',flag='ld_drive_auto_return_v010';
if(document.getElementById(panelId)||document.getElementById('ld-image-support'))return;
let urls=[];let returning=false;
try{if(location.hash.startsWith(prefix)){if(location.hash.length>18000)throw Error();urls=JSON.parse(decodeURIComponent(location.hash.slice(prefix.length)));if(!Array.isArray(urls)||urls.length<1||urls.length>10||!urls.every(u=>typeof u==='string'&&/^https:\/\/lh3\.googleusercontent\.com\/d\/[A-Za-z0-9_-]{10,150}=(?:s0|w1250)#\.jpg$/.test(u)))throw Error();urls=[...new Set(urls)];try{sessionStorage.setItem(flag,'1')}catch{}returning=true;history.replaceState(history.state,'',location.pathname+location.search);}else{try{returning=sessionStorage.getItem(flag)==='1'}catch{}}}catch{alert('転送データが不正です。ツールから画像を選び直してください。');return;}
if(!returning){alert('Googleドライブ版で画像を選択してから起動してください。');return;}
const p=document.createElement('div');p.id=panelId;p.style.cssText='position:fixed;right:8px;bottom:8px;z-index:2147483647;background:#fff5f8;color:#492d3a;border:2px solid #a64970;border-radius:10px;padding:10px;box-shadow:0 2px 12px #0004;width:270px;max-width:calc(100vw - 16px);box-sizing:border-box;font:14px system-ui;max-height:45vh;overflow:auto';
const title=document.createElement('strong');title.textContent='Googleドライブ画像登録 自動起動版 0.1.6';const m=document.createElement('div');m.style.cssText='margin:8px 0;overflow-wrap:anywhere';m.textContent=urls.length?urls.length+'枚を受信しました。':'アップロード完了後、ツールへ戻れます。';const bar=document.createElement('div');bar.style.cssText='display:flex;align-items:center;gap:6px;cursor:move;touch-action:none;user-select:none;padding:3px 0';const grip=document.createElement('span');grip.textContent='⠿';grip.setAttribute('aria-hidden','true');bar.title='ここをドラッグして移動';bar.append(grip,title);p.append(bar,m);
let drag=null;function place(x,y){const v=window.visualViewport,r=p.getBoundingClientRect(),w=v?v.width:innerWidth,h=v?v.height:innerHeight,ox=v?v.offsetLeft:0,oy=v?v.offsetTop:0;p.style.right=p.style.bottom='auto';p.style.left=Math.max(ox+8,Math.min(x,ox+w-r.width-8))+'px';p.style.top=Math.max(oy+8,Math.min(y,oy+h-r.height-8))+'px';}
const clamp=()=>{if(p.isConnected){const r=p.getBoundingClientRect();place(r.left,r.top);}};
bar.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary)return;const r=p.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};bar.setPointerCapture(e.pointerId);e.preventDefault();});
bar.addEventListener('pointermove',e=>{if(drag&&drag.id===e.pointerId)place(e.clientX-drag.x,e.clientY-drag.y);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])bar.addEventListener(type,e=>{if(drag&&drag.id===e.pointerId)drag=null;});
window.addEventListener('resize',clamp);window.visualViewport?.addEventListener('resize',clamp);
const removeDrag=()=>{window.removeEventListener('resize',clamp);window.visualViewport?.removeEventListener('resize',clamp);};
let busy=false,active=true;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const btn=(text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.style.cssText='display:block;width:100%;box-sizing:border-box;margin:5px 0;padding:8px;font:14px system-ui;color:#222;background:#fff5f8;border:1px solid #a64970;border-radius:6px';b.addEventListener('click',fn);p.append(b);return b};
const shown=n=>!!(n&&n.isConnected&&n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden'&&getComputedStyle(n).display!=='none');
const f=()=>document.getElementById('external_file_uri'),b=()=>document.getElementById('external_file_select'),ready=()=>shown(f())&&shown(b());
const norm=s=>String(s||'').replace(/\s+/g,'');
const controls='button,a,input[type=button],input[type=submit],[role=button],[onclick],[role=tab]';
const eligible=n=>shown(n)&&!n.disabled&&n.getAttribute('aria-disabled')!=='true'&&getComputedStyle(n).pointerEvents!=='none';
function exact(label){const out=new Set(),target=norm(label);for(const n of document.querySelectorAll(controls+',span,div,label,li')){if(p.contains(n)||!eligible(n))continue;if(![n.value,n.textContent,n.getAttribute('aria-label'),n.getAttribute('title')].some(v=>norm(v)===target))continue;const c=n.closest(controls)||n;if(!p.contains(c)&&eligible(c))out.add(c);}const list=[...out].filter(n=>![...out].some(x=>x!==n&&n.contains(x)));const buttons=list.filter(n=>n.matches(controls));return buttons.length?buttons:list;}
let openStatus='';
const iosSafari=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
async function openExternal(auto=false){const seen=new WeakSet(),attempts=new WeakMap();let stage=0;const retry=auto&&iosSafari;const canClick=n=>{if(!retry)return !seen.has(n);const prev=attempts.get(n);return !prev||(prev.count<3&&Date.now()-prev.time>=1400);};const click=n=>{seen.add(n);const prev=attempts.get(n);attempts.set(n,{count:(prev?.count||0)+1,time:Date.now()});n.click();};for(let i=0;i<75&&active;i++){if(ready())return true;if(retry&&(document.visibilityState==='hidden'||shown(f())||shown(b()))){await sleep(200);continue;}const x=exact('外部画像を参照'),u=exact('アップロード');openStatus='外部参照候補 '+x.length+'件／アップロード候補 '+u.length+'件';
if(x.length===1&&canClick(x[0])){click(x[0]);stage=2;}
else if((stage===0||(retry&&stage===1))&&x.length===0&&u.length===1&&canClick(u[0])){click(u[0]);stage=1;}
await sleep(200);}return ready();}
let attempted=false;
const start=btn('一括参照開始',async()=>{if(busy||attempted||!urls.length)return;busy=true;start.disabled=true;let n=0;try{if(!await openExternal()){m.textContent='外部画像を参照を手動で開いてから再試行してください。('+openStatus+')';return;}if(!confirm('登録候補が空であることを確認してください。'+urls.length+'枚を参照しますか？'))return;attempted=true;for(const u of urls){if(!active)break;const e=f(),c=b();if(!ready()||e.disabled||c.disabled||e.value!=='')throw Error('入力欄が空でないか操作できません。');e.value=u;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));c.click();n++;m.textContent=n+'/'+urls.length+'件 参照操作済み';await sleep(1500);if(!f()||f().value!=='')throw Error('入力欄がクリアされませんでした。');}m.textContent='参照操作完了。候補を確認してアップロードしてください。';}catch(e){m.textContent='停止：'+n+'件操作済み。'+e.message+' 候補を確認してください。';}finally{busy=false;start.disabled=attempted;}});start.hidden=!urls.length;
const back=btn('Googleドライブ版に戻る',()=>{if(busy)return;if(!confirm('アップロードが完了しましたか？ ツールへ戻ります。'))return;try{sessionStorage.removeItem(flag)}catch{}location.assign(returnUrl);});
btn('閉じる',()=>{if(busy)return;active=false;try{sessionStorage.removeItem(flag)}catch{}observer.disconnect();removeDrag();p.remove();});
document.body.append(p);const observer=new MutationObserver(()=>{if(active&&document.body&&!p.isConnected)document.body.append(p);});observer.observe(document.documentElement,{childList:true,subtree:true});
// Check the public script version only; never execute downloaded text.
function newerVersion(remote,local){
 if(!/^\d{1,5}(?:\.\d{1,5}){2}$/.test(remote)||!/^\d{1,5}(?:\.\d{1,5}){2}$/.test(local))return false;
 const a=remote.split('.').map(Number),b=local.split('.').map(Number);
 for(let i=0;i<3;i++){if(a[i]!==b[i])return a[i]>b[i];}return false;
}
async function checkVersion(){
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),8000);
 try{
  const response=await fetch('https://ff14val-cafelatte.github.io/lodestone-drive-support/lodestone-drive-auto.user.js',{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal});
  if(!response.ok)return;
  const source=await response.text();
  const header=source.match(/^\s*\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==/);
  if(!header)return;
  const v=header[0].match(/^\s*\/\/\s*@version[ \t]+([\d.]+)[ \t]*\r?$/m)?.[1];
  if(!v||!newerVersion(v,'0.1.6')||!active||!p.isConnected)return;
  const notice=document.createElement('div');notice.style.cssText='background:#fce4ed;color:#77334e;padding:7px;border:1px solid #e6c2d0;border-radius:6px;font:12px system-ui;margin:4px 0;overflow-wrap:anywhere';
  notice.setAttribute('role','status');notice.textContent='新しいバージョンがあります！ Ver.'+v;
  const help=document.createElement('button');help.type='button';help.textContent='更新方法を見る';help.style.cssText='display:block;margin-top:5px;padding:4px 8px;border:1px solid #a64970;border-radius:5px;background:white;color:#77334e;font:12px system-ui';
  help.addEventListener('click',()=>alert(iosSafari?'Safariのページメニュー → Userscripts → 雲マーク → Check Updates → Drive版のUpdate → チェックマークで閉じる。次の画像転送から最新版をご利用ください。':'Tampermonkey → ユーティリティ → ユーザースクリプトの更新を確認。更新後、次の画像転送から最新版をご利用ください。'));
  notice.append(help);p.insertBefore(notice,m);
 }catch(e){/* An unavailable update check must never block image registration. */}finally{clearTimeout(timer);}
}
void checkVersion();
// As in the Photo edition, wait for the page's own initialization before opening the form.
async function openOnLoad(){
 if(document.readyState!=='complete')await new Promise(resolve=>{
  let timer;const done=()=>{clearTimeout(timer);window.removeEventListener('load',done);resolve();};
  window.addEventListener('load',done,{once:true});timer=setTimeout(done,15000);
  if(document.readyState==='complete')done();
 });
 if(iosSafari&&document.visibilityState==='hidden')await new Promise(resolve=>{
  let timer;const done=()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',changed);resolve();};
  const changed=()=>{if(document.visibilityState!=='hidden')done();};
  document.addEventListener('visibilitychange',changed);timer=setTimeout(done,15000);changed();
 });
 await sleep(1800);
 return active?openExternal(true):false;
}
if(urls.length){busy=true;start.disabled=true;m.textContent=urls.length+'枚受信。外部参照を準備中…';openOnLoad().then(ok=>{if(active)m.textContent=ok?urls.length+'枚受信。一括参照開始を押してください。':'一括参照開始を押してください。外部参照の展開も再試行します。';}).catch(()=>{if(active)m.textContent='一括参照開始を押してください。外部参照の展開も再試行します。';}).finally(()=>{busy=false;start.disabled=false;});}
})();

}
if(document.body)launch();else document.addEventListener('DOMContentLoaded',launch,{once:true});
window.addEventListener('hashchange',launch);
})();
