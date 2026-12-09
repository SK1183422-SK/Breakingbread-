import React, { Component, useLayoutEffect, useMemo, useRef } from "react";
import { createRoot, extend, getRootState, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import roomMap from "../assets/kitchen-light.webp";
const site=document.documentElement.dataset.site;
const studio=site==="studio";


// The existing menu and counter scripts use the same Three instance as the hero.
window.THREE = THREE;
extend({HemisphereLight:THREE.HemisphereLight,DirectionalLight:THREE.DirectionalLight,Group:THREE.Group,Mesh:THREE.Mesh,PlaneGeometry:THREE.PlaneGeometry,MeshBasicMaterial:THREE.MeshBasicMaterial});



function Tabletop({ coffee, playback }) {
  const arrangements = useMemo(() => window.buildKitchenModels(), []);
  const {gl,scene,invalidate,viewport} = useThree();
  const shadow = useMemo(() => {
    const c=document.createElement("canvas");c.width=c.height=128;
    const ctx=c.getContext("2d"), gradient=ctx.createRadialGradient(64,64,2,64,64,64);
    gradient.addColorStop(0,"rgba(42,20,8,.42)");gradient.addColorStop(.42,"rgba(42,20,8,.26)");gradient.addColorStop(1,"rgba(42,20,8,0)");
    ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);
  },[]);
  useLayoutEffect(()=>{
    // Prefiltered from Three's RoomEnvironment at build time. The brightest texel is four linear units.
    const env=new THREE.TextureLoader().load(roomMap,texture=>{scene.environment=texture;invalidate();});
    env.mapping=THREE.CubeUVReflectionMapping;env.colorSpace=THREE.SRGBColorSpace;
    env.flipY=false;env.generateMipmaps=false;env.minFilter=THREE.LinearFilter;
    scene.environmentIntensity=2.4;
    playback.redraw=invalidate;
    const lost=()=>playback.host.removeAttribute("data-live");
    gl.domElement.addEventListener("webglcontextlost",lost);
    invalidate();
    return ()=>{gl.domElement.removeEventListener("webglcontextlost",lost);env.dispose();shadow.dispose();};
  },[gl,scene,invalidate,playback,shadow]);
  const groups=useRef([]);
  const up=useMemo(()=>new THREE.Vector3(),[]);
  useFrame(({camera,size:frameSize})=>{
    const height=viewport.height, width=viewport.width;
    const size=Math.min(width/(studio?3.74:3.95),height/(studio?2.6:3.70),1.85);
    up.set(0,1,0).applyQuaternion(camera.quaternion);
    arrangements.forEach(({root,animate},i)=>{
      const holder=groups.current[i],offset=playback.position-i;
      holder.visible=studio?(i===playback.to||i===playback.previous):Math.abs(offset)<1.005;
      if(!holder.visible)return;
      holder.position.copy(up).multiplyScalar(studio?0:offset*height);
      holder.scale.setScalar(size);
      root.rotation.y=playback.angle;
      animate(playback.time,playback.layers);
    });
    if(studio && playback.wipe<1 && playback.previous!==playback.to){
      const edge=Math.round(frameSize.width*(1-playback.wipe));
      gl.setScissorTest(true);
      for(const [i,x,w] of [[playback.previous,0,edge],[playback.to,edge,frameSize.width-edge]]){
        groups.current.forEach((holder,j)=>holder.visible=i===j);
        gl.setScissor(x,0,w,frameSize.height);gl.render(scene,camera);
      }
      gl.setScissorTest(false);
    }else{
      if(studio)groups.current.forEach((holder,i)=>holder.visible=i===playback.to);
      gl.render(scene,camera);
    }
    if(scene.environment&&!gl.getContext().isContextLost()&&!playback.host.hasAttribute("data-live"))playback.host.dataset.live="true";
  },1);
  return <>
    <hemisphereLight args={["#fff2dd","#81624a",.85]}/>
    <directionalLight position={[-3,6,4]} color="#fff0ce" intensity={1.85}/>
    <directionalLight position={[4,2,-3]} color="#ffd1a2" intensity={1.1}/>
    {arrangements.map(({root},i)=><group key={i} ref={obj=>groups.current[i]=obj}>
      <primitive object={root}/>
      <mesh rotation={[-Math.PI/2,0,0]} position={[0,(studio?[-.38,-.56,-.62]:coffee?[-1.29,-1.15,-.61]:[-.88,-.65,-.7])[i],0]} scale={[4,3.0,1]}>
        <planeGeometry/><meshBasicMaterial map={shadow} transparent depthWrite={false} toneMapped={false}/>
      </mesh>
    </group>)}
  </>;
}

class GraphicsFallback extends Component {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(){this.props.host.removeAttribute("data-live");}
  render(){return this.state.failed?null:this.props.children;}
}

function mountKitchen(host){
  const stage=host.querySelector(".kitchen-stage"),playback=window.kitchenPlayback,coffee=site==="coffee";
  const mount=stage.querySelector(".kitchen-canvas"),canvas=document.createElement("canvas");
  canvas.setAttribute("aria-hidden","true");mount.append(canvas);
  const context=canvas.getContext("webgl2",{alpha:true,antialias:false,powerPreference:"high-performance"});
  if(!context){host.dataset.graphics="poster";return;}
  const renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:false});
  renderer.setClearColor(0,0);renderer.toneMappingExposure=.9;
  const root=createRoot(canvas);
  const resized=()=>getRootState(canvas)?.setSize(mount.clientWidth,mount.clientHeight,0,0);
  new ResizeObserver(resized).observe(mount);
  root.configure({gl:renderer,orthographic:true,frameloop:"demand",dpr:Math.min(devicePixelRatio,matchMedia("(max-width:720px)").matches?1.35:1.6),
    camera:{position:[0,2.5,7.9],zoom:110,near:.1,far:40},size:{width:mount.clientWidth,height:mount.clientHeight,top:0,left:0},
    onCreated:({camera})=>{camera.lookAt(0,.06,0);resized();}}).then(()=>{
      root.render(<GraphicsFallback host={host}><Tabletop coffee={coffee} playback={playback}/></GraphicsFallback>);
    }).catch(()=>{host.removeAttribute("data-live");host.dataset.graphics="poster";});

}

function mount(){const host=document.querySelector(".kitchen-story");if(host&&window.kitchenPlayback)mountKitchen(host);}
document.addEventListener("DOMContentLoaded",()=>{
  const story=document.querySelector(".kitchen-story");
  // Let the native panel animation and locally packaged poster reach the screen before GPU setup.
  const entry=story?.querySelector(".kitchen-entry");
  const entrance=entry?.getAnimations().find(a=>a.animationName==="kitchen-arrive");
  const afterPaint=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(!story)return;
    const observer=new IntersectionObserver(([e])=>{if(e.isIntersecting){observer.disconnect();mount();}});
    observer.observe(story);
  }));
  if(entrance)entrance.finished.then(afterPaint,afterPaint);else afterPaint();
},{once:true});
