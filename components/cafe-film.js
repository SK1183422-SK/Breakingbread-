import {prefersGentleMotion,subscribeToMotion} from "./motion-preference";
import {setupFoodStudy, setupSlicePortrait} from "./food-study";

const feature=document.querySelector(".cafe-film");
if(feature)initialize(feature);

function initialize(host){
  const runway=host.parentElement;
  const story=host.dataset.filmLayout==="story";
  const shots=Array.from(host.querySelectorAll(".film-shot"));
  shots[0].addEventListener("animationend",()=>{host.dataset.introEnded="true";},{once:true});
  const clips=shots.map(shot=>shot.querySelector("video"));
  const tabs=Array.from(host.querySelectorAll("[data-film-tab]"));
  const play=host.querySelector("[data-film-play]");
  const time=host.querySelector("[data-film-time]");
  const seek=host.querySelector("[data-film-seek]");
  const shotNumber=host.querySelector("[data-shot-number]");
  const dialog=document.querySelector(".food-study");
  const openStudy=setupFoodStudy(dialog,document.documentElement.dataset.site);
  const portrait=host.querySelector(".slice-portrait");
  if(portrait)setupSlicePortrait(portrait);
  const lengths=clips.map(v=>Number(v.dataset.seconds));
  const localCopies=new WeakMap();
  let index=0,mode=prefersGentleMotion()?"paused":"play",visible=false,frame=0;
  let pendingSeek=null,scrollFrame=0,lastScroll=window.scrollY,resumeAfterStudy=false;
  const len=()=>Number.isFinite(clips[index].duration)?clips[index].duration:lengths[index];
  const bounded=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  function renderTime(){
    if(!seek&&!time)return;
    const seconds=clips[index].currentTime||0,total=len();
    if(seek){
      seek.value=seconds/total*1000;
      seek.setAttribute("aria-valuetext",seconds.toFixed(1)+" of "+total.toFixed(1)+" seconds");
    }
    if(time)time.textContent=seconds.toFixed(1).padStart(4,"0")+" s";
    host.style.setProperty("--played",String(seconds/total));
  }
  function controls(){
    const state=mode==="play"?"Pause film":mode==="finished"?"Replay film":"Play film";
    if(play){
      play.setAttribute("aria-label",state);play.title=state;play.dataset.running=String(mode==="play");
    }
    host.dataset.mode=mode;
  }
  function tick(){
    renderTime();
    frame=mode==="play"&&visible&&!document.hidden&&!dialog.open?requestAnimationFrame(tick):0;
  }
  function reconcile(explicit=false){
    cancelAnimationFrame(frame);frame=0;
    const video=clips[index];
    const running=mode==="play"&&visible&&!document.hidden&&!dialog.open;
    clips.forEach((v,i)=>{if(!running||i!==index)v.pause();});
    if(running){
      const result=video.play();
      result?.catch(error=>{if(error.name!=="AbortError"&&index===clips.indexOf(video)&&mode==="play"){
        mode="paused";controls();cancelAnimationFrame(frame);frame=0;
      }});
      if(seek||time)frame=requestAnimationFrame(tick);
    }else if(explicit)renderTime();
    controls();
  }
  function show(i,progress=0){
    const changed=index!==i;
    index=i;host.dataset.shot=String(i);
    document.documentElement.dataset.filmTone=host.dataset.tone=shots[i].dataset.tone;
    shots.forEach((shot,n)=>{
      shot.dataset.position=n<i?"above":n>i?"below":"current";
      if(!story){shot.inert=n!==i;shot.setAttribute("aria-hidden",String(n!==i));}
      tabs[n]?.setAttribute("aria-pressed",String(n===i));
    });
    if(shotNumber)shotNumber.textContent=String(i+1).padStart(2,"0");
    const video=clips[i];pendingSeek=bounded(progress,0,.995);
    // A simple static server may offer no byte ranges. Give its small clip a
    // seekable local URL when the visitor first tries to scrub that clip.
    const source=video.currentSrc||video.src;
    const needsCopy=pendingSeek>0 && video.readyState>=1 &&
      (!video.seekable.length||video.seekable.end(video.seekable.length-1)===0) &&
      /^https?:/.test(source) && new URL(source).origin===location.origin;
    if(needsCopy&&!localCopies.has(video)){
      const copy=fetch(source).then(response=>{
        if(!response.ok)throw Error(response.statusText);
        return response.blob();
      }).then(blob=>{video.src=URL.createObjectURL(blob);video.load();})
        .catch(()=>{if(index===i){pendingSeek=null;renderTime();}});
      localCopies.set(video,copy);
    }else if(video.readyState>=1&&!needsCopy){
      const target=pendingSeek*len();pendingSeek=null;
      if(Math.abs(video.currentTime-target)>.025)video.currentTime=target;
    }else if(!needsCopy&&video.preload!=="auto"){video.preload="auto";video.load();}
    if(changed||!frame||mode!=="play")reconcile(true);else renderTime();
  }
  clips.forEach((v,i)=>{
    v.muted=true;
    v.addEventListener("loadedmetadata",()=>{if(i===index&&pendingSeek!==null){
      show(i,pendingSeek);
    }});
    v.addEventListener("seeked",()=>{if(i===index)renderTime();});
    v.addEventListener("error",()=>{shots[i].dataset.unavailable="true";if(i===index){mode="paused";reconcile();}});
    v.addEventListener("ended",()=>{
      if(i!==index||mode!=="play")return;
      if(!story&&index+1<clips.length)show(index+1);
      else{mode="finished";reconcile(true);}
    });
  });
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>{
      if(mode==="finished")mode="paused";
      show(i);
      if(story)shots[i].scrollIntoView({block:"start",behavior:"instant"});
    };
    tab.onkeydown=e=>{
      if(!["Home","End","ArrowLeft","ArrowRight"].includes(e.key))return;
      e.preventDefault();const n=e.key==="Home"?0:e.key==="End"?shots.length-1:(i+(e.key==="ArrowLeft"?-1:1)+shots.length)%shots.length;
      tabs[n].focus();tabs[n].click();
    };
  });
  play?.addEventListener("click",()=>{
    const replay=mode==="finished"||clips[index].ended;
    mode=mode==="play"?"paused":"play";
    if(story&&!visible)shots[index].scrollIntoView({block:"start",behavior:"instant"});
    if(replay)show(story?index:0);else reconcile(true);
  });
  seek?.addEventListener("input",()=>{mode="paused";show(index,Number(seek.value)/1000);});
  host.querySelectorAll("[data-study]").forEach(button=>button.onclick=()=>{
    resumeAfterStudy=mode==="play";mode="paused";reconcile();openStudy();
  });
  dialog.addEventListener("close",()=>{if(resumeAfterStudy&&!prefersGentleMotion())mode="play";reconcile();});
  function scroll(){
    scrollFrame=0;
    const y=window.scrollY;if(y===lastScroll)return;lastScroll=y;
    if(prefersGentleMotion()||dialog.open)return;
    const inset=parseFloat(getComputedStyle(host).top)||0;
    const top=runway.getBoundingClientRect().top+runway.clientTop;
    const travel=runway.clientHeight-host.offsetHeight;
    if(travel<1||top>inset+1||inset-top>travel+2)return;
    const p=bounded((inset-top)/travel,0,.99999)*shots.length;
    mode="paused";show(Math.floor(p),p%1);
  }
  function followStory(){
    scrollFrame=0;
    if(dialog.open)return;
    const middle=window.innerHeight*.57;
    const bounds=shots.map(shot=>shot.getBoundingClientRect());
    const motion=!prefersGentleMotion();
    let active=-1;
    shots.forEach((shot,i)=>{
      const rect=bounds[i],next=bounds[i+1];
      if(rect.top<=middle&&rect.bottom>middle)active=i;
      const cover=motion&&next ? bounded((rect.bottom-next.top)/rect.height,0,1) : 0;
      shot.style.setProperty("--chapter-cover",cover.toFixed(2));
    });
    const wasVisible=visible;
    visible=active!==-1;
    if(visible&&active!==index){
      if(mode==="finished")mode=prefersGentleMotion()?"paused":"play";
      show(active);
    }else if(visible!==wasVisible)reconcile();
  }
  const onScroll=story?followStory:scroll;
  window.addEventListener("scroll",()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(onScroll);},{passive:true});
  if(story)window.addEventListener("resize",followStory);
  else new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;reconcile();},{threshold:0}).observe(host);
  document.addEventListener("visibilitychange",()=>reconcile());
  subscribeToMotion(()=>{if(prefersGentleMotion())mode="paused";if(story)followStory();reconcile();});
  host.dataset.enhanced="true";show(0);
  if(story)followStory();
}
