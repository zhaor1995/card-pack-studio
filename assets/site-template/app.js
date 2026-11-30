import { createEffects } from './effects.js';

const $ = (selector, root = document) => root.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rgb = value => /^#[\da-f]{6}$/i.test(value || '') ? value.slice(1).match(/../g).map(h => parseInt(h,16)).join(' ') : '216 191 133';
const imageCache = new Map();
const main = $('#home');
let config, opening;

// Each URL is fetched only once. Decoded blob URLs are shared by every surface.
async function prepareAssets(onProgress) {
  const urls = [...new Set([config.pack,config.back,config.rareBack,config.foil,...config.cards.map(c=>c.image)])];
  const expected = config.assetBytes || {};
  const byteMode = urls.every(url=>Number.isFinite(expected[url]) && expected[url]>0);
  const total = byteMode ? urls.reduce((n,url)=>n+expected[url],0) : urls.length;
  const received = new Map(urls.map(url=>[url,imageCache.has(url)?(byteMode?expected[url]:1):0]));
  const update = () => onProgress({fraction:[...received.values()].reduce((a,b)=>a+b,0)/total,byteMode,done:urls.filter(u=>imageCache.has(u)).length,total:urls.length});
  const queue=urls.filter(url=>!imageCache.has(url)); let next=0;
  update();
  const results=await Promise.allSettled(Array.from({length:Math.min(4,queue.length)},async()=>{
    while(next<queue.length){
      const url=queue[next++];let objectURL;
      try {
        const version=config.assetVersions?.[url];
        const requestURL=version?`${url}${url.includes('?')?'&':'?'}v=${encodeURIComponent(version)}`:url;
        const response=await fetch(requestURL,{cache:version?'default':'reload'});
        if(!response.ok)throw new Error(`Resource ${response.status}: ${url}`);
        const chunks=[];let count=0;
        if(response.body){const reader=response.body.getReader();while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);count+=value.byteLength;if(byteMode){received.set(url,Math.min(count,expected[url]));update();}}}
        else {const bytes=new Uint8Array(await response.arrayBuffer());chunks.push(bytes);count=bytes.length;}
        if(byteMode&&count!==expected[url])throw new Error(`Resource length mismatch: ${url}`);
        objectURL=URL.createObjectURL(new Blob(chunks,{type:response.headers.get('Content-Type') || 'image/webp'}));
        const image=new Image();image.src=objectURL;await image.decode();
        if(!image.naturalWidth)throw new Error(`Image decode failed: ${url}`);
        imageCache.set(url,{url:objectURL,image});received.set(url,byteMode?expected[url]:1);update();
        for(const target of document.querySelectorAll('img[data-src]'))if(target.dataset.src===url)target.src=objectURL;
      }catch(error){if(objectURL)URL.revokeObjectURL(objectURL);received.set(url,0);update();throw error;}
    }
  }));
  const failure=results.find(r=>r.status==='rejected');if(failure)throw failure.reason;
}

function imageTag(url, classes='', alt=''){
  const known=imageCache.get(url);
  return `<img class="${classes}" data-src="${esc(url)}" ${known?`src="${known.url}"`:''} alt="${esc(alt)}" draggable="false">`;
}

function renderHome(){
  const rare=config.cards.find(c=>c.rare);
  main.innerHTML=`<header class="site-header"><a class="wordmark" href="#">${esc(config.brand)}</a><button class="replay" type="button" aria-label="重新拆包"><span aria-hidden="true">↻</span> 再拆一次</button></header>
    <section class="hero"><div class="hero-copy"><p class="eyebrow">${esc(config.kicker||'COLLECT THE MOMENTS')}</p><h1 tabindex="-1">${esc(config.headline)}</h1><p class="hero-description">${esc(config.description)}</p><a class="journey-link" href="#collection">看看我的收藏 <span aria-hidden="true">↗</span></a></div><div class="hero-art"><div class="hero-art-orbit" aria-hidden="true"></div><figure>${imageTag(rare.image,'','')}<figcaption><span>${esc(rare.rarityLabel||'UR')}</span>${esc(rare.title)}</figcaption></figure><p class="hero-art-note">${esc(rare.subtitle||'')}</p></div></section>
    <section class="collection" id="collection" aria-label="卡牌收藏"><div class="collection-heading"><h2>${esc(config.collectionTitle||'收藏这一刻。')}</h2><span>01 — ${String(config.cards.length).padStart(2,'0')}</span></div><div class="collection-grid">${config.cards.map((c,i)=>`<figure class="collection-card">${imageTag(c.image,'',c.title)}<figcaption><span class="collection-index">${String(i+1).padStart(2,'0')}</span><div><h3>${esc(c.title)}</h3><p>${esc(c.subtitle)}</p></div><span class="collection-rarity">${esc(c.rarityLabel||(c.rare?'UR':'R'))}</span></figcaption></figure>`).join('')}</div></section><footer class="site-footer"><span>${esc(config.brand)}</span><span>${esc(config.footer||'下一次惊喜，等你开启。')}</span></footer>`;
  $('.replay').addEventListener('click',()=>begin());
}

class Opening {
  constructor(){
    this.controller=new AbortController();this.signal=this.controller.signal;
    this.state={phase:'sealed',tear:0,dragging:false,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,impact:{id:0,kind:'none',card:-1},anticipationCard:-1,rareIndex:config.cards.length-1};
    this.ready=false;this.started=false;this.disposed=false;this.timers=[];this.paused=new Set();this.drag=null;this.hoverFrame=0;
    const host=document.createElement('section');this.host=host;
    host.className='opening-pack';host.tabIndex=-1;host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');host.setAttribute('aria-label',config.title+' · 拆开卡包');
    host.dataset.phase='sealed';host.dataset.prepared='false';host.dataset.dragging='false';host.dataset.reduced=String(this.state.reduced);
    host.innerHTML=`<div class="opening-pack__backdrop"></div><button class="skip" type="button" disabled>跳过开场 <span aria-hidden="true">↗</span></button><div class="opening-pack__stage"><div class="opening-pack__packet"><div class="opening-pack__packet-shadow"></div><div class="opening-pack__packet-charge"></div><div class="opening-pack__foil">${imageTag(config.pack,'opening-pack__packet-image')}</div><div class="opening-pack__packet-highlight"></div><button class="opening-pack__seal" aria-label="向右拖动，撕开卡包；也可以按回车或空格" disabled><span class="opening-pack__seal-fixed">${imageTag(config.pack,'opening-pack__packet-image')}</span><span class="opening-pack__seal-peeled">${imageTag(config.pack,'opening-pack__packet-image')}</span><span class="opening-pack__pull" aria-hidden="true">→</span></button><div class="opening-pack__tear-line"></div><div class="opening-pack__tear-glow"></div></div><div class="opening-pack__cards" data-dealt="false">${config.cards.map((c,i)=>this.cardMarkup(c,i)).join('')}</div></div><div class="opening-pack__wash"></div><div class="opening-pack__instruction"><div class="opening-pack__load-label"><span class="load-copy" role="status" aria-live="polite">准备你的收藏</span><span class="opening-pack__percentage">0%</span><button class="opening-pack__retry" type="button" hidden>重试 ↻</button></div><div class="opening-pack__progress" role="progressbar" aria-label="资源加载" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div></div><p class="sequence-status" aria-live="polite"></p>`;
    $('#opening-root').append(host);this.packet=$('.opening-pack__packet',host);this.trigger=$('.opening-pack__seal',host);this.cards=[...host.querySelectorAll('.opening-pack__card')];
    this.fx=createEffects(host,this.packet,()=>this.state,config.effects);
    const listen=(target,event,fn,options={})=>target.addEventListener(event,fn,{...options,signal:this.signal});
    listen(this.trigger,'pointerdown',e=>this.down(e));listen(this.trigger,'pointermove',e=>this.move(e));listen(this.trigger,'pointerup',()=>this.cancelDrag());listen(this.trigger,'pointercancel',()=>this.cancelDrag());
    listen(this.trigger,'click',e=>{if(e.detail===0)this.open();});
    listen($('.skip',host),'click',()=>this.finish());listen($('.opening-pack__retry',host),'click',()=>this.load());
    listen(host,'pointermove',e=>this.hover(e));listen(host,'pointerleave',()=>this.resetHover());listen(window,'blur',()=>{this.cancelDrag();this.resetHover();});
    listen(document,'visibilitychange',()=>this.visibility());
    listen(host,'keydown',e=>{
      if(e.key==='Escape'&&this.ready){e.preventDefault();this.finish();return;}
      if(e.key==='Tab'){
        const focusable=[...host.querySelectorAll('button:not(:disabled):not([hidden])')].filter(el=>el.getBoundingClientRect().width && (el===this.trigger?this.state.phase==='sealed':true));
        if(!focusable.length){e.preventDefault();host.focus();return;}
        const first=focusable[0],last=focusable[focusable.length-1];
        if(e.shiftKey&&(document.activeElement===first||document.activeElement===host)){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===host)){e.preventDefault();first.focus();}
      }
    });
    const pref=matchMedia('(prefers-reduced-motion: reduce)');listen(pref,'change',e=>{this.state.reduced=e.matches;host.dataset.reduced=String(e.matches);this.fx.wake();if(e.matches){this.resetHover();if(this.started)this.finish();}});
    host.focus({preventScroll:true});this.load();
  }
  cardMarkup(card,index){
    const rare=card.rare;const slot=rare?0:[-2,-1,1,2][index];
    const variables=`--slot:${slot};--fan-angle:${slot*3.5}deg;--card-y:${Math.abs(slot)*14}px;--burst-turn:${slot*19}deg;--launch-rotation:${slot*34+(rare?8:0)}deg;--deal-delay:${rare?45:Math.abs(slot)*24}ms;--flip-duration:${rare?750:450}ms;--anticipation-duration:${rare?650:280}ms;--card-accent:${rgb(card.accent)}`;
    return `<div class="opening-pack__card${rare?' opening-pack__card--ur':''}" style="${variables}" data-revealed="false" data-active="false" data-anticipating="false" data-settled="false"><div class="opening-pack__card-edge-glow"></div><div class="opening-pack__card-turn"><div class="opening-pack__card-back" aria-hidden="true">${imageTag(rare?config.rareBack:config.back,'opening-pack__card-back-art')}</div><div class="opening-pack__card-front" aria-hidden="true"><span class="opening-pack__rarity">${esc(card.rarityLabel||(rare?'UR':'R'))}</span><div class="opening-pack__card-art">${imageTag(card.image)}</div><div class="opening-pack__card-name"><strong>${esc(card.title)}</strong><span>${esc(card.subtitle)}</span></div><div class="opening-pack__prism"></div><div class="opening-pack__card-shine"></div></div></div></div>`;
  }
  async load(){
    if(this.loading||this.disposed)return;const fromRetry=document.activeElement===$('.opening-pack__retry',this.host);this.loading=true;this.host.dataset.loadingError='false';$('.opening-pack__retry',this.host).hidden=true;
    try{
      await prepareAssets(progress=>{
        if(this.disposed)return;
        const ratio=Math.min(.99,Math.max(0,progress.fraction));const percentage=Math.floor(ratio*100);
        const lines=Array.isArray(config.loadingLines)&&config.loadingLines.length?config.loadingLines:['正在准备你的收藏','给画面加一点闪光','好戏马上开场'];
        const line=progress.fraction>=1?'正在准备画面':lines[Math.min(lines.length-1,Math.floor(ratio*lines.length))];
        const label=$('.load-copy',this.host);if(label.textContent!==line)label.textContent=line;
        $('.opening-pack__percentage',this.host).textContent=progress.byteMode?`${percentage}%`:`${progress.done}/${progress.total}`;
        const bar=$('.opening-pack__progress',this.host);bar.setAttribute('aria-valuenow',String(percentage));bar.setAttribute('aria-valuetext',progress.byteMode?`已接收 ${percentage}%`:`已准备 ${progress.done}/${progress.total} 项素材`);$('span',bar).style.transform=`scaleX(${ratio})`;
      });
      if(this.disposed)return;
      this.fitPacket();this.host.style.setProperty('--foil-image',`url("${imageCache.get(config.foil).url}")`);
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));if(this.disposed)return;
      this.ready=true;this.host.dataset.prepared='true';this.trigger.disabled=false;$('.skip',this.host).disabled=false;
      $('.load-copy',this.host).textContent='向右拖动，撕开卡包';$('.opening-pack__percentage',this.host).hidden=true;$('.opening-pack__progress',this.host).hidden=true;
      if(fromRetry||document.activeElement===this.host)this.trigger.focus({preventScroll:true});
    }catch(error){
      if(this.disposed)return;console.error(error);this.host.dataset.loadingError='true';$('.load-copy',this.host).textContent='一份素材还没准备好，再试一次';$('.opening-pack__retry',this.host).hidden=false;$('.opening-pack__retry',this.host).focus();
    }finally{this.loading=false;}
  }
  fitPacket(){
    const image=imageCache.get(config.pack).image;const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);const {data}=ctx.getImageData(0,0,canvas.width,canvas.height);let x0=canvas.width,y0=canvas.height,x1=0,y1=0;
    for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){if(data[(y*canvas.width+x)*4+3]>24){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}}
    if(x1<=x0||y1<=y0)throw new Error('Pack image has no visible pixels');
    const w=x1-x0+1,h=y1-y0+1;this.host.style.setProperty('--pack-ratio',String(w/h));
    for(const img of this.host.querySelectorAll('.opening-pack__packet-image')){img.style.width=`${canvas.width/w*100}%`;img.style.height=`${canvas.height/h*100}%`;img.style.left=`${-x0/w*100}%`;img.style.top=`${-y0/h*100}%`;}
  }
  down(e){if(!this.ready||this.started||this.drag||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;e.preventDefault();this.trigger.focus();this.trigger.setPointerCapture(e.pointerId);this.drag={id:e.pointerId,x:e.clientX,distance:Math.max(130,this.trigger.clientWidth*.84)};this.state.dragging=true;this.host.dataset.dragging='true';}
  move(e){if(!this.drag||e.pointerId!==this.drag.id||this.started)return;const p=Math.max(0,Math.min(1,(e.clientX-this.drag.x)/this.drag.distance));this.state.tear=p;this.host.style.setProperty('--tear',String(p));this.fx.wake();if(p>=.55){if(this.trigger.hasPointerCapture(e.pointerId))this.trigger.releasePointerCapture(e.pointerId);this.open();}}
  cancelDrag(){if(!this.drag||this.started)return;if(this.trigger.hasPointerCapture(this.drag.id))this.trigger.releasePointerCapture(this.drag.id);this.drag=null;this.state.dragging=false;this.state.tear=0;this.host.dataset.dragging='false';this.host.style.setProperty('--tear','0');this.fx.wake();}
  hover(e){if(this.started||this.state.reduced||e.pointerType!=='mouse')return;const r=this.packet.getBoundingClientRect();const nx=Math.max(-1,Math.min(1,(e.clientX-r.x-r.width/2)/(r.width*.8))),ny=Math.max(-1,Math.min(1,(e.clientY-r.y-r.height/2)/(r.height*.65)));const proximity=Math.max(0,Math.min(1,2.15-Math.hypot((e.clientX-r.x-r.width/2)/(r.width*.8),(e.clientY-r.y-r.height/2)/(r.height*.65))));this.hoverTarget=[-ny*9*proximity,nx*13*proximity,proximity,50+nx*45,50+ny*43];this.wakeHover();}
  resetHover(){this.hoverTarget=[0,0,0,50,50];this.wakeHover();}
  wakeHover(){if(this.hoverFrame||document.hidden||this.disposed)return;this.hoverValue??=[0,0,0,50,50];const tick=()=>{const target=this.hoverTarget||[0,0,0,50,50];let diff=0;this.hoverValue=this.hoverValue.map((value,i)=>{diff+=Math.abs(target[i]-value);return value+(target[i]-value)*.18;});['--tilt-x','--tilt-y','--hover-intensity','--pointer-x','--pointer-y'].forEach((key,i)=>this.host.style.setProperty(key,`${this.hoverValue[i]}${i<2?'deg':i>2?'%':''}`));this.hoverFrame=diff>.03?requestAnimationFrame(tick):0;};this.hoverFrame=requestAnimationFrame(tick);}
  later(ms,fn){const timer={remaining:ms,fn,handle:null,due:0};this.timers.push(timer);this.schedule(timer);}
  schedule(timer){if(document.hidden||this.disposed||timer.handle!==null)return;timer.due=performance.now()+timer.remaining;timer.handle=setTimeout(()=>{this.timers=this.timers.filter(t=>t!==timer);timer.handle=null;if(!this.disposed)timer.fn();},timer.remaining);}
  visibility(){
    if(document.hidden){this.cancelDrag();cancelAnimationFrame(this.hoverFrame);this.hoverFrame=0;this.host.dataset.paused='true';for(const a of this.host.getAnimations({subtree:true})){if(a.playState==='running'){a.pause();this.paused.add(a);}}for(const t of this.timers){if(t.handle!==null){clearTimeout(t.handle);t.remaining=Math.max(0,t.due-performance.now());t.handle=null;}}}
    else {this.host.dataset.paused='false';for(const a of this.paused)if(a.playState==='paused')a.play();this.paused.clear();for(const t of this.timers)this.schedule(t);this.wakeHover();}
  }
  phase(value){this.state.phase=value;this.host.dataset.phase=value;if(!['sealed','charging','rupture'].includes(value))$('.opening-pack__cards',this.host).dataset.dealt='true';if(value==='burst'||value==='reveal')this.host.dataset.climax='true';this.fx.wake();}
  anticipate(index){this.state.anticipationCard=index;this.cards.forEach((card,i)=>{card.dataset.active=String(i===index);card.dataset.anticipating=String(i===index);});$('.sequence-status',this.host).textContent=`即将揭晓${config.cards[index].title}`;this.fx.wake();}
  flip(index){this.state.anticipationCard=-1;const card=this.cards[index];card.dataset.anticipating='false';card.dataset.revealed='true';$('.opening-pack__card-front',card).setAttribute('aria-hidden','false');this.fx.wake();}
  strike(kind,index=-1){this.state.impact={id:this.state.impact.id+1,kind,card:index};if(index>=0)this.cards[index].dataset.settled='true';this.fx.wake();}
  open(){
    if(this.started||!this.ready||this.disposed)return;this.started=true;this.state.dragging=false;this.state.tear=1;this.drag=null;this.host.dataset.dragging='false';this.host.style.setProperty('--tear','1');this.trigger.disabled=true;this.trigger.tabIndex=-1;$('.opening-pack__instruction',this.host).setAttribute('aria-hidden','true');this.resetHover();$('.skip',this.host).focus({preventScroll:true});
    if(this.state.reduced){this.phase('cards');this.cards.forEach((_,i)=>this.flip(i));this.later(900,()=>this.reveal());this.later(1300,()=>this.finish());return;}
    this.phase('charging');this.later(180,()=>{this.phase('rupture');this.strike('pack');});this.later(260,()=>this.phase('dealing'));this.later(1100,()=>this.phase('cards'));
    [1380,2520,3660,4800].forEach((time,i)=>{this.later(time,()=>this.anticipate(i));this.later(time+280,()=>this.flip(i));this.later(time+730,()=>this.strike('card',i));});
    this.later(6020,()=>{this.phase('ur-charge');this.anticipate(4);});this.later(6670,()=>{this.phase('ur-flip');this.flip(4);});this.later(7420,()=>{this.phase('spotlight');this.strike('ur',4);});this.later(8620,()=>{this.phase('burst');this.strike('exit',4);});this.later(9270,()=>this.reveal());this.later(10120,()=>this.finish());
  }
  reveal(){this.phase('reveal');document.body.dataset.homeVisible='true';}
  finish(){if(!this.ready||this.disposed)return;document.body.dataset.homeVisible='true';document.body.classList.remove('is-opening');main.inert=false;this.dispose();$('h1',main).focus({preventScroll:true});}
  dispose(){if(this.disposed)return;this.disposed=true;this.cancelDrag();this.controller.abort();this.timers.forEach(t=>clearTimeout(t.handle));cancelAnimationFrame(this.hoverFrame);this.fx.destroy();this.host.remove();}
}

function begin(){if(opening)opening.dispose();window.scrollTo({top:0,behavior:'instant'});document.body.dataset.homeVisible='false';document.body.classList.add('is-opening');main.inert=true;opening=new Opening();}

try{
  const response=await fetch('./config.json');if(!response.ok)throw new Error(`Config ${response.status}`);config=await response.json();
  if(!Array.isArray(config.cards)||config.cards.length!==5||config.cards.filter(c=>c.rare).length!==1)throw new Error('Config requires four regular cards and one rare card.');
  config.cards=[...config.cards.filter(c=>!c.rare),...config.cards.filter(c=>c.rare)];
  document.title=config.title;document.documentElement.style.setProperty('--accent',config.accent||'#315c49');
  if(config.theme)for(const [key,value] of Object.entries(config.theme)){if(['paper','ink','night','night-light'].includes(key)&&/^#[\da-f]{3,8}$/i.test(value))document.documentElement.style.setProperty(`--${key}`,value);}
  renderHome();begin();
}catch(error){console.error(error);main.inert=false;main.innerHTML='<div class="boot-error"><p>暂时没有打开这份收藏。</p><button type="button">重新加载</button></div>';main.querySelector('button').addEventListener('click',()=>location.reload());}
