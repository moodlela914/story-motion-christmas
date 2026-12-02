import {createInterior} from './interior.mjs';
import {fitOverview,placeOverviewLabels,projectIslandBounds} from './overview-labels.mjs';
import {createSeascape} from './seascape.mjs';
import {layoutFor,bridgeStylesFor,connectionsFor} from './world.mjs';
import {createBridges} from './bridges.mjs';
import {createDecorations} from './decorations.mjs';
import {paletteFor} from './appearance.mjs';
import * as THREE from 'three';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {CSS2DRenderer,CSS2DObject} from '../vendor/CSS2DRenderer.js';
import {buildNetwork,pointAt} from './navigation.mjs';
import {createResidents} from './residents.mjs';
export function createScene(host,data,{onSelect,onFailure,onHost,onResident,onFocus}){
 const ISLAND_LAYOUT=layoutFor(data.courses.length),palette=paletteFor(data.appearance);const mapExtent=Math.max(...ISLAND_LAYOUT.map(n=>Math.hypot(n.x,n.z)+n.radius)),mapWidth=Math.max(83,mapExtent*2.8);
 host.dataset.dense=String(data.courses.length>8);
 const scene=new THREE.Scene(),renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(palette.water);
 // Labels and character prompts overlay the canvas; their wheel input must reach OrbitControls too.
 host.addEventListener('wheel',e=>{if(e.target===renderer.domElement)return;renderer.domElement.dispatchEvent(new WheelEvent('wheel',{deltaX:e.deltaX,deltaY:e.deltaY,deltaZ:e.deltaZ,deltaMode:e.deltaMode,clientX:e.clientX,clientY:e.clientY,ctrlKey:e.ctrlKey,shiftKey:e.shiftKey,altKey:e.altKey,metaKey:e.metaKey,cancelable:true,bubbles:false}));e.preventDefault();},{passive:false});
 host.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-label','拖曳旋轉課程群島，或使用課程清單選取');
 const leaders=document.createElementNS('http://www.w3.org/2000/svg','svg');leaders.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:hidden';leaders.setAttribute('aria-hidden','true');host.appendChild(leaders);const labelRenderer=new CSS2DRenderer();labelRenderer.domElement.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden';host.appendChild(labelRenderer.domElement);
 const camera=new THREE.OrthographicCamera(-40,40,30,-30,.1,Math.max(250,mapExtent*5));const cameraOffset=new THREE.Vector3(40,57,66).multiplyScalar(Math.max(1,mapExtent/35));camera.position.copy(cameraOffset).add(new THREE.Vector3(0,3,0));camera.lookAt(0,3,0);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enablePan=false;controls.enableDamping=true;controls.dampingFactor=.08;controls.minZoom=.2;controls.maxZoom=Math.max(12,mapWidth/8);controls.minPolarAngle=.2;controls.maxPolarAngle=Math.PI/2.6;controls.target.set(0,3,0);controls.update();
 const ambient=new THREE.HemisphereLight(0xfff5e4,0xa3b8b2,1.95);scene.add(ambient);const sun=new THREE.DirectionalLight(0xfff7ef,2.5);sun.position.set(-30,55,22);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-mapExtent*1.25,right:mapExtent*1.25,top:mapExtent*1.25,bottom:-mapExtent*1.25,near:1,far:Math.max(140,mapExtent*5)});sun.shadow.bias=-.001;scene.add(sun);
 const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.84,flatShading:true,...extra});
 const cream=mat('#fff7ea'),rock=mat(palette.rock),grass=mat(palette.grass),wood=mat('#b38b6d'),green=mat('#1e5d49'),green2=mat('#2f745c'),snow=mat('#fffdf9'),pink=mat(palette.pink),white=mat('#fffdf7'),dark=mat('#33474d'),teal=mat('#266559'),crimson=mat('#c94c42'),gold=mat('#ebb854');
 const warm=new THREE.MeshStandardMaterial({color:0xffe4a1,emissive:0xffd27c,emissiveIntensity:.15});const lamps=[];
 const water=new THREE.MeshBasicMaterial({color:palette.water});const ocean=new THREE.Mesh(new THREE.PlaneGeometry(Math.max(500,mapExtent*10),Math.max(500,mapExtent*10)),water);ocean.rotation.x=-Math.PI/2;ocean.position.y=-1.25;scene.add(ocean);const shadowOcean=new THREE.Mesh(new THREE.PlaneGeometry(Math.max(150,mapExtent*4),Math.max(150,mapExtent*4)),new THREE.ShadowMaterial({color:0x2b4052,opacity:.15}));shadowOcean.rotation.x=-Math.PI/2;shadowOcean.position.y=-1.24;shadowOcean.receiveShadow=true;scene.add(shadowOcean);
 const mesh=(parent,geo,material,x=0,y=0,z=0)=>{let m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
 const box=(p,w,h,d,m,x=0,y=0,z=0)=>mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);
 const cyl=(p,r1,r2,h,m,x=0,y=0,z=0,n=8)=>mesh(p,new THREE.CylinderGeometry(r1,r2,h,n),m,x,y,z);
 const ball=(p,r,m,x=0,y=0,z=0)=>mesh(p,new THREE.IcosahedronGeometry(r,1),m,x,y,z);
 const cone=(p,r,h,m,x=0,y=0,z=0)=>mesh(p,new THREE.ConeGeometry(r,h,7),m,x,y,z);
 const torus=(p,r,t,m,x=0,y=0,z=0)=>mesh(p,new THREE.TorusGeometry(r,t,6,20),m,x,y,z);
 const lamp=(p,x,z)=>{cyl(p,.06,.08,1.9,dark,x,1.25,z);cyl(p,.2,.11,.15,crimson,x,2.22,z);ball(p,.18,warm,x,2.45,z);lamps.push(p);};
 function gift(p,x,z,c1=crimson,c2=gold,s=1){const g=new THREE.Group();g.position.set(x,.45,z);g.scale.setScalar(s);p.add(g);box(g,.55,.45,.55,c1,0,.22,0);box(g,.58,.1,.12,c2,0,.25,0);box(g,.12,.1,.58,c2,0,.25,0);box(g,.58,.12,.58,snow,0,.46,0);}
 function tree(p,x,z,type=0,scale=1){const g=new THREE.Group();g.position.set(x,.25,z);g.scale.setScalar(scale);p.add(g);cyl(g,.09,.14,1.0,wood,0,.5);cone(g,.72,1.25,green,0,1.25);cone(g,.55,1.05,green2,0,1.88);cone(g,.36,.75,type===2?snow:green,0,2.38);if(type===1){ball(g,.12,gold,0,2.85,0);ball(g,.08,crimson,.32,1.15,.22);ball(g,.08,gold,-.28,1.55,.22);}}
 function island(x,z,r,accent,elevation=0){const g=new THREE.Group();g.position.set(x,elevation,z);g.userData.radius=r;g.userData.elevation=elevation;g.userData.walkRadius=Math.max(3.35,r*.75);scene.add(g);const depth=elevation+1.45;cyl(g,r*.98,r*1.08,depth,rock,0,.2-depth/2,0,7);for(let band=1;band<(elevation>2?3:2);band++){const t=band/3,rad=r*(.98+.1*t);cyl(g,rad+.01,rad+.02,.10,cream,0,.2-depth*t,0,7);}cyl(g,r,r,.25,accent,0,.14,0,7);g.userData.land=cyl(g,r*.98,r*.99,.2,grass,0,.35,0,7);cyl(g,r*1.17,r*1.15,.045,mat('#d5e6ef'),0,-1.20-elevation,0,7);return g;}
 function book(p,x,y,z,color=crimson){box(p,1.05,.18,.8,color,x,y,z);box(p,.9,.12,.78,white,x,y+.13,z);box(p,1.05,.06,.8,color,x,y+.22,z);}
 function bench(p,x,z){box(p,1.3,.15,.45,wood,x,.75,z);box(p,1.3,.5,.12,wood,x,1,z-.2);for(const dx of [-.45,.45])box(p,.1,.65,.3,dark,x+dx,.35,z);}
 function house(p,color=crimson){box(p,2.5,1.9,2.2,cream,0,1.4,0);const roof=cone(p,2.15,1.15,color,0,2.92);roof.rotation.y=Math.PI/4;const snowCap=cone(p,1.25,.55,snow,0,3.25);snowCap.rotation.y=Math.PI/4;box(p,.68,1.2,.08,green,0,1.05,1.15);for(const x of [-.82,.82])box(p,.46,.56,.08,warm,x,1.6,1.15);}
 const locations=new Map(),labels=[],buildingLabels=[],pickables=[],animated=[];
 const mainLayout=ISLAND_LAYOUT[0],center=island(mainLayout.x,mainLayout.z,mainLayout.radius,crimson,mainLayout.elevation);locations.set('center',center);const centerLandmarkStart=center.children.length;
 // 中央島：雙塔耶誕放映總部與燈塔掃光
 cyl(center,2.5,2.8,.2,cream,0,.55,0,12);cyl(center,1.05,1.4,.5,white,0,.9,0);cyl(center,.7,1.0,4.8,white,0,3.4,0);
 for(const y of [1.65,3.0,4.35])cyl(center,.84,.88,.22,y===3.0?green:crimson,0,y,0);
 cyl(center,1.2,1.2,.3,green,0,6.05);cyl(center,.7,.7,.8,warm,0,6.6);cone(center,1.32,.72,crimson,0,7.32);cone(center,.7,.4,snow,0,7.55);
 const halo=torus(center,1.08,.08,gold,0,8.25,0);animated.push({obj:halo,kind:'halo'});cone(center,.35,.82,gold,0,8.2,0);
 center.children.slice(centerLandmarkStart).forEach(o=>o.traverse(m=>{if(m.isMesh)m.userData.building='center';}));
 tree(center,-3.0,-1.0,1,1.05);tree(center,3.0,-1.0,1,1.0);gift(center,-1.9,1.8,crimson,gold,1);gift(center,1.9,1.8,green,gold,.9);bench(center,-2.1,-2.2);bench(center,2.1,-2.2);lamp(center,-3.3,1.5);lamp(center,3.3,1.5);

 const accents=[gold,crimson,green,teal,crimson,gold,green];
 for(let i=0;i<data.courses.length;i++){
  const layout=ISLAND_LAYOUT[i+1],g=island(layout.x,layout.z,layout.radius,accents[i%accents.length],layout.elevation);
  g.rotation.y=[.12,-.22,.28,-.1,.2,-.3,.08][i%7];locations.set(data.courses[i].id,g);const landmarkStart=g.children.length;
  if(i%5===0){
   // 島1：14,400 畫格密碼島 — 手翻書畫架塔與巨大鉛筆亭
   cyl(g,1.5,1.7,.35,cream,0,.65);
   for(let f=0;f<4;f++){const page=box(g,1.7,.14,1.25,f%2?white:cream,0,1.0+f*.22,0);page.rotation.y=f*.18;}
   cyl(g,.32,.32,2.8,gold,.45,2.6,-.35,6);cone(g,.32,.7,cream,.45,4.35,-.35);cone(g,.11,.25,dark,.45,4.68,-.35);
   box(g,.25,2.4,1.7,crimson,-.75,2.2,.1);box(g,.1,1.7,1.3,white,-.6,2.2,.1);
   book(g,-1.35,.65,1.25,green);
  }else if(i%5===1){
   // 島2：迪士尼經典創舉島 — 復古蒸氣汽船與膠捲放映亭
   const hull=cyl(g,1.45,1.05,.65,crimson,0,.85,0,8);hull.scale.set(.85,1,1.45);
   box(g,1.65,1.35,1.75,cream,0,1.8,0);box(g,1.85,.22,1.95,snow,0,2.55,0);
   for(const x of [-.42,.42])cyl(g,.2,.24,1.3,dark,x,3.2,-.2);
   torus(g,.65,.1,gold,0,2.05,1.0);ball(g,.16,crimson,0,2.05,1.0);
   torus(g,.5,.08,green,0,1.7,-.95);
  }else if(i%5===2){
   // 島3：吉卜力人文共鳴島 — 朱紅木造鐘樓與樂音風鈴亭
   box(g,2.15,1.85,2.0,cream,0,1.4,0);
   box(g,.65,1.15,.08,wood,0,1.0,1.03);
   const r1=cone(g,1.9,.85,crimson,0,2.75);r1.rotation.y=Math.PI/4;
   box(g,1.3,1.1,1.3,wood,0,3.45,0);
   const r2=cone(g,1.35,.8,crimson,0,4.35);r2.rotation.y=Math.PI/4;
   cone(g,.75,.45,snow,0,4.65);
   ball(g,.24,gold,0,3.45,.78);
  }else if(i%5===3){
   // 島4：皮克斯 3D 科技島 — 跳跳檯燈與光影立方塔
   cyl(g,1.35,1.55,.32,teal,0,.62);
   box(g,1.25,1.25,1.25,crimson,0,1.45,0);
   const cube=box(g,.9,.9,.9,gold,0,2.75,0);cube.rotation.set(.4,.6,.2);animated.push({obj:cube,kind:'halo'});
   const arm1=cyl(g,.08,.08,1.7,dark,-1.05,1.65,.2);arm1.rotation.z=-.35;
   const arm2=cyl(g,.07,.07,1.4,dark,-.55,2.75,.2);arm2.rotation.z=.55;
   const shade=cone(g,.55,.65,green,-.05,3.2,.2);shade.rotation.z=Math.PI*.75;
   ball(g,.2,warm,.12,3.0,.2);
  }else{
   // 島5：時間軸與讀寫策展島 — 星軌時間軸五碑與策展拱門
   const heights=[1.0,1.45,1.95,2.45,3.0];
   const colors=[dark,crimson,teal,gold,green];
   for(let k=0;k<5;k++){
    const px=-1.5+k*.75,h=heights[k];
    box(g,.46,h,.65,colors[k],px,.48+h/2,0);
    box(g,.52,.1,.72,snow,px,.48+h+.05,0);
   }
   const arch=torus(g,1.65,.11,gold,0,2.2,-.55);arch.scale.set(1.1,1,1);
   ball(g,.25,warm,0,3.95,-.55);
  }
  g.children.slice(landmarkStart).forEach(o=>o.traverse(m=>{if(m.isMesh)m.userData.building=data.courses[i].id;}));
  tree(g,-2.0,-1.1,i%2?1:2,.82);tree(g,2.0,-1.1,1,.72);lamp(g,-2.2,1.15);lamp(g,2.2,1.15);gift(g,-1.6,1.5,i%2?green:crimson,gold,.75);
 }
 const nodes=[...locations].map(([id,g])=>({id,x:g.position.x,z:g.position.z,radius:g.userData.radius,height:g.position.y+.49,elevation:g.position.y,walkRadius:g.userData.walkRadius}));
 const connections=connectionsFor(data.courses.length),styles=bridgeStylesFor(connections.length),network=buildNetwork(nodes,connections.map((edge,i)=>[...edge,styles[i]])),walkSurfaces=[];
 const pathMat=mat('#f3e3c6');for(const n of nodes){const ring=mesh(scene,new THREE.RingGeometry(n.walkRadius-.3,n.walkRadius+.3,72),pathMat,n.x,n.height,n.z);ring.rotation.x=-Math.PI/2;walkSurfaces.push(ring);}
 const bridgeView=createBridges(scene,network);walkSurfaces.push(...bridgeView.surfaces);
 const residents=createResidents(scene,network,data.residents,{onResident,onHost});
 pickables.push(...residents.pickables);
 function inspectWalkways(){scene.updateMatrixWorld(true);const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),bridges=[];for(const p of network.paths.filter(p=>p.kind==='bridge')){const ends=[];for(const [key,point]of [[p.from,p.points[0]],[p.to,p.points.at(-1)]]){const g=locations.get(network.vertices[key].island),dx=p.points.at(-1).x-p.points[0].x,dz=p.points.at(-1).z-p.points[0].z;let hits=0;for(const width of [-(p.width||1.2)*.45,0,(p.width||1.2)*.45]){ray.set(new THREE.Vector3(point.x+dz/Math.hypot(dx,dz)*width,30,point.z-dx/Math.hypot(dx,dz)*width),down);if(ray.intersectObject(g.userData.land,false).length)hits++;}ends.push({island:network.vertices[key].island,landHits:hits,samples:3});}bridges.push({from:p.from,to:p.to,ends});}let supported=0,samples=0;const gaps=[];const surfaces=[...walkSurfaces,...[...locations.values()].map(g=>g.userData.land)];for(const p of network.paths){for(let d=0;d<=p.length;d+=.35){const pt=pointAt(p,d).point;ray.set(new THREE.Vector3(pt.x,30,pt.z),down);samples++;const hit=ray.intersectObjects(surfaces,false)[0];if(hit&&Math.abs(hit.point.y-pt.y)<.32)supported++;else gaps.push({path:p.style?.id||p.island,point:pt,surfaceY:hit?.point.y});}}return {bridges,supported,samples,gaps};}
 for(const [x,z,r,h] of [[-29,3,2.5,.5],[-13,-28,2.1,1.8],[31,-6,3.1,.35],[0,31,2.7,.9]]){const factor=Math.max(1,mapExtent/27);let g=island(x*factor,z*factor,r,cream,h);tree(g,-.7,0,1,.75);tree(g,.7,-.4,2,.7);}

 const halloween=createDecorations(scene,camera,locations,data.appearance);
 const environment=createSeascape(scene,locations);
 const waveMat=mat('#eaf4f8');for(let i=0;i<45;i++){let x=Math.sin(i*5.13)*37,z=Math.cos(i*2.71)*32;if([...locations.values()].some(g=>Math.hypot(x-g.position.x,z-g.position.z)<6))continue;box(scene,1.1+(i%3)*.4,.015,.055,waveMat,x,-1.2,z);}
 function courseNameFor(id){return data.courses.find(c=>c.id===id)?.name||data.center.name;}
 for(const [id,g]of locations){g.userData.islandId=id;g.traverse(o=>{if(o.isMesh){o.userData.island=id;pickables.push(o)}});const button=document.createElement('button');button.title=id==='center'?data.center.name:courseNameFor(id);button.setAttribute('aria-label',button.title);button.className='island-label'+(id==='center'?' center':'');button.dataset.island=id;const course=data.courses.find(c=>c.id===id);const plate=document.createElement('span');plate.className='island-name-plate';const number=document.createElement('b');number.textContent=id==='center'?'✦':String(course.order).padStart(2,'0');plate.append(number,document.createTextNode(id==='center'?data.center.name:course.name));button.append(plate);button.addEventListener('click',e=>{e.stopPropagation();focusIsland(id)});const object=new CSS2DObject(button);object.position.set(0,id==='center'?10.2:[6.8,6.6,6.8,6.6,6.6][data.courses.findIndex(c=>c.id===id)%5],0);g.add(object);labels.push({id,object,button});}
 for(const [id,g]of locations){const button=document.createElement('button');button.className='building-label';button.dataset.building=id;button.innerHTML=id==='center'?'<span>進入備課室 ↗</span>':'<span>教材 ↗</span>';button.setAttribute('aria-label',id==='center'?'點選中央主建築進入3D備課室':'點選主建築閱讀詳細教材');button.addEventListener('click',e=>{e.stopPropagation();enterBuilding(id);});const object=new CSS2DObject(button);object.position.set(0,id==='center'?10.2:[6.8,6.6,6.8,6.6,6.6][data.courses.findIndex(c=>c.id===id)%5],0);g.add(object);buildingLabels.push({id,object,button});}
 let reduced=false,frame=null,flight=null,selected=null,light='day',theme='morning',elapsed=0,last=0,rendering=false,shadowElapsed=0;
 let layoutKey='',overviewNeedsSpace='fit';
 function layoutLabels(){labels.forEach(l=>l.button.style.visibility=selected?'hidden':'visible');buildingLabels.forEach(l=>l.button.style.visibility=l.id===selected?'visible':'hidden');if(selected){if(layoutKey!==selected){leaders.replaceChildren();layoutKey=selected;}return;}const w=host.clientWidth,h=host.clientHeight;const key=[w,h,selected,camera.zoom,...camera.matrixWorld.elements].map(n=>typeof n==='number'?n.toFixed(3):n).join(',');if(key===layoutKey)return;layoutKey=key;const entries=labels.map(l=>{const p=l.object.getWorldPosition(new THREE.Vector3()).project(camera);return {...l,w:l.button.querySelector('.island-name-plate').offsetWidth,h:l.button.querySelector('.island-name-plate').offsetHeight,rawX:(p.x+1)*w/2,rawY:(-p.y+1)*h/2};}).sort((a,b)=>a.id===selected?-1:b.id===selected?1:a.rawY-b.rawY);placeOverviewLabels(entries,w,h);
 leaders.replaceChildren();for(const l of entries){l.button.style.left=`${l.x-l.rawX}px`;l.button.style.top=`${l.y-l.rawY}px`;}}

 const personLines=document.createElementNS('http://www.w3.org/2000/svg','g');
 function layoutPeople(){if(!selected){residents.labels.forEach(l=>l.button.style.visibility='hidden');personLines.replaceChildren();return;}const selectedIsland=locations.get(selected);const w=host.clientWidth,h=host.clientHeight,hostRect=host.getBoundingClientRect(),occupied=[];const rectFor=e=>{const r=e.getBoundingClientRect();return{x:r.left-hostRect.left,y:r.top-hostRect.top,w:r.width,h:r.height};};
 for(const l of [...labels,...buildingLabels])if(l.button.style.visibility!=='hidden')occupied.push(rectFor(l.button));for(const el of host.parentElement.querySelectorAll('.map-guide,.overview,.map-heading')){const r=rectFor(el);if(r.y<h&&r.y+r.h>0)occupied.push(r);}
 const entries=[...residents.labels].sort((a,b)=>Number(b.actor.hover)-Number(a.actor.hover));if(!personLines.isConnected)leaders.appendChild(personLines);personLines.replaceChildren();
 for(const l of entries){const position=l.actor.g.position;const isHost=l.button.dataset.hostIsland;const near= Math.hypot(position.x-selectedIsland.position.x,position.z-selectedIsland.position.z)<selectedIsland.userData.radius+.7;if((isHost&&isHost!==selected)||!near){l.button.style.visibility='hidden';continue;}const p=l.object.getWorldPosition(new THREE.Vector3()).project(camera),rawX=(p.x+1)*w/2,rawY=(-p.y+1)*h/2;const bw=l.button.offsetWidth,bh=l.button.offsetHeight;if(p.z>1||rawX<-30||rawX>w+30||rawY<-30||rawY>h+30){l.button.style.visibility='hidden';continue;}l.button.style.visibility='visible';
 const fits=(x,y)=>x>=bw/2+3&&x<=w-bw/2-3&&y>=bh/2+6&&y<=h-bh/2-8&&!occupied.some(r=>x-bw/2<r.x+r.w+2&&x+bw/2>r.x-2&&y-bh/2<r.y+r.h+2&&y+bh/2>r.y-2);
 let choices=[];for(const dy of [0,-24,24,-48,48,-72,72])for(const dx of [0,-25,25,-50,50,-75,75]){let x=rawX+dx,y=rawY+dy;if(fits(x,y))choices.push({x,y,cost:Math.hypot(dx,dy)});}
 if(!choices.length)for(let y=bh/2+8;y<h-bh/2-10;y+=12)for(let x=bw/2+6;x<w-bw/2-5;x+=12)if(fits(x,y))choices.push({x,y,cost:Math.hypot(x-rawX,y-rawY)});
 choices.sort((a,b)=>a.cost-b.cost);const best=choices[0]||{x:Math.max(bw/2+3,Math.min(w-bw/2-3,rawX)),y:Math.max(bh/2+8,Math.min(h-bh/2-8,rawY))};l.button.style.left=`${best.x-rawX}px`;l.button.style.top=`${best.y-rawY}px`;occupied.push({x:best.x-bw/2,y:best.y-bh/2,w:bw,h:bh});

 }
 }
 function render(now=0){frame=null;rendering=true;const dt=Math.min((now-last)/1000,.05)||0;last=now;if(interior.active){renderer.shadowMap.autoUpdate=true;interior.render(dt,reduced);renderer.shadowMap.autoUpdate=false;rendering=false;if(!reduced)frame=requestAnimationFrame(render);return;}if(!reduced&&!flight){elapsed+=dt;shadowElapsed+=dt;if(shadowElapsed>.8){renderer.shadowMap.needsUpdate=true;shadowElapsed=0;}residents.update(dt);halloween.update(dt);environment.update(dt);animated.forEach(({obj,kind,base})=>{if(kind==='boat')obj.position.y=base+Math.sin(elapsed*.8+obj.position.x)*.07;if(kind==='halo')obj.rotation.y=elapsed*.2;if(kind==='gear')obj.rotation.z=elapsed*.12;});}if(flight&&!reduced){const t=Math.min((performance.now()-flight.start)/650,1),s=t*t*t*(10+t*(-15+6*t));controls.target.lerpVectors(flight.targetFrom,flight.targetTo,s);const orbit=new THREE.Spherical(THREE.MathUtils.lerp(flight.orbitFrom.radius,flight.orbitTo.radius,s),THREE.MathUtils.lerp(flight.orbitFrom.phi,flight.orbitTo.phi,s),THREE.MathUtils.lerp(flight.orbitFrom.theta,flight.orbitTo.theta,s));camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(orbit));camera.zoom=Math.exp(THREE.MathUtils.lerp(Math.log(flight.zoomFrom),Math.log(flight.zoomTo),s));camera.updateProjectionMatrix();if(t===1){camera.position.copy(flight.to);controls.target.copy(flight.targetTo);camera.zoom=flight.zoomTo;flight=null;controls.enableDamping=!reduced;}}controls.update();if(!selected&&!flight&&overviewNeedsSpace){fitOverview(camera,controls,locations,host.clientWidth,host.clientHeight);if(overviewNeedsSpace==='fit')fitOverview(camera,controls,locations,host.clientWidth,host.clientHeight,true);else{camera.zoom*=.90;camera.updateProjectionMatrix();fitOverview(camera,controls,locations,host.clientWidth,host.clientHeight);}overviewNeedsSpace=false;}halloween.faceCamera();renderer.render(scene,camera);labelRenderer.render(scene,camera);layoutLabels();layoutPeople();rendering=false;if(!reduced||flight)frame=requestAnimationFrame(render);}
 function invalidate(){if(frame===null&&!rendering)frame=requestAnimationFrame(render);}
 function resize(){const w=host.clientWidth,h=host.clientHeight;const worldWidth=mapWidth*(w<500?76/83:w<800?79/83:1);camera.left=-worldWidth/2;camera.right=worldWidth/2;camera.top=worldWidth/(w/h)/2;camera.bottom=-camera.top;if(!selected){camera.zoom=1;overviewNeedsSpace='fit';}layoutKey='';camera.updateProjectionMatrix();renderer.setSize(w,h);labelRenderer.setSize(w,h);invalidate();}new ResizeObserver(resize).observe(host);
 controls.addEventListener('change',invalidate);controls.addEventListener('start',()=>{flight=null;controls.enableDamping=!reduced;});
 function clearOrbitInertia(){const position=camera.position.clone(),target=controls.target.clone(),zoom=camera.zoom;controls.enableDamping=false;controls.update();camera.position.copy(position);controls.target.copy(target);camera.zoom=zoom;controls.update();}
 function fly(target,zoom,position=null,kind='island'){const destination=position||target.clone().add(cameraOffset.clone());clearOrbitInertia();if(reduced){controls.target.copy(target);camera.position.copy(destination);camera.zoom=zoom;camera.updateProjectionMatrix();controls.update();flight=null;}else{const orbitFrom=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)),orbitTo=new THREE.Spherical().setFromVector3(destination.clone().sub(target));orbitTo.theta=orbitFrom.theta+Math.atan2(Math.sin(orbitTo.theta-orbitFrom.theta),Math.cos(orbitTo.theta-orbitFrom.theta));flight={kind,start:performance.now(),from:camera.position.clone(),to:destination.clone(),targetFrom:controls.target.clone(),targetTo:target.clone(),orbitFrom,orbitTo,zoomFrom:camera.zoom,zoomTo:zoom};}invalidate();}
 function bestOverview(){const target=new THREE.Vector3(0,3,0),preview=camera.clone();preview.position.copy(target).add(cameraOffset.clone());preview.zoom=1;preview.lookAt(target);preview.updateProjectionMatrix();preview.updateMatrixWorld(true);fitOverview(preview,{target},locations,host.clientWidth,host.clientHeight,true);return {target,position:preview.position.clone(),zoom:preview.zoom};}
 function overview(){if(interior.active)leaveInterior();const pose=bestOverview();selected=null;overviewNeedsSpace=false;labels.forEach(l=>l.button.classList.remove('selected'));onFocus?.(null);fly(pose.target,pose.zoom,pose.position,'overview');}
 const interior=createInterior(renderer,host,{appearance:data.appearance,onMaterial:()=>onSelect('center'),onExit:leaveInterior,onInvalidate:invalidate});
 function leaveInterior(){interior.leave();controls.enabled=true;labelRenderer.domElement.hidden=false;leaders.style.display='';onFocus?.('center');invalidate();}
 function enterBuilding(id){if(id!=='center'){onSelect(id);return;}interior.enter();controls.enabled=false;flight=null;labelRenderer.domElement.hidden=true;leaders.style.display='none';onFocus?.('interior');invalidate();}
 const pointer=new THREE.Vector2(),raycaster=new THREE.Raycaster();let down=null;renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};});renderer.domElement.addEventListener('pointerup',e=>{if(!down)return;if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>6){if(!selected){overviewNeedsSpace=true;invalidate();}return;}if(interior.active){interior.pick(e);return;}const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(pickables,false)[0];if(hit?.object.userData.resident)onResident?.(hit.object.userData.resident);else if(hit?.object.userData.host)onHost?.();else if(hit){const id=hit.object.userData.island;if(selected===id&&hit.object.userData.building===id)enterBuilding(id);else focusIsland(id);}});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(frame)cancelAnimationFrame(frame);onFailure?.();});
 function focusIsland(id){if(interior.active)leaveInterior();const g=locations.get(id);if(!g)return;selected=id;labels.forEach(l=>l.button.classList.toggle('selected',l.id===id));onFocus?.(id);const phone=host.clientWidth<500,target=g.position.clone();target.y+=id==='center'?1.5:1;const zoom=(camera.right-camera.left)*(id==='center'?(phone?.72:.36):(phone?.82:.46))/(g.userData.radius*2);fly(target,Math.min(controls.maxZoom,zoom));requestAnimationFrame(()=>{if(selected===id&&!document.querySelector('#panel:not([hidden]),dialog[open]'))buildingLabels.find(l=>l.id===id)?.button.focus({preventScroll:true});});}resize();invalidate();return {overview,select(id){if(interior.active&&id==='center')return;focusIsland(id);},setTheme(t){theme=t;layoutKey='';const color=t==='night'?palette.night:t==='mist'?palette.mist:palette.water;water.color.set(color);renderer.setClearColor(color);waveMat.color.set(t==='night'?'#4e6d88':'#eaf4f8');invalidate();},setLighting(v){renderer.shadowMap.needsUpdate=true;light=v;const night=v==='night';ambient.intensity=night?1.65:v==='dusk'?1.8:1.95;sun.intensity=night?.7:v==='dusk'?1.6:2.5;sun.color.set(night?'#d5e3f7':v==='dusk'?'#ffd39b':'#fff2e2');sun.position.set(night?-25:-30,night?35:55,v==='dusk'?-20:22);warm.emissiveIntensity=night?2.8:v==='dusk'?1.1:.15;halloween.setLighting(v);environment.setLighting(v);invalidate();},setReduced(v){renderer.shadowMap.needsUpdate=true;reduced=v;controls.enableDamping=!v;if(v){residents.pause();if(flight){camera.position.copy(flight.to);controls.target.copy(flight.targetTo);camera.zoom=flight.zoomTo;camera.updateProjectionMatrix();}flight=null;if(frame){cancelAnimationFrame(frame);frame=null;}animated.forEach(a=>{if(a.kind==='boat')a.obj.position.y=a.base;});}invalidate();},inspectWalkways,getDiagnostics(){return {transition:flight?.kind||null,target:controls.target.toArray(),labelAnchors:labels.map(l=>{const p=l.object.getWorldPosition(new THREE.Vector3()).project(camera);return {id:l.id,x:(p.x+1)*host.clientWidth/2,y:(1-p.y)*host.clientHeight/2};}),labelSafeBounds:projectIslandBounds(locations,camera,host.clientWidth,host.clientHeight),interior:interior.snapshot(),environment:environment.snapshot(),islandLayout:nodes.map(n=>({...n})),bridges:bridgeView.summary(),decorations:halloween.snapshot(),halloween:halloween.snapshot(),residents:residents.snapshot(),hosts:residents.hostSnapshot(),selected,islands:locations.size,labels:labels.length,reduced,theme,light,camera:camera.position.toArray(),zoom:camera.zoom};}};
}
