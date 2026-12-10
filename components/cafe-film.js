import {prefersGentleMotion,subscribeToMotion} from "./motion-preference";
import {setupFoodStudy} from "./food-study";

const feature=document.querySelector(".cafe-film");
if(feature)initialize(feature);

function initialize(host){
  const story=host.dataset.filmLayout==="story";
  const shots=[...host.querySelectorAll(".film-shot")];
  const clips=shots.map(shot=>shot.querySelector("video"));
  const dialog=document.querySelector(".food-study");
  const openStudy=setupFoodStudy(dialog,document.documentElement.dataset.site);
  let index=-1,visible=false,playing=null,scrollFrame=0;

  function reconcile(){
    const clip=clips[index];
    const next=visible&&!prefersGentleMotion()&&!document.hidden&&!dialog.open&&!clip.ended?clip:null;
    if(next===playing)return;
    playing?.pause();
    playing=next;
    if(next)next.play()?.catch(error=>{
      if(error.name!=="AbortError"&&playing===next)playing=null;
    });
  }

  function setActive(active){
    const inView=active>=0;
    if(visible===inView&&(!inView||active===index))return;
    visible=inView;
    if(inView&&active!==index){
      index=active;
      host.dataset.shot=String(index);
      document.documentElement.dataset.filmTone=host.dataset.tone=shots[index].dataset.tone;
      if(story){
        shots.forEach((shot,i)=>{shot.dataset.position=i<index?"above":i>index?"below":"current";});
        clips[index].currentTime=0;
      }
    }
    reconcile();
  }

  clips.forEach((video,i)=>{
    video.addEventListener("error",()=>{shots[i].dataset.unavailable="true";});
  });
  host.querySelectorAll("[data-study]").forEach(button=>button.onclick=()=>{
    openStudy();
    reconcile();
  });
  dialog.addEventListener("close",reconcile);
  document.addEventListener("visibilitychange",reconcile);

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
      const cover=motion&&next ? Math.max(0,Math.min(1,(rect.bottom-next.top)/rect.height)) : 0;
      shot.style.setProperty("--chapter-cover",cover.toFixed(2));
    });
    setActive(active);
  }

  host.dataset.enhanced="true";
  if(story){
    window.addEventListener("scroll",()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(followStory);},{passive:true});
    window.addEventListener("resize",followStory);
    subscribeToMotion(()=>{followStory();reconcile();});
    followStory();
  }else{
    const onScreen=new Set();
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(entry.isIntersecting&&entry.intersectionRatio>=.5)onScreen.add(entry.target);
        else onScreen.delete(entry.target);
      }
      setActive(shots.findIndex(shot=>onScreen.has(shot)));
    },{threshold:.5});
    shots.forEach(shot=>observer.observe(shot));
    subscribeToMotion(reconcile);
  }
}
