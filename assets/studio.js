(() => {
'use strict';
const one = s => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const hero = one('.hero'), caption = one('.scene-caption'), pause = one('#pause');
const brief = one('#brief');
document.querySelectorAll('[data-brief]').forEach(b=>b.addEventListener('click',()=>brief.showModal()));
brief.querySelector('.close').onclick=()=>brief.close();
brief.addEventListener('click',event=>{if(event.target===brief){const r=brief.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)brief.close();}});
brief.querySelector('form').onsubmit=e=>{
  e.preventDefault();const fields=new FormData(e.target);
  const file=new Blob(['Breaking Bread / Project brief\n\nProject: '+fields.get('project')+'\nFocus: '+fields.get('interest')+'\n\n'+fields.get('notes')+'\n'],{type:'text/plain;charset=utf-8'});
  const link=document.createElement('a');link.href=URL.createObjectURL(file);link.download='Breaking-Bread-project-brief.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500);
  one('#result').textContent='Your brief is ready in your downloads.';
};
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ease=t=>t*t*(3-2*t);
const sleepMotion=()=>reduced.matches;
const photos=[one('.scene-first'),one('.scene-next')];
const wipe=one('#wipe'),wc=wipe.getContext('2d');
const wordWave=one('#word-wave'),wordCtx=wordWave.getContext('2d'),headline=one('#hero-title');
let letterLayers=[];
let selected=0,old=0,started=0,frame=0,timer=0,userPaused=false,onHero=true,mix=0;
let glass=null, bgDirty=true;
function cover(ctx,img,x,y,w,h,fx=.5,fy=.5){
  if(!img||!img.naturalWidth)return;
  const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight),sw=w/scale,sh=h/scale;
  ctx.drawImage(img,(img.naturalWidth-sw)*fx,(img.naturalHeight-sh)*fy,sw,sh,x,y,w,h);
}
function setScene(i){selected=i;hero.dataset.theme=i?'bar':'oven';headline.firstElementChild.textContent=i?'Good coffee.':'Good food.';caption.innerHTML=i?'<b>02 / 02</b><span>The espresso bar</span>':'<b>01 / 02</b><span>The oven</span>';bgDirty=true;}
function rasterTitle(){
 const tile=document.createElement('canvas');tile.width=wordWave.width;tile.height=wordWave.height;const g=tile.getContext('2d');
 const hr=hero.getBoundingClientRect();g.scale(tile.width/hr.width,tile.height/hr.height);
 for(const el of headline.children){
   const cs=getComputedStyle(el),r=el.getBoundingClientRect();g.font=cs.fontStyle+' '+cs.fontSize+' '+cs.fontFamily;g.fillStyle=cs.color;
   if('letterSpacing' in g)g.letterSpacing=cs.letterSpacing;
   const metric=g.measureText(el.textContent);const ascent=metric.fontBoundingBoxAscent,descent=metric.fontBoundingBoxDescent;
   g.fillText(el.textContent,r.left-hr.left,r.top-hr.top+(r.height+ascent-descent)*.5);
 }
 return tile;
}
function schedule(){
  clearTimeout(timer);
  if(!userPaused&&!sleepMotion()&&!document.hidden&&onHero&&!started)timer=setTimeout(change,6500);
  const paused=userPaused||sleepMotion();pause.setAttribute('aria-pressed',String(paused));pause.setAttribute('aria-label',paused?'Resume automatic scenes':'Pause automatic scenes');pause.firstElementChild.textContent=paused?'▷':'Ⅱ';
  pause.hidden=sleepMotion();pause.style.display=sleepMotion()?'none':'';
}
function change(){
  if(started)return;
  old=selected;
  if(!sleepMotion()&&wc)letterLayers=[rasterTitle()];
  setScene(1-selected);mix=0;
  if(!sleepMotion()&&wc){letterLayers.push(rasterTitle());wordWave.hidden=false;headline.style.opacity='0';started=performance.now();wipe.style.visibility='visible';}
  else{mix=1;schedule();}
  wake();
}
one('#switch').onclick=change;pause.onclick=()=>{userPaused=!userPaused;schedule();};
function paintWipe(p){
  const w=wipe.width,h=wipe.height;wc.clearRect(0,0,w,h);wordCtx.clearRect(0,0,w,h);
  // Each scanline bends at the incoming liquid edge. Once settled the native image takes over.
  const mobile=innerWidth<=650;
  for(let y=0;y<h;y+=3){
    const edge=w*(1.12-1.24*p+Math.sin(Math.PI*p)*(.047*Math.sin(y/h*8+p*5)+.025*Math.sin(y/h*17-p*7)));
    const bend=Math.sin(y/h*9+p*5)*Math.sin(Math.PI*p)*w*.052;
    for(const [i,x,sw,dx] of [[old,0,clamp(edge,0,w),-p*w*.10+bend],[selected,clamp(edge,0,w),w-clamp(edge,0,w),(1-p)*w*.10+bend]]){
      if(sw<=0)continue;wc.save();wc.beginPath();wc.rect(x,y,sw,3);wc.clip();cover(wc,photos[i],dx-w*.14,0,w*1.28,h,mobile?.72:i?.69:.6,mobile?.4:.52);wc.restore();
      wordCtx.save();wordCtx.beginPath();wordCtx.rect(x,y,sw,3);wordCtx.clip();wordCtx.drawImage(letterLayers[i===old?0:1],0,y,w,3,dx,y,w,3);wordCtx.restore();
    }
  }
}
function buildGlass(){
 if(!window.THREE)return;
 const T=THREE,canvas=one('#cruet');let renderer;
 try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});}catch{return;}
 renderer.setClearColor(0,0);const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,4000);
 camera.position.z=1050;
 const bg=document.createElement('canvas');const ctx=bg.getContext('2d',{alpha:false});
 const texture=new T.CanvasTexture(bg);texture.minFilter=T.LinearFilter;texture.generateMipmaps=false;
 const uniforms={back:{value:texture},vp:{value:new T.Vector2()},tint:{value:new T.Color()},liquidLine:{value:.3}};
 const material=new T.ShaderMaterial({uniforms,vertexShader:
 'varying vec3 nrm; varying vec3 local; void main(){local=position;nrm=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:
 'precision highp float; uniform sampler2D back;uniform vec2 vp;uniform vec3 tint;uniform float liquidLine;varying vec3 nrm;varying vec3 local;void main(){vec3 n=normalize(nrm);vec2 uv=gl_FragCoord.xy/vp;float fres=pow(1.-clamp(n.z,0.,1.),2.7);float liquid=1.-smoothstep(liquidLine-.012,liquidLine+.012,local.y);vec2 d=n.xy*vec2(.064,.084)*(0.55+0.45*n.z);vec3 bg=texture2D(back,clamp(uv-d,.002,.998)).rgb;vec3 light=vec3(1.,.94,.76);float strip=pow(max(0.,1.-abs(n.x+.53)*5.3),3.)*(.3+.7*n.z);float rim2=pow(max(0.,1.-abs(n.x-.8)*11.),3.);float glint=pow(max(dot(n,normalize(vec3(-.52,.7,.65))),0.),31.);vec3 glass=bg*vec3(.90,.94,.87);vec3 oil=bg*(tint*1.18+.13)+tint*.33+vec3(.075,.041,.002);vec3 col=mix(glass,oil,liquid);col+=light*(.29*strip+.25*rim2+.32*fres+.34*glint);col+=light*.13*(1.-smoothstep(.003,.021,abs(local.y-liquidLine)));gl_FragColor=vec4(col,1.);}'});
 const group=new T.Group();scene.add(group);
 // A squat, fluted kitchen cruet with a narrow neck, a glass lip and a cork stopper.
 const profile=[[.012,-1],[.45,-1],[.5,-.96],[.525,-.84],[.535,-.64],[.535,.05],[.515,.20],[.46,.31],[.31,.46],[.19,.54],[.16,.62],[.16,.91],[.20,.93],[.20,.99],[.16,1.01]];
 const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),100);
 const pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);const f=1+.018*Math.cos(Math.atan2(z,x)*16)*clamp((.34-y)*4)*clamp((y+1)*8);pos.setXYZ(i,x*f,y,z*f);}
 geo.computeVertexNormals();group.add(new T.Mesh(geo,material));
 const cork=new T.Mesh(new T.CylinderGeometry(.146,.15,.14,48),new T.MeshStandardMaterial({color:0x9a6435,roughness:1}));cork.position.y=1.055;group.add(cork);
 scene.add(new T.HemisphereLight(0xfff4cf,0x694525,2));const light=new T.DirectionalLight(0xfff3d4,2);light.position.set(-2,4,4);scene.add(light);
 const labelCanvas=document.createElement('canvas');labelCanvas.width=512;labelCanvas.height=256;const lc=labelCanvas.getContext('2d');
 const labelTex=new T.CanvasTexture(labelCanvas);labelTex.colorSpace=T.SRGBColorSpace;
 const sticker=new T.Mesh(new T.CylinderGeometry(.549,.549,.65,90,1,true,-1.26,2.52),new T.MeshBasicMaterial({map:labelTex,side:T.DoubleSide}));sticker.position.y=-.3;group.add(sticker);
 let lastMode=-1;
 // For direct file opening, locally embedded previews keep the canvas origin-clean.
 const cleanImages={};for(const [key,src] of Object.entries(window.BB_TEXTURES||{})){const im=new Image();im.onload=()=>{bgDirty=true;wake()};im.src=src;cleanImages[key]=im;}
 const imgs=location.protocol==='file:'?cleanImages:{bread:photos[0],coffee:photos[1],pizza:one('.cafe-card img')};
 function labelFor(mode){
   lc.fillStyle=mode?'#c9a282':'#ead7a7';lc.fillRect(0,0,512,256);lc.strokeStyle='#7e6948';lc.lineWidth=2;lc.strokeRect(12,12,488,232);
   lc.fillStyle='#31271a';lc.textAlign='center';lc.font='bold 18px Arial';lc.fillText('B R E A K I N G   B R E A D',256,60);lc.font='italic 78px Georgia';lc.fillText(mode?'Cold brew':'Olive oil',256,153);lc.fillRect(211,180,90,2);lc.font='16px Arial';lc.fillText(mode?'ESPRESSO BAR':'ITALIAN KITCHEN',256,214);labelTex.needsUpdate=true;
 }
 function drawBackground(){
  const sx=bg.width/innerWidth,sy=bg.height/innerHeight;ctx.setTransform(sx,0,0,sy,0,0);ctx.fillStyle='#f7f3e9';ctx.fillRect(0,0,innerWidth,innerHeight);
  const hr=hero.getBoundingClientRect(),mobile=innerWidth<=650;
  if(hr.bottom>0&&hr.top<innerHeight){ctx.fillStyle='#2a1c15';ctx.fillRect(0,hr.top,hr.width,hr.height);cover(ctx,selected?imgs.coffee:imgs.bread,0,hr.top,hr.width,hr.height,mobile?.72:selected?.69:.6,.52);}
  for(const [i,el] of Array.from(document.querySelectorAll('.cafe-card')).entries()){const r=el.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)cover(ctx,i?imgs.coffee:imgs.pizza,r.left,r.top,r.width,r.height);}
  const sr=one('#approach').getBoundingClientRect();ctx.fillStyle='#34291f';ctx.fillRect(0,sr.top,innerWidth,sr.height);
  // Sample the lettering at its actual screen position so it bends through the glass.
  const lettering=document.querySelectorAll('h1 span,h1 em,.sec-head h2,.services h2');
  for(const el of lettering){const r=el.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;const cs=getComputedStyle(el);ctx.font=cs.fontStyle+' '+cs.fontSize+' '+cs.fontFamily;ctx.fillStyle=cs.color;ctx.fillText(el.textContent,r.left,r.top+r.height*.82);}
  texture.needsUpdate=true;bgDirty=false;
 }
 function resize(){
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight,false);camera.left=-innerWidth/2;camera.right=innerWidth/2;camera.top=innerHeight/2;camera.bottom=-innerHeight/2;camera.updateProjectionMatrix();
   renderer.getDrawingBufferSize(uniforms.vp.value);bg.width=650;bg.height=Math.max(240,Math.round(650*innerHeight/innerWidth));bgDirty=true;
 }
 function render(now){
   if(lastMode!==selected){labelFor(selected);lastMode=selected;uniforms.tint.value.setRGB(...(selected?[.27,.12,.043]:[.46,.36,.14]));}
   const s=scrollY/innerHeight, mob=innerWidth<=650, h=hero.getBoundingClientRect();
   const y=mob?Math.min(175,innerHeight*.215):Math.min(390,innerHeight*.46);
   let scale=mob?Math.min(57,innerWidth*.135):Math.min(116,innerHeight*.129,innerWidth*.087);
   const sc=ease(clamp((s-.28)/.86));scale*=1-.43*sc;
   const x=innerWidth*(mob?.35+sc*.58:.53+sc*.43);
   const swing=started?(mix<.5?-Math.sin(mix*Math.PI)*innerWidth*.95:Math.sin((1-mix)*Math.PI)*innerWidth*.95):0;
   group.position.set(x-innerWidth/2+swing,innerHeight/2-y,0);group.scale.setScalar(scale);
   group.rotation.set(.17+.15*Math.sin(s),-.25+s*2.9,-.27+.42*sc);
   let alpha=clamp((one('footer').getBoundingClientRect().top-y)/140);
   if(mob&&s>.22){const edge=ease(clamp((s-.22)/.5));group.scale.multiplyScalar(1-.55*edge);alpha*=1-.28*edge;}
   canvas.style.opacity=String(alpha);if(alpha===0)return;
   if(bgDirty)drawBackground();renderer.render(scene,camera);
 }
 resize();return {resize,render};
}
function draw(now){
 frame=0;if(document.hidden)return;
 if(started){mix=clamp((now-started)/1100);paintWipe(ease(mix));bgDirty=true;if(mix>=1){started=0;wipe.style.visibility='hidden';wordWave.hidden=true;headline.style.opacity='';letterLayers=[];schedule();}}
 if(glass)glass.render(now);if(started)wake();
}
function wake(){if(!frame)frame=requestAnimationFrame(draw);}
function resize(){wipe.width=Math.min(innerWidth,1050);wipe.height=Math.round(wipe.width*hero.clientHeight/hero.clientWidth);wordWave.width=wipe.width;wordWave.height=wipe.height;if(glass)glass.resize();bgDirty=true;wake();}
new IntersectionObserver(entries=>{onHero=entries[0].isIntersecting;schedule();},{threshold:.2}).observe(hero);
window.addEventListener('scroll',()=>{bgDirty=true;wake();},{passive:true});
window.addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{schedule();wake();});
reduced.addEventListener('change',()=>{schedule();wake();});photos.forEach(im=>im.addEventListener('load',()=>{bgDirty=true;wake();}));
document.fonts.ready.then(()=>{bgDirty=true;wake();});resize();setScene(0);schedule();
requestAnimationFrame(()=>{glass=buildGlass();wake();});
})();
