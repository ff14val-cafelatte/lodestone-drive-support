// ==UserScript==
// @name         ロドスト画像サポート Drive版
// @namespace    https://ff14val-cafelatte.github.io/lodestone-drive-support/
// @version      0.1.0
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
try{if(location.hash.startsWith(prefix)){if(location.hash.length>18000)throw Error();urls=JSON.parse(decodeURIComponent(location.hash.slice(prefix.length)));if(!Array.isArray(urls)||urls.length<1||urls.length>10||!urls.every(u=>typeof u==='string'&&/^https:\/\/lh3\.googleusercontent\.com\/d\/[A-Za-z0-9_-]{10,150}=s0#\.jpg$/.test(u)))throw Error();urls=[...new Set(urls)];try{sessionStorage.setItem(flag,'1')}catch{}returning=true;history.replaceState(history.state,'',location.pathname+location.search);}else{try{returning=sessionStorage.getItem(flag)==='1'}catch{}}}catch{alert('転送データが不正です。ツールから画像を選び直してください。');return;}
if(!returning){alert('Googleドライブ版で画像を選択してから起動してください。');return;}
const p=document.createElement('div');p.id=panelId;p.style.cssText='position:fixed;right:8px;bottom:8px;z-index:2147483647;background:#fff5f8;color:#492d3a;border:2px solid #a64970;border-radius:10px;padding:10px;box-shadow:0 2px 12px #0004;width:270px;max-width:calc(100vw - 16px);box-sizing:border-box;font:14px system-ui;max-height:45vh;overflow:auto';
const title=document.createElement('strong');title.textContent='Googleドライブ画像登録 自動起動版 0.1.0';const m=document.createElement('div');m.style.cssText='margin:8px 0;overflow-wrap:anywhere';m.textContent=urls.length?urls.length+'枚を受信しました。':'アップロード完了後、ツールへ戻れます。';p.append(title,m);
let busy=false,active=true;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const btn=(text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.style.cssText='display:block;width:100%;box-sizing:border-box;margin:5px 0;padding:8px;font:14px system-ui;color:#222;background:#fff5f8;border:1px solid #a64970;border-radius:6px';b.addEventListener('click',fn);p.append(b);return b};
const shown=n=>!!(n&&n.isConnected&&n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden'&&getComputedStyle(n).display!=='none');
const f=()=>document.getElementById('external_file_uri'),b=()=>document.getElementById('external_file_select'),ready=()=>shown(f())&&shown(b());
const exact=s=>{const out=new Set();for(const n of document.querySelectorAll('button,a,input,[role=button],span,div,label')){if(p.contains(n)||!shown(n)||(n.value||n.textContent||'').trim()!==s)continue;const c=n.closest('button,a,input,[role=button]')||n;if(!shown(c)||c.disabled||c.getAttribute('aria-disabled')==='true'||getComputedStyle(c).pointerEvents==='none')continue;out.add(c);}return [...out].filter(n=>![...out].some(x=>x!==n&&n.contains(x)));};
async function openExternal(){let stage=0;for(let i=0;i<50&&active;i++){if(ready())return true;const x=exact('外部画像を参照'),u=exact('アップロード');if(stage<2&&x.length===1){x[0].click();stage=2;}else if(stage===0&&x.length===0&&u.length===1){u[0].click();stage=1;}await sleep(200);}return ready();}
let attempted=false;
const start=btn('一括参照開始',async()=>{if(busy||attempted||!urls.length)return;busy=true;start.disabled=true;let n=0;try{if(!await openExternal()){m.textContent='外部画像を参照を手動で開いてから再試行してください。';return;}if(!confirm('登録候補が空であることを確認してください。'+urls.length+'枚を参照しますか？'))return;attempted=true;for(const u of urls){if(!active)break;const e=f(),c=b();if(!ready()||e.disabled||c.disabled||e.value!=='')throw Error('入力欄が空でないか操作できません。');e.value=u;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));c.click();n++;m.textContent=n+'/'+urls.length+'件 参照操作済み';await sleep(1500);if(!f()||f().value!=='')throw Error('入力欄がクリアされませんでした。');}m.textContent='参照操作完了。候補を確認してアップロードしてください。';}catch(e){m.textContent='停止：'+n+'件操作済み。'+e.message+' 候補を確認してください。';}finally{busy=false;start.disabled=attempted;}});start.hidden=!urls.length;
const back=btn('Googleドライブ版に戻る',()=>{if(busy)return;if(!confirm('アップロードが完了しましたか？ ツールへ戻ります。'))return;try{sessionStorage.removeItem(flag)}catch{}location.assign(returnUrl);});
btn('閉じる',()=>{if(busy)return;active=false;try{sessionStorage.removeItem(flag)}catch{}observer.disconnect();p.remove();});
document.body.append(p);const observer=new MutationObserver(()=>{if(active&&document.body&&!p.isConnected)document.body.append(p);});observer.observe(document.documentElement,{childList:true,subtree:true});
if(urls.length){busy=true;start.disabled=true;openExternal().then(ok=>{if(active)m.textContent=ok?urls.length+'枚受信。一括参照開始を押してください。':'外部画像を参照を手動で開いてください。';}).finally(()=>{busy=false;start.disabled=false;});}
})();

}
if(document.body)launch();else document.addEventListener('DOMContentLoaded',launch,{once:true});
window.addEventListener('hashchange',launch);
})();
