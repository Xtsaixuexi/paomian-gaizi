'use strict';
const $=id=>document.getElementById(id);
const all=selector=>Array.from(document.querySelectorAll(selector));
const app=$('app'), canvas=$('lid'), layer=$('lidBtn'), ctx=canvas.getContext('2d');
const source={};
const font='"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif';
const sourcesForBooks={
  "math": {
    "title": "高等数学（第七版）（上册）",
    "page": "https://abook.hep.com.cn/39663/",
    "publisher": "高等教育出版社"
  },
  "mayuan": {
    "title": "马克思主义基本原理（2023年版）",
    "page": "https://my.jit.edu.cn/info/1052/3572.htm",
    "publisher": "高等教育出版社"
  },
  "job": {
    "title": "大学生职业生涯规划与就业指导",
    "page": "https://www.tup.tsinghua.edu.cn/bookscenter/book_10841301.html",
    "publisher": "清华大学出版社"
  },
  "english": {
    "title": "新视野大学英语（第三版）读写教程1（思政智慧版）",
    "page": "https://heep.fltrp.com/book/detail?id=2454",
    "publisher": "外语教学与研究出版社"
  },
  "water": {
    "title": "水力学（第5版）上册",
    "page": "https://xuanshu.hep.com.cn/front/h5Mobile/bookDetails?bookId=59ceff90ba9eb884cf81ff30",
    "publisher": "高等教育出版社"
  },
  "linear": {
    "title": "工程数学 线性代数（第七版）",
    "page": "https://xuanshu.hep.com.cn/front/h5Mobile/bookDetails?bookId=630508ea938b7cc2960ef14b",
    "publisher": "高等教育出版社"
  }
};
const startCourse=n=>({taste:courses[n].name,caption:courses[n].line.join(''),src:courses[n].id,zoom:1,x:0,y:0,fill:false,n});
const cache=new Map();
let state=startCourse(0),before=null,custom=null,oldPhoto=null,drag=null,moved=false,loading=false,toastId;
let active=false,immersive=false,db,loaded=false,bookMode=true,legacy,loop=null;
let preview=null,overlay=null,animation=null;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const entry=n=>cache.get(n)||{data:startCourse(n),photo:null};
const isBook=x=>courses.some(t=>t.id===x);
const linkFor=n=>'https://xtsaixuexi.github.io/paomian-gaizi/?course='+courses[n].id;
function prepareGrid(){
 courses.forEach((item,n)=>{
   const b=document.createElement('button'),pic=document.createElement('img'),name=document.createElement('span');
   pic.src=source[item.id].src;pic.alt='';name.textContent=item.name;b.append(pic,name);
   b.onclick=()=>{$('bookList').close();if(state.n!==n)go(n,n>state.n?1:-1)};
   $('grid').appendChild(b);
   const a=document.createElement('a'),info=sourcesForBooks[item.id];
   a.href=info.page;a.target='_blank';a.rel='noopener noreferrer';a.textContent=info.title+' · '+info.publisher;$('credits').appendChild(a)
 });
}
function setChrome(){
 const item=courses[state.n];
 app.style.setProperty('--base',item.base);
 app.style.setProperty('--accent',bookMode?item.hue:'#591000');
 app.classList.toggle('bookMode',bookMode);
 $('modeBtn').querySelector('span').textContent=bookMode?'看圆盖':'看课本';
 $('modeBtn').querySelector('use').setAttribute('href',bookMode?'#roundLid':'#books');
 $('gesture').textContent=bookMode?'左滑换课 · 轻点看原书封':'左滑换课 · 轻点看圆盖';
 $('progress').replaceChildren(...courses.map((_,i)=>{const tick=document.createElement('i');if(i===state.n)tick.className='now';return tick}));
 document.querySelector('meta[name="theme-color"]').content=bookMode?item.base:'#ffb421';
 document.title='今天的泡面是'+item.name+' · 泡面盖子';
 layer.setAttribute('aria-label',immersive?'返回编辑界面':bookMode?'轻点看原书封':'全屏看圆盖');
 layer.title=immersive?'轻点返回，左右滑动换课':bookMode?'轻点看原书封，左右滑动换课':'轻点看圆盖，左右滑动换课';
}
function renderCampus(c,w,h,data,photo,page){
 const course=courses[data.n],pic=data.src==='custom'?photo:source[data.src];
 const art=pic||source[course.id];
 const lines=data.caption===course.line.join('')?course.line:splitLine(data.caption.trim(),10);
 if(immersive&&page){
   c.fillStyle='#0b0d0e';c.fillRect(0,0,w,h);
   const factor=Math.min(w/art.width,h/art.height);
   const bw=art.width*factor,bh=art.height*factor;c.drawImage(art,(w-bw)/2,(h-bh)/2,bw,bh);
   return;
 }
 const custom=isBook(data.src)?null:data;
 paintCampus(c,w,h,course,art,{custom,lines,title:data.taste.trim()||course.name,isPage:page});
}
function draw(){
 if(!loaded)return;
 const dpr=Math.min(2,window.devicePixelRatio||1,2048/Math.max(1,layer.clientHeight,layer.clientWidth));
 const w=bookMode?Math.max(1,Math.round(layer.clientWidth*dpr)):1600;
 const h=bookMode?Math.max(1,Math.round(layer.clientHeight*dpr)):1600;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 ctx.clearRect(0,0,w,h);
 if(bookMode)renderCampus(ctx,w,h,state,custom,true);else drawLid(ctx,1600);
 canvas.setAttribute('aria-label','今天的泡面是'+state.taste+' '+state.caption);
}
function poster(){
 const out=document.createElement('canvas');out.width=1080;out.height=1440;
 renderCampus(out.getContext('2d'),1080,1440,state,custom,false);return out;
}
function sticker(){
 const out=document.createElement('canvas');out.width=out.height=1600;drawLid(out.getContext('2d'),1600);return out;
}
function duplicate(){
 const copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;
 copy.setAttribute('aria-hidden','true');copy.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 layer.appendChild(copy);return copy;
}
function stopMotion(){
 if(animation)animation.cancel();
 animation=null;preview?.remove();preview=null;overlay?.remove();overlay=null;canvas.style.transform='';
}
function slidePreview(dx){
 if(!bookMode||reduced())return;
 const dir=dx<0?1:-1;
 if(preview&&preview.direction!==dir){preview.remove();preview=null}
 if(!preview){
   preview=duplicate();preview.direction=dir;
   const {data,photo}=entry((state.n+dir+courses.length)%courses.length);
   renderCampus(preview.getContext('2d'),canvas.width,canvas.height,data,photo,true);
 }
 canvas.style.transform='translate3d('+dx+'px,0,0)';
 preview.style.transform='translate3d('+(dir*layer.clientWidth+dx)+'px,0,0)';
}
function animateTo(el,from,to,ms){
 return el.animate([{transform:'translate3d('+from+'px,0,0)'},{transform:'translate3d('+to+'px,0,0)'}],
   {duration:ms,easing:'cubic-bezier(.18,.74,.24,1)',fill:'both'})
}
function go(n,dir,dx=0){
 if(!loaded||active)return;
 stopMotion();
 const move=!reduced()&&layer.animate;
 if(move){overlay=duplicate();overlay.getContext('2d').drawImage(canvas,0,0)}
 const {data,photo}=entry(n);state={...data};custom=photo;
 setChrome();draw();
 if(location.protocol!=='file:'){
   const u=new URL(location.href);u.searchParams.set('course',courses[n].id);
   try{history.replaceState(null,'',u)}catch{}
 }
 if(move){
   const span=layer.clientWidth*dir,dur=300;
   animateTo(overlay,dx,-span,dur);animation=animateTo(canvas,dx+span,0,dur);
   animation.onfinish=()=>stopMotion();
 }
}
function switchItem(delta,dx=0){go((state.n+delta+courses.length)%courses.length,Math.sign(delta),dx)}
function pop(){if(bookMode||reduced()||!layer.animate)return;layer.animate([{transform:'rotate(-7deg) scale(.95)'},{transform:'rotate(-3deg) scale(1)'}],{duration:220,easing:'ease-out'})}
function setLoop(on){
 clearInterval(loop);loop=null;
 if(on)loop=setInterval(()=>{if(!document.hidden&&!active&&!drag&&!document.querySelector('dialog[open]'))switchItem(1)},3000);
 $('auto').setAttribute('aria-pressed',String(on));$('auto').setAttribute('aria-label',on?'暂停连播':'自动连播');
 $('auto').querySelector('use').setAttribute('href',on?'#pause':'#play');
 $('auto').querySelector('span').textContent=on?'暂停':'连播';
}
$('auto').onclick=()=>setLoop(!loop);
$('modeBtn').onclick=()=>{if(!loaded)return;stopMotion();bookMode=!bookMode;setChrome();draw()};
$('picker').onclick=()=>{
 if(!loaded)return;setLoop(false);
 Array.from($('grid').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===state.n)));
 $('bookList').showModal();
};
$('shuffle').onclick=()=>{$('bookList').close();switchItem(1+Math.floor(Math.random()*(courses.length-1)))};
$('suggest').onclick=()=>{const course=courses[state.n];state.caption=state.caption===course.alt?course.line.join(''):course.alt;sync();draw()};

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
 if(isBook(state.src)){
   const course=courses[state.n];
   c.save();circle(c,500,500,465);c.clip();
   const light=c.createRadialGradient(465,431,10,490,478,560);
   light.addColorStop(0,course.light);light.addColorStop(1,course.base);
   c.fillStyle=light;c.fillRect(0,0,1000,1000);
   textbook(c,source[state.src],course,492,406,389,515,null);
   c.restore();circle(c,500,500,467);c.strokeStyle='#ffd05a';c.lineWidth=7;c.stroke();
 }else if(box){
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

function layout(){
 const v=window.visualViewport;
 if(active&&v&&v.scale===1){
   app.style.top=v.offsetTop+'px';app.style.height=v.height+'px';
   $('editor').style.maxHeight=v.height-15+'px'
 }else{app.style.top='';app.style.height='';$('editor').style.maxHeight=''}
 app.style.setProperty('--panel',$('editor').offsetHeight+'px');
}
function sync(){
 const book=courses[state.n];$('original').dataset.img=book.id;$('original').querySelector('img').src=source[book.id].src;
 $('taste').value=state.taste;$('caption').value=state.caption;$('count').textContent=chars(state.caption).length+'/24';
 $('crop').hidden=isBook(state.src)||(!bookMode&&state.src==='lid');$('fill').parentElement.hidden=bookMode;$('zoom').value=state.zoom;$('fill').checked=state.fill;
 $('photoHint').textContent=$('crop').hidden?'图片只在本机处理':'拖动图片调整构图';
 all('.sample,#upload').forEach(el=>el.setAttribute('aria-pressed',String((el.dataset.img||'custom')===state.src)));
 layout()
}
function editor(focus){
 if(!loaded)return;
 stopMotion();setLoop(false);
 before={...state};oldPhoto=custom;active=true;
 app.classList.add('editing');$('editor').hidden=false;sync();draw();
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
$('photoBtn').onclick=()=>editor(false);

$('cancel').onclick=()=>closeEdit(false);$('apply').onclick=()=>closeEdit(true);
all('.sample').forEach(b=>b.onclick=()=>{if(!loading)choose(b.dataset.img)});
$('center').onclick=resetCrop;
$('fill').onchange=e=>{state.fill=e.target.checked;resetCrop()};
$('zoom').oninput=e=>{
 state.zoom=+e.target.value;const p=!bookMode&&photoBox();if(p){state.x=p.x;state.y=p.y}draw()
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
 stopMotion();moved=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:state.x,top:state.y};
 layer.setPointerCapture(e.pointerId);
});
layer.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(Math.hypot(dx,dy)>8)moved=true;
 if(!active&&moved&&Math.abs(dx)>Math.abs(dy)){slidePreview(dx);return}
 if(active&&moved&&!$('crop').hidden){
   const unit=1000/Math.max(1,layer.offsetWidth*(bookMode?.61:1));
   state.x=drag.left+dx*unit;state.y=drag.top+dy*unit;
   if(!bookMode){const b=photoBox();state.x=b.x;state.y=b.y}else{state.x=clamp(state.x,-3000,3000);state.y=clamp(state.y,-3000,3000)}draw()
 }
});
layer.addEventListener('pointercancel',()=>{stopMotion();drag=null;moved=false});
layer.addEventListener('pointerup',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const x=e.clientX-drag.x,y=e.clientY-drag.y;
 if(!active&&Math.abs(x)>38&&Math.abs(x)>Math.abs(y)){setLoop(false);switchItem(x<0?1:-1,x);moved=true}else stopMotion()
 drag=null;
});
function present(val){
 stopMotion();immersive=val;app.classList.toggle('immersive',val);
 if(!val&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 if(!val&&document.webkitFullscreenElement)document.webkitExitFullscreen();
 setChrome();draw();
}
layer.onclick=e=>{if(!active&&(!moved||!e.detail))present(!immersive);moved=false};
$('fullBtn').onclick=()=>{
 present(true);const d=document.documentElement;const fn=d.requestFullscreen||d.webkitRequestFullscreen;
 if(fn)try{const p=fn.call(d);if(p&&p.catch)p.catch(()=>{})}catch{}
};
for(const k of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(k,()=>{if(!document.fullscreenElement&&!document.webkitFullscreenElement)present(false)});
$('helpBtn').onclick=()=>{setLoop(false);$('info').showModal()};
$('restore').onclick=()=>{
 if(!confirm('还原这门课的原书封和吐槽？本课的自定义内容将被移除。'))return;
 state=startCourse(state.n);custom=null;save();draw();$('info').close()
};
$('legacy').onclick=async()=>{
 if(!legacy)return;
 const prior=legacy;let photo=null;
 try{if(prior.photo)photo=await img(prior.photo)}catch{say('无法打开旧版照片');return}
 $('info').close();oldPhoto=custom;before={...state};active=true;
 state={...prior.state,n:state.n};custom=photo;bookMode=false;setChrome();
 app.classList.add('editing');$('editor').hidden=false;sync();draw()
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
if(window.ResizeObserver){
 new ResizeObserver(layout).observe($('editor'));
 new ResizeObserver(()=>{stopMotion();draw()}).observe(layer)
}else window.addEventListener('resize',draw);

let exportId=0,currentFile=null,lastUrl;
function makeExport(mode){
 const n=++exportId;
 all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 $('output').classList.toggle('round',mode==='sticker');
 $('send').hidden=$('download').hidden=true;
 const out=mode==='poster'?poster():sticker();
 out.toBlob(blob=>{
  if(n!==exportId||!blob)return;
  if(lastUrl)URL.revokeObjectURL(lastUrl);
   const url=URL.createObjectURL(blob),name='泡面盖子-'+courses[state.n].name+(mode==='poster'?'封面':'圆盖')+'.png';
  lastUrl=url;$('output').src=url;
  $('download').download=name;$('download').href=url;$('download').hidden=false;
  currentFile=new File([blob],name,{type:'image/png'});
  $('send').hidden=!(navigator.share&&navigator.canShare&&navigator.canShare({files:[currentFile]}));
  $('saveTip').textContent=out.width+' × '+out.height+'   ·   长按图片可存到相册';
 },'image/png');
}
$('exportBtn').onclick=()=>{if(loaded){setLoop(false);$('shareBox').showModal();makeExport('poster')}};
all('[data-mode]').forEach(b=>b.onclick=()=>makeExport(b.dataset.mode));
$('send').onclick=async()=>{
 try{await navigator.share({files:[currentFile],title:'泡面盖子'})}catch(e){if(e.name!=='AbortError')$('saveTip').textContent='请长按图片保存到相册'}
};
$('copyLink').onclick=async()=>{
 const address=linkFor(state.n);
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
  req.onsuccess=()=>{
   db=req.result;const store=db.transaction('covers').objectStore('covers');
   const read=key=>new Promise((resolve,reject)=>{const r=store.get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
   Promise.all(['mine',...courses.map(t=>'book-'+t.id)].map(read)).then(ok,no)
  }
 })
}
function save(){
 cache.set(state.n,{data:{...state},photo:custom});
 const warn=()=>say('浏览器未能保存，离开前请导出图片');
 if(!db){warn();return}
 try{
  const tx=db.transaction('covers','readwrite');
  tx.onabort=warn;tx.objectStore('covers').put({state,photo:state.src==='custom'&&custom?custom.src:null},'book-'+courses[state.n].id)
 }catch{warn()}
}
async function init(){
 try{
  const [prior]=await Promise.all([connect().catch(()=>null),...[...courses.map(t=>t.id),'lid','class','gym'].map(async k=>source[k]=await img('assets/'+k+'.webp'))]);
  if(prior){
   legacy=prior[0];$('legacy').hidden=!legacy;
   await Promise.all(prior.slice(1).map(async (p,n)=>{
    if(!p||!p.state)return;
    try{
     const sourcePhoto=p.state.src==='custom'?await img(p.photo):null;
     cache.set(n,{data:{...startCourse(n),...p.state,n},photo:sourcePhoto});
    }catch{}
   }))
  }
  const key=new URLSearchParams(location.search).get('course');
  const n=Math.max(0,courses.findIndex(co=>co.id===key)),initial=entry(n);
  state={...initial.data};custom=initial.photo;prepareGrid();setChrome();loaded=true;draw();clockDisplay();layout();
 }catch{say('素材未加载，请联网刷新再试',30000)}
}
init();
if('serviceWorker' in navigator&&location.protocol!=='file:'&&!location.search.includes('qa'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
