(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const { art, search, covers } = window.AF;
  const header = $('#codex-header');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const viewer = $('#viewer'), canvas = $('.canvas'), finder = $('#find'), menu = $('#menu');
  const two = n => String(n).padStart(2, '0');
  const pressed = (el, value) => el.setAttribute('aria-pressed', String(value));
  const norm = str => str.normalize('NFKC').toLowerCase().replace(/[\s·\-_—–]/g, '');
  const selection = (els, i) => els.forEach((el, ix) => pressed(el, i === ix));
  const wrap = (i, n) => (i + n) % n;
  let cover = 0, book = [], photo = 0;

  // Render a tiny local print while waiting for a full plate, even on a deep link.
  function placeholder(img, key) {
    const proof=window.AF.proofs[key];
    if(!proof || (img.complete && img.naturalWidth))return;
    img.style.backgroundImage='url("'+proof+'")';
    img.style.backgroundPosition='center';
    img.style.backgroundRepeat='no-repeat';
    img.style.backgroundSize=img.closest('.archetypes,.shell,.canvas')?'contain':'cover';
    img.addEventListener('load',()=>{img.style.backgroundImage='';},{once:true});
  }
  $$('img[data-proof]').forEach(el=>placeholder(el,el.dataset.proof));

  // Filmstrip and swipe both drive the same, deliberately manual, cover sequence.
  function turn(to) {
    hideLens();
    const hero = $('#hero-art');
    if (!hero) return;
    const i = wrap(to, covers.length);
    if (i === cover) return;
    cover = i;
    const k = covers[i], [name, description, url, src, num] = art[k];
    const fresh = new Image();
    fresh.alt = name + ' · ' + description;
    fresh.src = src;
    hero.setAttribute('aria-busy', 'true');
    fresh.decode().catch(() => {}).then(() => {
      if (cover !== i) return;
      hero.removeAttribute('aria-busy');
      if (!fresh.naturalWidth) {
        cover = covers.indexOf(hero.dataset.art);
        return;
      }
      hero.dataset.art = k;
      hero.replaceChildren(fresh);
      hero.classList.add('changed');
      $('.sequence strong').textContent = two(i+1);
      $('.sequence').style.setProperty('--pos', (100*i) + '%');
      selection($$('[data-slide]'),i);
      const tag = $('.folio-tag');
      tag.href=url;
      $('b', tag).textContent=name;
      $('span', tag).textContent='FIG. '+two(num)+'　/　'+['SHELL','SPINE','VEIL','AERIAL'][i];
    });
  }

  function swipe(el, callback) {
    if (!el) return;
    let start;
    el.addEventListener('touchstart', e => { start = e.touches.length===1 ? e.touches[0] : null; }, {passive:true});
    el.addEventListener('touchend', e => {
      if (!start || el.classList.contains('enlarged') || window.visualViewport?.scale>1) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx)>50 && Math.abs(dx)>2*Math.abs(dy)) callback(dx>0 ? -1 : 1);
      start = null;
    }, {passive:true});
  }
  swipe($('#hero-art'), n=>turn(cover+n));
  swipe(canvas, n=>display(photo+n));

  function display(index) {
    photo = wrap(index,book.length);
    const [name, desc, url, src, n] = art[book[photo]];
    canvas.classList.remove('enlarged');
    const image=$('img',canvas);
    image.src=src;
    placeholder(image,book[photo]);
    image.alt=name+' · '+desc;
    $('#image-no').textContent='FIG. '+two(n)+'　／　'+two(photo+1)+' OF '+two(book.length);
    $('#source').href=url;
    $('#source strong').textContent=name;
    $('#source span').textContent=desc;
    if (!viewer.open) viewer.showModal();
  }
  function inspect(el) {
    const context = el.closest('.prints, .tabs, .contact, .cover, .reader, .opening, main');
    book = context.classList.contains('cover') ? covers : [...new Set($$('[data-art]',context)
      .filter(x=>!x.closest('.print[hidden]')).map(x=>x.dataset.art))];
    display(book.indexOf(el.dataset.art));
  }
  function zoom(event) {
    const img=$('img',canvas);
    const rect=img.getBoundingClientRect();
    const x=event ? (event.clientX-rect.left)/rect.width : .5;
    const y=event ? (event.clientY-rect.top)/rect.height : .5;
    const ratio = Math.min(rect.width/img.naturalWidth,rect.height/img.naturalHeight);
    if (canvas.classList.toggle('enlarged')) {
      canvas.scrollLeft=(.5+(x-.5)*rect.width/(ratio*img.naturalWidth))*img.width-canvas.clientWidth/2;
      canvas.scrollTop=(.5+(y-.5)*rect.height/(ratio*img.naturalHeight))*img.height-canvas.clientHeight/2;
    }
  }
  $('img',canvas).addEventListener('click',zoom);

  function filter(bar, active) {
    const group=bar.dataset.filterGroup;
    const target=$('[data-filter-target="'+group+'"]');
    const buttons=$$('[data-filter]',bar);
    const input=$('[data-search]',bar);
    const output=$('[data-count-for]',bar);
    if (active) selection(buttons,buttons.indexOf(active));
    let tag=buttons.find(b=>b.getAttribute('aria-pressed')==='true')?.dataset.filter||'all';
    const term=norm(input?.value || '');
    const items=Array.from(target.children);
    let visible=0;
    items.forEach(el=>{
      el.hidden=(tag!=='all' && !el.dataset.tags.split(' ').includes(tag)) || !norm(el.textContent).includes(term);
      if (!el.hidden) visible++;
    });
    if (output) output.textContent=visible ? two(visible)+' / '+items.length : '没有匹配项';
  }

  $$('[data-filter-group]').forEach(bar=>{
    const first=$('[data-filter]',bar);
    filter(bar,first);
    bar.addEventListener('input',()=>filter(bar));
  });

  function activate(id) {
    const panel=document.getElementById(id);
    const root=panel.closest('.tabs');
    if (!root) return;
    $$('[data-tab]',root).forEach(btn=>pressed(btn,btn.dataset.tab===id));
    $$('[data-panel]',root).forEach(p=>p.hidden=p!==panel);
    $$('img',panel).forEach(img=>{img.fetchPriority='high'; img.loading='eager';});
  }
  function followHash() {
    const el=document.getElementById(location.hash.slice(1));
    if (!el) return;
    const panel = el.closest('[data-panel]');
    if (panel) {
      activate(panel.id);
      panel.closest('.tabs').scrollIntoView({behavior:'instant'});
    }
    if (el.matches('.term')) {
      const bar=$('[data-filter-group]',el.closest('section'));
      $('[data-search]',bar).value='';
      filter(bar,$('[data-filter]',bar));
      el.scrollIntoView({behavior:'instant'});
    }
  }
  window.addEventListener('hashchange',followHash);
  window.addEventListener('pageshow', followHash);
  followHash();

  const searchItems = [
    ...Object.entries(art).map(([key,[name,desc,url]])=>['图版',name,url,desc,key]),
    ...search
  ].map(([kind,title,url,body,key])=>({kind,title,url,key,text:norm(title+' '+body+' '+(key||''))}));
  function find() {
    const q=norm($('#query').value);
    const matches=q ? searchItems.filter(x=>x.text.includes(q))
      .sort((a,b)=>Number(norm(b.title).includes(q))-Number(norm(a.title).includes(q)))
      : searchItems.filter(x=>covers.includes(x.key));
    $('#result-count').textContent=q ? matches.length ? matches.length+' 项结果' : '没有匹配项，请试试其他关键词。' : '精选图版';
    $('#results').replaceChildren(...matches.map(({kind,title,url,key})=>{
      const a=document.createElement('a'), label=document.createElement('small');
      a.href=url;
      label.textContent=kind;
      a.append(label);
      if (key) {
        const image=new Image();
        image.src='assets/proofs/'+key+'.webp';
        image.alt='';
        a.append(image);
      }
      a.append(title.replaceAll('*','').replaceAll(String.fromCharCode(96),''));
      return a;
    }));
  }
  $('#query').addEventListener('input',find);
  $('#query').addEventListener('keydown',e=>{
    if(e.key==='Enter' && !e.isComposing) $('#results a')?.click();
  });
  $$('[data-peek]').forEach(link=>{
    function preview() {
      const key=link.dataset.peek;
      $('.peek img').src='assets/proofs/'+key+'.webp';
      $('.peek img').alt=art[key][0];
    }
    link.addEventListener('pointerenter',preview);
    link.addEventListener('focus',preview);
  });

  function layout(list) {
    const change=()=>{
      $('.volumes').classList.toggle('compact',list);
      $$('.switch button').forEach((b,i)=>{
        b.classList.toggle('chosen',Boolean(i)===list);
        pressed(b,Boolean(i)===list);
      });
    };
    if (!reduce.matches && document.startViewTransition) {
      const transition=document.startViewTransition(change);
      // Rapid switching or leaving the document may supersede the animation.
      // The update callback still applies the chosen layout.
      transition.ready.catch(err=>{
        if(!['AbortError','InvalidStateError'].includes(err.name))throw err;
      });
    } else change();
  }
  if ($('.volumes')) selection($$('.switch button'),0);
  const actions={
    'prev-cover':()=>turn(cover-1),'next-cover':()=>turn(cover+1),
    menu:()=>menu.showModal(),
    find:()=>{find();finder.showModal();$('#query').select();},
    dismiss:()=>$('dialog[open]')?.close(),
    zoom:()=>zoom(),next:()=>display(photo+1),previous:()=>display(photo-1),
    lines:()=>layout(true),tiles:()=>layout(false)
  };
  document.addEventListener('click',e=>{
    const b=e.target.closest('button,a');
    if(!b)return;
    const d=b.dataset;
    if(d.do)actions[d.do]();
    if(d.art)inspect(b);
    if(d.slide!=null)turn(+d.slide);
    if(d.tab){
      activate(d.tab);
      history.replaceState(null,'','#'+d.tab);
    }
    if(d.filter)filter(b.closest('[data-filter-group]'),b);
    if(b.matches('a') && b.closest('dialog') && !e.metaKey && !e.ctrlKey){
      b.closest('dialog').close();
      if(b.hash===location.hash) followHash();
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,textarea')||e.isComposing)return;
    const dir=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
    if(viewer.open && dir && !canvas.classList.contains('enlarged'))display(photo+dir);
    if($('dialog[open]'))return;
    if(e.key==='/'){e.preventDefault();actions.find();}
    if(dir && $('#hero-art') && window.scrollY<innerHeight*.55)turn(cover+dir);
  });

  // Each chapter begins with three editorial close-ups keyed to the original image.
  const front=$('.front');
  if(front){
    const frame=$('.navigator',front), base=$('img',frame);
    const note=$('.note',front), pins=$$('.pin',front);
    let index=-1;
    function place(){
      if(!base.naturalWidth)return;
      const rect=frame.getBoundingClientRect(),style=getComputedStyle(base);
      const [a,b]=style.objectPosition.split(' ').map(v=>parseFloat(v)/100);
      const pad=parseFloat(style.paddingLeft);
      const boxW=rect.width-2*pad,boxH=rect.height-2*pad;
      const scale=(style.objectFit==='contain'?Math.min:Math.max)(boxW/base.naturalWidth,boxH/base.naturalHeight);
      const w=base.naturalWidth*scale,h=base.naturalHeight*scale;
      pins.forEach((pin,i)=>{
        const x=(boxW-w)*a+pad+Number(pin.dataset.x)*w/100;
        const y=(boxH-h)*b+pad+Number(pin.dataset.y)*h/100;
        pin.style.left=x+'px';pin.style.top=y+'px';
        pin.hidden=index!==-1;
        if(index===i)base.style.transform='translate('+(rect.width/2-2*x)+'px,'+(rect.height*.41-2*y)+'px) scale(2)';
      });
    }
    function focusDetail(i){
      index=wrap(i,pins.length);
      const pin=pins[index];
      $('strong',note).textContent=two(index+1)+'　 /　'+pin.title;
      $('p',note).textContent=pin.dataset.note;
      note.hidden=false;
      front.classList.add('focusing');
      place();
    }
    function restore(){
      const previous=index;
      index=-1;
      note.hidden=true;
      base.style.removeProperty('transform');
      front.classList.remove('focusing');
      place();
      pins[previous]?.focus({preventScroll:true});
    }
    pins.forEach((pin,i)=>pin.addEventListener('click',()=>{
      focusDetail(i);
      $('[data-do=focus-next]',front).focus({preventScroll:true});
    }));
    actions['focus-next']=()=>focusDetail(index+1);
    actions['focus-prev']=()=>focusDetail(index-1);
    actions.restore=restore;
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape' && !$('dialog[open]') && index>=0)restore();
    });
    base.addEventListener('load',place);
    new ResizeObserver(place).observe(frame);
    place();
  }

  // Track the rendered object, including contain/cover sizing. Never take over click or touch.
  const lens=document.createElement('div'), sample=new Image();
  const finePointer=matchMedia('(hover:hover) and (pointer:fine)');
  let inspected=null, pending=0, originX, originY;
  lens.className='lens';
  lens.setAttribute('aria-hidden','true');
  lens.append(sample);
  document.body.append(lens);
  function hideLens(){
    if (!inspected) return;
    inspected.classList.remove('inspecting');
    inspected=null;
    cancelAnimationFrame(pending);
    pending=0;
    lens.style.opacity='0';
  }
  function magnify(){
    pending=0;
    if(!inspected)return;
    const image=$('img',inspected);
    if(!image.naturalWidth)return;
    const style=getComputedStyle(image);
    const rect=image.getBoundingClientRect();
    const [a,b]=style.objectPosition.split(' ').map(v=>parseFloat(v)/100);
    const scale=(style.objectFit==='contain'?Math.min:Math.max)(rect.width/image.naturalWidth,rect.height/image.naturalHeight);
    const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
    const x=originX-rect.left-(rect.width-w)*a,y=originY-rect.top-(rect.height-h)*b;
    if(x<0||y<0||x>w||y>h){hideLens();return;}
    if(sample.src!==image.src) sample.src=image.src;
    const radius=Math.max(85,Math.min(133,innerWidth*.078));
    lens.style.width=lens.style.height=(radius*2)+'px';
    lens.style.transform='translate3d('+(originX-radius)+'px,'+(originY-radius)+'px,0)';
    sample.style.width=w*2+'px';
    sample.style.height=h*2+'px';
    sample.style.transform='translate3d('+(radius-x*2)+'px,'+(radius-y*2)+'px,0)';
    lens.style.opacity='1';
    inspected.classList.add('inspecting');
  }
  $$('#hero-art, .archetypes .visual, .rivals .visual, #anatomy .visual').forEach(el=>{
    el.addEventListener('pointermove',e=>{
      if(reduce.matches||!finePointer.matches||e.pointerType!=='mouse')return;
      inspected=el;originX=e.clientX;originY=e.clientY;
      if(!pending)pending=requestAnimationFrame(magnify);
    });
    el.addEventListener('pointerleave',hideLens);
    el.addEventListener('pointerdown',hideLens);
  });
  window.addEventListener('scroll',hideLens,{passive:true});
  window.addEventListener('blur',hideLens);
  // Only stage offscreen content. Anchored and restored pages remain visible.
  if ('IntersectionObserver' in window && !reduce.matches) {
    const reveal=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
      if(!isIntersecting)return;
      target.classList.add('seen');
      target.classList.remove('pending');
      reveal.unobserve(target);
    }),{rootMargin:'50px 0px'});
    $$('[data-reveal]').forEach(el=>{
      if(el.getBoundingClientRect().top>innerHeight){
        el.classList.add('pending');
        reveal.observe(el);
      }
    });
  }
  const chapters=$$('.chapter');
  const links=$$('.contents a');
  const home=$('.cover');
  const gallery=$('#lexicon');
  const nav=$$('nav a',header);
  let ticking=false;
  function read() {
    ticking=false;
    const y=scrollY;
    const start=header.offsetHeight+120;
    const max=document.documentElement.scrollHeight-innerHeight;
    const current=chapters.findLastIndex(el=>el.getBoundingClientRect().top<=start);
    const active=home ? Number($('#volumes').getBoundingClientRect().top<=start) :
      gallery ? (gallery.getBoundingClientRect().top<=start ? 3 : 2) : 1;
    header.classList.toggle('scrolled',y>8);
    header.style.setProperty('--read',String(max>0?y/max:0));
    nav.forEach((a,i)=>a.classList.toggle('current',i===active));
    links.forEach((a,i)=>{
      if(current===i && !a.classList.contains('current')){
        const row=a.parentElement;
        row.scrollLeft=a.offsetLeft-row.clientWidth/2+a.clientWidth/2;
      }
      a.classList.toggle('current',i===current);
    });
  }
  function schedule(){if(!ticking){ticking=true;requestAnimationFrame(read);}}
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  if('ResizeObserver' in window)new ResizeObserver(schedule).observe(document.body);
  read();
})();
