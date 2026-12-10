import {prefersGentleMotion} from "./motion-preference";

const vertex = `
varying vec2 photoUV;
void main(){
  photoUV=vec2(uv.x,1.-uv.y);
  gl_Position=vec4(position.xy,0.,1.);
}`;

// Coordinates are measured on the full-bleed, 3:2 editorial photographs.
const fragment = `
precision highp float;
varying vec2 photoUV;
uniform sampler2D photo, pie;
uniform float clockTime, oven, angle, strength, pour;
float area(vec2 p,vec2 center,vec2 radii){
  return 1.-smoothstep(.50,1.,length((p-center)/radii));
}
void main(){
  vec2 uv=photoUV, sampleUV=uv;
  float t=clockTime;
  vec3 color;
  if(oven>.5){
    float fire=area(uv,vec2(.28,.34),vec2(.23,.31));
    float hot=area(uv,vec2(.45,.49),vec2(.40,.14));
    sampleUV.x+=strength*(fire*.006+hot*.0025)*(sin(uv.y*49.-t*3.7)+.4*sin(uv.x*43.+uv.y*79.-t*5.));
    sampleUV.y+=strength*fire*(.01*sin(uv.x*36.+t*3.3)+.004*sin(t*4.9+uv.y*67.));
    color=texture2D(photo,sampleUV).rgb;
    float flicker=.55*sin(t*2.3+uv.x*9.)+.26*sin(t*4.8-uv.y*8.)+.19*sin(t*6.1);
    color*=1.+strength*flicker*(fire*.19+hot*.07);
    vec2 center=vec2(.502,.725),radii=vec2(.29,.163);
    vec2 p=(uv-center)/radii;
    float s=sin(angle), c=cos(angle);
    vec2 source=center+vec2(c*p.x+s*p.y,-s*p.x+c*p.y)*radii;
    vec4 pizza=texture2D(pie,clamp(source,0.,1.));
    color=mix(color,pizza.rgb*(1.+.025*flicker*strength),pizza.a);
  }else{
    float crema=area(uv,vec2(.314,.575),vec2(.099,.031));
    sampleUV.x+=crema*(.0011+.0017*pour)*sin(length((uv-vec2(.304,.576))*vec2(1.,3.))*195.-t*4.5);
    float streams=area(uv,vec2(.247,.509),vec2(.009,.094))+area(uv,vec2(.362,.506),vec2(.012,.095));
    sampleUV.x+=streams*(.0012+.0012*pour)*sin(uv.y*84.-t*6.);
    color=texture2D(photo,sampleUV).rgb;
    color+=vec3(.100,.061,.016)*streams*(.55+.45*sin(uv.y*198.-t*9.))*(.60+pour);
    color+=vec3(.04,.024,.009)*crema*sin(t*2.6-uv.x*45.);
  }
  gl_FragColor=vec4(color,1.);
}`;

function surface(w,h) {
  const sheet=document.createElement("canvas");
  sheet.width=w; sheet.height=h;
  return sheet;
}

function ovenLayers(photo) {
  const width=photo.naturalWidth,height=photo.naturalHeight;
  const xy=[[129,319],[133,299],[143,279],[159,264],[184,254],[211,243],[237,237],[265,235],[290,236],[317,240],[342,241],[368,238],[395,236],[417,239],[433,246],[454,248],[473,257],[489,272],[500,289],[507,308],[505,322],[498,337],[486,345],[466,352],[443,358],[424,363],[401,369],[370,373],[339,375],[314,374],[286,373],[261,369],[238,366],[212,363],[188,357],[169,353],[151,347],[139,338],[132,330]];
  const pie=surface(width,height),ctx=pie.getContext("2d");
  ctx.scale(width/637,height/425);
  ctx.beginPath();
  for(let i=0;i<xy.length;i++){
    const a=xy[i],b=xy[(i+1)%xy.length];
    if(!i)ctx.moveTo((xy.at(-1)[0]+a[0])/2,(xy.at(-1)[1]+a[1])/2);
    ctx.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);
  }
  ctx.closePath(); ctx.clip();
  ctx.drawImage(photo,0,0,637,425);
  const back=surface(width,height),stone=back.getContext("2d");
  stone.drawImage(photo,0,0);
  stone.scale(width/637,height/425);
  stone.save(); stone.clip(new Path2D(outline(xy)));
  // Restore the thin strip of hearth exposed when the irregular crust turns.
  stone.drawImage(photo,width*.23,height*.902,width*.52,height*.08,125,232,387,148);
  stone.restore();
  return {back,pie};
}

function outline(points) {
  return points.map(([x,y],i)=>(i?"L":"M")+x+" "+y).join(" ")+"Z";
}

function lightAndDust(ctx,kind,t,boost,gentle) {
  const fire=kind==="oven";
  const count=fire?24:Math.ceil(42*boost);
  ctx.save();
  if(fire)ctx.globalCompositeOperation="screen";
  for(let i=0;i<count;i++){
    const phase=(t*(fire?.19:.32)+(i*.618034))%1;
    const seed=Math.sin((i+1)*48.18)*4396.77;
    const random=seed-Math.floor(seed);
    const x=fire ? 78+random*199+34*phase+8*Math.sin(i+t+phase*3)
      : 685+random*207+6*Math.sin(i+t+phase*3);
    const y=fire ? 405-270*phase : 178+190*phase*phase+16*Math.sin(i*3);
    const strength=fire?.76:boost;
    ctx.globalAlpha=strength*Math.sin(Math.PI*phase)*(gentle?.70:1);
    ctx.fillStyle=fire?(i%3?"#ffb359":"#ffe0a5"):(i%3?"#bc8456":"#e7b47f");
    ctx.beginPath();
    ctx.ellipse(x,y,fire?1+random:1.35+random,fire?1.6+random*2:1.2+random*.8,fire?.27:0,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();
  if(!fire){
    ctx.save();
    ctx.lineCap="round";
    for(let i=0;i<3;i++){
      const x=283+i*26;
      for(let k=0;k<25;k++){
        const a=k/25,b=(k+1)/25;
        const point=h=>[x+Math.sin(t*.86+i+h*5)*(3+h*17)+h*13,368-h*104];
        const start=point(a),end=point(b);
        ctx.globalAlpha=Math.sin(Math.PI*a)*(.033+.02*Math.sin(t*.7+i))*(gentle?.8:1);
        ctx.lineWidth=2+8*a;ctx.strokeStyle="#fff1d9";
        ctx.beginPath();ctx.moveTo(...start);ctx.lineTo(...end);ctx.stroke();
      }
    }
    ctx.restore();
  }
}

export function makeCounterScene(el) {
  const kind=el.dataset.stage,isOven=kind==="oven",photo=el.querySelector("img");
  let front=el.querySelector("canvas"),renderer=null,scene,camera,uniforms,back,pie;
  const ambient=surface(1,1); ambient.setAttribute("aria-hidden","true");el.append(ambient);
  const atmosphere=ambient.getContext("2d");
  let visible=false,ready=false,raf=0,last=0,elapsed=0,width=0,height=0;
  let action="",started=-10,turnFrom=0,turnTo=0;
  function angle() {
    const u=Math.max(0,Math.min(1,(elapsed-started)/1.6));
    return turnFrom+(turnTo-turnFrom)*(u*u*(3-2*u));
  }
  function resize(){
    const scale=Math.min(devicePixelRatio,1.5,1320/Math.max(1,el.clientWidth));
    width=Math.round(el.clientWidth*scale);height=Math.round(el.clientHeight*scale);
    if(!width||!height)return;
    if(renderer)renderer.setSize(width,height,false);
    else {front.width=width;front.height=height;}
    ambient.width=width;ambient.height=height;wake();
  }
  function fallback(){
    if(renderer){renderer.dispose();renderer=null;}
    // A canvas already assigned a WebGL context cannot become a 2D canvas.
    const fresh=surface(1,1);fresh.setAttribute("aria-hidden","true");front.replaceWith(fresh);front=fresh;
    resize();
  }
  function setup(){
    if(ready||!visible||!photo.naturalWidth)return;
    if(isOven)({back,pie}=ovenLayers(photo));
    else {
      back=surface(photo.naturalWidth,photo.naturalHeight);
      back.getContext("2d").drawImage(photo,0,0);
    }
    const T=window.THREE;
    if(T&&(location.protocol!=="file:"||photo.src.startsWith("data:"))){
      try{
        const context=front.getContext("webgl2",{alpha:false,antialias:false,powerPreference:"low-power"});
        if(!context)throw Error("Use 2D counter");
        renderer=new T.WebGLRenderer({canvas:front,context,alpha:false,antialias:false,powerPreference:"low-power"});
        const texture=src=>{const tex=new T.CanvasTexture(src);tex.flipY=false;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;return tex;};
        uniforms={photo:{value:texture(back)},pie:{value:isOven?texture(pie):null},clockTime:{value:0},oven:{value:isOven?1:0},angle:{value:0},strength:{value:1},pour:{value:0}};
        const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,depthTest:false,depthWrite:false});
        scene=new T.Scene();scene.add(new T.Mesh(new T.PlaneGeometry(2,2),material));camera=new T.Camera();
        front.addEventListener("webglcontextlost",e=>{e.preventDefault();fallback();wake();},{once:true});
      }catch{fallback();}
    }
    ready=true;resize();
  }
  function frame(now){
    raf=0;
    if(!visible||document.hidden||!ready||!width)return;
    if(last&&now-last<31){wake();return;}
    if(!prefersGentleMotion())elapsed+=last?Math.min(.12,(now-last)/1000):0;last=now;
    const gentle=prefersGentleMotion(),t=elapsed;
    const rotation=(gentle?turnTo:angle())+Math.sin(t*.57)*(gentle?.012:.035);
    const manual=Math.max(0,1-(t-started)/2.6);
    const pour=Math.max(action==="pour"?manual:0,.22+.14*Math.sin(t*.89));
    if(renderer){
      uniforms.clockTime.value=t;uniforms.angle.value=rotation;uniforms.strength.value=gentle?.63:1;uniforms.pour.value=pour;
      renderer.render(scene,camera);
    }else{
      const ctx=front.getContext("2d");
      ctx.setTransform(width/1000,0,0,height/667,0,0);
      ctx.drawImage(back,0,0,1000,667);
      if(isOven){
        ctx.save();ctx.translate(502,.725*667);ctx.scale(290,.163*667);ctx.rotate(rotation);
        ctx.scale(1/290,1/(.163*667));ctx.drawImage(pie,-502,-.725*667,1000,667);ctx.restore();
        const glow=ctx.createRadialGradient(254,220,10,254,220,243);
        glow.addColorStop(0,"rgba(255,154,50,"+(.095+.045*Math.sin(t*3.1))+")");glow.addColorStop(1,"rgba(220,91,6,0)");
        ctx.fillStyle=glow;ctx.fillRect(0,0,540,480);
      }else{
        ctx.save();ctx.strokeStyle="rgba(232,161,81,"+(.13+pour*.19)+")";
        for(const x of [248,361]){ctx.beginPath();ctx.moveTo(x,282);ctx.quadraticCurveTo(x+Math.sin(t*5)*1.8,328,x+(x===248?1:-4),391);ctx.lineWidth=1.7;ctx.stroke();}
        ctx.restore();
      }
    }
    atmosphere.setTransform(width/1000,0,0,height/667,0,0);atmosphere.clearRect(0,0,1000,667);
    const cocoa=action==="scatter"&&!gentle?manual:0;
    lightAndDust(atmosphere,kind,t,cocoa,gentle);
    if(!el.dataset.ready)el.dataset.ready="true";
    if(!gentle&&(isOven||manual>0))wake();
    else last=0;
  }
  function wake(){if(!raf&&ready&&visible&&!document.hidden)raf=requestAnimationFrame(frame);}
  new ResizeObserver(resize).observe(el);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;if(visible){setup();wake();}else{cancelAnimationFrame(raf);raf=0;}}).observe(el);
  photo.addEventListener("load",setup,{once:true});setup();
  return {wake,act(type){
    if(type==="turn"){turnFrom=prefersGentleMotion()?turnTo:angle();turnTo=turnFrom+Math.PI*.55;}
    started=elapsed;action=type;wake();
  }};
}
