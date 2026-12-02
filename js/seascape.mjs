import * as THREE from 'three';
export function createSeascape(scene,locations){
 const materials=new Map(),mat=(c,extra={})=>{const key=c+JSON.stringify(extra);if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color:c,roughness:.86,...extra}));return materials.get(key);};
 const add=(p,geo,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;p.add(o);return o;};
 const cream=mat('#f8f2e4'),pineDark=mat('#1e5d49'),pine=mat('#2f745c'),snow=mat('#fffdf9'),rock=mat('#aebbc2'),white=mat('#fffaf0'),crimson=mat('#c94c42');
 const routeScale=Math.max(1,(Math.max(...scene.children.filter(g=>g.userData.radius).map(g=>Math.hypot(g.position.x,g.position.z)+g.userData.radius))+5)/36);
 const coast=new THREE.Group();coast.name='distant-landscape';scene.add(coast);let mountains=0,trees=0;
 const landCenters=[[35,-46,14,1.5,.60],[-50,-5,16,.6,1.8],[55,25,13,.65,1.5]];
 for(const [x,z,r,sx,sz]of landCenters){
  const lx=x*routeScale,lz=z*routeScale;
  const land=add(coast,new THREE.CylinderGeometry(r,r*1.08,2.6,10),cream,lx,-.4,lz);land.scale.set(sx*routeScale,1,sz*routeScale);
  for(let i=0;i<4;i++){
   const mx=lx+Math.sin(i*2.2)*r*.55*sx,mz=lz+Math.cos(i*2.2)*r*.36*sz,h=4+i%3*2.0;
   add(coast,new THREE.ConeGeometry(2.6+(i%2),h,6),rock,mx,.9+h/2,mz);
   add(coast,new THREE.ConeGeometry(1.15,1.75,6),snow,mx,.9+h-.52,mz);
   mountains++;
  }
  for(let i=0;i<15;i++){
   const tx=lx+Math.sin(i*2.4)*r*.72*sx,tz=lz+Math.cos(i*1.7)*r*.65*sz;
   add(coast,new THREE.CylinderGeometry(.09,.13,1.2,6),mat('#9b795b'),tx,1.5,tz);
   add(coast,new THREE.ConeGeometry(.74,1.85,7),i%2?pineDark:pine,tx,2.65,tz);
   add(coast,new THREE.ConeGeometry(.46,1.2,7),i%3===0?snow:pine,tx,3.45,tz);
   trees++;
  }
 }
 const waveMaterial=new THREE.MeshBasicMaterial({color:'#f4f9fc',transparent:true,opacity:.32,depthWrite:false,side:THREE.DoubleSide}),waves=[];
 for(let i=0;i<42;i++){const x=Math.sin(i*8.17)*42*routeScale,z=Math.cos(i*5.31)*37*routeScale;if([...locations.values()].some(g=>Math.hypot(x-g.position.x,z-g.position.z)<g.userData.radius+1.8))continue;const w=add(scene,new THREE.RingGeometry(.85,1.00,32,1,Math.PI*.1,Math.PI*1.35),waveMaterial,x,-1.215,z);w.rotation.x=-Math.PI/2;waves.push({w,phase:i*.37});}
 const ships=[],shipRoutes=[[36,37,0],[36,37,1.45],[36,37,3.05],[36,37,4.7]];
 for(const [i,route]of shipRoutes.entries()){
  const g=new THREE.Group();scene.add(g);g.name='sailing-boat-'+i;
  const hull=add(g,new THREE.CylinderGeometry(.75,.45,.40,7),mat(['#c94c42','#1e5d49','#d49e48','#7ba7bf'][i]),0,.1);
  hull.scale.set(.75,1,1.7);
  add(g,new THREE.BoxGeometry(.85,.55,1.0),cream,0,.55,.05);
  add(g,new THREE.BoxGeometry(.60,.26,.08),crimson,0,.64,.60);
  add(g,new THREE.CylinderGeometry(.035,.035,2.0,6),mat('#9c7d5e'),0,1.35,-.30);
  const sail=add(g,new THREE.ConeGeometry(.77,1.55,3),white,.04,1.65,-.28);sail.scale.z=.08;
  add(g,new THREE.BoxGeometry(.42,.23,.045),mat('#ffd270'),.18,2.39,-.30);
  const wake=add(g,new THREE.RingGeometry(.50,.65,20,1,Math.PI*.2,Math.PI*.6),waveMaterial,0,-.02,-1.35);wake.rotation.x=-Math.PI/2;
  ships.push({g,route:[route[0]*routeScale,route[1]*routeScale,route[2]],wake});
 }
 const cloudMaterial=new THREE.MeshStandardMaterial({color:'#fffcf6',roughness:1,transparent:true,opacity:.84,depthWrite:false}),clouds=[];
 const cloudHeights=[9,16,23,12,20,27,14,24,11,18,28,15],cloudRadius=Math.max(...[...locations.values()].map(g=>Math.hypot(g.position.x,g.position.z)+g.userData.radius))+4;
 for(let i=0;i<12;i++){const angle=(i+.23)*Math.PI/6,radius=cloudRadius+(i%3)*3,g=new THREE.Group(),base=new THREE.Vector3(Math.cos(angle)*radius,cloudHeights[i],Math.sin(angle)*radius);g.name='sky-cloud-'+i;g.position.copy(base);g.scale.setScalar(.78+(i%4)*.14);scene.add(g);for(const [x,y,r]of [[-1.1,0,.8],[0,.3,1.2],[1.2,0,.85],[.5,-.2,1.0]]){const m=add(g,new THREE.SphereGeometry(r,10,7),cloudMaterial,x,y,0);m.scale.set(1.3,.65,.7);}clouds.push({g,base,phase:angle});}

 const center=locations.get('center'),beacon=new THREE.Group();beacon.position.copy(center.position).add(new THREE.Vector3(0,6.7,0));scene.add(beacon);const beamMaterial=new THREE.MeshBasicMaterial({color:'#ffe6a1',transparent:true,opacity:.10,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});for(const side of [-1,1]){const cone=add(beacon,new THREE.CylinderGeometry(0,3.0,18,24,1,true),beamMaterial,side*9,-.25,0);cone.rotation.z=side*Math.PI/2;}
 const light=new THREE.PointLight('#ffe8ae',2,13,1.5);beacon.add(light);add(beacon,new THREE.SphereGeometry(.77,12,10),new THREE.MeshBasicMaterial({color:'#ffe7a2',transparent:true,opacity:.38}));
 const landGroups=[...scene.children.filter(o=>o.userData.radius)];let boatObstructions=0;for(const {route:[rx,rz]}of ships)for(let k=0;k<120;k++){const a=k*Math.PI/60,x=Math.cos(a)*rx,z=Math.sin(a)*rz;if(landGroups.some(g=>Math.hypot(x-g.position.x,z-g.position.z)<g.userData.radius+1.3))boatObstructions++;}
 let time=0;function update(dt){time+=dt;waves.forEach(({w,phase})=>{const scale=.85+(Math.sin(time*.75+phase)+1)*.22;w.scale.set(scale,scale,1);w.rotation.z=Math.sin(time*.14+phase)*.28;});for(const s of ships){const [rx,rz,phase]=s.route,a=time*.027+phase;s.g.position.set(Math.cos(a)*rx,-1.20+Math.sin(time*1.5+phase)*.04,Math.sin(a)*rz);s.g.rotation.y=Math.atan2(-Math.sin(a)*rx,Math.cos(a)*rz);s.wake.position.y=-1.215-s.g.position.y;s.wake.scale.setScalar(.9+Math.sin(time*2+phase)*.08);}for(const c of clouds){c.g.position.x=c.base.x+Math.sin(time*.025+c.phase)*1.6;c.g.position.z=c.base.z+Math.cos(time*.018+c.phase)*1.3;c.g.position.y=c.base.y+Math.sin(time*.012+c.phase)*.25;}beacon.rotation.y=time*.28;}
 update(0);return {update,setLighting(v){beamMaterial.opacity=v==='night'?.22:v==='dusk'?.16:.085;light.intensity=v==='night'?4:2;},snapshot(){return {waves:waves.length,wavePhase:time,boats:ships.map(s=>s.g.position.toArray()),clouds:clouds.map(c=>c.g.position.toArray()),mountains,trees,boatObstructions,lighthouse:{beams:2,angle:beacon.rotation.y}};}};
}
