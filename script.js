(() => {
  'use strict';
  const opening=document.querySelector('#opening');
  const openButton=document.querySelector('#openInvitation');
  const envelopeTap=document.querySelector('#envelopeTap');
  const letter=opening.querySelector('.letter');
  const spotlight=document.querySelector('#letterSpotlight');
  const focusCard=document.querySelector('#letterFocus');
  const main=document.querySelector('#invitation');
  const curtains=document.querySelector('#curtains');
  const hero=document.querySelector('#home');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let opened=false,released=false;
  const timing={extract:1600,zoom:1050,letterHold:2000,zoomBack:980,tuckPause:60,tuck:840,fold:710,seal:560,gold:1000,coverFade:420,curtainHold:350,curtainDuration:2550};
  function revealMain(){document.documentElement.classList.remove('invitation-boot');}
  function release(){
    if(released)return;
    released=true;revealMain();
    opening.hidden=true;curtains.hidden=true;spotlight.hidden=true;
    document.body.classList.remove('invitation-locked');
    main.removeAttribute('inert');main.removeAttribute('aria-hidden');
    hero.classList.add('is-revealed');
    startScrollEffects();
    document.dispatchEvent(new Event('invitation:revealed'));
    document.querySelector('#couple').setAttribute('tabindex','-1');
    document.querySelector('#couple').focus({preventScroll:true});
  }
  function later(delay,callback){
    setTimeout(()=>{if(!released)callback()},delay);
  }
  // Start the hold only after the zoom has actually finished painting.
  // The timer is a safety fallback for a suspended tab or older browser.
  function afterAnimation(element,name,fallback,callback){
    let done=false;
    const finish=()=>{
      if(done)return;
      done=true;
      element.removeEventListener?.('animationend',onEnd);
      if(!released)callback();
    };
    const onEnd=event=>{if(event.target===element&&event.animationName===name)finish()};
    element.addEventListener('animationend',onEnd);
    later(fallback,finish);
  }
  function measureLetterTravel(){
    const source=letter.getBoundingClientRect();
    const dest=focusCard.getBoundingClientRect();
    const dx=source.left+source.width/2-dest.left-dest.width/2;
    const dy=source.top+source.height/2-dest.top-dest.height/2;
    focusCard.style.setProperty('--from-x',dx+'px');
    focusCard.style.setProperty('--from-y',dy+'px');
    focusCard.style.setProperty('--from-sx',String(source.width/Math.max(1,dest.width)));
    focusCard.style.setProperty('--from-sy',String(source.height/Math.max(1,dest.height)));
  }
  function showLetterForward(){
    spotlight.hidden=false;
    measureLetterTravel();
    opening.classList.add('is-zooming');
    // The 2-second hold begins only after the forward animation has completed.
    afterAnimation(focusCard,'letter-camera-forward',timing.zoom,()=>later(timing.letterHold,returnLetter));
  }
  function returnLetter(){
    // Measure again in case the guest rotates their phone during the hold.
    measureLetterTravel();
    opening.classList.add('is-returning');
    afterAnimation(focusCard,'letter-camera-back',timing.zoomBack,()=>{
      // Swap back to the identical extracted paper before sliding it inside.
      spotlight.hidden=true;
      opening.classList.remove('is-returning','is-zooming');
      later(timing.tuckPause,()=>{
        opening.classList.add('is-tucking');
        later(timing.tuck,()=>{
          opening.classList.add('is-folding');
          later(timing.fold,()=>{
            opening.classList.add('is-sealed');
            later(timing.seal,()=>{
              opening.classList.add('is-royal-transition');
              later(timing.gold,showCurtains);
            });
          });
        });
      });
    });
  }
  function showCurtains(){
    window.scrollTo({top:0,behavior:'instant'});
    curtains.hidden=false;
    opening.classList.add('is-leaving');
    later(timing.coverFade,()=>{
      opening.hidden=true;spotlight.hidden=true;
      revealMain();
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        later(timing.curtainHold,()=>{
          hero.classList.add('is-revealed');curtains.classList.add('part');
          later(timing.curtainDuration,release);
        });
      }));
    });
  }
  function openInvitation(){
    if(opened)return;
    opened=true;openButton.disabled=true;envelopeTap.disabled=true;
    // Must be synchronous with the guest's gesture for mobile autoplay policy.
    document.dispatchEvent(new Event('invitation:opened'));
    if(reduced.matches){window.scrollTo({top:0,behavior:'instant'});release();return;}
    opening.classList.add('is-opening');
    later(timing.extract,showLetterForward);
    // Safety release, even if the tab suspends frame callbacks.
    setTimeout(release,16000);
  }
  // The cover is visible in the original HTML, before this script runs.
  // On every initial URL (including a deep link), start at the invitation envelope.
  opening.hidden=false;curtains.hidden=reduced.matches;
  main.setAttribute('inert','');main.setAttribute('aria-hidden','true');
  document.body.classList.add('invitation-locked');
  openButton.addEventListener('click',openInvitation);
  envelopeTap.addEventListener('click',openInvitation);
  opening.addEventListener('keydown',e=>{
    if(e.key==='Escape')openInvitation();
    if(e.key==='Tab'){
      e.preventDefault();
      if(!opened){
        const target=document.activeElement===envelopeTap?openButton:envelopeTap;
        target.focus({preventScroll:true});
      }
    }
  });
  if(!window.matchMedia('(pointer: coarse)').matches)openButton.focus({preventScroll:true});
  function startScrollEffects(){
  if('IntersectionObserver' in window&&!reduced.matches){
    const mediaObserver=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(entry.isIntersecting)entry.target.classList.remove('motion-offscreen');
        else entry.target.classList.add('motion-offscreen');
      }
    },{rootMargin:'160px 0px',threshold:0});
    document.querySelectorAll('#invitation .chapter').forEach(section=>mediaObserver.observe(section));
  }
  if('IntersectionObserver'in window&&!reduced.matches){
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        entry.target.classList.add('entered');observer.unobserve(entry.target);
      }
    },{threshold:.12});
    document.querySelectorAll('[data-animate]').forEach(el=>observer.observe(el));
  }
  // The parchment is fully readable by default. Only a one-time, finite animation
  // masks it when the guest actually arrives at the scroll.
  if('IntersectionObserver' in window && !reduced.matches){
    const royalScroll=document.querySelector('[data-royal-scroll]');
    if(royalScroll){
      const scrollObserver=new IntersectionObserver(entries=>{
        for(const entry of entries){
          if(!entry.isIntersecting)continue;
          scrollObserver.unobserve(entry.target);
          const sheet=entry.target.querySelector?.('.scroll-sheet');
          if(sheet)entry.target.style.setProperty('--sheet-travel',Math.max(0,sheet.getBoundingClientRect().height-9)+'px');
          entry.target.classList.add('is-unrolling');
          // Remove the temporary animation state even if animationend does not fire.
          setTimeout(()=>entry.target.classList.remove('is-unrolling'),2100);
        }
      },{threshold:.07,rootMargin:'0px 0px -5% 0px'});
      scrollObserver.observe(royalScroll);
    }
  }
  }
  const date=Date.parse('2027-01-28T00:00:00+05:30');
  function tick(){
    const remaining=Math.max(0,Math.floor((date-Date.now())/1000));
    const parts={days:Math.floor(remaining/86400),hours:Math.floor(remaining/3600)%24,minutes:Math.floor(remaining/60)%60,seconds:remaining%60};
    for(const[id,value]of Object.entries(parts)){
      const digit=document.getElementById(id);
      const next=String(value).padStart(2,'0');
      if(digit.textContent!==next){
        const previous=digit.textContent;
        digit.textContent=next;
        if(released&&previous&&previous!=='—'&&!reduced.matches&&typeof digit.animate==='function'){
          digit.animate([{transform:'translateY(-4px) scaleY(.92)',opacity:.70},{transform:'translateY(0) scaleY(1)',opacity:1}],{duration:360,easing:'cubic-bezier(.18,.75,.23,1)'});
        }
      }
    }
    if(remaining===0)document.getElementById('count-title').textContent='Our wedding date has arrived';
  }
  tick();setInterval(tick,1000);
  if(!reduced.matches){
    const layer=document.querySelector('#petals');
    const mobile=window.innerWidth<768||window.matchMedia('(pointer: coarse) and (max-height: 540px)').matches;
    const count=mobile?(window.innerWidth<=480?10:12):30;
    for(let i=0;i<count;i++){
      const petal=document.createElement('span');petal.className='petal';
      petal.append(document.createElement('i'));
      const size=9+(i*7%16);
      petal.style.setProperty('--left',((i*37.73)%100)+'%');
      petal.style.setProperty('--size',size+'px');
      petal.style.setProperty('--duration',(9+(i*3.7%10))+'s');
      petal.style.setProperty('--delay',(-i*.92)+'s');
      petal.style.setProperty('--drift',((i%2?1:-1)*(25+(i*17%110)))+'px');
      petal.style.setProperty('--spin',(3.4+(i*1.2%5))+'s');
      petal.style.setProperty('--opacity',String(.44+(i*13%30)/100));
      layer.append(petal);
    }
    for(let i=0;i<(mobile?4:8);i++){
      const spark=document.createElement('span');spark.className='spark';spark.textContent='✦';
      spark.style.setProperty('--left',(i%2?94:3)+'%');spark.style.setProperty('--top',(i*13%90+5)+'%');spark.style.setProperty('--delay',(-i*.57)+'s');layer.append(spark);
    }
  }
})();


;(() => {
  'use strict';
  const audio=document.getElementById('weddingMusic');
  const dock=document.getElementById('musicDock');
  const button=document.getElementById('musicToggle');
  const label=document.getElementById('musicLabel');
  const status=document.getElementById('musicStatus');
  if(!audio||!dock||!button||!label||!status)return;
  // Music preference and real playback are independent. Browser-policy
  // blocking, buffering or a system interruption must not switch it OFF.
  let enabled=true,playing=!audio.paused,error=false,requestId=0;
  function paint(){
    button.classList[enabled?'add':'remove']('is-enabled');
    button.classList[playing&&enabled?'add':'remove']('is-playing');
    button.setAttribute('aria-pressed',String(enabled));
    button.setAttribute('aria-label',enabled?'Turn wedding music off':'Turn wedding music on');
    label.textContent=enabled?'Music on':'Music off';
    status.hidden=!enabled||playing||!error;
    status.textContent='Music unavailable';
  }
  function requestPlay(){
    if(!enabled||!audio.paused)return;
    const id=++requestId;
    error=false;
    try{
      const pending=audio.play();
      if(pending&&typeof pending.catch==='function')pending.catch(err=>{
        if(id!==requestId||!enabled)return;
        playing=false;
        error=err?.name==='NotSupportedError';

        paint();
      });
    }catch(err){
      if(id===requestId&&enabled){playing=false;paint()}
    }
  }
  function firstGesture(event){
    if(!enabled||!audio.paused)return;
    if(event?.target&&button.contains(event.target))return;
    requestPlay();
  }
  audio.addEventListener('playing',()=>{
    if(!enabled){audio.pause();return}
    playing=true;error=false;paint();
  });
  audio.addEventListener('pause',()=>{playing=false;paint()});
  audio.addEventListener('ended',()=>{playing=false;paint();if(enabled)requestPlay()});
  audio.addEventListener('error',()=>{playing=false;error=true;paint()});
  button.addEventListener('click',()=>{
    enabled=!enabled;
    ++requestId;
    error=false;
    if(enabled){
      audio.autoplay=true;requestPlay();
    }else{
      audio.autoplay=false;audio.pause();playing=false;
    }
    paint();
  });
  // A completed touch gesture can unlock audio before the subsequent click.
  document.addEventListener('touchend',firstGesture,{capture:true,passive:true});
  document.addEventListener('click',firstGesture,true);
  document.addEventListener('keydown',event=>{
    if(event.key==='Enter'||event.key===' ')firstGesture(event);
  },true);
  document.addEventListener('invitation:opened',()=>{if(enabled)requestPlay()},{once:true});
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible'&&enabled)requestPlay();
  });
  dock.hidden=false;
  paint();
  requestPlay(); // Immediately, before any envelope interaction, where permitted.
})();
