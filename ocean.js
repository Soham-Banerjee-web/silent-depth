import * as T from './three.module.min.js'
const V=T.Vector3,pi=Math.PI,rnd=Math.random
let renderer,scene
function dispose(){
 if(!scene)return;scene.userData.tex?.dispose()
 const gone=new Set()
 scene.traverse(o=>{for(let v of [o.geometry,o.material,o.material?.map])if(v&&!gone.has(v)){gone.add(v);v.dispose()}})
}
const skyVert=`
varying vec3 dir;
void main(){
 dir=position;
 gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.);
}`
const skyFrag=`
varying vec3 dir;
uniform float clock;
uniform vec3 ocean;
uniform sampler2D tex;
uniform float deep;
uniform float detail;
float n(vec2 uv){return texture2D(tex,uv).r;}
float waves(vec2 p){
 float t=clock*.005;
 return n(p+vec2(t,0.))*.5+n(2.3*p+vec2(0.,t))*.27+n(4.2*p-t)*.15+n(8.2*p+t)*.08;
}
void main(){
 vec3 r=normalize(dir);
 vec3 sun=normalize(vec3(.39,.47,-.92));
 float d=max(r.y,.001);
 vec2 uv=(cameraPosition.xz+r.xz*deep/d)*vec2(.00087,.00155);
 float w=waves(uv);
 float edge=abs(waves(uv+.00046)-w);
 float ripple=smoothstep(.04,.43,r.y);
 float glint=pow(max(0.,dot(r,sun)),14.);
 vec3 col=ocean*(.17+.9*smoothstep(-.5,.4,r.y));
 col+=vec3(.12,.69,.74)*(w*w*1.6+edge*6.)*ripple;
 col+=vec3(.9,1.,1.)*glint*(.09+edge*18.+w*w)*ripple;
 float beam=0.,cloud=0.;
 // Integrate suspended sediment density and sunlight along the viewing ray.
 for(int i=0;i<10;i++){
  if(float(i)>=detail)break;
  float t=(float(i)+.5)/detail;
  vec3 p=cameraPosition+r*t*min(140.,deep/d);
  vec2 s=p.xz-sun.xz*p.y/sun.y;
  float shaft=n(s*.00092+clock*.0015);
  float rho=n(p.xz*.00061+vec2(p.y*.0004,clock*.0008))*n(p.xy*.0017+clock*.00035);
  cloud+=smoothstep(.22,.6,rho)*(1.-t);
  beam+=pow(shaft,5.)*(.6+rho);
 }
 col+=vec3(.2,.86,.96)*(beam*1.95+cloud*.52)/detail;
 col*=.55+.55*exp(-deep*.018);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`
function noiseTexture(){
 const a=new Uint8Array(256*256)
 for(let i=0;i<a.length;i++)a[i]=rnd()*255
 let t=new T.DataTexture(a,256,256,T.RedFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t
}
function part(parent,g,m,x=0,y=0,z=0){
 let obj=new T.Mesh(g,m);parent.add(obj);obj.position.set(x,y,z);return obj
}
const basic=color=>new T.MeshBasicMaterial({color}),metal=(color,m=.65,r=.36)=>new T.MeshStandardMaterial({color,metalness:m,roughness:r})
function block(parent,m,x,y,z,a,b,c){return part(parent,new T.BoxGeometry(a,b,c),m,x,y,z)}
function ball(parent,m,x,y,z,a,b,c){let v=part(parent,new T.SphereGeometry(1,32,18),m,x,y,z);v.scale.set(a,b,c);return v}
function cylinder(p,m,x,y,z,r,w,h){let a=part(p,new T.CylinderGeometry(r,w,h,32),m,x,y,z);a.rotation.x=pi/2;return a}
function ring(p,m,x,y,z,r,w){return part(p,new T.TorusGeometry(r,w,8,48),m,x,y,z)}
function submersible(){
 const sub=new T.Group(),steel=metal(0x486579,.61,.33),dark=metal(0x112638),alloy=metal(0xacc8d6,.77,.25),gold=metal(0xffa324,.4,.4),led=basic(0x54ffff),black=metal(0x071523,.2,.52),rotors=[]
 // A tapered hull with circular pressure frames and separate pump-jet nacelles.
 let profile=[[0,-7],[.74,-6.75],[1.16,-6.3],[1.42,-5.5],[1.6,-4.3],[1.65,-2],[1.65,1.9],[1.45,3.8],[1.14,5.4],[.69,6.5],[.06,7.2]]
 let skin=part(sub,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),56),steel)
 skin.rotation.x=pi/2;skin.scale.z=.84
 for(let [r,z] of profile.slice(1,-1))ring(sub,dark,0,0,z,r,.035).scale.y=.84
 for(let z of [-4.14,1.6,1.8,5.49])ring(sub,gold,0,0,z,z<0?1.61:z<2?1.65:1.115,.07).scale.y=.84
 ball(sub,dark,0,1.23,-1.6,.79,.47,3.1)
 let sail=part(sub,new T.CylinderGeometry(.44,.82,1.58,12),steel,0,1.99,-1.4);sail.scale.z=2;sail.rotation.x=.16
 ball(sub,dark,0,2.77,-1.24,.48,.14,.9)
 for(let i of [-1,1]){
 block(sub,alloy,.17*i,2.95,-1.35+i*.31,.075,i<0?1:.7,.075)
 block(sub,led,.17*i,3.28,-1.35+i*.31,.095,.08,.09)
 block(sub,steel,2.45*i,-.1,-.93,3.85,.19,1.45).rotation.y=-i*.32
 block(sub,gold,4.22*i,-.1,-.36,.2,.21,1.38).rotation.y=-i*.32
 block(sub,led,4.32*i,-.08,-.32,.09,.1,.96).rotation.y=-i*.32
 block(sub,steel,1.52*i,-.05,5,2.6,.22,1.16).rotation.y=-i*.3
 block(sub,dark,1.6*i,.06,-1.6,.2,.24,4)
 block(sub,led,1.702*i,.12,-1.5,.045,.07,3.7)
 for(let j=0;j<7;j++)block(sub,black,i*.72,1.23,2+j*.185,.48,.08,.093).rotation.z=-i*.46
 let x=i*1.98
 ball(sub,steel,x,-.28,2.75,.88,.83,2.45)
 cylinder(sub,steel,x,-.28,4.68,.85,.88,1.4)
 cylinder(sub,black,x,-.28,5.4,.765,.76,.05)
 ring(sub,alloy,x,-.28,5.44,.82,.085);ring(sub,led,x,-.28,5.515,.72,.037)
 ring(sub,gold,x,-.28,4.64,.86,.07)
 const blades=new T.Group();blades.position.set(x,-.28,5.52);rotors.push(blades);sub.add(blades)
 for(let j=0;j<7;j++){let a=j*tau/7,l=block(blades,steel,.39*Math.sin(a),.39*Math.cos(a),0,.15,.63,.078);l.rotation.z=-a+.37}
 ball(blades,alloy,0,0,.05,.23,.23,.26)
 block(sub,led,i*.5,-.58,-6.61,.24,.11,.13)
 }
 block(sub,steel,0,1.2,5.6,.17,2.95,1.28).rotation.x=.48
 block(sub,gold,0,2.46,6.26,.19,.16,1.13).rotation.x=.48
 block(sub,led,0,1.3,6.37,.21,.16,.86).rotation.x=.48
 return {sub,rotors}
}
function warship(){
 let g=new T.Group(),hull=metal(0x374458),paint=metal(0x9a342c,.25),light=basic(0xff5333)
 ball(g,hull,0,1,0,5,4.1,19)
 ball(g,paint,0,-.42,0,4.8,3.02,17.5);block(g,hull,0,4,0,7,6,15);block(g,hull,0,8,-2,4,5,7)
 for(let i of [-1,1]){block(g,light,3.6*i,-1,0,.3,.18,12);ball(g,light,1.7*i,-2.2,8,.42,.42,.42)}
 return g
}
function seabed(id,hi){
 const n=hi?280:185,g=new T.PlaneGeometry(1460,1460,n,n)
 g.rotateX(-pi/2);g.translate(0,0,-140)
 let pos=g.attributes.position,colors=[]
 for(let l=0;l<pos.count;l++){
 let x=pos.getX(l),z=-pos.getZ(l),d=bed(x,z,id);pos.setY(l,-d)
 let q=(.66+.35*rnd())*(1-.55*noise(x*.08,z*.08)),c=new T.Color(id===3?0x657e83:id===1?0x688999:0x416370).multiplyScalar(q)
 colors.push(c.r,c.g,c.b)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 let mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true})
 let t={value:0}
 mat.onBeforeCompile=sh=>{
 sh.uniforms.clock=t;sh.vertexShader='varying vec3 bath;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbath=position;')
 sh.fragmentShader='uniform float clock;varying vec3 bath;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 uv=bath.xz*.45+bath.y*.25;
 float a=sin(uv.x+sin(1.36*uv.y+clock*.48))+cos(uv.y+sin(uv.x*.73-clock*.68));
 float caustic=pow(1.-min(abs(a)*.67,1.),6.);
 diffuseColor.rgb*=.75+caustic*1.35;
 `)
 }
 part(scene,g,mat)
 const dummy=new T.Object3D(),count=hi?3450:1800,stone=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),metal(0x284855,.06,.9),count)
 let verts=[],shades=[],indices=[]
 for(let j=0;j<count;j++){
 let x=rnd()*1120-560,z=rnd()*1120-420,d=bed(x,z,id),r=.8+Math.pow(rnd(),3)*7
 dummy.position.set(x,-d-r*.42,-z);dummy.rotation.set(rnd(),rnd(),rnd());dummy.scale.set(r,r*1.3,r*.72);dummy.updateMatrix();stone.setMatrixAt(j,dummy.matrix)
 if(noise(x/32,z/32)<.39)continue
 for(let k=0;k<(hi?5:3);k++){
 let h=(3+rnd()*11)*(id===3?.57:1),u=x+rnd()*7-3.5,v=-z+rnd()*7-3.5,ph=rnd()*tau,idx=verts.length/3
 let cc=new T.Color(id===3&&k%2?0xfa745b:id===4?0x795cc9:k%2?0x139d80:0x619b64)
 for(let l=0;l<=5;l++){
 let y=l*.2,xx=u+Math.sin(y*5+ph)*y*1.26+y*(k-3)*.7,ww=.12+.35*Math.sin(y*pi),zz=v+Math.cos(y*4+ph)*y
 for(let sign of [-1,1]){verts.push(xx+sign*ww,-d-1+y*h,zz+sign*.23);shades.push(cc.r*y,cc.g*y,cc.b*y)}
 let b=idx+l*2;if(l)indices.push(b-2,b,b+1,b-2,b+1,b-1)
 }
 }
 }
 scene.add(stone)
 let grass=new T.BufferGeometry()
 grass.setAttribute('position',new T.Float32BufferAttribute(verts,3));grass.setAttribute('color',new T.Float32BufferAttribute(shades,3));grass.setIndex(indices)
 let leaf=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 leaf.onBeforeCompile=sh=>{sh.uniforms.clock=t;sh.vertexShader='uniform float clock;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=sin(clock+position.x*.05+position.y*.3)*.65;')}
 part(scene,grass,leaf);return t
}
export function build(canvas,s,hi){
 if(!renderer)renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
 dispose();scene=new T.Scene()
 const region=regions[s.id],col=new T.Color(region[7]),camera=new T.PerspectiveCamera(59,1,.25,840)
 scene.fog=new T.FogExp2(col,.0108)
 scene.background=col
 let uniforms={clock:{value:0},ocean:{value:col},tex:{value:noiseTexture()},deep:{value:20},detail:{value:hi?10:4}}
 let sky=part(scene,new T.SphereGeometry(560,32,24),new T.ShaderMaterial({uniforms,vertexShader:skyVert,fragmentShader:skyFrag,side:T.BackSide,depthWrite:false}))
 scene.userData.tex=uniforms.tex.value
 let hemi=new T.HemisphereLight(0xc1faff,0x1c6284,2.13),sun=new T.DirectionalLight(0xd6ffff,3.6),rim=new T.DirectionalLight(0x50c9ff,2.4)
 sun.position.set(40,84,-37);rim.position.set(-27,16,48);scene.add(hemi,sun,rim)
 let {sub,rotors}=submersible();scene.add(sub)
 const lamp=new T.SpotLight(0xaaffff,2700,72,.48,.6,1.65)
 sub.add(lamp);lamp.position.set(0,-1,-5);lamp.target.position.set(0,-9,-29);sub.add(lamp.target)
 const t=seabed(s.id,hi)
 const boats=s.boats.map(b=>{let obj=warship();scene.add(obj);return obj})
 const markers=s.steps.map(o=>{
 let g=new T.Group();if(o.b||o.k==='hide')return g
 let len=Math.max(1,bed(o.x,o.z,s.id)-o.d),m=metal(0xd69327,.33),l=basic(region[8])
 block(g,metal(0x24344a),0,-len/2,0,.17,len,.17)
 part(g,new T.CylinderGeometry(1.1,1.3,3,12),m)
 for(let y of [-1,1,1.55])ring(g,l,0,y,0,1.27,.085).rotation.x=pi/2
 if(o.k==='exit')ring(g,l,0,0,0,6,.14)
 else{block(g,metal(0x2d4e5d),0,-len+.3,0,6,2,6);ball(g,l,0,1.75,0,.34,.34,.34)}
 g.position.set(o.x,-o.d,-o.z);scene.add(g);return g
 })
 const plume=new T.Group();scene.add(plume)
 let pulse=part(scene,new T.SphereGeometry(1,48,24),new T.MeshBasicMaterial({color:0x74ffff,wireframe:true,transparent:true,opacity:.14,depthWrite:false,blending:T.AdditiveBlending}))
 const pool=[],sparks=[],bubbles=[],dust=[],N=hi?2400:900
 function points(n,color,size,opacity){
 let g=new T.BufferGeometry(),a=new T.BufferAttribute(new Float32Array(3*n),3);g.setAttribute('position',a)
 let m=new T.PointsMaterial({color,size,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=1.-smoothstep(.18,.5,length(gl_PointCoord-.5));')}
 let q=new T.Points(g,m);q.frustumCulled=false;scene.add(q);a.geo=g;return a
 }
 let motes=points(N,0xb6ffff,.125,.54),foam=points(1500,0x80efff,.22,.65),ember=points(700,0xff8937,.55,1)
 for(let i=0;i<N;i++)dust.push([rnd()*120,rnd()*80,rnd()*120])
 let chunks=[]
 for(let j=0;j<9;j++){
 const g=new T.Group();scene.add(g);cylinder(g,metal(0xb2cdd2),0,0,0,.21,.21,2.8);ball(g,basic(0xff8822),0,0,1.5,.23,.23,.4);pool.push(g)
 let m=new T.MeshBasicMaterial({color:0xffac5b,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 chunks.push(part(scene,new T.SphereGeometry(1,18,12),m))
 }
 let fish=new T.InstancedMesh(new T.OctahedronGeometry(1),metal(0x264759,.13,.46),120),dummy=new T.Object3D();scene.add(fish)
 let last=0,W,H,ratio=0
 function particle(a,v,life=1.3){return {a,v,life}}
 function update(field,list,dt){
 let n=0
 for(let i=list.length-1;i>=0;i--){let a=list[i];a.life-=dt;if(a.life<=0||n>=field.count){list.splice(i,1);continue}a.a.addScaledVector(a.v,dt);a.v.y+=dt;field.setXYZ(n++,a.a.x,a.a.y,a.a.z)}
 field.needsUpdate=true
 }
 return function render(s,w,h){
 let res=Math.min(devicePixelRatio,save.quality?1.35:.74,Math.sqrt((save.quality?1900000:640000)/(w*h)))
 if(w!==W||h!==H||res!==ratio){W=w;H=h;ratio=res;renderer.setPixelRatio(res);renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?67:57;camera.updateProjectionMatrix()}
 let p=s.p,dt=Math.min(.1,s.t-last);last=s.t;t.value=uniforms.clock.value=s.t
 let sn=Math.sin(p.a),cs=Math.cos(p.a),back=w<h?24:17,bob=Math.sin(s.t*1.6)*.14
 sub.position.set(p.x,-p.d+bob,-p.z);sub.rotation.set(-p.tilt,-p.a,-p.turn*.27,'YXZ');sub.updateMatrixWorld()
 rotors.forEach((r,i)=>r.rotation.z+=dt*(2+p.v*1.3)*(i?1:-1))
 lamp.intensity=s.silent?0:2700
 let cx=p.x-sn*back-p.turn*cs*2.3,cz=p.z-cs*back+p.turn*sn*2.3
 camera.position.set(cx,Math.min(-1.9,Math.max(-bed(cx,cz,s.id)+3,-p.d+(w<h?6.6:5.8)))+bob+s.attack*rnd(),-cz)
 camera.lookAt(p.x+sn*15,-p.d+1.1-p.tilt*12,-p.z-cs*15);camera.rotateZ(-p.turn*.046)
 sky.position.copy(camera.position);uniforms.deep.value=-camera.position.y;uniforms.detail.value=save.quality?10:4
 markers.forEach((m,i)=>m.visible=i===s.i)
 boats.forEach((m,i)=>{let b=s.boats[i];m.rotation.y=-b.a;m.position.set(b.x,-b.d,-b.z);if(!b.hp){b.sunk??=s.t;let age=s.t-b.sunk;m.position.y-=age*3;m.rotation.z=Math.min(age*.23,1.6);m.visible=age<17}})
 let age=s.t-s.pulse;pulse.visible=age<1.6
 if(pulse.visible){if(pulse.userData.t!==s.pulse){pulse.position.copy(sub.position);pulse.userData.t=s.pulse}pulse.scale.setScalar(3+age*60);pulse.material.opacity=.18*(1-age/1.6)}
 pool.forEach((m,i)=>{let q=s.shots[i];m.visible=!!q;if(q){m.position.set(q.x,-q.d,-q.z);m.rotation.set(-q.pitch||0,-q.a,0,'YXZ');bubbles.push(particle(m.position.clone(),new V(rnd()-.5,rnd(),rnd()-.5),.87))}})
 chunks.forEach((m,i)=>{let q=s.blasts[i];m.visible=!!q;if(!q)return;let a=s.t-q.time;m.position.set(q.x,-q.d,-q.z);m.scale.setScalar(1+Math.sqrt(a)*9);m.material.opacity=Math.max(0,.87-a)
 if(!q.spawn){q.spawn=true;for(let j=0;j<110;j++)sparks.push(particle(m.position.clone(),new V().randomDirection().multiplyScalar(rnd()*15),.3+rnd()*1.2))}})
 if(Math.abs(p.v)>1)for(let i of [-1,1]){
 for(let j=0;j<Math.ceil(dt*80);j++){
 let v=rnd()*tau,pt=new V(i*1.98+.52*Math.cos(v),-.28+.52*Math.sin(v),5.7+rnd()).applyMatrix4(sub.matrixWorld)
 bubbles.push(particle(pt,new V(-sn*4+rnd()-.5,rnd()*.45,cs*4+rnd()-.5),.45+rnd()*.85))
 }
 if(Math.abs(p.turn)>.39)for(let j=0;j<7;j++){
 let a=s.t*19+j*.13,pt=new V(4.25*i+.34*Math.sin(a),.34*Math.cos(a),.25+j*.04).applyMatrix4(sub.matrixWorld)
 bubbles.push(particle(pt,new V(Math.cos(a)*.65,-Math.sin(a)*.65,.08),1.6))
 }
 }
 update(foam,bubbles,dt);update(ember,sparks,dt)
 for(let [obj,list] of [[foam,bubbles],[ember,sparks]]){let geo=obj.geo;geo.setDrawRange(0,list.length)}
 for(let j=0;j<N;j++){
 let [x,y,z]=dust[j];motes.setXYZ(j,p.x+((x-p.x+1200+s.t*.3)%120)-60,((y+s.t*.32)%80)-80,-p.z+((z+p.z+1200)%120)-60)
 }
 motes.needsUpdate=true
 for(let j=0;j<120;j++){
 let a=j%30,b=j-a;dummy.position.set(Math.sin(s.t*.16+b)*46+hash(a,b)*21+Math.cos(b)*54,-9-hash(a,3)*7,-48-b*2+hash(a,5)*14)
 dummy.scale.set(.65,.21,.115);dummy.rotation.y=Math.sin(s.t*5+j)*.37;dummy.updateMatrix();fish.setMatrixAt(j,dummy.matrix)
 }
 fish.instanceMatrix.needsUpdate=true;fish.frustumCulled=false
 renderer.render(scene,camera)
 }
}
