/* Course art direction. The same compositor drives the carousel and the export. */
const courses = [
  {id:'math',name:'高数',line:['极限没求出来，','人先到极限了。'],alt:'面都捞起来了，平时分还没捞着。',base:'#00352b',light:'#158261',hue:'#ffe362',angle:-.052},
  {id:'mayuan',name:'马原',line:['实践证明，','这本盖得最严实。'],alt:'理论联系实际，课本联系泡面。',base:'#72140a',light:'#e44812',hue:'#ffe487',angle:.051},
  {id:'job',name:'就业规划',line:['五年规划写了三页，','晚饭还是这一桶。'],alt:'规划好了三年，没规划好三餐。',base:'#0b2168',light:'#275cef',hue:'#ffeb3b',angle:-.049},
  {id:'english',name:'大学英语',line:['今晚只背两个词，','instant noodles'],alt:'单词没泡进脑子，面倒是泡开了。',base:'#003647',light:'#067f9b',hue:'#ffdf7d',angle:.048},
  {id:'linear',name:'线代',line:['老师让我求秩，','我只求及格。'],alt:'矩阵可以逆，交卷不可以。',base:'#2d1055',light:'#8842d3',hue:'#ffdc73',angle:-.053},
  {id:'water',name:'水课',line:['都说这门课水，','第一题就让我求水深。'],alt:'水是挺多的，一滴也没听懂。',base:'#062550',light:'#0783b1',hue:'#8ffffa',angle:.042}
];
const courseFont='"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif';
function lettering(c,str,x,y,size,maxWidth,ink,slant=0,weight=900,thick=.006,align='left'){
  c.save();c.textAlign=align;c.textBaseline='middle';c.font=weight+' '+size+'px '+courseFont;
  c.translate(x,y);const r=Math.min(1,maxWidth/Math.max(1,c.measureText(str).width));c.scale(r,r);
  c.transform(1,0,slant,1,0,0);c.lineWidth=thick*size;c.lineJoin='round';c.strokeStyle=ink;c.fillStyle=ink;
  if(thick)c.strokeText(str,0,0);c.fillText(str,0,0);c.restore();
}
function coverPhoto(c,pic,x,y,w,h,s={}){
  const fact=Math.max(w/pic.width,h/pic.height)*(s.zoom||1),W=pic.width*fact,H=pic.height*fact;
  const xx=(w-W)/2,yy=(h-H)/2;
  const ox=Math.min(-xx,Math.max(xx,(s.x||0)*w/1000)),oy=Math.min(-yy,Math.max(yy,(s.y||0)*w/1000));
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.drawImage(pic,x+xx+ox,y+yy+oy,W,H);c.restore();
}
function textbook(c,pic,course,x,y,limitW,limitH,custom){
  const ratio=custom?.735:pic.width/pic.height;
  const h=Math.min(limitH,limitW/ratio),w=h*ratio;
  c.save();c.translate(x,y);c.rotate(course.angle);c.translate(-w/2,-h/2);
  const depth=h*.023;
  c.shadowColor='#0009';c.shadowOffsetY=h*.046;c.shadowOffsetX=h*.02;c.shadowBlur=h*.052;
  c.fillStyle='#1a1210';c.fillRect(depth,depth,w,h);c.shadowColor='transparent';
  c.fillStyle='#d5caba';c.beginPath();c.moveTo(w,0);c.lineTo(w+depth,depth);c.lineTo(w+depth,h+depth);c.lineTo(depth,h+depth);c.lineTo(0,h);c.fill();
  for(let i=1;i<=14;i++){
    const offset=i/14*depth;c.strokeStyle=i===14?'#26201d':'rgba(51,35,15,'+(i%3===0?.23:.055)+')';c.lineWidth=i===14?3:.72;
    c.beginPath();c.moveTo(w+offset,offset);c.lineTo(w+offset,h+offset);c.lineTo(offset,h+offset);c.stroke();
  }
  c.fillStyle='#fff';c.fillRect(0,0,w,h);
  if(custom)coverPhoto(c,pic,0,0,w,h,custom);else c.drawImage(pic,0,0,w,h);
  const spine=c.createLinearGradient(0,0,w*.09,0);
  [[0,'#0004'],[.1,'#fff2'],[.28,'#0002'],[.38,'#fff1'],[.8,'#fff0']].forEach(([a,b])=>spine.addColorStop(a,b));
  c.fillStyle=spine;c.fillRect(0,0,w*.09,h);c.restore();
}
function slash(c,x,y,w,color){
  c.save();c.translate(x,y);c.fillStyle=color;
  c.beginPath();c.moveTo(0,6);c.quadraticCurveTo(w*.29,-15,w+12,-3);
  c.quadraticCurveTo(w*.43,0,24,19);c.lineTo(42,12);c.lineTo(2,19);c.closePath();c.fill();c.restore();
}
function punch(c,lines,color,x,y,s=1,center=false){
  c.save();c.translate(x,y);c.scale(s,s);
  c.shadowColor='rgba(0,0,0,.25)';c.shadowBlur=6;c.shadowOffsetY=3;
  if(lines.length>1)lettering(c,lines[0],0,-92,68,943,'#fffdf7',-.055,800,.008,center?'center':'left');
  lettering(c,lines.at(-1),-2,0,88,954,color,-.06,900,.008,center?'center':'left');
  c.restore();
}
function swipeMark(c,key,x,y,color){
  c.save();c.translate(x,y);c.strokeStyle=color;c.lineWidth=6;c.lineJoin='round';c.lineCap='round';
  c.beginPath();c.moveTo(22,-15);c.lineTo(5,0);c.lineTo(22,15);c.moveTo(44,-15);c.lineTo(27,0);c.lineTo(44,15);c.stroke();
  lettering(c,key===courses.length-1?'下一桶，泡哪门课？':'左滑换课',66,1,36,448,'#fffbee',0,700,.005);
  c.translate(680,0);
  for(let i=0;i<courses.length;i++){c.fillStyle=i===key?color:'#ffffff68';c.fillRect(i*45,-4,35,9)}
  c.restore();
}
function paintCampus(c,w,h,course,picture,options={}){
  const {custom,lines=course.line,title=course.name,isPage=false}=options;
  const index=courses.indexOf(course),land=w/h>=1.06;
  c.save();c.fillStyle=course.base;c.fillRect(0,0,w,h);
  const gradient=c.createRadialGradient(w*(land?.7:.42),h*.4,0,w*(land?.7:.42),h*.4,Math.max(w,h)*.665);
  gradient.addColorStop(0,course.light);gradient.addColorStop(1,course.base);c.fillStyle=gradient;c.fillRect(0,0,w,h);
  const glow=c.createLinearGradient(0,0,0,h);
  glow.addColorStop(0,course.base);glow.addColorStop(.27,course.base+'00');glow.addColorStop(.69,course.base+'00');glow.addColorStop(1,course.base);
  c.fillStyle=glow;c.fillRect(0,0,w,h);
  if(land){
    const k=h/1000,ww=w/k;c.scale(k,k);
    const s=Math.min(1,ww/1750),x=ww*.064;
    textbook(c,picture,course,ww*.739,486,ww*.382,861,custom);
    c.save();c.translate(x,197);c.scale(s,s);
    lettering(c,'今天的泡面是',0,0,68,510,'#fffbeb',-.06,800);
    lettering(c,title,-12,198,Math.min(249,740/Array.from(title).length),740,course.hue,-.106);
    slash(c,0,342,Math.min(690,Array.from(title).length*230),course.hue);
    c.restore();punch(c,lines,course.hue,x,762,s*.79);
  }else{
    const scale=w/1080,H=h/scale;c.scale(scale,scale);
    const k=Math.min(1,H/(isPage?1340:1440)),n=Array.from(title).length;
    const titleW=Math.min(n*144,558),tx=-(389+titleW)/2;
    c.save();c.translate(540,118*k+Math.max(0,H-1530)*.16);c.rotate(-.035);c.scale(k,k);
    lettering(c,'今天的泡面是',tx,17,57,352,'#fffdf8',-.07,800);
    c.fillStyle=course.hue;
    for(const dy of [7,31]){c.beginPath();c.arc(tx+363,dy,6,0,Math.PI*2);c.fill()}
    lettering(c,title,tx+398,-6,144,titleW,course.hue,-.1,900,.006);
    slash(c,tx+380,79,titleW,course.hue);c.restore();
    const baseY=H-((isPage?91:176)*k)-Math.max(0,H-1550)*.14;
    const ott=236*k+Math.max(0,H-1530)*.16,bot=baseY-168*k;
    textbook(c,picture,course,531,(ott+bot)*.5-9,810*k,bot-ott-30*k,custom);
    punch(c,lines,course.hue,540,baseY,k,true);
    if(!isPage)swipeMark(c,index,70,H-61*k,course.hue);
  }
  c.restore();
}
