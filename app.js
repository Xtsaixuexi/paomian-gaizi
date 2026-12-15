'use strict';
const $=id=>document.getElementById(id);
const all=selector=>Array.from(document.querySelectorAll(selector));
const app=$('app'), canvas=$('lid'), layer=$('lidBtn'), ctx=canvas.getContext('2d');
const source={};
const font='"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif';
const menu=[
  ['水课味','这课水得，面都泡开了。'],
  ['顶配味','六千块的盖，五块钱的面。'],
  ['自律味','我的三分钟热度，刚好泡面。'],
  ['考研味','面都捞上岸了，我还没。'],
  ['网课味','课能开倍速，面还得等三分钟。'],
  ['健身味','跑步机没跑过，衣服倒是天天上。'],
  ['开学味','买前生产力，买后泡面盖。'],
  ['水课味','这课的水，够泡四年面。']
];
const newLid=()=>({taste:menu[0][0],caption:menu[0][1],src:'lid',zoom:1,x:0,y:0,fill:false,n:0});
let state=newLid(),before=null,custom=null,oldPhoto=null,drag=null,moved=false,loading=false,toastId;
let active=false,immersive=false,db,loaded=false;
const img=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const chars=s=>Array.from(s);
const cut=(s,l)=>chars(s).slice(0,l).join('');
function say(t,ms=2200){clearTimeout(toastId);$('toast').textContent=t;$('toast').hidden=false;toastId=setTimeout(()=>$('toast').hidden=true,ms)}
function round(c,x,y,w,h,r){
 c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
}
function circle(c,x,y,r){c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.closePath()}
function type(c,text,x,y,size,width,color,weight=900){
 c.save();c.font=weight+' '+size+'px '+font;c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
 const shrink=Math.min(1,width/Math.max(1,c.measureText(text).width));c.translate(x,y);c.scale(shrink,shrink);c.fillText(text,0,0);c.restore();
}
function splitLine(text,limit){
 const a=chars(text);if(a.length<=limit)return [text];
 let best=0,score=Infinity;
 for(let j=1;j<a.length;j++){
   const cost=Math.abs(a.length/2-j)+(/[，。？！、：,.!？]/.test(a[j-1])?-3:0)+(/[，。？！、：,.!？]/.test(a[j])?9:0);
   if(cost<score){score=cost;best=j}
 }
 return [a.slice(0,best).join('').trim(),a.slice(best).join('').trim()];
}
function stamp(c,taste){
 if(!taste)return;
 c.save();c.translate(714,164);c.rotate(.18);c.scale(.83,.83);
 c.beginPath();
 for(let j=0;j<44;j++){
   const angle=j*Math.PI/22,r=(j%2?1:.90);
   c.lineTo(Math.cos(angle)*129*r,Math.sin(angle)*82*r);
 }
 c.closePath();c.lineJoin='round';c.lineWidth=16;c.strokeStyle='#830a08';c.stroke();c.lineWidth=10;c.strokeStyle='#fffae3';c.stroke();c.fillStyle='#ffdf3f';c.fill();
 type(c,taste,0,2,54,191,'#9a130b');c.restore();
}
function ribbon(c,text){
 if(!text)return;
 c.save();c.translate(500,749);c.rotate(-.035);
 const lines=splitLine(text,15);
 const width=Math.max(...lines.map(x=>chars(x).length));
 const w=clamp(92+width*56,367,770),h=lines.length>1?154:109;
 c.shadowColor='#41080088';c.shadowOffsetY=9;c.shadowBlur=5;
 c.beginPath();c.moveTo(-w/2+8,-h/2);c.lineTo(w/2,-h/2);c.lineTo(w/2-12,0);c.lineTo(w/2-4,h/2);c.lineTo(-w/2,h/2);c.lineTo(-w/2+15,3);c.closePath();
 c.fillStyle='#ffefb0';c.fill();c.shadowColor='transparent';c.lineJoin='round';c.lineWidth=7;c.strokeStyle='#8c160d';c.stroke();
 c.fillStyle='#e84623';c.fillRect(-w/2+28,-h/2+10,w-56,3);c.fillRect(-w/2+28,h/2-13,w-56,3);
 lines.forEach((l,i)=>type(c,l,0,(i-(lines.length-1)/2)*57+3,lines.length>1?49:55,w-62,'#751008'));
 c.restore();
}
function photoBox(){
 const pic=state.src==='custom'?custom:source[state.src];
 if(!pic||state.src==='lid')return null;
 const W=944,H=state.fill?944:496,Y=state.fill?500:727;
 const s=Math.max(W/pic.width,H/pic.height)*state.zoom,w=pic.width*s,h=pic.height*s;
 const x=clamp(state.x,-(w-W)/2,(w-W)/2),y=clamp(state.y,-(h-H)/2,(h-H)/2);
 return {pic,x,y,w,h,Y};
}
function drawLid(c,s,showText=true){
 c.save();c.scale(s/1000,s/1000);
 circle(c,500,500,496);c.clip();c.drawImage(source.lid,-4,-5,1008,1008);
 const box=photoBox();
 if(box){
   c.save();
   circle(c,500,500,467);c.clip();
   if(!state.fill){
     c.beginPath();c.moveTo(0,477);c.quadraticCurveTo(500,502,1000,477);c.lineTo(1000,1000);c.lineTo(0,1000);c.closePath();
     c.strokeStyle='#ffd150';c.lineWidth=12;c.stroke();c.clip()
   }
   const {pic,x,y,w,h,Y}=box;
   c.drawImage(pic,500-w/2+x,Y-h/2+y,w,h);
   const gloss=c.createLinearGradient(110,880,800,150);
   [[0,'#30040038'],[.28,'#ffffff00'],[.44,'#fff9ce20'],[.54,'#ffffff00'],[1,'#ffdda530']].forEach(([a,b])=>gloss.addColorStop(a,b));
   c.fillStyle=gloss;c.fillRect(0,0,1000,1000);
   c.restore();circle(c,500,500,469);c.strokeStyle='#f4b83d';c.lineWidth=5;c.stroke();
 }
 stamp(c,state.taste.trim());if(showText)ribbon(c,state.caption.trim());c.restore();
}
function draw(){
 if(!loaded)return;
 ctx.clearRect(0,0,1600,1600);drawLid(ctx,1600);
 canvas.setAttribute('aria-label','泡面盖子 '+state.taste+' '+state.caption);
}
function poster(){
 const out=document.createElement('canvas');out.width=1080;out.height=1440;
 const c=out.getContext('2d');c.drawImage(source.desk,0,0,1080,1440);
 const title=state.caption.trim()||'你的泡面盖子，是什么味？';
 const lines=splitLine(title,7);
 c.save();c.translate(540,205);c.rotate(-.045);
 lines.forEach((v,i)=>{
   const size=lines.length===1?146:127;
   const y=(i-(lines.length-1)/2)*146;
   type(c,v,3,y+6,size,945,'#fff2c1');
   type(c,v,0,y,size,945,i===1?'#a91308':'#35180a');
 });
 c.restore();
 c.save();c.translate(540,815);c.rotate(-.065);
 c.shadowColor='#6c210486';c.shadowBlur=35;c.shadowOffsetY=32;circle(c,0,0,437);c.fillStyle='#ae2c13';c.fill();
 c.shadowColor='transparent';c.translate(-450,-450);drawLid(c,900,false);c.restore();
 c.save();c.translate(540,1335);c.rotate(-.03);round(c,-278,-43,556,86,45);c.fillStyle='#381a10';c.fill();
 type(c,'你的泡面盖子是什么？',0,0,45,475,'#fff2c4',800);c.restore();
 return out;
}
function switchItem(delta){
 state.n=(state.n+delta+menu.length)%menu.length;
 [state.taste,state.caption]=menu[state.n];
 draw();if(active){sync()}else{save();pop()}
}
function pop(){if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&layer.animate)layer.animate([{transform:'rotate(-8deg) scale(.93)'},{transform:'rotate(-1deg) scale(1.012)'},{transform:'rotate(-3deg)'}],{duration:320,easing:'ease-out'})}
function layout(){
 const v=window.visualViewport;
 if(active&&v&&v.scale===1){
   app.style.top=v.offsetTop+'px';app.style.height=v.height+'px';
   $('editor').style.maxHeight=v.height-15+'px'
 }else{app.style.top='';app.style.height='';$('editor').style.maxHeight=''}
 app.style.setProperty('--panel',$('editor').offsetHeight+'px');
}
function sync(){
 $('taste').value=state.taste;$('caption').value=state.caption;$('count').textContent=chars(state.caption).length+'/24';
 $('crop').hidden=state.src==='lid';$('zoom').value=state.zoom;$('fill').checked=state.fill;
 $('photoHint').textContent=state.src==='lid'?'图片只在本机处理':'拖动盖子里的照片调整构图';
 all('.sample,#upload').forEach(el=>el.setAttribute('aria-pressed',String((el.dataset.img||'custom')===state.src)));
 layout()
}
function editor(focus){
 if(!loaded)return;
 before={...state};oldPhoto=custom;active=true;
 app.classList.add('editing');$('editor').hidden=false;sync();
 if(focus){$('caption').focus();$('caption').select()}
}
function closeEdit(ok){
 if(loading){say('照片还在处理中');return}
 if(!ok){state=before;custom=oldPhoto}
 if(state.src!=='custom')custom=null;
 oldPhoto=null;before=null;document.activeElement.blur();active=false;app.classList.remove('editing');$('editor').hidden=true;layout();draw();
 if(ok){save();pop()}
}
function resetCrop(){state.zoom=1;state.x=state.y=0;sync();draw()}
function choose(key){state.src=key;state.fill=false;resetCrop()}
$('photoBtn').onclick=()=>editor(false);$('writeBtn').onclick=()=>editor(true);
$('shuffle').onclick=()=>switchItem(1);$('suggest').onclick=()=>switchItem(1);
$('cancel').onclick=()=>closeEdit(false);$('apply').onclick=()=>closeEdit(true);
all('.sample').forEach(b=>b.onclick=()=>{if(!loading)choose(b.dataset.img)});
$('center').onclick=resetCrop;
$('fill').onchange=e=>{state.fill=e.target.checked;resetCrop()};
$('zoom').oninput=e=>{
 state.zoom=+e.target.value;const p=photoBox();if(p){state.x=p.x;state.y=p.y}draw()
};
for(const id of ['taste','caption']){
 const fn=e=>{
   if(e.isComposing)return;
   const v=cut(e.target.value,id==='taste'?6:24);
   if(e.target.value!==v)e.target.value=v;
   state[id]=v;$('count').textContent=chars(state.caption).length+'/24';draw()
 };
 $(id).oninput=fn;$(id).oncompositionend=fn;$(id).onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)closeEdit(true)}
}
$('upload').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f||loading)return;
 const known=/\.(png|webp|jpe?g|avif|heic|heif|gif|bmp)$/i.test(f.name);
 if((!/^image\//.test(f.type)&&!known)||/svg/i.test(f.type)||/\.svgz?$/i.test(f.name)){say('请选择相册中的照片或截图');return}
 const url=URL.createObjectURL(f);loading=true;
 try{
  const pic=await img(url),s=Math.min(1,2048/Math.max(pic.width,pic.height));
  const buffer=document.createElement('canvas');buffer.width=Math.max(1,Math.round(pic.width*s));buffer.height=Math.max(1,Math.round(pic.height*s));
  const c=buffer.getContext('2d');c.fillStyle='#fff5dc';c.fillRect(0,0,buffer.width,buffer.height);c.drawImage(pic,0,0,buffer.width,buffer.height);
  custom=await img(buffer.toDataURL('image/jpeg',.91));buffer.width=buffer.height=1;
  choose('custom');
 }catch{say('这张图打不开，试试 JPG 或 PNG')}finally{loading=false;URL.revokeObjectURL(url)}
};
layer.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;
 moved=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:state.x,top:state.y};
 layer.setPointerCapture(e.pointerId);
});
layer.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(Math.hypot(dx,dy)>8)moved=true;
 if(active&&moved&&state.src!=='lid'){
   const unit=1000/Math.max(1,layer.offsetWidth);
   state.x=drag.left+dx*unit;state.y=drag.top+dy*unit;
   const b=photoBox();state.x=b.x;state.y=b.y;draw()
 }
});
layer.addEventListener('pointercancel',()=>{drag=null;moved=false});
layer.addEventListener('pointerup',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const x=e.clientX-drag.x,y=e.clientY-drag.y;
 if(!active&&Math.abs(x)>38&&Math.abs(x)>Math.abs(y)){switchItem(x<0?1:-1);moved=true}
 drag=null;
});
function present(val){
 immersive=val;app.classList.toggle('immersive',val);
 if(!val&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 if(!val&&document.webkitFullscreenElement)document.webkitExitFullscreen();
 layer.setAttribute('aria-label',val?'恢复编辑工具':'切换展示模式');
}
layer.onclick=e=>{if(!active&&(!moved||!e.detail))present(!immersive);moved=false};
$('fullBtn').onclick=()=>{
 present(true);const d=document.documentElement;const fn=d.requestFullscreen||d.webkitRequestFullscreen;
 if(fn)try{const p=fn.call(d);if(p&&p.catch)p.catch(()=>{})}catch{}
};
for(const k of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(k,()=>{if(!document.fullscreenElement&&!document.webkitFullscreenElement)present(false)});
$('helpBtn').onclick=()=>$('info').showModal();
$('restore').onclick=()=>{
 if(!confirm('恢复初始盖子？当前照片和吐槽会从本机作品中移除。'))return;
 state=newLid();custom=null;save();draw();$('info').close()
};
all('dialog').forEach(d=>{
 d.querySelector('.x').onclick=()=>d.close();
 d.onclick=e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}
});
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]'))return;
 if(e.key==='Escape'){if(active)closeEdit(false);else present(false)}
 if(!active&&['ArrowLeft','ArrowRight'].includes(e.key))switchItem(e.key==='ArrowLeft'?-1:1);
});
if(window.visualViewport){visualViewport.addEventListener('resize',layout);visualViewport.addEventListener('scroll',layout)}
window.addEventListener('resize',layout);
if(window.ResizeObserver)new ResizeObserver(layout).observe($('editor'));

let exportId=0,currentFile=null,lastUrl;
function makeExport(mode){
 const n=++exportId;
 all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 $('output').classList.toggle('round',mode==='sticker');
 $('send').hidden=$('download').hidden=true;
 const out=mode==='poster'?poster():canvas;
 out.toBlob(blob=>{
  if(n!==exportId||!blob)return;
  if(lastUrl)URL.revokeObjectURL(lastUrl);
  const url=URL.createObjectURL(blob),name='泡面盖子-'+(mode==='poster'?'封面':'圆盖')+'.png';
  lastUrl=url;$('output').src=url;
  $('download').download=name;$('download').href=url;$('download').hidden=false;
  currentFile=new File([blob],name,{type:'image/png'});
  $('send').hidden=!(navigator.share&&navigator.canShare&&navigator.canShare({files:[currentFile]}));
  $('saveTip').textContent=out.width+' × '+out.height+'   ·   长按图片可存到相册';
 },'image/png');
}
$('exportBtn').onclick=()=>{if(loaded){$('shareBox').showModal();makeExport('poster')}};
all('[data-mode]').forEach(b=>b.onclick=()=>makeExport(b.dataset.mode));
$('send').onclick=async()=>{
 try{await navigator.share({files:[currentFile],title:'泡面盖子'})}catch(e){if(e.name!=='AbortError')$('saveTip').textContent='请长按图片保存到相册'}
};
$('copyLink').onclick=async()=>{
 const address='https://xtsaixuexi.github.io/paomian-gaizi/';
 try{await navigator.clipboard.writeText(address);$('saveTip').textContent='已复制同款链接，不含你的私人照片'}catch{prompt('复制同款链接',address)}
};
let startAt=0,left=180000,tickId,context,wakeLock;
function clockDisplay(){
 const seconds=Math.ceil(left/1000);
 $('digits').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
 $('clockText').textContent=startAt?'暂停':left===180000?'开泡':left?'继续':'再来';
 $('timer').setAttribute('aria-label',$('clockText').textContent+' '+$('digits').textContent);
 $('timer').querySelector('use').setAttribute('href',startAt?'#pause':'#play');
 $('reset').hidden=left===180000&&!startAt;
 document.querySelector('.clock').classList.toggle('counting',!!startAt||left===0);
}
async function awake(){
 if(!navigator.wakeLock||!startAt||document.hidden||wakeLock&&!wakeLock.released)return;
 try{wakeLock=await navigator.wakeLock.request('screen');if(!startAt)release()}catch{}
}
function release(){if(wakeLock)wakeLock.release().catch(()=>{});wakeLock=null}
function stopClock(){clearInterval(tickId);startAt=0;release();clockDisplay()}
function tick(){
 if(!startAt)return;
 const n=Math.max(0,startAt-Date.now());
 if(Math.ceil(n/1000)!==Math.ceil(left/1000)){left=n;clockDisplay()}else left=n;
 if(left>0)return;
 stopClock();say('叮！三分钟到，面好啦。',5000);
 if(context)try{
   [523,659,784,1046].forEach((freq,i)=>{
     const start=context.currentTime+i*.12,osc=context.createOscillator(),gain=context.createGain();
     osc.frequency.value=freq;gain.gain.setValueAtTime(.001,start);gain.gain.exponentialRampToValueAtTime(.18,start+.02);gain.gain.exponentialRampToValueAtTime(.001,start+.55);osc.connect(gain).connect(context.destination);osc.start(start);osc.stop(start+.6)
   })
 }catch{}
}
$('timer').onclick=()=>{
 if(startAt){tick();stopClock();return}
 try{context=context||new (window.AudioContext||window.webkitAudioContext)();context.resume().catch(()=>{})}catch{}
 if(!left)left=180000;startAt=Date.now()+left;clockDisplay();tickId=setInterval(tick,200);awake()
};
$('reset').onclick=()=>{left=180000;stopClock()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();awake()}});
function connect(){
 return new Promise((ok,no)=>{
  const req=indexedDB.open('paomian-lid',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('covers');
  req.onerror=()=>no(req.error);req.onblocked=()=>no(Error('blocked'));
  req.onsuccess=()=>{db=req.result;const r=db.transaction('covers').objectStore('covers').get('mine');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}
 })
}
function save(){
 const warn=()=>say('浏览器未能保存，离开前请导出图片');
 if(!db){warn();return}
 try{
  const tx=db.transaction('covers','readwrite');
  tx.onabort=warn;tx.objectStore('covers').put({state,photo:state.src==='custom'&&custom?custom.src:null},'mine')
 }catch{warn()}
}
async function init(){
 try{
   const [prior]=await Promise.all([connect().catch(()=>null),...['lid','desk','class','gym'].map(async k=>source[k]=await img('assets/'+k+'.webp'))]);
   if(prior&&prior.state){
     try{if(prior.state.src==='custom')custom=await img(prior.photo);state={...newLid(),...prior.state}}catch{state=newLid()}
   }
   loaded=true;draw();clockDisplay();layout();
 }catch{say('素材未加载，请联网刷新再试',30000)}
}
init();
if('serviceWorker' in navigator&&location.protocol!=='file:'&&!location.search.includes('qa'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
