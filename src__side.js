(() => {
  'use strict';
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const symbol = (button, name) => one('use', button).setAttribute('href', '#' + name);
  const header = one('header'), menu = one('.menuBtn');
  function toggleMenu(open) {
    header.classList.toggle('expanded', open);
    menu.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-label', open ? 'Luk menu' : 'Åbn menu');
    symbol(menu, open ? 'cross' : 'hamburger');
  }
  menu.addEventListener('click', () => toggleMenu(!header.classList.contains('expanded')));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener('keyup', e => {
    if (e.key === 'Escape' && header.classList.contains('expanded')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  header.addEventListener('focusout', e => {
    if (e.relatedTarget && !header.contains(e.relatedTarget)) toggleMenu(false);
  });
  menu.addEventListener('keydown', e => {
    if (e.key === 'Tab' && !e.shiftKey && header.classList.contains('expanded')) {
      e.preventDefault();
      one('nav a').focus();
    }
  });
  one('nav a:last-child').addEventListener('keydown', e => {
    if (e.key === 'Tab' && !e.shiftKey && header.classList.contains('expanded')) toggleMenu(false);
  });

  // Kortet og listen peger på de samme tre kluboplysninger.
  const cities = all('.cities details'), pins = all('.map button');
  function chooseClub(city) {
    cities.forEach(item => { item.open = item === city; });
    pins.forEach(pin => pin.setAttribute('aria-pressed', pin.getAttribute('aria-controls') === city?.id));
  }
  pins.forEach(pin => pin.addEventListener('click', () => {
    const city = document.getElementById(pin.getAttribute('aria-controls'));
    chooseClub(city);
    if (matchMedia('(max-width:720px)').matches) {
      one('summary', city).focus({preventScroll:true});
      city.scrollIntoView({block:'center'});
    }
  }));
  cities.forEach(city => city.addEventListener('toggle', () => {
    if (city.open) chooseClub(city);
    else if (!cities.some(c => c.open)) chooseClub(null);
  }));
  function handleHash() {
    const el = document.getElementById(location.hash.slice(1));
    if (cities.includes(el)) chooseClub(el);
    if (el?.id === 'privatliv') {
      el.open = true;
      el.scrollIntoView({block:'nearest'});
    }
  }
  one('#privatlink').addEventListener('click', () => {
    one('#privatliv').open = true;
    requestAnimationFrame(() => one('#privatliv').scrollIntoView({block:'nearest'}));
  });
  window.addEventListener('hashchange', handleHash);

  // Lyd er kun slået til i den film, gæsten selv starter.
  const dialog = one('#player'), player = one('video', dialog);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const teaser = one('.teaser');
  const sprint = one('.teaser video'), catchScene = one('#angreb'), grab = one('video',catchScene);
  const faq = one('#faq'), dodge = one('.dodge');
  dodge.defaultPlaybackRate = .75;
  dodge.playbackRate = .75;
  const views = all('[data-pick]');
  const visible = new Set(), stopped = new Set();
  const saveData = !!navigator.connection?.saveData;
  function setPause(section,pause) {
    const button = one('.pause',section);
    if (pause) stopped.add(section);
    else stopped.delete(section);
    symbol(button,pause ? 'play' : 'pause');
    button.setAttribute('aria-label',pause ? 'Start bevægelse' : 'Sæt bevægelse på pause');
  }
  function autoplayDefaults() {
    [teaser,catchScene,faq].forEach(section => setPause(section,reduced.matches || saveData));
    update();
  }
  function background(el, on, ready) {
    if (ready && !el.hasAttribute('poster')) el.poster = el.dataset.poster;
    if (!on) { el.pause(); return; }
    if (!el.hasAttribute('src')) el.src = el.dataset.src;
    el.muted = true;
    if (el.paused) el.play().catch(error => {
      if (error.name === "AbortError") return;
      const section = el === dodge ? faq : el === grab ? catchScene : teaser;
      if (visible.has(section) && !document.hidden && !dialog.open && !section.hidden) setPause(section,true);
    });
  }
  function update() {
    const allowed = !document.hidden && !dialog.open;
    const running = section => allowed && visible.has(section) && !stopped.has(section);
    background(dodge,running(faq),visible.has(faq));
    background(sprint,running(teaser),visible.has(teaser));
    background(grab,running(catchScene) && !catchScene.hidden,visible.has(catchScene));
  }
  function switchLook(name) {
    document.documentElement.dataset.look = name;
    views.forEach(button => button.setAttribute('aria-pressed',button.dataset.pick===name));
    toggleMenu(false);
    update();
  }
  views.forEach(button => button.addEventListener('click',() => {
    switchLook(button.dataset.pick);
    window.scrollTo({top:0,behavior:'instant'});
  }));
  switchLook(document.documentElement.dataset.look);
  [teaser,catchScene,faq].forEach(section => one('.pause',section).addEventListener('click', () => {
    setPause(section,!stopped.has(section));
    update();
  }));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(items => {
      items.forEach(item => {
        if (item.isIntersecting) visible.add(item.target);
        else visible.delete(item.target);
      });
      update();
    }, {threshold:.05});
    observer.observe(faq);
    observer.observe(teaser);
    observer.observe(catchScene);
  } else {
    visible.add(faq);
    visible.add(teaser);
    visible.add(catchScene);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) player.pause();
    update();
  });
  reduced.addEventListener?.('change',autoplayDefaults);
  autoplayDefaults();
  const steps = all('.steps details');
  steps.forEach(step => step.addEventListener('toggle', () => {
    if (!step.open) return;
    steps.forEach(item => {
      if (item !== step) item.open = false;
      document.getElementById(item.dataset.scene).hidden = item !== step;
    });
    update();
  }));

  if (typeof dialog.showModal === 'function') {
    all('[data-film]').forEach(link => link.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const key = link.dataset.film;
      one('#filmnavn').textContent = one('.films [data-film="' + key + '"] h3').textContent;
      dialog.showModal();
      update();
      player.poster = one('.films [data-film="' + key + '"] img').src;
      if (key === 'regler') {
        const track = document.createElement('track');
        Object.assign(track,{kind:'captions', label:'Dansk', srclang:'da', default:true, src:'film/regler.vtt'});
        player.append(track);
      }
      player.src = link.href;
      player.play().catch(() => {});
    }));
    one('.close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => { if (e.target === dialog && e.detail) dialog.close(); });
    dialog.addEventListener('close', () => {
      if (dialog.open) return;
      player.pause();
      player.replaceChildren();
      player.removeAttribute('src');
      player.removeAttribute('poster');
      player.load();
      update();
    });
  }
  document.documentElement.classList.add('active');
  handleHash();
})();

;(() => {
 const id=document.documentElement.dataset.ga
 if (!id || !['flagfootballkvinder.dk','www.flagfootballkvinder.dk'].includes(location.hostname)) return
 const box=document.querySelector('#valg'), change=document.querySelector('#cookies')
 const key='ffk-statistik-v1'
 let choice=''
 try {choice=localStorage.getItem(key)}catch{}
 const start=()=>{
  if(document.querySelector('#ga4'))return
  window.dataLayer=window.dataLayer||[]
  function gtag(){window.dataLayer.push(arguments)}
  gtag('js',new Date())
  gtag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false})
  const s=document.createElement('script')
  s.id='ga4';s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+id
  document.head.append(s)
 }
 document.querySelector('#statistik').hidden=false
 document.querySelector('#uden').hidden=true
 change.hidden=false
 change.onclick=()=>{box.hidden=false;box.querySelector('button').focus()}
 box.querySelector('a').onclick=()=>{box.hidden=true;document.querySelector('#privatliv').open=true}
 box.querySelectorAll('button').forEach(button=>button.onclick=()=>{
  const was=choice
  choice=button.value
  try {localStorage.setItem(key,choice)}catch{}
  box.hidden=true
  if(choice==='ja')start()
  else if(was==='ja'){
   window['ga-disable-'+id]=true
   for(const c of document.cookie.split(';')){
    const name=c.split('=')[0].trim()
    if(/^_ga($|_)/.test(name)) for(const domain of ['','; Domain=flagfootballkvinder.dk','; Domain='+location.hostname])document.cookie=name+'=; Max-Age=0; Path=/'+domain
   }
   location.reload()
  }
 })
 if(choice==='ja')start()
 else if(choice!=='nej')box.hidden=false
})()

;(() => {
 const camp=document.querySelector('#camp')
 const end=Date.parse('2027-01-16T15:30:00+01:00')
 const consent=document.querySelector('#valg')
 const startOK=Date.parse('2027-01-17T00:00:00+01:00')
 const support=document.querySelector('#ok')
 const close=camp.querySelector('button')
 let ready=false, closed=false, key='', showingOK=false, inSection=false
 function dismiss(){
   closed=true
   try {sessionStorage.setItem(key,'1')}catch{}
   camp.hidden=true
 }
 function refresh(){
   const now=Date.now()
   const isOK=now>=startOK
   if(now>=end && !isOK){camp.hidden=true;return}
   const nextKey=isOK?'ok-stoette-lukket':'talent-id-2027-lukket'
   if(nextKey!==key){
     key=nextKey
     closed=false
     try {closed=sessionStorage.getItem(key)==='1'}catch{}
   }
   if(isOK && !showingOK){
     showingOK=true
     close.setAttribute('aria-label','Luk besked om støtte med OK')
     const logo=document.createElement('img')
     logo.src='img/ok.svg'
     logo.alt=''
     camp.querySelector('.poster').replaceWith(logo)
     camp.querySelector('div').innerHTML='<strong id="camp-title">Støt os med OK</strong><p>Støt kvindelandsholdet, når du tanker, lader bilen eller bruger strøm derhjemme. Det koster dig ikke ekstra.</p><a class="btn small" href="#ok">Se, hvordan du støtter</a>'
     camp.querySelector('a').addEventListener('click',dismiss)
   }
   camp.hidden=closed || !ready || !consent.hidden || (isOK && inSection) ||
     document.querySelector('header').classList.contains('expanded') ||
     document.querySelector('#player').open || document.querySelector('#privatliv').open
 }
 close.addEventListener('click',dismiss)
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!camp.hidden)dismiss()})
 const observer=new MutationObserver(refresh)
 for(const el of [consent,document.querySelector('header'),document.querySelector('#player'),document.querySelector('#privatliv')])
   observer.observe(el,{attributes:true,attributeFilter:['class','hidden','open']})
 if(support && 'IntersectionObserver' in window){
   new IntersectionObserver(([entry])=>{inSection=entry.isIntersecting;refresh()}).observe(support)
 }
 window.addEventListener('pageshow',refresh)
 document.addEventListener('visibilitychange',refresh)
 setTimeout(()=>{ready=true;refresh()},3500)
 function schedule(){
   refresh()
   const now=Date.now()
   if(now<startOK)setTimeout(schedule,Math.min((now<end?end:startOK)-now,86400000))
 }
 schedule()
})()
