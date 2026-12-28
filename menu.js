const $=id=>document.getElementById(id),icons={
 play:'<path d="M5 3v18l15-9Z" fill="currentColor" stroke="none"/>',
 globe:'<circle cx="12" cy="12" r="9.7"/><ellipse cx="12" cy="12" rx="4.2" ry="9.7"/><path d="M2.5 12h19M4.5 6.3q7.5 3 15 0M4.5 17.7q7.5-3 15 0"/>',
 upgrade:'<path d="m3 11 9-6 9 6m-18 6 9-6 9 6m-12 2 3-2 3 2" stroke-width="2.5"/>',
 coin:'<path d="M12 1 22 6.5V17L12 23 2 17V6.5Z"/><path d="M16 10V8l-4-2-5 3v6l5 3 4-2v-2" stroke-width="2.3"/>',
 settings:'<path d="m9.8 2-.7 2.4-2 .9-2.4-.9-2.3 4 1.9 1.8v3.6l-1.9 1.8 2.3 4 2.4-.9 2 .9.7 2.4h4.4l.7-2.4 2-.9 2.4.9 2.3-4-1.9-1.8v-3.6l1.9-1.8-2.3-4-2.4.9-2-.9-.7-2.4Z"/><circle cx="12" cy="12" r="3.2"/>',
 full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
 audio:'<path d="M3 9h4l5-5v16l-5-5H3Zm13-2q4 5 0 10m3-13q6 8 0 16"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6"/>',
 pad:'<path d="M8 6h8c4 0 5 2 6 10q0 5-6-1H8q-6 6-6 1C3 8 4 6 8 6Z"/><path d="M6 10.7h4M8 8.7v4m7-2h.2m2.3-1.7h.2" stroke-width="2"/>',
 close:'<path d="m6 6 12 12m0-12L6 18"/>',pause:'<path d="M8 6v12m8-12v12" stroke-width="4"/>',
 ping:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="m12 12 7-7"/>',
 quiet:'<path d="M2 12h3l2-5 3 10 3-14 3 18 3-9h3"/>',
 fire:'<circle cx="12" cy="12" r="7"/><path d="M2 12h6m8 0h6M12 2v6m0 8v6"/>'
}
function icon(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>'}
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i))
$('wave').innerHTML=[3,6,12,7,18,25,13,6,15,10,6,3].map((h,i)=>'<b style="height:'+h+'px;animation-delay:-'+(i*.4)+'s"></b>').join('')
let state='home',s=null,selected=Math.min(4,save.done),ac,notice,muting,source='home',lastMenu='home'
const overlay=$('overlay'),pad=n=>('0'+n).slice(-2)
function sound(k){
 if(!save.audio)return
 try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()
 let osc=ac.createOscillator(),vol=ac.createGain(),t=ac.currentTime,l=k==='scan'?1.8:k==='boom'?.65:k==='fire'?.42:.12
 osc.type=k==='boom'?'sawtooth':'sine';osc.frequency.value=({scan:1040,boom:108,fire:350,won:720})[k]||480
 osc.frequency.exponentialRampToValueAtTime(k==='scan'?780:k==='boom'||k==='fire'?32:650,t+l)
 vol.gain.setValueAtTime(.0001,t);vol.gain.exponentialRampToValueAtTime(.063,t+.012);vol.gain.exponentialRampToValueAtTime(.0001,t+l)
 osc.connect(vol);vol.connect(ac.destination);osc.start();osc.stop(t+l)}catch{}
}
function toast(t){$('toast').textContent=t;$('toast').style.opacity=1;clearTimeout(notice);notice=setTimeout(()=>$('toast').style.opacity=0,2400)}
function refresh(){
 $('balance').textContent=save.cr.toLocaleString('en-US');$('sound').innerHTML=icon(save.audio?'audio':'mute')
 $('start').textContent=save.done===0?'Start campaign':save.done===5?'Replay campaign':'Continue campaign'
}
refresh()
const btn=(go,txt,main=false)=>'<button class="action '+(main?'primary':'')+'" data-go="'+go+'">'+txt+'</button>'
function panel(tag,title,body,back='home'){
 return '<article class="panel">'+(back?'<button class="icon close" aria-label="Back" data-go="'+back+'">'+icon('close')+'</button>':'')+'<div class="eyebrow">'+tag+'</div><h2>'+title+'</h2>'+body+'</article>'
}
function show(mode,content){
 for(let id of ['home','base','top'])$(id).inert=true
 state=mode;overlay.hidden=false;overlay.scrollTop=0;overlay.className=mode==='globe'?'map':'';overlay.innerHTML=content;$('flight').hidden=true
}
function home(){
 for(let id of ['home','base','top'])$(id).inert=false
 state='home';s=null;overlay.hidden=true;overlay.innerHTML='';$('flight').hidden=$('world').hidden=true;for(let id of ['art','shade','home','callout','base','top'])$(id).hidden=false;refresh()
}
function guide(back){
 show('guide',panel('Manta  /  S-01','Pilot manual',
 '<h3>Helm</h3><p>Hold W or S for forward or reverse. Steer with A / D or the arrow keys. R rises and F dives. On touchscreens use the stick and depth buttons. Release to slow down.</p>'+
 '<h3>Sonar</h3><p>Follow the cyan diamond. Press E or tap Scan within range. The depth assist lines you up. For recon, engage Silent first.</p>'+
 '<h3>Stealth</h3><p>X toggles silent running. Stop and stay silent, or dive below 31 m to reduce detection. Sonar and weapons reveal you. Evade incoming red charges.</p>'+
 '<h3>Combat</h3><p>Face a red ship within 205 m. When locked, press Space or tap Fire. Repeat until disabled. Return to the pickup marker undetected.</p>'+btn(back,'Got it',true),back))
}
function settings(back){
 lastMenu=back;show('settings',panel('Trident command','Settings',[['audio','Sound effects',save.audio?'On':'Off'],['quality','Graphics',save.quality?'High':'Economy'],['assist','Depth assist',save.assist?'On':'Off']].map(([k,t,v])=>'<div class="row">'+t+'<button data-go="'+k+'">'+v+'</button></div>').join('')+btn(back,'Done',true),back))
}
function shop(){
 show('upgrades',panel('Manta S-01 &nbsp; / &nbsp; '+save.cr.toLocaleString('en-US')+' CR','Submarine upgrades',
 upgrades.map(([n,d],i)=>'<div class="upgrade"><div><h3>'+n+' &nbsp;<b>'+save.lv[i]+' / 3</b></h3><small>'+d+'</small></div><button '+(cost(i)?'':'disabled')+' data-go="buy'+i+'">'+(cost(i)?cost(i)+' CR':'Max')+'</button></div>').join('')+btn('home','Main menu',true)))
}
function brief(){
 let r=regions[selected]
 show('brief',panel('Chapter '+pad(selected+1)+' / 05 &nbsp; • &nbsp; '+r[0],r[3],'<p>'+r[4]+'</p><div class="mission">'+r[6].map((o,j)=>'<div><span>'+pad(j+1)+'</span>'+o[3]+'</div>').join('')+'</div><p class="muted">Reward &nbsp; '+reward()+' CR &nbsp; • &nbsp; '+(selected<save.done?'Replay':'Story mission')+'</p>'+btn('launch','Launch dive',true)+btn('guide','How to play'),source))
}
function reward(){return selected<save.done?250:500+selected*100}
function pause(){
 if(!s||s.result)return
 resetKeys()
 show('pause',panel('Dive paused  /  '+regions[s.id][0],objective(s).name,btn('resume','Resume dive',true)+btn('guide','How to play')+btn('settings','Settings')+btn('restart','Restart dive')+btn('abort','Leave dive'),'resume'))
}
function finish(){
 let won=s.result==='won',earn=won?(s.free?300:reward()):0
 if(won){save.cr+=earn;if(!s.free&&selected===save.done)save.done++;persist();refresh()}
 sound(won?'won':'boom')
 show('end',panel(regions[s.id][0]+' &nbsp; / &nbsp; '+(won?'+'+earn+' CR':'Signal lost'),won?(!s.free&&s.id===4?'Crew rescued':'Dive complete'):'Hull breached','<p>'+(won?(s.free?'The recovered log is safe aboard Manta. Trident has credited your salvage account.':regions[s.id][5]):'Manta went dark. Try silent running between contacts and change course when depth charges approach.')+'</p>'+(!won?btn('restart','Retry dive',true):!s.free&&selected<4?btn('next','Next chapter',true):btn('globe','Mission globe',true))+btn('upgrades','Submarine upgrades')+btn('home','Main menu'),'home'))
}
function go(k){
 if(['silent','ping','fire'].includes(k)){if(state==='play'){let fx=action(s,k);if(fx)sound(fx)}return}
 if(k!=='audio')sound('switch')
 if(k.startsWith('buy')){
 let i=+k.slice(3),c=cost(i);if(!c||save.cr<c)return toast('Earn more credits on a dive')
 save.cr-=c;save.lv[i]++;persist();refresh();shop();return
 }
 if(k.startsWith('zone')){selected=+k.slice(-1);globe();return}
 switch(k){
 case 'home':home();break
 case 'campaign':source='home';selected=save.done===5?0:save.done;brief();break
 case 'next':selected++;source='home';brief();break
 case 'brief':brief();break
 case 'region':source='globe';brief();break
 case 'guide':guide(state);break
 case 'settings':settings(state);break
 case 'audio':case 'quality':case 'assist':
 save[k]=+!save[k];persist();refresh();if(k==='audio')sound('switch');if(state==='settings')settings(lastMenu);break
 case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('Full screen is unavailable here'));break
 case 'globe':globe();break
 case 'upgrades':shop();break
 case 'pause':pause();break
 case 'resume':resetKeys();overlay.hidden=true;$('flight').hidden=false;state='play';break
 case 'restart':case 'launch':case 'free':launch(k==='restart'?s.free:k==='free');break
 case 'abort':show('abort',panel('Abort mission','Leave this dive?','<p>Progress on this dive will be lost. Your upgrades and completed chapters are safe.</p>'+btn('resume','Keep diving',true)+btn('home','Leave dive'),'pause'));break
 }
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-go]');if(b&&!b.disabled){b.blur();go(b.dataset.go)}})
if(!document.fullscreenEnabled)$('expand').hidden=true
let mapPixels,latitude=0,longitude=0
function mapData(){
 const m=document.createElement('canvas');m.width=1440;m.height=720
 let c=m.getContext('2d');c.fillStyle='#bbb';c.strokeStyle='white';c.lineWidth=2
 for(let path of land){
 c.beginPath();for(let [x,y] of path)c.lineTo((x+180)*4,(90-y)*4)
 c.closePath();c.fill();c.stroke()
 }
 mapPixels=c.getImageData(0,0,m.width,m.height).data
}
function globe(){
 if(!mapPixels)mapData()
 let r=regions[selected],ok=selected<=save.done
 show('globe','<div class="atlas"><div class="globeSide"><canvas width="640" height="640" id="earth" aria-label="Rotatable mission globe"></canvas><div class="eyebrow">Drag to rotate • Select a sector</div><div class="tabs">'+regions.map((q,i)=>'<button aria-label="'+q[0]+'" class="'+(i===selected?'selected':'')+'" data-go="zone'+i+'">'+pad(i+1)+'</button>').join('')+'</div></div>'+panel('Sector '+pad(selected+1)+' / 05 &nbsp; • &nbsp; '+save.done+' cleared',r[0],'<div class="eyebrow">'+Math.abs(r[1])+'° '+(r[1]>0?'N':'S')+' &nbsp; '+Math.abs(r[2])+'° '+(r[2]>0?'E':'W')+'</div><p>'+(ok?r[4]:'Clear chapter '+pad(selected)+' to unlock this story mission. You can explore the sector on a salvage dive now.')+'</p><h3>'+r[3]+'</h3>'+(ok?btn('region',selected<save.done?'Replay chapter':'Story briefing',true):'')+btn('free','Salvage dive  /  300 CR',!ok))+'</div>')
 const earth=$('earth'),c=earth.getContext('2d'),rad=Math.PI/180
 let pins=[],drag=null
 latitude=r[1]*rad;longitude=r[2]*rad
 function draw(){
 const size=500,im=c.createImageData(size,size),cl=Math.cos(latitude),sl=Math.sin(latitude)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
 let x=(i-250)/249,y=(250-j)/249,z2=1-x*x-y*y;if(z2<=0)continue
 let z=Math.sqrt(z2),lat=Math.asin(y*cl+z*sl)/rad,lon=((Math.atan2(x,z*cl-y*sl)+longitude)/rad%360+540)%360
 let k=mapPixels[4*(Math.min(719,Math.floor((90-lat)*4))*1440+Math.floor(lon*4))]/255,l=(j*size+i)*4,m=.6+.45*y-.25*x+.35*z
 let g=(lon%15<.3||(lat+90)%15<.25?24:0)+Math.pow(1-z,4)*140
 im.data[l]=6+g*.6+k*38*m;im.data[l+1]=(38+124*k)*m+g;im.data[l+2]=(66+97*k)*m+g;im.data[l+3]=255
 }
 c.clearRect(0,0,640,640);c.putImageData(im,70,70);c.strokeStyle='#5ce9ef77'
 for(let r of [251,274,297]){c.beginPath();c.arc(320,320,r,0,tau);c.stroke()}
 for(let j=0;j<120;j++){let a=j*tau/120,r=j%5?290:280;c.beginPath();c.moveTo(320+r*Math.cos(a),320+r*Math.sin(a));c.lineTo(320+297*Math.cos(a),320+297*Math.sin(a));c.stroke()}
 pins=[]
 regions.forEach((q,i)=>{
 let a=q[2]*rad-longitude,b=q[1]*rad,u=Math.cos(a)*Math.cos(b)
 if(u*cl+Math.sin(b)*sl<0)return
 let x=320+Math.sin(a)*Math.cos(b)*249,y=320-(Math.sin(b)*cl-u*sl)*249
 pins.push({x,y,i});c.fillStyle=i===selected?'#75fff8':'#011628';c.strokeStyle='#98fff9'
 c.beginPath();c.arc(x,y,18,0,tau);c.fill();c.stroke()
 if(i===selected){c.beginPath();c.arc(x,y,26,0,tau);c.stroke()}
 c.fillStyle=i===selected?'#00172a':'#fff';c.font='18px Mono';c.textAlign='center';c.fillText(pad(i+1),x,y+6)
 })
 }
 draw();earth.onpointerdown=e=>{earth.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,longitude,latitude]}
 earth.onpointermove=e=>{if(!drag)return;longitude=drag[2]-(e.clientX-drag[0])*4/earth.clientWidth;latitude=clamp(drag[3]+(e.clientY-drag[1])*4/earth.clientHeight,-1.53,1.53);draw()}
 earth.onpointercancel=()=>drag=null
 earth.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<7){let p=pins.find(p=>Math.hypot(p.x-e.offsetX*640/earth.clientWidth,p.y-e.offsetY*640/earth.clientWidth)<32);if(p)go('zone'+p.i)}drag=null}
}
