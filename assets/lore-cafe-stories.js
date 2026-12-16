(() => {
  const menu=document.querySelector('.lore-menu');
  if(!menu||menu.dataset.cafeEnhanced)return;
  menu.dataset.cafeEnhanced='true';
  const root=document.documentElement;
  const list=menu.querySelector('.lore-menu-list');
  const panels=[...list.querySelectorAll('[data-category]')];
  const filters=[...menu.querySelectorAll('[data-filter]')];
  const count=menu.querySelector('.lore-result-count');
  const selection=menu.querySelector('.lore-selection');
  const reviewNote=menu.querySelector('.lore-product-review-note');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const short=matchMedia(document.querySelector('.kitchen-dock')?'(max-height: 700px)':'(max-height: 620px)');
  const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
  const smooth=value=>value*value*(3-2*value);
  const stories=new Map();
  let selected='All';
  try{if(sessionStorage.getItem('bb-motion-paused')==='1')root.dataset.userPaused='';}catch{}
  const quiet=()=>reduced.matches||root.hasAttribute('data-user-paused');

  function createStory(track){
    const category=track.dataset.storyCategory;
    const coffee=category==='Coffee';
    const stage=track.querySelector('.lore-product-stage');
    const fallback=track.querySelector('.lore-product-fallback');
    const data=JSON.parse(track.querySelector('.lore-product-data').textContent);
    const visuals=[...stage.querySelectorAll('.lore-product-visual')];
    const staticCards=[...fallback.children];
    const media=stage.querySelector('.lore-product-media');
    const name=stage.querySelector('.lore-product-name');
    const price=stage.querySelector('.lore-product-price');
    const option=stage.querySelector('.lore-product-option');
    const description=stage.querySelector('.lore-product-description');
    const ingredients=stage.querySelector('.lore-product-ingredients ul');
    const counter=stage.querySelector('.lore-product-counter');
    const progressBar=stage.querySelector('.lore-product-progress span');
    const stepButtons=[...stage.querySelectorAll('[data-product-step]')];
    const thumbButtons=[...stage.querySelectorAll('[data-product-go]')];
    const thumbStrip=stage.querySelector('.lore-coffee-thumbnails');
    const hint=stage.querySelector('.lore-product-scroll-hint');
    const backword=stage.querySelector('.lore-coffee-backword');
    const tagline=stage.querySelector('.lore-coffee-tagline');
    const moods=[...stage.querySelectorAll('[data-coffee-mood]')];
    const drift=[...stage.querySelectorAll('.lore-coffee-drift')];
    const last=data.length-1;
    let enabled=false,active=-1,still=false,visible=false,frame=0,measureFrame=0;
    let geometry={start:0,step:600,top:16};
    let rendered=new Set();
    let textAnimation,lastProgress=0;

    function loadImage(index){
      const image=visuals[index]?.querySelector('img');
      if(image&&!image.getAttribute('src')){
        image.src=image.dataset.src;
        image.decode?.().catch(()=>{});
      }
    }
    function hideLayer(index){
      const visual=visuals[index];
      visual.style.opacity='0';visual.style.visibility='hidden';
      visual.style.removeProperty('will-change');
      if(moods[index]){moods[index].style.opacity='0';moods[index].style.visibility='hidden';moods[index].style.removeProperty('will-change');}
    }
    function clearLayers(){for(const index of rendered)hideLayer(index);rendered.clear();}
    function revealThumbnail(index=active){
      if(!coffee||!enabled||still||document.hidden||!thumbStrip||index<0)return;
      const button=thumbButtons[index],width=thumbStrip.clientWidth;
      if(!button||!width)return;
      const maximum=Math.max(0,thumbStrip.scrollWidth-width);
      if(!maximum)return;
      const left=button.offsetLeft,right=left+button.offsetWidth,current=thumbStrip.scrollLeft;
      const target=clamp(left<current+4?left-4:right>current+width-4?right-width+4:current,0,maximum);
      // Move this strip only. scrollIntoView could scroll the product runway.
      if(Math.abs(target-current)>1)thumbStrip.scrollTo({left:target,behavior:'instant'});
    }
    function setActive(index,animate=true){
      index=clamp(index,0,last);
      if(index===active)return;
      active=index;revealThumbnail(index);track.dataset.activeProduct=String(index);
      const product=data[index];
      name.textContent=product.name;price.textContent=`₹${product.price}`;
      if(option){option.textContent=product.note||'';option.hidden=!product.note;}
      description.textContent=product.description;
      ingredients.replaceChildren(...product.notes.map(note=>{const tag=document.createElement('li');tag.textContent=note;return tag;}));
      counter.replaceChildren(document.createTextNode(String(index+1).padStart(2,'0')+' '),Object.assign(document.createElement('i'),{textContent:'/'}),document.createTextNode(' '+String(data.length).padStart(2,'0')));
      media.setAttribute('aria-label',`Illustrative photograph for ${product.name}`);
      stepButtons.forEach(button=>button.disabled=Number(button.dataset.productStep)<0?index===0:index===last);
      thumbButtons.forEach(button=>{
        if(Number(button.dataset.productGo)===index)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');
      });
      hint.textContent=index===last?`Last ${coffee?'sip':'bite'}. Keep scrolling to the café.`:`Scroll to the next ${coffee?'sip':'bite'} ↓`;
      if(backword)backword.textContent=product.name;
      if(tagline)tagline.textContent=product.headline;
      for(const nearby of [index-1,index,index+1])if(nearby>=0&&nearby<=last)loadImage(nearby);
      textAnimation?.cancel();
      if(animate&&!quiet())textAnimation=stage.querySelector('.lore-product-copy').animate([
        {opacity:.5,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}
      ],{duration:240,easing:'cubic-bezier(.16,1,.3,1)'});
    }
    function paint(index,offset,opacity){
      const visual=visuals[index];
      visual.style.visibility=opacity>.001?'visible':'hidden';visual.style.opacity=String(opacity);
      if(coffee){
        visual.style.transform=`translate3d(${offset*13}%,${offset*24}%,${-Math.abs(offset)*110}px) rotateY(${offset*48}deg) rotateZ(${offset*9}deg) scale(${1-Math.abs(offset)*.1})`;
        const mood=moods[index];
        mood.style.opacity=String(opacity);mood.style.visibility=opacity>.001?'visible':'hidden';
        if(visible)mood.style.willChange='opacity';
      }else{
        const y=offset*88,rotation=offset*180;
        visual.style.transform=`translate3d(${-y*.12}%,${y}%,${-Math.abs(y)*1.1}px) rotateY(${rotation*.12}deg) rotateZ(${rotation}deg) scale(${1-Math.abs(offset)*.14})`;
      }
      if(visible)visual.style.willChange='transform, opacity';
    }
    function render(){
      frame=0;
      if(!enabled||still||document.hidden||!visible)return;
      const progress=clamp((scrollY-geometry.start)/geometry.step,0,last);
      lastProgress=progress;
      const from=Math.floor(progress),to=Math.min(last,from+1);
      const roll=from===last?0:smooth(clamp((progress-from-.15)/.7));
      setActive(roll<.5?from:to);
      const current=new Set([from,to]);
      for(const index of rendered)if(!current.has(index))hideLayer(index);
      loadImage(from);loadImage(to);
      paint(from,-roll,1-roll);if(to!==from)paint(to,1-roll,roll);
      rendered=current;
      progressBar.style.transform=`scaleX(${last?progress/last:1})`;
      drift.forEach((element,index)=>element.style.transform=`translate3d(${Math.sin(progress*.6+index)*8}px,${Math.cos(progress*.6+index)*13}px,0) rotate(${index*67+progress*12}deg)`);
    }
    function schedule(){if(!frame&&enabled&&!still&&visible&&!document.hidden)frame=requestAnimationFrame(render);}
    function measure(){
      measureFrame=0;if(!enabled||still)return;
      const height=stage.offsetHeight,top=parseFloat(getComputedStyle(stage).top)||16;
      const step=Math.max(420,Math.round(height*.9));
      track.style.height=Math.round(height+step*(last+.65))+'px';
      geometry={start:track.getBoundingClientRect().top+scrollY-top,step,top};revealThumbnail();schedule();
    }
    function inside(){const rect=track.getBoundingClientRect();return enabled&&rect.top<=innerHeight*.55&&rect.bottom>innerHeight*.45;}
    function staticIndex(){
      const anchor=innerHeight*.4;let nearest=0,distance=Infinity;
      staticCards.forEach((card,index)=>{const rect=card.getBoundingClientRect();const delta=Math.abs(rect.top+Math.min(rect.height,innerHeight)*.4-anchor);if(delta<distance){distance=delta;nearest=index;}});
      return nearest;
    }
    function jump(index,instant=false){
      if(!enabled)return;
      index=clamp(index,0,last);loadImage(index);
      if(still)window.scrollTo({top:staticCards[index].getBoundingClientRect().top+scrollY-16,behavior:'instant'});
      else{measure();window.scrollTo({top:geometry.start+geometry.step*index,behavior:instant||quiet()?'instant':'smooth'});schedule();}
    }
    function updateMode(preserve=false){
      if(!enabled)return;
      const wasInside=preserve&&inside(),oldStill=still;
      const index=oldStill&&wasInside?staticIndex():Math.max(0,active),position=lastProgress;
      still=quiet()||short.matches;
      cancelAnimationFrame(frame);frame=0;textAnimation?.cancel();
      track.classList.toggle('is-static',still);stage.hidden=still;fallback.hidden=!still;
      if(still){track.style.removeProperty('height');clearLayers();for(const image of fallback.querySelectorAll('img[data-src]'))if(!image.getAttribute('src'))image.src=image.dataset.src;}
      else{measure();setActive(index,false);schedule();}
      if(wasInside){if(oldStill!==still)jump(index,true);else if(!still)window.scrollTo({top:geometry.start+geometry.step*position,behavior:'instant'});}
    }
    function activate(){enabled=true;active=-1;lastProgress=0;setActive(0,false);updateMode();}
    function deactivate(){enabled=false;cancelAnimationFrame(frame);cancelAnimationFrame(measureFrame);frame=0;measureFrame=0;textAnimation?.cancel();clearLayers();}
    function resize(){if(enabled&&!measureFrame)measureFrame=requestAnimationFrame(()=>{measureFrame=0;updateMode(true);});}
    stage.querySelector('.lore-product-overview').addEventListener('click',()=>{select('All');filters[0].focus({preventScroll:true});});
    stepButtons.forEach(button=>button.addEventListener('click',()=>jump(active+Number(button.dataset.productStep))));
    thumbButtons.forEach(button=>button.addEventListener('click',()=>jump(Number(button.dataset.productGo))));
    stage.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();jump(event.key==='Home'?0:event.key==='End'?last:active+(event.key==='ArrowLeft'?-1:1));
    });
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(visible)schedule();else{cancelAnimationFrame(frame);frame=0;visuals.forEach(visual=>visual.style.removeProperty('will-change'));moods.forEach(mood=>mood.style.removeProperty('will-change'));}
    },{rootMargin:'80px 0px'}).observe(track);
    return{track,activate,deactivate,schedule,resize,jump,updateMode,focus:()=>{if(!still)stage.focus({preventScroll:true});},visibility:()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;textAnimation?.cancel();}else{revealThumbnail();schedule();}}};
  }

  for(const track of menu.querySelectorAll('.lore-product-track'))stories.set(track.dataset.storyCategory,createStory(track));
  function select(value,scroll=true){
    if(value!=='All'&&!stories.has(value))value='All';
    selected=value;menu.dataset.selectedCategory=value;list.dataset.view=value;
    filters.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.filter===value)));
    for(const [category,story] of stories){story.deactivate();story.track.hidden=category!==value;}
    const story=stories.get(value);
    list.hidden=!!story;reviewNote.hidden=!story;panels.forEach(panel=>panel.hidden=false);
    count.textContent=value==='Food'?'8 foods · scroll to explore':value==='Coffee'?'6 drinks · scroll to explore':'14 things to fall for';
    if(story){story.activate();if(scroll){story.jump(0,true);story.focus();}}
    else if(scroll)window.scrollTo({top:selection.getBoundingClientRect().top+scrollY-16,behavior:'instant'});
    const url=new URL(location.href);
    if(value==='All')url.searchParams.delete('view');else url.searchParams.set('view',value.toLowerCase());
    if(scroll)url.hash=story?story.track.id:'lore-menu-selection';
    history.replaceState(null,'',url);
  }
  filters.forEach(button=>{button.onclick=null;button.addEventListener('click',()=>select(button.dataset.filter));});
  window.addEventListener('scroll',()=>stories.forEach(story=>story.schedule()),{passive:true});
  window.addEventListener('resize',()=>stories.forEach(story=>story.resize()),{passive:true});
  reduced.addEventListener('change',()=>stories.forEach(story=>story.updateMode(true)));
  short.addEventListener('change',()=>stories.forEach(story=>story.updateMode(true)));
  window.addEventListener('breakingbread:motion',()=>stories.forEach(story=>story.updateMode(true)));
  document.addEventListener('visibilitychange',()=>stories.forEach(story=>story.visibility()));
  const initial=new URLSearchParams(location.search).get('view')?.toLowerCase();
  select(initial==='food'?'Food':initial==='coffee'?'Coffee':'All',false);
  // A cold font swap can move the runway even when the initial view was All
  // or the user has since selected another category. Resize preserves position
  // and its enabled guard/cancellation keeps inactive stories from scrolling.
  document.fonts.ready.then(()=>stories.get(selected)?.resize());
  const initialStory=stories.get(selected),initialCategory=selected;
  if(initialStory){
    const controller=new AbortController();
    for(const event of ['wheel','pointerdown','touchstart','keydown'])window.addEventListener(event,()=>controller.abort(),{once:true,passive:true,signal:controller.signal});
    document.fonts.ready.then(()=>requestAnimationFrame(()=>{if(!controller.signal.aborted&&selected===initialCategory)initialStory.jump(0,true);controller.abort();}));
  }
})();
