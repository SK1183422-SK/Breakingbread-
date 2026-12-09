import React from "react";
import {createRoot, extend} from "@react-three/fiber";
import * as THREE from "three";

// Each contour is traced in the coordinate system of BreakingBread's food photograph.
// Projecting complementary masks onto separate planes preserves every photographic pixel.
const contours = {
  pizza: [
    [[.42,.50],[.50,.39],[.60,.24],[.66,.08],[.69,.052],[.78,.068],[.88,.13],[.95,.235],[.97,.316],[.88,.34],[.78,.374],[.65,.424],[.52,.495]],
    [[.27,.478],[.30,.454],[.337,.448],[.375,.465],[.41,.493],[.444,.505],[.493,.490],[.54,.502],[.571,.533],[.539,.553],[.477,.561],[.44,.546],[.414,.58],[.386,.563],[.351,.531],[.32,.497]]
  ],
  coffee: [
    [[0,0],[1,0],[1,.23],[.923,.327],[.644,.597],[.071,.45],[0,.43]],
    [[0,0],[1,0],[1,.45],[.924,.516],[.642,.764],[.07,.62],[0,.61]]
  ]
};
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
window.THREE=THREE;
extend({Group:THREE.Group,Mesh:THREE.Mesh,PlaneGeometry:THREE.PlaneGeometry,MeshBasicMaterial:THREE.MeshBasicMaterial});

function rgbaLayers(image,kind){
  const size=Math.min(1000,image.naturalWidth),layers=[];
  const paint=(ctx,polygon)=>{
    ctx.beginPath();
    polygon.forEach(([x,y],i)=>i?ctx.lineTo(x*size,y*size):ctx.moveTo(x*size,y*size));
    ctx.closePath();ctx.fill();
  };
  for(let i=0;i<3;i++){
    const canvas=document.createElement("canvas");canvas.width=canvas.height=size;
    const ctx=canvas.getContext("2d");ctx.drawImage(image,0,0,size,size);
    const paths=contours[kind];
    if(i<2){ctx.globalCompositeOperation="destination-in";paint(ctx,paths[i]);}
    ctx.globalCompositeOperation="destination-out";
    if(i===2){paths.forEach(path=>paint(ctx,path));}
    else if(i===1){paint(ctx,paths[0]);}
    layers.push(canvas);
  }
  return layers;
}

function addPhotoSheets(holder,defs,source,kind,prefix){
  const ns="http://www.w3.org/2000/svg";
  const path=points=>"M"+points.map(p=>p.join(" ")).join(" L")+" Z ";
  const [a,b]=contours[kind];
  const paths=[
    path(a),
    kind==="coffee"?path(b)+path(a):path(b),
    "M0 0H1V1H0Z "+(kind==="coffee"?path(b):path(a)+path(b))
  ];
  for(let i=2;i>=0;i--){
    const id=prefix+"-"+i, mask=document.createElementNS(ns,"clipPath");
    mask.id=id;mask.setAttribute("clipPathUnits","objectBoundingBox");
    const shape=document.createElementNS(ns,"path");
    shape.setAttribute("d",paths[i]);shape.setAttribute("clip-rule","evenodd");
    mask.append(shape);defs.append(mask);
    const image=new Image();image.alt="";image.src=source;image.className="sheet sheet-"+i;
    image.style.clipPath="url(#"+id+")";holder.append(image);
  }
}

export function setupSlicePortrait(figure){
  const source=figure.querySelector("img");
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
  svg.setAttribute("width","0");svg.setAttribute("height","0");svg.setAttribute("aria-hidden","true");
  const defs=document.createElementNS(ns,"defs");svg.append(defs);
  const holder=document.createElement("span");holder.className="slice-sheets";
  holder.setAttribute("aria-hidden","true");figure.append(svg,holder);
  addPhotoSheets(holder,defs,source.currentSrc||source.src,"pizza","hero-slice");
  figure.dataset.layered="true";
}

export function setupFoodStudy(dialog,kind){
  const stage=dialog.querySelector(".study-scene"),range=dialog.querySelector("input"),original=stage.querySelector("img");
  const fallback=stage.querySelector(".study-sheets");
  let angle=0,drag=null,root=null,store=null,objects=[],pending=null,prepared=false;
  let current=0,goal=0,raf=0,last=0;
  const quiet=()=>document.documentElement.dataset.siteMotion==="gentle";
  function draw(){
    const offsets=kind==="coffee"?[.30,.02,-.28]:[.32,.18,-.16];
    objects.forEach((mesh,i)=>{
      mesh.position.y=offsets[i]*current;
      mesh.position.x=(kind==="pizza"&&i===0?.12:0)*current;
      mesh.position.z=(2-i)*.12*current;
      mesh.rotation.y=angle;
    });
    fallback.style.setProperty("--spread",current);
    fallback.style.setProperty("--tilt",angle+"rad");
    store?.invalidate();
  }
  function tick(now){
    raf=0;if(!dialog.open)return;
    const dt=last?Math.min(.06,(now-last)/1000):1/60;last=now;
    current=quiet()?goal:goal+(current-goal)*Math.exp(-8*dt);
    if(Math.abs(goal-current)<.001)current=goal;
    draw();if(current!==goal)raf=requestAnimationFrame(tick);else last=0;
  }
  function wake(){if(!raf)raf=requestAnimationFrame(tick);}
  function cssFallback(){
    if(fallback.childElementCount)return;
    addPhotoSheets(fallback,dialog.querySelector("defs"),original.currentSrc||original.src,kind,"study-"+kind);
    stage.dataset.prepared="true";
  }
  async function prepare(){
    if(prepared)return;
    await original.decode();
    cssFallback();prepared=true;
    // Local file origins use the same three photographic masks in CSS perspective.
    if(location.protocol==="file:"&&!original.src.startsWith("data:"))return;
    const canvas=stage.querySelector("canvas");
    const gl=canvas.getContext("webgl2",{alpha:true,antialias:true});
    if(!gl)return;
    const renderer=new THREE.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
    renderer.setClearColor(0,0);root=createRoot(canvas);
    const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
      if(!store)return;store.setSize(w,h,0,0);
      store.camera.zoom=Math.min(w/2.35,h/2.65);store.camera.updateProjectionMatrix();store.invalidate();};
    await root.configure({gl:renderer,orthographic:true,frameloop:"demand",dpr:Math.min(devicePixelRatio,1.5),
      size:{width:stage.clientWidth,height:stage.clientHeight,top:0,left:0},onCreated:state=>{store=state;resize();},
      camera:{position:[0,0,4],zoom:Math.min(stage.clientWidth/2.35,stage.clientHeight/2.65),near:.1,far:10}});
    const layers=rgbaLayers(original,kind);
    root.render(<group>{layers.map((layer,i)=>{
      const map=new THREE.CanvasTexture(layer);map.colorSpace=THREE.SRGBColorSpace;
      return <mesh key={i} ref={mesh=>{if(mesh){objects[i]=mesh;draw();if(objects.filter(Boolean).length===3)stage.dataset.webgl="true";}}} renderOrder={3-i}>
        <planeGeometry args={[2,2]}/><meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false}/>
      </mesh>;
    })}</group>);
    new ResizeObserver(resize).observe(stage);
    canvas.addEventListener("webglcontextlost",()=>{delete stage.dataset.webgl;});
  }
  range.oninput=()=>{goal=Number(range.value)/100;wake();};
  stage.onpointerdown=e=>{if(e.isPrimary&&e.button===0){drag={x:e.clientX,angle};stage.setPointerCapture(e.pointerId);}};
  stage.onpointermove=e=>{if(drag){angle=clamp(drag.angle+(e.clientX-drag.x)/410,-.38,.38);draw();}};
  stage.onlostpointercapture=()=>{drag=null;};
  stage.onkeydown=e=>{if(["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();angle=clamp(angle+(e.key==="ArrowLeft"?-.07:.07),-.38,.38);draw();}};
  dialog.querySelector("[data-close]").onclick=()=>dialog.close();
  dialog.addEventListener("close",()=>{cancelAnimationFrame(raf);raf=0;last=0;});
  return ()=>{
    dialog.showModal();current=0;goal=1;range.value="100";angle=0;cssFallback();
    if(!pending)pending=prepare().catch(()=>{delete stage.dataset.webgl;pending=null;});
    wake();
  };
}
