const screen2=$('hud'),ctx=screen2.getContext('2d'),world=$('world'),stick=$('stick'),cyan='#75fff6',red='#ff765d'
let keys={},sx=0,sy=0,renderDive=null,W,H,scale,touch,frameTime=0,activeStick
const engine=import('./ocean.js').catch(()=>null)
function resetKeys(){keys={};sx=sy=0;activeStick=null;stick.firstElementChild.style.transform='none'}
function controls(){
 return {turn:clamp(sx+(keys.d||keys.arrowright||0)-(keys.a||keys.arrowleft||0),-1,1),forward:clamp(sy+ +(keys.w||keys.arrowup||0)-(keys.s||keys.arrowdown||0),-1,1),down:+!!keys.f- +!!keys.r}
}
window.onkeydown=e=>{
 let k=e.key.toLowerCase()
 if(k==='escape'){if(state==='play')pause();else if(!overlay.hidden)overlay.querySelector('.close')?.click();return}
 if(state!=='play')return
 if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault()
 keys[k]=1
 if(!e.repeat){let cmd=({e:'ping',' ':'fire',x:'silent',p:'pause'})[k];if(cmd)go(cmd)}
}
window.onkeyup=e=>keys[e.key.toLowerCase()]=0
window.onblur=()=>{resetKeys();if(state==='play')pause()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause()})
stick.onpointerdown=e=>{activeStick=e.pointerId;stick.setPointerCapture(e.pointerId);stick.onpointermove(e)}
stick.onpointermove=e=>{
 if(e.pointerId!==activeStick)return
 let r=stick.getBoundingClientRect(),x=(e.clientX-r.left-r.width*.5)/(r.width*.36),y=(e.clientY-r.top-r.height*.5)/(r.height*.36),n=Math.max(1,Math.hypot(x,y))
 sx=Math.abs(x)<.14?0:x/n;sy=Math.abs(y)<.14?0:-y/n;stick.firstElementChild.style.transform='translate('+sx*86+'%,'+(-sy*86)+'%)'
}
stick.onlostpointercapture=()=>{activeStick=null;sx=sy=0;stick.firstElementChild.style.transform='none'}
document.querySelectorAll('[data-key]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.key]=1};b.onlostpointercapture=()=>keys[b.dataset.key]=0})
function size(){
 W=innerWidth;H=innerHeight;scale=Math.min(devicePixelRatio,1.75);screen2.width=W*scale;screen2.height=H*scale;ctx.setTransform(scale,0,0,scale,0,0);touch=getComputedStyle(stick).display!=='none'
}
window.addEventListener('resize',size);size()
async function launch(free){
 state='loading';overlay.innerHTML=panel('Manta  /  S-01','Diving…','<p>'+regions[selected][0]+'</p>',null)
 resetKeys();s=dive(selected,free);renderDive=null
 let api=await engine
 await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
 try{if(api&&world.getContext('webgl2',{antialias:true}))renderDive=api.build(world,s,save.quality)}catch(err){console.warn(err)}
 for(let id of ['home','top','callout','base','art','shade'])$(id).hidden=true
 world.hidden=!renderDive;overlay.hidden=true;$('flight').hidden=false;state='play';frameTime=performance.now()
}
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function line(x,y,X,Y,color,w=1){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()}
function circle(x,y,r,color,fill=true){ctx.beginPath();ctx.arc(x,y,r,0,tau);if(fill){ctx.fillStyle=color;ctx.fill()}else{ctx.lineWidth=1;ctx.strokeStyle=color;ctx.stroke()}}
function label(t,x,y,n=15,c='white',align='center',f='Mono',max=W){
 ctx.font=(f==='Cond'?'700 ':'')+n+'px '+f;ctx.fillStyle=c;ctx.textAlign=align;ctx.textBaseline='middle';ctx.shadowColor='#00101d';ctx.shadowBlur=5;ctx.fillText(t,x,y,max);ctx.shadowBlur=0
}
function poly(arr,fill,stroke,w=1){
 ctx.beginPath();for(let [x,y] of arr)ctx.lineTo(x,y);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.lineWidth=w;ctx.strokeStyle=stroke;ctx.stroke()}
}
function grade(x,y,a,b,colors){let g=ctx.createLinearGradient(x,y,a,b);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
const abyss=new Image(),hull=new Image()
abyss.src='trench.png';hull.src='manta.png'
function fallback(s){
 let p=s.p,t=s.t,cx=W/2,cy=H*.645+Math.sin(t*1.5)*3+p.tilt*H*.1,f=H*.87,cs=Math.cos(p.a),sn=Math.sin(p.a)
 let water='#'+regions[s.id][7].toString(16).padStart(6,'0')
 if(abyss.naturalWidth){
 let h=Math.max(W*.61,H*1.23),w=h*1.777
 let dx=(W-w)*(.5+.46*Math.sin(p.a+p.x*.002)),dy=(H-h)*clamp(p.d/69,.08,.93)
 ctx.drawImage(abyss,dx,dy,w,h)
 rect(0,0,W,H,water+(s.id===0?'15':'60'));rect(0,0,W,H,'rgba(0,9,32,'+Math.min(.57,p.d*.007)+')')
 }else rect(0,0,W,H,water)
 for(let i=0;i<12;i++){
 let x=((hash(i,2)+Math.sin(t*.13+i)*.05-p.a/tau+1)%1)*W,a=.12*W
 poly([[x,0],[x+a*hash(i,4),0],[x-W*.28,H],[x-W*.44,H]],grade(0,0,0,H,['#9bffff10','#56cce400']))
 }
 // Foreground ridges are sampled from the same terrain as the bathymetry.
 for(let j=8;j>=0;j--){
 let z=j*4+4,pts=[[0,H]]
 for(let i=-2;i<W/24+3;i++){
 let x=i*24,l=(x-cx)*(z+16)/f,v=bed(p.x+sn*z+cs*l,p.z+cs*z-sn*l,s.id)
 let y=H*.52+(v-p.d+6)*f/(z+16)
 pts.push([x,y])
 if(j%2===0&&hash(i,j)<.48&&y<H*1.18&&Math.abs(x-cx)>.27*W)for(let k=0;k<4;k++){
 let h=(3+hash(i+k,j)*9)*f/(z+16),o=Math.sin(i+j+t)*11+(k-1)*h*.22
 poly([[x,y+5],[x+o*.45-5,y-h*.48],[x+o-8,y-h*.8],[x+o,y-h],[x+o+2,y-h*.8],[x+o*.45+5,y-h*.46]],'#063c4699')
 }
 }
 pts.push([W,H]);poly(pts,'rgba(1,22,37,'+(.09+.28*(1-j/8))+')','#5da59e17')
 }
 for(let o of new Set([...s.boats,...s.shots,...s.blasts,aim(s)])){
 let d=dist(p,o),b=bearing(p,o);if(Math.abs(b)>1.4||o.hp===0||o.k==='hide')continue
 let x=cx+Math.sin(b)*d*f/(16+d*Math.cos(b)),y=.37*H+(o.d-p.d+5)*f/(16+d),a=f/(16+d)
 if(o.hp){
  let b=Math.max(.48,Math.abs(Math.sin(o.a-p.a)))
  ctx.save();ctx.translate(x,y);ctx.scale(a*b,a)
  poly([[-19,-2],[-13,2.3],[11,3],[16,2],[19,-2]],grade(0,-2,0,3,['#285260','#101f2b','#04131a']),'#5aaaae',.12)
  rect(-9,-3.4,17,1.5,'#0f2c38');rect(-3,-5,6,3,'#153441')
  rect(-1,-9,.3,4,'#0b2030');rect(-2,-8,2.5,.3,'#0b2030')
  rect(-12,.5,22,.24,red)
  for(let j=-8;j<8;j+=2)rect(j,-2.9,.76,.3,'#c5c579')
  ctx.restore()
 }
 else if(o.time!==undefined){let age=t-o.time;circle(x,y,a*age*8,'#ff9e4533')
  for(let i=0;i<22;i++){let r=a*age*hash(i,4)*14;circle(x+r*Math.cos(i),y+r*Math.sin(i),a*(1.65-age)*.6,i%2?'#fff253c9':'#ff883ad9')}}
 else if(o.b){circle(x,y,4,o.red?red:cyan)}
 else{line(x,y,x,H,'#578e98');rect(x-a,y-a,a*2,a*3,'#fe9f18');circle(x,y,a*.66,cyan)}
 }
 ctx.fillStyle='#bdffff89';ctx.beginPath()
 for(let i=0;i<(save.quality?460:170);i++){let z=((hash(i,1)-t*.013-p.z*.002+20)%1),x=((hash(i,5)-p.a/tau-p.x*.003+20)%1);ctx.rect(cx+(x-.5)*W*(1+z),H*((hash(i,6)-t*.026+200)%1),z*2.5,z*2.5)}
 ctx.fill()
 let a=Math.min(W*.00108,H*.00073)
 ctx.save();ctx.translate(cx,cy);ctx.rotate(p.turn*.21);ctx.scale(a,a)
 if(hull.naturalWidth)ctx.drawImage(hull,-416,-365,832,704)
 for(let i of [-1,1]){
 let x=157*i
 if(p.v>1){
 for(let j=0;j<65;j++){let u=(t*1.6+j*.014)%1;circle(x+(hash(j,1)-.5)*95+u*i*83,185+u*490,1+hash(j,7)*5,'#bdffff77')
 if(Math.abs(p.turn)>.36)circle(250*i+Math.sin(u*40)*17+u*i*60,5+u*510,2.7,'#aaffffbb')}
 }
 }
 ctx.restore()
}
function radar(s,x,y,r){
 let p=s.p
 circle(x,y,r,'#021c2acc');for(let u of [1,.67,.34])circle(x,y,r*u,'#68e5ec66',false)
 line(x-r,y,x+r,y,'#67ece642');line(x,y-r,x,y+r,'#67ece642')
 let a=s.t*1.7;line(x,y,x+r*Math.cos(a),y+r*Math.sin(a),'#72fff799')
 poly([[x,y-7],[x-5,y+5],[x,y+3],[x+5,y+5]],'#fff')
 for(let q of [...s.boats,...s.shots,aim(s)]){
 if(q.hp===0||q.k==='hide')continue
 let u=bearing(p,q),r1=Math.min(.92,dist(p,q)/225)*r
 circle(x+Math.sin(u)*r1,y-Math.cos(u)*r1,q===aim(s)?4.3:3,q===aim(s)?cyan:q.red||q.hp?red:'#fff')
 }
}
function hud(s){
 let p=s.p,o=objective(s),q=aim(s),d=dist(p,q),a=bearing(p,q),cx=W/2,compact=W<720||H<510,portrait=W<H,lockOn=lock(s)
 rect(0,0,W,H*.27,grade(0,0,0,H*.27,['#000c1ada','#00121b00']))
 rect(0,H*.73,W,H*.27,grade(0,H*.73,0,H,['#00111c00','#000814d5']))
 if(s.attack>0)rect(0,0,W,H,'rgba(226,39,17,'+s.attack*.5+')')
 let l=compact?15:28
 label((s.free?'SALVAGE':regions[s.id][0].toUpperCase())+'  /  '+pad(s.i+1)+' OF '+pad(s.steps.length),l,compact?22:34,compact?12:14,cyan,'left')
 label(o.name.toUpperCase(),l,compact?47:66,compact?20:27,'white','left','Cond',W-90)
 let hint=o.k==='hide'?(s.silent?(s.blind?'Hidden  '+s.hidden.toFixed(1)+' / 6.0 s':'Stop and wait for patrol to pass'):'Engage silent running'):o.k==='strike'?(lockOn===q?'Target locked  •  '+(s.cool?'Reloading':'Fire torpedo'):'Face the ship within 205 m'):o.k==='exit'?'Enter the 32 m pickup zone':o.k==='recon'&&!s.silent?'Engage silent running':d>s.range?'Close to '+s.range+' m to scan':Math.abs(p.d-q.d)>18?'Match depth  '+Math.round(q.d)+' m':'In range  •  Scan now'
 if(p.x===470||p.x===-470||p.z===610||p.z===-300)hint='Sector boundary  •  Turn around'
 label(hint,l,compact?70:96,compact?13:16,'#e0ffff','left','Bar',W-30)
 if(!compact&&W>=990){
 for(let j=-4;j<=4;j++){
 let angle=Math.round(p.a*180/Math.PI/15)*15+j*15,xx=cx+ang(angle*Math.PI/180-p.a)*150
 line(xx,24,xx,31,'#c2ebf2');label((['N','E','S','W'][((angle+360)%360)/90]||((angle+360)%360)+'°'),xx,46,12,'#e5ffff')
 }poly([[cx-5,15],[cx+5,15],[cx,22]],cyan)
 }
 let color=s.alert>65?red:s.alert>15?'#ffd18e':cyan
 let tx=portrait?l:W-(compact?210:295),ty=portrait?103:compact?25:36,len=compact?124:190
 label('HULL '+s.hp+'/'+s.max,tx,ty,13,'white','left');rect(tx,ty+11,len,4,'#ffffff38');rect(tx,ty+11,len*s.hp/s.max,4,cyan)
 label(s.alert>=75?'DETECTED':s.alert>0?'EXPOSURE '+Math.ceil(s.alert)+'%':s.silent?'SILENT RUNNING':'UNDETECTED',tx,ty+35,13,color,'left')
 rect(tx,ty+45,len,3,'#ffffff38');rect(tx,ty+45,len*s.alert*.01,3,color)
 let size=portrait?48:compact?43:72
 if(touch)radar(s,W-size-16,compact?size+83:size+119,size)
 else radar(s,size+28,H-size-28,size)
 if(!touch){
 label('W/S  Thrust    A/D  Turn    R/F  Depth',28,H-2*size-55,13,'#dcf4ff','left')
 label(Math.round(p.v)+' m/s   •   '+Math.round(p.d)+' m deep',size*2+52,H-51,16,cyan,'left')
 }else label(Math.round(p.v)+' m/s  •  '+Math.round(p.d)+' m deep',20,H-(H<600?135:164),13,cyan,'left')
 if(o.k!=='hide'){
 let off=Math.abs(a)>(portrait?.38:.79),x=clamp(cx+Math.tan(clamp(a,-1.4,1.4))*H*.88,49,W-49),y=H*(portrait?.41:.39)
 if(off)x=a<0?49:W-49
 if(touch&&!portrait&&x>W-size*2-30&&y<size*2+105)x=W-size*2-46
 let col=o.k==='strike'?red:cyan
 if(off){let sign=Math.sign(a);poly([[x-7*sign,y-10],[x+7*sign,y],[x-7*sign,y+10]],col)}
 else poly([[x,y-12],[x+12,y],[x,y+12],[x-12,y]],'#00253266',col,2)
 label(Math.round(d)+' m',x,y+28,14,'white')
 if(o.k==='strike'){rect(x-30,y-28,60,5,'#111b');rect(x-30,y-28,60*q.hp/6,5,red)}
 }
 for(let b of s.boats)if(b.hp>0&&b!==q&&Math.abs(bearing(p,b))<.67&&dist(p,b)<245){
 let x=cx+Math.tan(bearing(p,b))*H*.86
 label((lockOn===b?'LOCK ':'')+'◆ '+Math.round(dist(p,b))+' m',x,H*.29,13,red)
 }
 if(s.t-s.pulse<1.5)circle(cx,H*.6,Math.max(0,(s.t-s.pulse)*W*.7),'#aaffff99',false)
 let note=s.shots.some(j=>j.red)?'Depth charge incoming • Move!':s.until>s.t?s.msg:''
 if(note){let y=portrait?H*.54:Math.max(101,H*.24);label(note,cx,y,compact?16:21,note.startsWith('Depth')?red:'white','center','Cond',W-28)}
 $('silent').classList.toggle('lit',s.silent);$('ping').classList.toggle('lit',d<=s.range&&['scan','recon'].includes(o.k)&&s.t-s.pulse>1.6)
 $('fire').classList.toggle('lit',!!lockOn&&!s.cool);$('fire').style.opacity=s.cool?'.48':'1'
}
function loop(now){
 requestAnimationFrame(loop)
 let dt=Math.min(.12,Math.max(0,(now-frameTime)/1000));frameTime=now
 if(state==='play'){
 const input=controls(),before=s.blasts.length
 for(let remain=dt;remain>0;remain-=.025)tick(s,Math.min(.025,remain),input)
 if(s.blasts.length>before)sound('boom')
 ctx.clearRect(0,0,W,H)
 if(renderDive)try{renderDive(s,W,H)}catch(err){console.warn(err);renderDive=null;world.hidden=true}
 if(!renderDive)fallback(s)
 hud(s);if(s.result)finish()
 }else if(state==='home'){
 ctx.clearRect(0,0,W,H)
 let t=now*.001
 for(let i=0;i<85;i++)circle((hash(i,9)*W+Math.sin(i+t*.29)*11+W)%W,(H+hash(i,10)*H-t*(1.2+hash(i,8)*6)%H)%H,hash(i,18)*1.6,'rgba(176,251,255,'+(.16+.12*Math.sin(i+t))+')')
 }
}
requestAnimationFrame(loop)
