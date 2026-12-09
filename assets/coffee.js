(() => {
'use strict';
const hero=document.querySelector('.hero'), pour=document.querySelector('#pour'), stage=document.querySelector('#cup');
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),coarse=matchMedia('(pointer:coarse)');
let shot=-1,last=0,frame=0,cupVisible=true,tx=0,ty=0,pointerX=0,pointerY=0,auto=0,drawCup=null;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function pull(){
 clearTimeout(auto);if(shot>=0)return;shot=performance.now();pour.disabled=true;
 pour.textContent=reduce.matches?'Shot pulled':'Pouring…';
 document.querySelector('.pour-status').textContent='An espresso shot is pouring.';
 if(!drawCup&&!reduce.matches){hero.querySelector('.fallback').animate([{filter:'brightness(.8)'},{filter:'brightness(1.25)'},{filter:'none'}],{duration:800});}
 wake();
}
pour.addEventListener('click',pull);
const cupHit=document.createElement('button');cupHit.className='cup-hit';cupHit.type='button';cupHit.setAttribute('aria-label','Pull an espresso shot with the cup');hero.append(cupHit);cupHit.addEventListener('click',pull);
function wake(){if(!frame&&!document.hidden)frame=requestAnimationFrame(tick);}
function buildCup(){
 if(!window.THREE)return null;
 const T=THREE;let gl;try{gl=new T.WebGLRenderer({canvas:stage,alpha:true,antialias:true,powerPreference:'low-power'});}catch{return null;}
 gl.setClearColor(0,0);gl.setPixelRatio(Math.min(devicePixelRatio,1.65));gl.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.1,100);camera.position.set(0,0,8);
 const root=new T.Group();scene.add(root);
 const cream=new T.MeshPhysicalMaterial({color:0xf7e6cc,roughness:.22,clearcoat:.65,metalness:.02});
 const glaze=new T.MeshStandardMaterial({color:0x88533a,roughness:.47});
 function vessel(coords,mat,parent=root){const mesh=new T.Mesh(new T.LatheGeometry(coords.map(([r,y])=>new T.Vector2(r,y)),96),mat);parent.add(mesh);return mesh;}
 vessel([[0,-.57],[.65,-.57],[1.22,-.53],[1.47,-.39],[1.49,-.35],[1.45,-.32],[1.19,-.42],[.62,-.47],[0,-.47]],glaze);
 const pinstripe=new T.Mesh(new T.TorusGeometry(1.38,.012,8,100),new T.MeshStandardMaterial({color:0xdcad7c,roughness:.55}));pinstripe.rotation.x=-Math.PI/2;pinstripe.position.y=-.345;root.add(pinstripe);
 vessel([[.01,-.46],[.46,-.46],[.61,-.39],[.77,-.12],[.91,.23],[.974,.47],[.966,.515],[.943,.53],[.918,.5],[.89,.36],[.72,-.15],[.50,-.32],[.02,-.32]],cream);
 const handle=new T.Mesh(new T.TorusGeometry(.30,.087,16,68),cream);handle.position.set(.955,.09,0);handle.scale.set(1.12,.82,1);handle.rotation.x=-.58;root.add(handle);
 const skin=document.createElement('canvas');skin.width=skin.height=640;const g=skin.getContext('2d');
 const grad=g.createRadialGradient(228,197,15,320,320,322);grad.addColorStop(0,'#482615');grad.addColorStop(.48,'#743916');grad.addColorStop(.82,'#a8642d');grad.addColorStop(.94,'#ce995c');grad.addColorStop(1,'#83552c');g.fillStyle=grad;g.fillRect(0,0,640,640);
 let seed=134;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
 for(let i=0;i<22500;i++){const ang=rand()*6.283,r=Math.sqrt(rand())*319;g.fillStyle=rand()>.49?'rgba(252,211,139,.15)':'rgba(63,22,8,.16)';g.beginPath();g.arc(320+Math.cos(ang)*r,320+Math.sin(ang)*r,.32+rand()*1.5,0,6.283);g.fill();}
 for(let j=0;j<105;j++){const rr=Math.sqrt(rand())*290,ang=rand()*6.283;g.beginPath();g.strokeStyle='rgba(250,208,139,'+(.025+rand()*.11)+')';g.lineWidth=1+rand()*3;g.ellipse(316,323,rr,rr*(.82+rand()*.15),-.22,ang,ang+.2+rand()*1.5);g.stroke();}
 for(let i=0;i<130;i++){
   const off=(rand()-.5)*58;g.beginPath();g.moveTo(44,335+off);g.bezierCurveTo(86,154+off,220,128+off,257,196+off*.35);g.bezierCurveTo(313,287+off,470,305+off,554,155+off*.45);g.strokeStyle='rgba(235,170,92,'+(.035+rand()*.055)+')';g.lineWidth=.8+rand()*2.1;g.stroke();
 }
 for(let i=0;i<160;i++){const a=rand()*6.28,r=291+rand()*24,x=320+Math.cos(a)*r,y=320+Math.sin(a)*r;g.fillStyle='rgba(80,35,15,.45)';g.beginPath();g.arc(x,y,rand()*3.3+.6,0,6.28);g.fill();}
 const liquidTex=new T.CanvasTexture(skin);liquidTex.colorSpace=T.SRGBColorSpace;
 const liquid=new T.Mesh(new T.CircleGeometry(.918,96),new T.MeshBasicMaterial({map:liquidTex,side:T.DoubleSide}));liquid.rotation.x=-Math.PI/2;liquid.position.y=.427;root.add(liquid);
 const stream=new T.Mesh(new T.CylinderGeometry(.029,.044,1,20),new T.MeshPhysicalMaterial({color:0x763b16,roughness:.24,clearcoat:1}));root.add(stream);
 const rings=[];for(let i=0;i<3;i++){const m=new T.Mesh(new T.TorusGeometry(.28,.018,8,64),new T.MeshBasicMaterial({color:0xf2ca83,transparent:true,opacity:0,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(-.13,.44,.12);root.add(m);rings.push(m);}
 scene.add(new T.HemisphereLight(0xfff5e8,0x957466,2.4));const key=new T.DirectionalLight(0xffe5c4,3.2);key.position.set(-3,4,4);scene.add(key);const rim=new T.DirectionalLight(0xffdfb5,1.7);rim.position.set(3,0,-2);scene.add(rim);
 let w=0,h=0;
 function draw(t,q,sp){
   const nw=hero.clientWidth,nh=hero.clientHeight;if(w!==nw||h!==nh){w=nw;h=nh;gl.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
   const mobile=w<=760,viewH=2*8*Math.tan(Math.PI/12),unit=viewH/h;
   const diameter=mobile?Math.min(w*.66,h*.38):Math.min(w*.34,h*.56,550);root.scale.setScalar(diameter*unit/2.97);
   const intro=reduce.matches?1:clamp((t-first)/1100);
   root.position.set((w*(mobile?.50:.51)-w/2)*unit+sp*.35,(h*.5-h*(mobile?.410:.448))*unit+sp*.5,0);
   root.rotation.set(.83+.40*intro+pointerY*.065+sp*.16,.1+pointerX*.11,.21-.50*(1-intro)+sp*.75);
   liquid.rotation.z=.045*Math.sin(q*Math.PI*2);
   const running=q>0&&q<.94&&!reduce.matches,env=Math.sin(Math.PI*clamp(q/.94));
   stream.visible=running;const length=1.9*env;stream.scale.set(1.4,length,1.4);stream.position.set(-.13,.44+length*.5,.12);
   rings.forEach((r,i)=>{const phase=(q*3.4+i/3)%1;r.visible=running;r.scale.setScalar(.12+phase*2.45);r.material.opacity=(1-phase)*env*.72;});
   gl.render(scene,camera);hero.classList.add('live');
 }
 return draw;
}
const first=performance.now();
const zone=document.querySelector('.dessert'),chipCanvas=document.querySelector('.chips'),cc=chipCanvas.getContext('2d'),pieces=[];
let toppingVisible=false,cw=0,ch=0,previousScroll=scrollY,pointerLast=0;
function sizeChips(){const w=zone.clientWidth,h=zone.clientHeight;if(w===cw&&h===ch)return;cw=w;ch=h;chipCanvas.width=w;chipCanvas.height=h;pieces.forEach(p=>{p.y=Math.min(p.y,ch-p.s);p.x=clamp(p.x,0,cw);});}
function scatter(x,y,count){
 sizeChips();for(let i=0;i<count;i++){const size=6+Math.random()*8;
  pieces.push({x:clamp(x+(Math.random()-.5)*55,size,cw-size),y:reduce.matches?ch-size*1.1:y,vx:(Math.random()-.5)*160,vy:-30-Math.random()*90,r:Math.random()*6,spin:(Math.random()-.5)*4,s:size,bean:Math.random()<.5,rest:reduce.matches});
 }
 if(pieces.length>85)pieces.splice(0,pieces.length-85);wake();
}
document.querySelector('#sprinkle').onclick=()=>scatter(cw*.58||zone.clientWidth*.58,zone.clientHeight*.26,13);
zone.addEventListener('pointermove',e=>{if(reduce.matches||coarse.matches||performance.now()-pointerLast<120)return;pointerLast=performance.now();const r=zone.getBoundingClientRect();scatter(e.clientX-r.left,e.clientY-r.top,1);});
function drawChips(dt){
 sizeChips();cc.clearRect(0,0,cw,ch);let moving=false;
 for(const [i,p] of pieces.entries()){
  if(!p.rest){p.vy+=dt*730;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.spin*dt;let floor=ch-p.s-2;
    for(let j=0;j<i;j++){const o=pieces[j];if(o.rest&&Math.abs(o.x-p.x)<(p.s+o.s)*.7){floor=Math.min(floor,o.y-(p.s+o.s)*.61);}}
    if(p.y>=floor&&p.vy>0){p.y=floor;p.rest=true;}if(p.x<p.s||p.x>cw-p.s){p.vx*=-.5;p.x=clamp(p.x,p.s,cw-p.s);}moving=true;
  }
  cc.save();cc.translate(p.x,p.y);cc.rotate(p.r);cc.fillStyle=p.bean?'#4d291c':'#6a3527';
  cc.beginPath();if(p.bean){cc.ellipse(0,0,p.s,p.s*.63,0,0,Math.PI*2);cc.fill();cc.beginPath();cc.moveTo(-p.s*.64,-1);cc.bezierCurveTo(0,-p.s*.35,0,p.s*.4,p.s*.65,0);cc.strokeStyle='#c88c60';cc.lineWidth=1.3;cc.stroke();}else{cc.fillRect(-p.s*.65,-p.s*.65,p.s*1.3,p.s*1.3);cc.fillStyle='#9b5e43';cc.fillRect(-p.s*.65,-p.s*.65,p.s*1.3,2);}cc.restore();
 }return moving;
}
function tides(){
 for(const el of document.querySelectorAll('.tide')){const r=el.parentElement.getBoundingClientRect(),p=clamp(1-r.top/innerHeight),v=reduce.matches?0:p;
 el.parentElement.style.setProperty('--ink-level',(reduce.matches?100:clamp((p-.08)/.78)*100)+'%');
 const a=25+Math.sin(v*5)*22,b=29-Math.sin(v*5)*20;el.firstElementChild.setAttribute('d','M0 '+a+' Q240 '+(-9-32*v)+' 500 '+b+' T1000 '+a+' V71 H0Z');}
}
function tick(t){
 frame=0;if(document.hidden)return;const dt=Math.min(.033,(t-(last||t))/1000);last=t;
 pointerX+=(tx-pointerX)*.12;pointerY+=(ty-pointerY)*.12;
 const duration=reduce.matches?120:1900;const q=shot<0?0:clamp((t-shot)/duration);
 if(cupVisible&&drawCup)drawCup(t,q,clamp(scrollY/(hero.clientHeight||1)));
 if(shot>=0&&q>=1){shot=-1;pour.disabled=false;pour.innerHTML='Pull another shot <span aria-hidden="true">↻</span>';document.querySelector('.pour-status').textContent='Espresso poured.';}
 const moving=toppingVisible&&drawChips(dt);
 if(shot>=0||moving||(cupVisible&&((!reduce.matches&&t-first<1200)||Math.abs(tx-pointerX)+Math.abs(ty-pointerY)>.01)))wake();
}
hero.addEventListener('pointermove',e=>{if(coarse.matches||reduce.matches)return;tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1;wake();});
hero.addEventListener('pointerleave',()=>{tx=ty=0;wake();});
window.addEventListener('scroll',()=>{tides();if(toppingVisible&&coarse.matches&&!reduce.matches&&Math.abs(scrollY-previousScroll)>90){previousScroll=scrollY;scatter(zone.clientWidth*(.15+Math.random()*.7),zone.clientHeight*.18,2);}wake();},{passive:true});
new IntersectionObserver(es=>{cupVisible=es[0].isIntersecting;if(!cupVisible)clearTimeout(auto);wake();}).observe(hero);
new IntersectionObserver(es=>{toppingVisible=es[0].isIntersecting;wake();}).observe(zone);
drawCup=buildCup();wake();if(!reduce.matches)auto=setTimeout(()=>{if(cupVisible&&!document.hidden)pull();},4500);
window.addEventListener('resize',()=>{tides();wake();});document.addEventListener('visibilitychange',wake);reduce.addEventListener('change',()=>{clearTimeout(auto);tx=ty=0;wake();});
})();
