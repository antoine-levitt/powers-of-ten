const $ = selector => document.querySelector(selector);
const view = $('#view');
// A navigation owns its pending image decodes. A later selection can
// supersede it even when both requests name the same specimen.
const images=pixelCache(48*1024*1024);
async function loadImage(src,signal) {
  const cached=images.get(src);
  if(cached) return cached;
  let image;
  if(typeof createImageBitmap==='function' && location.protocol!=='file:') {
    // Decode directly into the drawable bitmap. Going through an <img>
    // first can retain a second decoded copy in the browser's image cache.
    const response=await fetch(src,{signal});
    if(!response.ok) throw new Error('Image request failed ('+response.status+')');
    image=await createImageBitmap(await response.blob());
  } else {
    image=new Image();
    const stop=()=>image.removeAttribute('src');
    signal?.addEventListener('abort',stop,{once:true});
    try {
      image.src=src;
      await image.decode();
    } finally {
      signal?.removeEventListener('abort',stop);
    }
  }
  if(signal?.aborted) {
    image.close?.();
    throw signal.reason;
  }
  images.put(src,image);
  return image;
}
const specimens = {
  print: {
    label:'Zoomable print of a lighthouse at sunset',
    async make(signal) {
      return makePrint(await loadImage('coast.png',signal));
    },
    renderer:printRenderer
  },
  cloth: {
    label:'Zoomable swatch of striped woven cloth',
    make:makeCloth,
    renderer:clothRenderer
  },
  leaf: {
    label:'Leaf underside, from the whole blade to atoms',
    async make(signal) {
      const [image,relief,tissue]=await Promise.all(
        ['blade.webp','relief.webp','tissue.webp?v=12'].map(src=>loadImage(src,signal)));
      return {...makeLeaf(image),maps:{relief,tissue}};
    },
    renderer:leafRenderer
  }
};

function start() {
  let scene, render, camera, trace, availableTrace;
  const picker = $('#specimen');
  const labelButton=$('#label-toggle');
  const coverageKey=$('#coverage-key');
  const labels=labelOverlay($('#labels'),labelButton,coverageKey);
  for(const [button,pref] of [[labelButton,'atlas.labels'],[coverageKey,'atlas.coverage']]) {
    try {
      if(localStorage.getItem(pref)==='off') button.setAttribute('aria-pressed','false');
    } catch {} // Some browsers disallow storage on local files.
    button.onclick=()=>{
      const enabled=button.getAttribute('aria-pressed')!=='true';
      button.setAttribute('aria-pressed',String(enabled));
      try { localStorage.setItem(pref,enabled?'on':'off'); } catch {}
      if(button===coverageKey) lastCentre=null;
      if(camera) redraw();
    };
  }
  const comparison=$('#edge-comparison');
  function setEdge(version) {
    comparison.hidden=!version;
    if(scene?.margin) scene.margin.enabled=version==='torn';
    for(const button of comparison.children)
      button.setAttribute('aria-pressed',String(button.dataset.edge===version));
    labels.clear();
    lastCentre=null;
  }
  for(const button of comparison.children) button.onclick=()=>{
    interrupt();
    clearPoint();
    setEdge(button.dataset.edge);
    history.replaceState(null,'','#leaf/'+button.dataset.edge);
  };
  let active, loading;
  async function switchTo(id,landmark) {
    labels.clear();
    loading?.abort();
    const request = loading = new AbortController();
    const entry = specimens[id];
    previousTap=null;
    picker.value = id;
    const status=$('#loading');
    const message=$('#loading span');
    $('#atlas').inert=true;
    $('#retry').hidden=true;
    status.classList.remove('error');
    message.textContent='Preparing '+picker.selectedOptions[0].text.toLowerCase()+'…';
    status.hidden=false;
    if(active===entry && !landmark) {
      status.hidden=true;
      $('#atlas').inert=false;
      return reset();
    }
    if(active!==entry) {
      // Keep the previous scene usable on failure. Only commit the new
      // resources after decoding succeeds and the route is still current.
      let model,draw;
      try {
        // The print and weave build their raster tables synchronously.
        // Paint the loading status before starting that work.
        if((id==='print' || id==='cloth') && !document.hidden) {
          await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
          if(request.signal.aborted) return;
        }
        model=await entry.make(request.signal);
        if(request.signal.aborted) return;
        draw=entry.renderer(view,model);
      } catch(error) {
        if(request.signal.aborted) return;
        request.abort();
        console.error(error);
        message.textContent=location.protocol==='file:' ?
          'Open atlas.html or use a local server to load this specimen.' : 'The specimen could not load.';
        $('#retry').hidden=!!active;
        $('#atlas').inert=!active;
        if(active) {
          status.classList.add('error');
          labels.update(scene,camera,inspector,$('#pin'),context);
          message.textContent='Could not load this specimen. Please try again.';
          setTimeout(()=>{if(loading===request) status.hidden=true;},3500);
          picker.value=Object.keys(specimens).find(key=>specimens[key]===active);
          history.replaceState(null,'','#'+picker.value);
        }
        return;
      }
      if(active) {
        render.cancel();
        delete active.draw;
        delete active.scene;
      }
      active=entry;
      scene=entry.scene=model;
      render=entry.draw=draw;
    }
    animation = null;
    pointers.clear();
    gesture=tap=null;
    view.setAttribute('aria-label',entry.label);
    document.title = picker.selectedOptions[0].text+' · Powers of Ten';
    if (!camera || camera.scene.width!==scene.width || camera.scene.height!==scene.height) {
      clearPoint();
      camera = new Camera(scene);
      resize();
    } else {
      camera.scene = scene;
      if (camera.z>camera.maxZoom) {
        const pointer=selected && !$('#pin').hidden ? camera.screen(selected) : camera.middle;
        camera.place(camera.world(pointer),pointer,camera.maxZoom);
      }
      lastCentre = null;
      if (selected) inspect(camera.screen(selected));
      redraw();
    }
    const list=$('#coverage dl');
    list.replaceChildren();
    for(const {region,note} of scene.coverage?.todos ?? []) {
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=region;
      dd.textContent=note;
      list.append(dt,dd);
    }
    $('#coverage').open=false;
    const comparing=scene.margin && ['intact','torn'].includes(landmark);
    setEdge(comparing ? landmark : null);
    if(comparing) {
      const {target,span}=scene.margin;
      clearPoint();
      camera.place(target,camera.middle,Math.log10(camera.base*Math.min(camera.w,camera.h)/span));
      redraw();
    } else if(scene.views && Object.hasOwn(scene.views,landmark)) {
      const {target,span}=scene.views[landmark]();
      visit(target,span,false);
    }
    $('#loading').hidden = true;
    $('#atlas').inert=false;
  }
  let inspectedLevel, pinRadius;
  function lengthLabel(m) {
    m=+m.toPrecision(3);
    const [unit,label] = m>=.01 ? [.01,'cm'] : m>=.001 ? [.001,'mm'] :
      m>=1e-6 ? [1e-6,'µm'] : m>=1e-9 ? [1e-9,'nm'] : [1e-10,'Å'];
    return +(m/unit).toPrecision(3)+' '+label;
  }
  let dpr, selected, frame, animation, lastCentre, context;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact=matchMedia('(pointer:coarse), (max-width:635px)');
  const inspector=$('#inspect');
  const stage=$('#stage');
  compact.onchange=()=>{
    inspector.hidden=compact.matches || !selected;
    redraw();
  };

  function resize() {
    dpr = Math.min(2,window.devicePixelRatio || 1);
    view.width = Math.round(innerWidth*dpr);
    view.height = Math.round(innerHeight*dpr);
    lastCentre = null;
    camera.resize(innerWidth,innerHeight);
    redraw();
  }
  function ruler() {
    const target = camera.pixel * Math.min(innerWidth*.19,120);
    const step = 10**Math.floor(Math.log10(target));
    const length = [10,5,2,1].map(n=>n*step).find(n=>n<=target*1.1);
    $('#ruler span').textContent = lengthLabel(length);
    $('#ruler div').style.width = length/camera.pixel+'px';
  }
  function redraw() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function paint(time) {
    frame = null;
    const animating = !!animation;
    if (animation) animation(time);
    // Camera.place replaces the centre on every move. Opening the inspector
    // alone should leave an already sharp canvas untouched.
    if (camera.centre !== lastCentre) {
      const moving = !!lastCentre && (!animating || !!animation);
      const viewport=camera.viewport;
      viewport.hideCoverage=coverageKey.getAttribute('aria-pressed')!=='true';
      render(viewport,dpr,moving,trace);
      lastCentre = camera.centre;
    }
    const remaining=camera.maxZoom-camera.z;
    $('#closer').hidden = remaining<=.001;
    $('#closer').firstChild.textContent = remaining<1 ? 'Zoom in ' : 'Zoom in 10× ';
    const focus=selected && !$('#pin').hidden ? selected : camera.centre;
    const level=scene.stage?.(camera.pixel,focus) ?? 0;
    const sample=scene.inspect(focus,level);
    const centre=camera.centre;
    const centred=focus.x===centre.x && focus.y===centre.y;
    context=scene.context(camera,centred ? sample : scene.inspect(centre,scene.stage?.(camera.pixel,centre) ?? 0));
    $('#stage span').textContent=context;
    $('#stage b').hidden=!sample.todo;
    stage.setAttribute('aria-label',context+' · Inspect '+sample.title+(sample.todo?' (unfinished detail)':''));
    if(selected && level!==inspectedLevel) {
      const wasTracing=!!trace?.stop;
      describe(level);
      if (wasTracing && availableTrace?.stop) setTrace(availableTrace);
    }
    ruler();
    if (selected) {
      const {x,y} = camera.screen(selected);
      const outside = x<0 || y<0 || x>camera.w || y>camera.h;
      $('#pin').hidden = outside;
      if (outside && !trace) clearPoint();
      else {
        const diameter=pinRadius ? 2*pinRadius/camera.pixel+8 : 26;
        $('#pin').style.setProperty('--diameter',Math.max(26,diameter)+'px');
        $('#pin').classList.toggle('ring',!!pinRadius);
        $('#pin').style.left = x+'px';
        $('#pin').style.top = y+'px';
        // A tiny off-centre zoom can move the pin across the midline.
        // Keep the panel (and its exclusion area for labels) on its side.
        const slack=Math.min(48,Math.max(0,camera.w/2-320));
        if(Math.abs(x-camera.w/2)>slack) inspector.classList.toggle('right',x<camera.w/2);
      }
    }
    if(trace || !$('#loading').hidden) labels.clear();
    else labels.update(scene,camera,inspector,$('#pin'),context,!!animation);
  }

  function setTrace(value) {
    if (trace !== value) {
      trace = value;
      lastCentre = null;
      redraw();
    }
    const button = $('#trace');
    button.hidden = !availableTrace;
    button.setAttribute('aria-pressed',!!trace);
    button.textContent = trace ? (trace.stop ?? 'Stop tracing') : availableTrace?.label;
  }
  $('#trace').onclick = () => setTrace(trace ? null : availableTrace);

  function clearPoint() {
    availableTrace = null;
    $('#find').onclick = $('#read-more').onclick = null;
    setTrace(null);
    selected = null;
    $('#inspect').hidden = $('#pin').hidden = true;
    redraw();
  }
  function inspect(point,open=!compact.matches,label) {
    selected = label?.point ?? camera.world(point);
    inspector.classList.toggle('right',camera.screen(selected).x<camera.w/2);
    inspector.hidden=!open;
    $('#pin').hidden=false;
    describe(scene.stage?.(camera.pixel,selected) ?? 0,label?.detail);
    redraw();
  }
  function describe(level,detail) {
    inspectedLevel = level;
    const result = detail ?? scene.inspect(selected,level);
    const entry=fieldGuide.get(result.topic);
    $('#description').textContent=entry.short;
    $('#read-more').onclick=()=>{
      $('#reading h2').textContent=result.title;
      $('#intro').textContent=entry.short;
      $('#explanation').textContent=entry.more;
      $('#simplification').textContent=entry.model;
      $('#observation').textContent=result.observation ?? '';
      const activity=$('#activity');
      activity.hidden=!entry.activity;
      if(entry.activity) [activity.textContent,activity.href]=entry.activity;
      else activity.removeAttribute('href');
      openGuide('reading');
    };
    pinRadius=result.pinRadius;
    const find=$('#find');
    find.hidden=!result.find;
    find.textContent=result.find?.label;
    find.onclick=!result.find ? null : ()=>{
      const target=result.find.target(scene);
      if(!target) {
        find.textContent='No particle within reach';
        return;
      }
      visit(target,result.find.span);
    };
    availableTrace = result.trace;
    setTrace(null);
    const [unit,label]=scene.width<.001 ? [1e-6,'µm'] : [1e-3,'mm'];
    const places=Math.max(2,Math.ceil(Math.log10(unit/camera.pixel)));
    $('#position').textContent = (selected.x/unit).toFixed(places)+' × '+(selected.y/unit).toFixed(places)+' '+label;
    $('#material').textContent = result.title;
    $('#todo').hidden=!result.todo;
    $('#todo span').textContent=result.todo?.note ?? '';
    $('#inspect').scrollTop=0;
    $('#layers').replaceChildren(...result.layers.map(({color,name}) => {
      const span = document.createElement('span');
      span.style.setProperty('--color',color);
      span.textContent = name;
      return span;
    }));
  }
  // Explicit specimen destinations use a physical field size on the short
  // axis. Normal pan, pinch and zoom never consult a destination.
  function visit(target,span,animate=true) {
    interrupt();
    clearPoint();
    const from=camera.z, start=camera.screen(target), end=camera.middle;
    const goal=span ? Math.min(camera.maxZoom,Math.log10(camera.base*Math.min(camera.w,camera.h)/span)) : from;
    const duration=animate && span && !reduced.matches ? 320+Math.abs(goal-from)*385 : 0;
    const time=performance.now();
    function move(t) {
      const f=t*t*(3-2*t);
      const z=from+(goal-from)*f;
      // When backing out to a parent, let its screen offset shrink with
      // the zoom. A fixed pixel offset would fly far outside the organelle.
      const offset=from>goal+.01 ? (10**(z-goal)-1)/(10**(from-goal)-1) : 1-f;
      camera.place(target,{x:end.x+(start.x-end.x)*offset,y:end.y+(start.y-end.y)*offset},z);
      if(t===1) {
        animation=null;
        inspect(end);
      } else redraw();
    }
    if(!duration) return move(1);
    animation=now=>move(Math.max(0,Math.min(1,(now-time)/duration)));
    animation.goal=goal;
    redraw();
  }
  function interrupt() {
    animation = null;
  }
  function zoom(z, pointer = selected && !$('#pin').hidden ? camera.screen(selected) : camera.middle, duration = 350, home = false) {
    interrupt();
    const start = performance.now(), from = camera.z;
    const to = Math.max(0, Math.min(camera.maxZoom,z));
    const anchor = camera.world(pointer);
    const target = home ? camera.home : anchor;
    function move(t) {
      const next = from+(to-from)*t;
      const progress = home && from>.01 ? (10**(-next)-10**(-from))/(1-10**(-from)) : t;
      camera.place({x:anchor.x+(target.x-anchor.x)*progress,y:anchor.y+(target.y-anchor.y)*progress},pointer,next);
    }
    if (!duration || reduced.matches) move(1);
    else {
      animation = time => {
        const t = Math.max(0, Math.min(1,(time-start)/duration));
        move(t*t*(3-2*t));
        if (t===1) animation = null;
        else redraw();
      };
      animation.goal = to;
    }
    redraw();
  }
  function reset() {
    setEdge(null);
    // Resetting a named view should survive a reload.
    if(location.hash.includes('/')) history.pushState(null,'','#'+picker.value);
    previousTap=null;
    clearPoint();
    zoom(0,camera.middle,480+Math.max(0,camera.z-3)*125,true);
  }
  const step = direction => zoom((animation?.goal ?? camera.z)+direction*Math.log10(2));
  $('#home').onclick = reset;
  $('#inspect .close').onclick = clearPoint;
  $('#closer').onclick = () => {
    if(compact.matches) inspector.hidden=true;
    const distance=Math.min(1,camera.maxZoom-camera.z);
    zoom(camera.z+distance,undefined,620*distance);
  };
  const pos = e => ({x:e.clientX,y:e.clientY});
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const pointers = new Map();
  let gesture, tap, previousTap;
  function fingers() {
    const [a,b] = pointers.values();
    return b ? {point:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},span:Math.max(1,distance(a,b))} : {point:a,span:1};
  }
  function begin(time,doubleTap=false) {
    const {point,span} = fingers();
    const z=camera.z;
    gesture = {anchor:camera.world(point),point,span,z,doubleTap,samples:[{point,time,z}]};
  }
  // Measure velocity in screen pixels and log magnification per millisecond.
  // Keep the last pair even when a slow frame spans the sampling window.
  function sampleMotion(point,time) {
    const {samples}=gesture;
    if(samples.at(-1).time===time) samples.pop();
    while(samples.length>1 && time-samples[0].time>110) samples.shift();
    samples.push({point,time,z:camera.z});
  }
  function glide(time) {
    const {samples}=gesture.pinch ?? gesture;
    if(reduced.matches || samples.length<2) return;
    const first=samples[0], last=samples.at(-1);
    // A short delay before pointerup is common. Fade out the velocity
    // over a longer pause so users can place a target precisely.
    const weight=Math.min(1,(110-(time-last.time))/65);
    if(weight<=0 || last.time-first.time>200) return;
    const rate=weight/Math.max(24,last.time-first.time);
    const vx=(last.point.x-first.point.x)*rate;
    const vy=(last.point.y-first.point.y)*rate;
    const vz=(last.z-first.z)*rate;
    const speed=Math.hypot(vx,vy);
    const zooming=Math.abs(vz)>.00035;
    if(!zooming && speed<.13) return;

    // The initial slope of the cubic is 3. Continue at release speed,
    // capping fast flicks and keeping the last pinch midpoint fixed.
    const duration=zooming ? 440 : Math.min(800,550+200*speed);
    const travel=duration/3*(zooming ? Math.min(1,.0017/Math.abs(vz)) : Math.min(1,2.3/speed));
    const point=last.point;
    const anchor=camera.world(point), z=camera.z;
    const start=performance.now();
    animation=now=>{
      const t=Math.max(0,Math.min(1,(now-start)/duration));
      const d=travel*(1-(1-t)**3);
      if(zooming) camera.place(anchor,point,z+vz*d);
      else camera.place(anchor,{x:point.x+vx*d,y:point.y+vy*d},z);
      if(t===1) animation=null;
      else redraw();
    };
    animation.glide=true;
    redraw();
  }
  // Distances are CSS pixels. A thumb can land a little differently on
  // each tap. Only deliberate vertical motion should start drag zoom.
  const touchTap={interval:430,radius:42,slop:14};
  const mouseTap={interval:330,radius:24,slop:4};
  view.onpointerdown = e => {
    if(e.button!==0) return;
    interrupt();
    const touch=e.pointerType==='touch';
    if(touch || compact.matches) {
      // A canvas tap only dismisses details. Keep an explicit trace alive
      // while panning along a thread.
      if(selected && !trace) clearPoint();
      else inspector.hidden=true;
    }
    view.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,pos(e));
    tap=pointers.size===1 ? pos(e) : null;
    const limits=touch ? touchTap : mouseTap;
    const twice=tap && previousTap && previousTap.type===e.pointerType &&
      e.timeStamp-previousTap.time<=limits.interval && distance(previousTap,tap)<=limits.radius;
    previousTap=null;
    begin(e.timeStamp,!!twice);
    if(twice && selected) clearPoint();
  };
  view.onpointermove = e => {
    if(!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId,pos(e));
    const {point,span}=fingers();
    const touch=e.pointerType==='touch';
    const dragZoom=gesture.doubleTap && touch;
    if(tap) {
      const travel=dragZoom ? Math.abs(point.y-tap.y) : distance(tap,point);
      if(travel<(touch ? touchTap : mouseTap).slop) return;
      tap=null;
    }
    if(gesture.pinch) {
      // Ignore a few pixels of drift between lifting the two fingers.
      if(distance(gesture.point,point)<8) return;
      gesture.pinch=null;
    }
    if(dragZoom) {
      // Anchor to the second touch, even when the thumb drifts sideways.
      const dy=point.y-gesture.point.y;
      camera.place(gesture.anchor,gesture.point,gesture.z+dy/230);
    } else {
      camera.place(gesture.anchor,point,gesture.z+Math.log10(span/gesture.span));
    }
    sampleMotion(dragZoom ? gesture.point : point,e.timeStamp);
    redraw();
  };
  view.onpointerup = view.onpointercancel = view.onlostpointercapture = e => {
    if(!pointers.delete(e.pointerId)) return;
    if(tap && e.type==='pointerup') {
      if(gesture.doubleTap) zoom(camera.z+Math.log10(3),tap,240);
      else {
        if(e.pointerType!=='touch' && !compact.matches) {
          // A reset or wheel event can change the camera before its next
          // paint. Never project the old labels into the new view.
          const label=camera.centre===lastCentre ? labels.hit(tap,camera) : null;
          inspect(tap,true,label);
        }
        previousTap={...tap,time:e.timeStamp,type:e.pointerType};
      }
    } else if(!pointers.size && e.type==='pointerup') glide(e.timeStamp);
    tap=null;
    if(pointers.size) {
      // Pointer events end one finger at a time. Preserve pinch velocity
      // unless the remaining finger starts a new pan.
      const pinch=pointers.size===1 && e.type==='pointerup' ? gesture : null;
      begin(e.timeStamp);
      gesture.pinch=pinch;
    }
  };
  // Leave native controls alone, but suppress browser tap emulation on
  // the map. A tap on a control cannot start a canvas double-tap.
  view.addEventListener('touchstart',e=>{ if(e.cancelable) e.preventDefault(); },{passive:false});
  view.oncontextmenu=e=>{ if(compact.matches) e.preventDefault(); };
  document.addEventListener('pointerdown',e=>{
    if(animation?.glide) interrupt();
    if(e.target!==view) previousTap=null;
  },true);

  view.addEventListener('wheel',e => {
    e.preventDefault();
    const delta = e.deltaY*(e.deltaMode===1 ? 16 : e.deltaMode===2 ? camera.h : 1);
    const change = Math.min(.38,Math.max(-.38,delta*(e.ctrlKey ? .009 : .00145)));
    // A wheel emits discrete notches. Accumulate their targets and
    // approach them without restarting an ease-in on every event.
    const pointer=pos(e);
    const scrolling=animation?.wheel && Math.sign(animation.goal-camera.z)===-Math.sign(change);
    const previous=scrolling ? animation.goal : camera.z;
    const goal=Math.min(camera.maxZoom,Math.max(0,previous-change));
    if (reduced.matches || e.ctrlKey || Math.abs(delta)<45) {
      zoom(goal,pointer,0);
      return;
    }
    const last=scrolling ? animation.last : performance.now()-8;
    interrupt();
    const anchor=camera.world(pointer);
    animation=()=>{
      const now=performance.now();
      const elapsed=now-animation.last;
      animation.last=now;
      const left=(goal-camera.z)*Math.exp(-elapsed/47);
      if(Math.abs(left)<.001) {
        camera.place(anchor,pointer,goal);
        animation=null;
      } else {
        camera.place(anchor,pointer,goal-left);
        redraw();
      }
    };
    animation.goal=goal;
    animation.wheel=true;
    animation.last=last;
    redraw();
  }, {passive:false});
  const dialog = $('dialog');
  function openGuide(mode) {
    const about=mode==='about', id=picker.value;
    for(const key of Object.keys(specimens))
      $('#'+key+'-story').hidden = !about || key!==id;
    $('#cell-story').hidden=$('#coverage').hidden=!about || id!=='leaf';
    $('#air-story').hidden=!about || id==='print';
    $('#detail').hidden=!about || id!=='cloth';
    for(const name of ['guide','compare','reading']) $('#'+name).hidden=mode!==name;
    if(mode==='reading') dialog.setAttribute('aria-labelledby','reading-title');
    else dialog.removeAttribute('aria-labelledby');
    if(!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
  }
  async function comparePatch() {
    interrupt();
    const {x,y}=selected && !$('#pin').hidden ? selected : camera.centre;
    const pixel=camera.pixel;
    const id=picker.value;
    const [left,right]=$('#compare').querySelectorAll('canvas');
    const side=left.width;
    $('#patch').textContent=picker.selectedOptions[0].text+' · '+lengthLabel(pixel*side)+' across';
    $('#metrics').textContent='Rendering…';
    $('.pair').hidden=true;
    openGuide('compare');
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const [sample]=await checkContinuity({id,x,y,pixel,side,steps:0,keepImages:true});
    left.getContext('2d').putImageData(sample.coarse,0,0);
    right.getContext('2d').putImageData(sample.fine,0,0);
    $('.pair').hidden=false;
    $('#metrics').textContent='Mean absolute RGB difference '+sample.error.toFixed(1)+' / 255';
  }
  $('#check').onclick=comparePatch;
  $('#about').onclick = () => openGuide('about');
  stage.onclick=()=>{
    interrupt();
    previousTap=null;
    if(selected) {inspector.hidden=false;redraw();}
    else inspect(camera.middle,true);
  };
  $('#help').onclick = () => {
    $('#shortcuts').hidden=!scene.views;
    openGuide('guide');
  };
  $('#shortcuts').onclick=()=>openGuide('about');
  for(const a of dialog.querySelectorAll('.landmarks a')) a.onclick=e=>{
    if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    dialog.close();
    if(a.hash===location.hash) route();
  };
  $('dialog .close').onclick = () => dialog.close();
  dialog.onclick = e => { if (e.target===dialog) dialog.close(); };
  $('#full').hidden = !document.fullscreenEnabled;
  $('#full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  window.addEventListener('keydown',e => {
    if (!camera || $('#atlas').inert || dialog.open || e.target===picker || e.ctrlKey || e.metaKey || e.altKey) return;
    const point = camera.middle;
    switch(e.key) {
      case 'l': case 'L': labelButton.click(); break;
      case 'v': case 'V': comparePatch(); break;
      case 'Home': reset(); break;
      case 'Escape': clearPoint(); break;
      case '+': case '=': step(1); break;
      case '-': step(-1); break;
      case 'ArrowRight': point.x -= camera.w/5; break;
      case 'ArrowLeft': point.x += camera.w/5; break;
      case 'ArrowDown': point.y -= camera.h/5; break;
      case 'ArrowUp': point.y += camera.h/5; break;
      default:return;
    }
    if (e.key.startsWith('Arrow')) {
      interrupt();
      camera.place(camera.centre,point,camera.z);
      redraw();
    }
    e.preventDefault();
  });
  picker.onchange = () => {
    location.hash = picker.value;
    view.focus();
  };
  function route() {
    const [id,landmark]=location.hash.slice(1).split('/');
    if(!Object.hasOwn(specimens,id)) {
      if(id) history.replaceState(null,'','#leaf');
      return switchTo('leaf');
    }
    switchTo(id,landmark);
  }
  window.addEventListener('resize',() => { if (camera) resize(); });
  $('#retry').onclick=route;
  window.addEventListener('hashchange',route);
  route();
}
start();
