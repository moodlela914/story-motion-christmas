import * as THREE from 'three';
import {createHalloween} from './halloween.mjs';
import {paletteFor} from './appearance.mjs';
export function createDecorations(scene,camera,locations,appearance={}){
 const theme=appearance.theme||'custom';
 if(theme==='halloween'){const d=createHalloween(scene,camera,locations);return {...d,snapshot:()=>({theme,...d.snapshot()})};}
 const p=paletteFor(appearance),items=[],snowMat=new THREE.MeshStandardMaterial({color:theme==='ocean'?'#effaff':theme==='space'?'#ffe4a3':theme==='custom'?'#fffdf8':p.pink,roughness:.5,transparent:theme==='ocean',opacity:theme==='ocean'?.55:1,emissive:theme==='custom'?'#dfefff':'#c5c4d5',emissiveIntensity:theme==='custom'?.25:.1});
 const starMat=new THREE.MeshStandardMaterial({color:'#ffd97d',roughness:.35,emissive:'#f5b841',emissiveIntensity:.35});
 const anchors=[...locations.values()];
 const count=theme==='custom'?Math.max(18,Math.min(36,anchors.length*4)):Math.max(8,Math.min(24,anchors.length*2));
 for(let i=0;i<count;i++){
  const anchor=anchors[i%anchors.length].position.clone(),g=new THREE.Group();scene.add(g);
  const add=(geo,m,x=0,y=0,z=0)=>{const mesh=new THREE.Mesh(geo,m);mesh.position.set(x,y,z);g.add(mesh);return mesh;};
  const wings=[];
  if(theme==='custom'){
   if(i%4===0){
    const shape=new THREE.Shape();
    for(let k=0;k<10;k++){const a=k*Math.PI/5,r=k%2?.12:.30;if(k)shape.lineTo(Math.sin(a)*r,Math.cos(a)*r);else shape.moveTo(Math.sin(a)*r,Math.cos(a)*r);}
    shape.closePath();
    add(new THREE.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:false}),starMat);
   }else{
    add(new THREE.OctahedronGeometry(.16+(i%3)*.04,0),snowMat);
   }
  }else if(theme==='space'){
   const shape=new THREE.Shape();for(let k=0;k<10;k++){const a=k*Math.PI/5,r=k%2?.14:.34;if(k)shape.lineTo(Math.sin(a)*r,Math.cos(a)*r);else shape.moveTo(Math.sin(a)*r,Math.cos(a)*r);}shape.closePath();add(new THREE.ExtrudeGeometry(shape,{depth:.10,bevelEnabled:false}),snowMat);
  }else if(theme==='ocean'){
   add(new THREE.SphereGeometry(.24+(i%3)*.05,10,8),snowMat);
  }else{
   add(new THREE.SphereGeometry(.08,6,4),snowMat);for(const side of [-1,1]){const w=add(new THREE.SphereGeometry(.23,8,6),snowMat,side*.18);w.scale.set(1,1.2,.18);wings.push(w);}
  }
  items.push({g,anchor,wings,phase:i*.63,isSnow:theme==='custom'&&i%4!==0,orbit:2.6+(i%3)*.9,baseY:5.6+(i%4)*.75});
 }
 let time=0;
 function update(dt){
  time+=dt;
  for(const a of items){
   const t=time*.16+a.phase;
   if(a.isSnow){
    const fall=((time*.45+a.phase)%3.2);
    a.g.position.set(a.anchor.x+Math.sin(t*1.3)*a.orbit,a.anchor.y+a.baseY+1.6-fall,a.anchor.z+Math.cos(t*1.1)*a.orbit);
   }else{
    a.g.position.set(a.anchor.x+Math.sin(t)*3.2,a.anchor.y+6.2+Math.sin(t*1.4)*.6,a.anchor.z+Math.cos(t)*3.0);
    a.wings.forEach((w,i)=>w.rotation.y=Math.sin(time*6+a.phase)*.6*(i?1:-1));
   }
  }
 }
 update(0);
 return {
  update,
  faceCamera(){for(const a of items)a.g.quaternion.copy(camera.quaternion);},
  setLighting(v){snowMat.emissiveIntensity=v==='night'?.75:.2;starMat.emissiveIntensity=v==='night'?1.1:.35;},
  snapshot(){return {theme,objects:items.map(a=>({position:a.g.position.toArray()})),snowflakes:items.filter(a=>a.isSnow).length,pumpkins:0,witchRoofs:0,bats:[],pathObstructions:0};}
 };
}
