const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), mix=(a,b,t)=>a+(b-a)*t, tau=2*Math.PI, ang=x=>Math.atan2(Math.sin(x),Math.cos(x)), dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),bearing=(p,q)=>ang(Math.atan2(q.x-p.x,q.z-p.z)-p.a)
const regions=[
['Azores Ridge',38.72,-28.05,'A voice in the static','Research vessel Pelagos went dark while mapping a chain of vents. A distress call repeats every 19 seconds. Take Manta down and recover the two recordings.',
'The voice belongs to Dr. Imani Vale, chief scientist on Pelagos. “We found a listening grid under the ridge. Kestrel took the crew north. Follow the cable.”',
[['scan',0,112,'Survey the vent'],['scan',96,208,'Read the black box'],['exit',195,160,'Reach the pickup buoy']],0x087497,0x58fff4],
['Norwegian Sea',68.5,4.8,'Wiretap','The cable leads to a Kestrel relay under the ice shelf. Intercept the transfer orders, then go silent before the guard ship traces you.',
'The transfer orders mention a prisoner ship and a rendezvous in the Indian Ocean. Vale hid the escort’s transponder code inside a weather report.',
[['recon',-24,145,'Tap the relay'],['hide',0,0,'Stay hidden for 6 seconds'],['exit',-153,242,'Slip past the patrol']],0x196289,0xb4f4ff],
['Chagos Bank',-6.2,72.1,'Break the cordon','Kestrel has a jammer over the bank. Scan the transponder, then knock out the armed escort so the crew can send a position fix.',
'The jammer falls silent. Vale’s signal is moving east. The captors plan to use the crew’s research keys to activate the listening grid.',
[['scan',34,115,'Identify the jammer'],['strike',112,244,'Disable the escort'],['exit',243,293,'Return to clear water']],0x037f82,0x87ffd7],
['Coral Sea',-17.8,153.6,'Ghost channel','A convoy is crossing the reef. Copy its route without exposing Manta. Kestrel sweeps this area in pairs. Use silent running and evade the search.',
'The route ends in the Mariana Trench. Vale has sealed the crew inside a rescue pod. Two ships stand between you and the release beacon.',
[['recon',-42,140,'Copy the route'],['hide',0,0,'Stay hidden for 6 seconds'],['recon',80,273,'Locate the rescue pod'],['exit',210,216,'Reach the channel']],0x00687b,0xffce8d],
['Mariana Trench',11.35,142.2,'Last light','Two command ships control the locks on the rescue pod. Disable both, lose pursuit and transmit Vale’s release code at the beacon.',
'“Manta, we see your lights.” The pod clears the trench. All 18 aboard Pelagos are safe. Vale broadcasts the coordinates of the grid, and one by one its hidden stations go dark.',
[['strike',0,184,'Disable the lead ship'],['strike',142,285,'Disable the command ship'],['hide',0,0,'Stay hidden for 6 seconds'],['recon',238,171,'Release the crew'],['exit',93,42,'Guide the pod home']],0x123e66,0x888fff]
]
const upgrades=[['Pressure hull','Adds 30 hull points'],['Pump jets','Adds 20% cruising speed'],['Sonar array','Extends scan range by 14 m'],['Anechoic tiles','Reduces detection by 18%'],['Torpedo tubes','Adds 1 damage per hit']]
const defaults={cr:500,done:0,lv:[0,0,0,0,0],audio:true,quality:1,assist:true}
let save;try{save={...defaults,...JSON.parse(localStorage.getItem('silentdepth2'))}}catch{save={...defaults}}
function persist(){try{localStorage.setItem('silentdepth2',JSON.stringify(save))}catch{}}
function cost(i){return [300,550,850][save.lv[i]]}
function hash(x,y){let a=Math.imul(x,374761393)+Math.imul(y,668265263)|0;a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967296}
function noise(x,z){let i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)}
function bed(x,z,id){
 x+=id*548;z+=id*127;let n=0,t=1
 for(let i=0;i<5;i++){let r=1-Math.abs(2*noise(x/76,z/76)-1);n+=r*r*t;t*=.49;let u=x;x=1.72*x-1.035*z;z=1.035*u+1.72*z}
 return 75-n*21-11*noise(x/300,z/300)
}
function dive(id,free=false){
 let steps=free?[['scan',12,122,'Survey the wreck'],['recon',-110,230,'Recover the log'],['exit',-230,180,'Bring the log home']]:regions[id][6]
 let s={id,free,t:0,p:{x:0,z:0,d:22,a:0,v:0,turn:0,tilt:0},i:0,hp:100+30*save.lv[0],max:100+30*save.lv[0],silent:false,alert:0,cool:0,pulse:-10,attack:0,hidden:0,noise:0,steps:[],boats:[],shots:[],blasts:[],msg:'',until:0,range:42+14*save.lv[2],result:null}
 function boat(x,z,target){let b={x,z,bx:x,bz:z,d:2,hp:target?6:4,phase:s.boats.length*2,cd:3,target};s.boats.push(b);return b}
 for(let [k,x,z,name] of steps){let obj={k,x,z,d:Math.min(31,bed(x,z,id)-6),name};if(k==='strike')obj.b=boat(x,z,true);s.steps.push(obj)}
 if(id||free)boat(-60,175,false)
 if(id>2)boat(150,208,false)
 return s
}
function objective(s){return s.steps[s.i]}
function aim(s){let o=objective(s);return o.b||o}
function message(s,txt,time=2.5){s.msg=txt;s.until=s.t+time}
function advance(s){
 s.i++;s.hidden=0
 if(s.i>=s.steps.length){s.result='won';s.i--;return}
 let o=objective(s)
 message(s,({scan:'Signal decoded. New contact.',recon:'Secure channel open.',strike:'Hostile designated. Weapons free.',hide:'Patrol inbound. Go silent!',exit:'Data secured. Head for extraction.'})[o.k])
}
function lock(s){
 let p=s.p;return s.boats.filter(b=>b.hp>0&&dist(p,b)<205&&(Math.abs(bearing(p,b))<.46||dist(p,b)<33)).sort((a,b)=>((b===aim(s))-(a===aim(s)))||dist(p,a)-dist(p,b))[0]
}
function action(s,k){
 if(s.result)return
 let o=objective(s),p=s.p,r=dist(p,aim(s))
 if(k==='silent'){s.silent=!s.silent;message(s,s.silent?'Silent running engaged':'Cruise power restored',1.4);return 'switch'}
 if(k==='ping'){
 if(s.t-s.pulse<1.6)return
 s.pulse=s.t
 if(o.k!=='recon'||!s.silent)s.noise=1.8
 if(o.k==='scan'||o.k==='recon'){
 if(r>s.range)message(s,'Move within '+s.range+' m to scan')
 else if(o.k==='recon'&&!s.silent)message(s,'Engage silent running before intercept')
 else if(o.k==='recon'&&s.alert>=60)message(s,'Break contact before intercept')
 else if(Math.abs(p.d-o.d)>18)message(s,'Match target depth • '+Math.round(o.d)+' m')
 else advance(s)
 }else message(s,'Sonar pulse sent',1.5)
 return 'scan'
 }
 if(k==='fire'){
 if(s.cool>0)return
 let b=lock(s);if(!b){message(s,'Face a ship within 205 m to lock',1.8);return}
 s.shots.push({x:p.x+Math.sin(p.a)*6,z:p.z+Math.cos(p.a)*6,d:p.d,a:p.a,b,life:6})
 s.cool=1.65;s.noise=3.2;s.silent=false;return 'fire'
 }
}
function tick(s,dt,keys){
 if(s.result)return
 s.t+=dt;s.noise=Math.max(s.noise-dt,0);s.cool=Math.max(0,s.cool-dt);s.attack=Math.max(s.attack-dt,0)
 let p=s.p,o=objective(s),target=aim(s),h=keys.turn,v=keys.forward,down=keys.down
 p.turn=mix(p.turn,h,1-Math.exp(-8*dt));p.a=ang(p.a+p.turn*dt*1.38)
 p.v=mix(p.v,v*(v<0?.52:1)*(s.silent?8.2:19)*(1+save.lv[1]*.2),1-Math.exp(-2.8*dt))
 p.x=clamp(p.x+Math.sin(p.a)*p.v*dt,-470,470);p.z=clamp(p.z+Math.cos(p.a)*p.v*dt,-300,610)
 let prev=p.d,lim=bed(p.x,p.z,s.id)-4
 p.d=clamp(p.d+down*dt*12,4,lim)
 if(!down&&save.assist&&dist(p,target)<88&&(o.k==='scan'||o.k==='recon'))p.d=clamp(mix(p.d,o.d,1-Math.exp(-dt*1.3)),4,lim)
 p.tilt=mix(p.tilt,clamp((p.d-prev)/dt,-10,10)*.024,1-Math.exp(-dt*3))
 let risk=0,near=999
 for(let b of s.boats){
 if(b.hp<=0)continue
 let u=s.t*.145+b.phase;b.x=b.bx+32*Math.sin(u);b.z=b.bz+23*Math.cos(u);b.a=Math.atan2(32*Math.cos(u),-23*Math.sin(u))
 let r=dist(p,b);near=Math.min(r,near)
 let radius=(s.noise?220:s.silent?(Math.abs(p.v)<1?12:38):83+Math.abs(p.v)*3.3)*(1-.18*save.lv[3])*(p.d>=31?.66:1)
 if(r<radius)risk=Math.max(risk,(1-r/radius)*32+9)
 b.cd-=dt
 if(s.alert>=75&&b.cd<=0&&r<168){
 b.cd=4.5;s.shots.push({x:b.x,z:b.z,d:3,b:{x:p.x+Math.sin(p.a)*p.v*.56,z:p.z+Math.cos(p.a)*p.v*.56,d:p.d},red:true,life:8})
 }
 }
 s.alert=clamp(s.alert+dt*(risk||-(s.silent?30:11)),0,100)
 s.blind=(!risk&&s.alert<20&&s.noise<=0)
 for(let j of s.shots){
 let r=Math.hypot(j.b.x-j.x,j.b.z-j.z,j.b.d-j.d),a=Math.min(1,(j.red?39:64)*dt/(r||1))
 j.a=Math.atan2(j.b.x-j.x,j.b.z-j.z);j.pitch=Math.atan2(j.b.d-j.d,dist(j,j.b));j.life-=dt
 for(let key of ['x','z','d'])j[key]=mix(j[key],j.b[key],a)
 if(r<3||a===1){j.life=0;s.blasts.push({x:j.x,z:j.z,d:j.d,time:s.t,red:j.red})
 if(j.red){if(Math.hypot(dist(p,j),p.d-j.d)<23){s.hp=Math.max(0,s.hp-18);s.attack=.5;message(s,'Hull hit • Evade or go silent',1.5)}}
 else{j.b.hp=Math.max(0,j.b.hp-2-save.lv[4]);message(s,j.b.hp?'Impact confirmed':'Ship disabled',1.3)}
 }
 }
 s.shots=s.shots.filter(j=>j.life>0);s.blasts=s.blasts.filter(j=>s.t-j.time<1.65)
 if(s.hp<=0){s.result='lost';return}
 if(o.k==='hide'){s.hidden=s.blind&&s.silent?s.hidden+dt:0;if(s.hidden>=6)advance(s)}
 if(o.k==='strike'&&!target.hp)advance(s)
 if(o.k==='exit'&&dist(p,o)<32){if(s.alert<65)advance(s);else message(s,'Lose the patrol to extract',.3)}
}
