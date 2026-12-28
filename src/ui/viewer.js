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
  leaf: {
    label:'Powers of Ten, from the Solar System to atomic nuclei',
    async make(signal) {
      const [thumbnail,sheet]=await Promise.all([
        loadImage('assets/leaf/thumbnail.webp?v=0f90ebcfad76',signal),
        loadImage('assets/earth/overview.webp?v=c3cb50af6a22',signal)
      ]);
      return withAtoms(solarSystem(onEarth(forestFloor({...makeLeaf(),maps:{thumbnail,preview:'assets/leaf/epidermis-preview.webp?v=b17565454ea9',relief:'assets/leaf/relief.webp?v=37cc3e5d5d3b',tissue:'assets/leaf/tissue.webp?v=b06bb3aaaeab'}}),sheet)));
    },
    renderer:atlasRenderer
  }
};

// Crossing a thin boundary should not change the enclosing scene twice.
// Keep the previous name while most of a small neighbourhood still lies
// inside it. Only probe neighbours when a name could actually change.
function enclosingScene(camera,sample,previous) {
  const {scene,pixel,centre}=camera;
  const model=scene.context(camera,sample);
  // Retain a whole caption during boundary hysteresis, including its parents.
  const next={...model,caption:sceneTrail(scene,model,sample)};
  if(centre.site?.atom || previous?.atomic) return next;
  if(!previous || previous.topic===next.topic) return next;
  const r=.055*pixel*Math.min(camera.w,camera.h);
  let retained=0;
  for(const [x,y] of [[r,0],[-r,0],[0,r],[0,-r]]) {
    const p={x:centre.x+x,y:centre.y+y,site:centre.site};
    const hit=scene.inspect(p,scene.stage?.(pixel,p) ?? 0);
    if(scene.context(camera,hit,p).topic===previous.topic && ++retained>=3) return previous;
  }
  return next;
}

function start() {
  let scene, render, camera;
  const coverageKey=$('#coverage-key');
  const labels=labelOverlay($('#labels'),coverageKey);
  try {
    if(localStorage.getItem('atlas.coverage')==='off') coverageKey.setAttribute('aria-pressed','false');
  } catch {} // Some browsers disallow storage on local files.
  coverageKey.onclick=()=>{
    const enabled=coverageKey.getAttribute('aria-pressed')!=='true';
    coverageKey.setAttribute('aria-pressed',String(enabled));
    try { localStorage.setItem('atlas.coverage',enabled?'on':'off'); } catch {}
    lastCentre=null;
    if(camera) redraw();
  };
  let loading,wideHome;
  async function show(landmark,detail) {
    labels.clear();
    loading?.abort();
    const request = loading = new AbortController();
    const entry = specimens.leaf;
    previousTap=null;
    const status=$('#loading');
    const message=$('#loading span');
    $('#atlas').inert=true;
    $('#retry').hidden=true;
    status.hidden=false;
    message.textContent='Preparing the atlas…';
    if(scene && !landmark) {
      wideHome='';
      status.hidden=true;
      $('#atlas').inert=false;
      return reset();
    }
    if(!scene) {
      let model,draw;
      try {
        model=await entry.make(request.signal,landmark);
        if(request.signal.aborted) return;
        draw=entry.renderer(view,model,()=>{
          // A finer texture arrived. Refresh only its living scene.
          if(render===draw) {textureReady=true;redraw();}
        });
      } catch(error) {
        if(request.signal.aborted) return;
        request.abort();
        console.error(error);
        message.textContent=location.protocol==='file:' ?
          'Open atlas.html or use a local server to load the atlas.' : 'The atlas could not load.';
        $('#retry').hidden=false;
        return;
      }
      scene=entry.scene=model;
      render=entry.draw=draw;
    }
    context=null;
    animation = null;
    pointers.clear();
    gesture=tap=null;
    view.setAttribute('aria-label',entry.label);
    if(!camera) {
      camera = new Camera(scene);
      resize();
    }
    const result=landmark?.startsWith('locate-') &&
      atlasIndex.find(item=>item.topic===landmark.slice(7));
    wideHome=scene.globe && (landmark==='earth' || result?.planet) ? 'earth' :
      (landmark==='woodland' || result?.overview===true) ? 'woodland' : '';
    if(landmark==='view') {
      const saved=atlasLocation.parse(location.hash,scene);
      const restored=saved && atlasLocation.restore(scene,camera.w,camera.h,saved);
      wideHome='earth';
      clearPoint();
      if(restored) camera=restored;
      else {
        if(!lastCentre) camera.place(scene.globe.start,camera.middle,camera.earthZoom);
        notice('This location could not be restored.');
      }
      lastCentre=null;
      redraw();
    } else if(scene.globe && ['earth','woodland'].includes(landmark)) {
      clearPoint();
      if(landmark==='earth') camera.place(scene.globe.start,camera.middle,camera.earthZoom);
      else camera.place(camera.home,camera.middle,camera.forestZoom);
      redraw();
    } else if(landmark && !result && !Object.hasOwn(scene.views ?? {},landmark)) {
      history.replaceState(null,'','#leaf');
      reset();
    } else if(landmark) {
      const {target,span,pixel}=result ? result.view(scene,camera,detail) : scene.views[landmark]();
      interrupt();
      clearPoint();
      camera.place(target,camera.middle,Math.log10(camera.base/(pixel ?? span/Math.min(camera.w,camera.h))));
      if(result?.enclosing || detail==='shells' && camera.centre.site?.atom) redraw();
      else inspect(camera.middle);
    }
    $('#loading').hidden = true;
    $('#atlas').inert=false;
  }
  let inspectedLevel, inspectedDetail, pinRadius, selectedLabel;
  function lengthLabel(m) {
    m=+m.toPrecision(3);
    const [unit,label] = m>=1000 ? [1000,'km'] : m>=1 ? [1,'m'] : m>=.01 ? [.01,'cm'] : m>=.001 ? [.001,'mm'] :
      m>=1e-6 ? [1e-6,'µm'] : m>=1e-9 ? [1e-9,'nm'] : m>=1e-10 ? [1e-10,'Å'] : m>=1e-12 ? [1e-12,'pm'] : [1e-15,'fm'];
    return +(m/unit).toPrecision(3)+' '+label;
  }
  let dpr, selected, frame, animation, lastCentre, context, textureReady=false;
  let addressTimer;
  function followSharedView() {
    // Update an existing camera link once motion settles, without adding
    // history entries or replacing named locations on arrival.
    const hash=location.hash;
    if(!hash.startsWith('#view/')) return;
    clearTimeout(addressTimer);
    addressTimer=setTimeout(()=>{
      if(location.hash===hash) history.replaceState(null,'','#'+atlasLocation.path(camera));
    },220);
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const settings=new URLSearchParams(location.search);
  const report=settings.has('traceZoom') ? $('#glide-report') : null;
  function reportZoom(message) {
    if(!report) return;
    report.hidden=false;
    report.textContent=message;
  }
  reportZoom('Pinch or double-tap and slide');
  const compact=matchMedia('(pointer:coarse), (max-width:635px)');
  const inspector=$('#inspect');
  const pointButton=$('#point'),stage=$('#stage');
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
    const [unit,suffix]=target>=1e9*lightYear?[1e9*lightYear,'billion ly']:
      target>=1e6*lightYear?[1e6*lightYear,'million ly']:
      target>=.09*lightYear?[lightYear,'ly']:target>astronomicalUnit*.07?[astronomicalUnit,'au']:[1,''];
    const step = unit*10**Math.floor(Math.log10(target/unit));
    const length = [10,5,2,1].map(n=>n*step).find(n=>n<=target*1.1);
    $('#ruler span').textContent = unit===1 ? lengthLabel(length) : +(length/unit).toPrecision(2)+' '+suffix;
    $('#ruler div').style.width = length/camera.pixel+'px';
  }
  // Positions relative to the pin are in metres, so a measurement
  // stays attached to the same features during a pan or zoom.
  function showMeasure() {
    const path=$('#span-line');
    const m=selected && !inspector.hidden && !$('#pin').hidden && inspectedDetail?.measure;
    const line=m && camera.measure(selected,m);
    if(!line || line.length<12 || line.length>Math.hypot(camera.w,camera.h)*1.5) {
      path.removeAttribute('d');
      return;
    }
    const {x,y,angle,length}=line;
    path.setAttribute('transform','translate('+x+' '+y+') rotate('+angle+')');
    path.setAttribute('d','M0 -6v12m0 -6H'+length+'m0 -6v12');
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
    const moved=camera.centre!==lastCentre;
    if (moved || textureReady) {
      textureReady=false;
      if(moved && lastCentre) followSharedView();
      hover(null);
      const moving = moved && !!lastCentre && (!animating || !!animation);
      const viewport=camera.viewport;
      viewport.hideCoverage=coverageKey.getAttribute('aria-pressed')!=='true';
      render(viewport,dpr,moving);
      lastCentre = camera.centre;
    }
    const atMolecule=Math.abs(camera.z-scene.maxZoom)<.001;
    const remaining=nextStop()-camera.z;
    $('#closer').hidden = remaining<=.001;
    $('#closer').firstChild.textContent = atMolecule?'Explore atom ':remaining<.999 ? 'Zoom in ' : 'Zoom in 10× ';
    if(selected && selected.site!==camera.centre.site && scene.globe) {
      if(inSpace(selected) || inSpace(camera.centre)) clearPoint();
      else selected=scene.globe.relative(selected,camera.centre.site);
    }
    const level=scene.stage?.(camera.pixel,selected ?? camera.centre) ?? 0;
    if(selected && (level?.pixel ?? level)!==(inspectedLevel?.pixel ?? inspectedLevel)) {
      describe(level);
    }
    if(atMolecule && !Object.hasOwn(isotopes,atomSymbol(inspectedDetail??{}))) $('#closer').hidden=true;
    ruler();
    if (selected) {
      const {x,y} = camera.screen(selected);
      const outside = x<0 || y<0 || x>camera.w || y>camera.h;
      $('#pin').hidden = outside;
      if (outside) clearPoint();
      else {
        const diameter=pinRadius ? 2*pinRadius/camera.pixel+8 : 26;
        $('#pin').style.setProperty('--diameter',Math.max(26,diameter)+'px');
        $('#pin').classList.toggle('ring',!!pinRadius);
        $('#pin').style.left = x+'px';
        $('#pin').style.top = y+'px';
        // A tiny off-centre zoom can move the pin across the midline.
        // Keep the panel (and its exclusion area for labels) on its side.
        const slack=Math.min(48,Math.max(0,camera.w/2-320));
        if(!selectedLabel && Math.abs(x-camera.w/2)>slack) inspector.classList.toggle('right',x<camera.w/2);
      }
    }
    showMeasure();
    // A pin can be anywhere, including outside the enclosing scene.
    // Always use the actual centre for the scene name.
    const centre=camera.centre;
    const atom=centre.site?.atom,key=$('#atom-key');
    key.hidden=!atom;
    if(atom) {
      const nuclear=atomicPhase(camera)==='atomicNucleus';
      const phase=nuclear?'Nucleus':'Shell model';
      const counts=atom.Z+' p⁺ · '+(atom.A-atom.Z)+' n'+(nuclear?'':' · '+atom.Z+' e⁻');
      const radius=atom.radius/camera.pixel;
      const factor=nucleusMarker(radius)/radius;
      const note=factor>1.05 ?
        'Nucleus ≈ '+lengthLabel(2*atom.radius)+' · marker enlarged '+factor.toLocaleString('en',{maximumSignificantDigits:2})+'×' :
        'Nuclear diameter ≈ '+lengthLabel(2*atom.radius);
      key.querySelector('small').textContent=note;
      key.querySelector('strong').textContent=atom.name+' · '+phase;
      key.querySelector('span').textContent=counts;
      key.querySelector('button').hidden=distance(centre,centre.site.focus)<camera.pixel*centre.site.short*.14;
    }
    spaceNav.hidden=!inSpace(centre);
    if(!spaceNav.hidden) {
      const area=scene.space.neighbourhood(camera);
      if(spaceNav.dataset.area!==area) {
        spaceNav.dataset.area=area;
        for(const button of spaceNav.children)
          button.hidden=!!button.dataset.areas && !button.dataset.areas.split(' ').includes(area);
      }
    }
    const sample=scene.inspect(centre,scene.stage?.(camera.pixel,centre) ?? 0);
    context=enclosingScene(camera,sample,context);
    const trail=context.note ? [context.caption,context.note].filter(Boolean).join(' · ') : context.caption;
    if($('#ancestry').textContent!==trail) $('#ancestry').textContent=trail;
    if($('#stage span').textContent!==context.title) $('#stage span').textContent=context.title;
    const target=$('#pin').hidden ? sample : inspectedDetail;
    $('#point b').hidden=!target.todo;
    if(pointButton.title!==target.title) pointButton.title=target.title;
    const pointName=($('#pin').hidden ? 'Inspect centre · ' : 'Inspect pin · ')+target.title;
    if($('#point span').textContent!==pointName) $('#point span').textContent=pointName;
    if(!$('#loading').hidden) labels.clear();
    else labels.update(scene,camera,inspector,$('#pin'),context?.title,!!animation,selectedLabel);
  }

  function clearPoint() {
    $('#read-more').onclick = null;
    selectedLabel?.group.classList.remove('selected');
    selectedLabel = selected = inspectedDetail = null;
    showMeasure();
    $('#inspect').hidden = $('#pin').hidden = true;
    redraw();
  }
  function inspect(point,open=!compact.matches,label) {
    if(!label && !inSpace(camera.centre) && scene.globe && distance(point,camera.middle)*camera.pixel>scene.globe.R)
      return clearPoint();
    selected = label?.point ?? camera.world(point);
    selectedLabel?.group.classList.remove('selected');
    selectedLabel=label;
    selectedLabel?.group.classList.add('selected');
    const avoid=label ? label.left+label.rect.getBoundingClientRect().width/2 : camera.screen(selected).x;
    inspector.classList.toggle('right',avoid<camera.w/2);
    inspector.hidden=!open;
    $('#pin').hidden=false;
    describe(scene.stage?.(camera.pixel,selected) ?? 0,label?.detail);
    redraw();
  }
  function read(result,location=false) {
    pointButton.hidden=!location;
    const entry=fieldArticle(result);
    $('#reading h2').textContent=result.title;
    $('#intro').textContent=entry.short;
    $('#explanation').textContent=entry.more;
    $('#simplification').textContent=entry.model;
    $('#observation').textContent=result.observation ?? '';
    $('#sources').replaceChildren(...(entry.sources ?? []).map(([title,url])=>{
      const link=document.createElement('a');
      link.textContent=title;
      link.href=url;
      link.target='_blank';
      link.rel='noopener';
      return link;
    }));
    openGuide('reading');
  }
  function describe(level,detail) {
    inspectedLevel = level;
    const result = detail ?? scene.inspect(selected,level);
    inspectedDetail=result;
    const entry=fieldArticle(result);
    $('#description').textContent=entry.short;
    $('#read-more').onclick=()=>read(result);
    pinRadius=result.pinRadius;
    const [unit,label]=scene.width<.001 ? [1e-6,'µm'] : [1e-3,'mm'];
    const places=Math.max(2,Math.ceil(Math.log10(unit/camera.pixel)));
    const element=isotopes[atomSymbol(result)];
    if(selected.site?.atom) $('#position').textContent=result.observation;
    else if(element) $('#position').textContent=element[0]+' · atomic number '+element[2].reduce((n,k)=>n+k);
    else if(result.measure && result.observation) $('#position').textContent=result.observation;
    else if(inSpace(selected)) $('#position').textContent=result.observation ?? result.trail.at(-1) ?? 'Solar System';
    else if(level?.pixel!==undefined) {
      const {lat,lon}=scene.globe.angles(scene.globe.absolute(selected));
      const angle=(a,pos,neg)=>(Math.abs(a)*180/Math.PI).toFixed(2)+'° '+(a>=0?pos:neg);
      $('#position').textContent=result.illustration?(result.observation ?? 'Illustrative sample'):angle(lat,'N','S')+'  '+angle(lon,'E','W');
    } else if(places>5) $('#position').textContent='Molecular scale';
    else $('#position').textContent = (selected.x/unit).toFixed(places)+' × '+(selected.y/unit).toFixed(places)+' '+label;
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
  function interrupt() {
    animation = null;
  }
  function zoom(z, pointer = selected && !$('#pin').hidden ? camera.screen(selected) : camera.middle, duration = 350, home = false) {
    interrupt();
    const start = performance.now(), from = camera.z;
    const to = Math.max(camera.minZoom, Math.min(camera.maxZoom,z));
    const fixed = camera.world(pointer);
    const anchor = home && fixed.site ? scene.globe.absolute(fixed) : fixed;
    const target = home ? (wideHome==='earth'?scene.globe.start:camera.home) : anchor;
    function move(t) {
      const next = from+(to-from)*t;
      if(!home) return camera.move(fixed,pointer,next);
      if(fixed.site?.atom && next>scene.maxZoom) return camera.place(fixed,pointer,next);
      const progress = from-to>.01 ? (10**(-next)-10**(-from))/(10**(-to)-10**(-from)) : t;
      if(t===1) return camera.place(target,pointer,to);
      camera.place({site:anchor.site,x:anchor.x+(target.x-anchor.x)*progress,y:anchor.y+(target.y-anchor.y)*progress},pointer,next);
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
    // Resetting a named view should survive a reload.
    const path='#leaf'+(wideHome?'/'+wideHome:'');
    if(location.hash && location.hash!==path) history.pushState(null,'',path);
    previousTap=null;
    clearPoint();
    if(camera.centre.site?.atom && inSpace(camera.centre.site.source))
      camera.place(camera.centre.site.source,camera.middle,scene.maxZoom);
    if(inSpace(camera.centre)) {
      if(wideHome==='earth') return travel('earth');
      camera.place(scene.globe.start,camera.middle,camera.earthZoom);
    }
    const goal=wideHome==='earth' ? camera.earthZoom : wideHome ? camera.forestZoom : 0;
    zoom(goal,camera.middle,480+Math.max(0,Math.abs(camera.z-goal)-3)*115,true);
  }
  function step(direction) {
    const z=animation?.goal ?? camera.z,goal=z+direction*Math.log10(2);
    zoom(direction>0 && z<scene.maxZoom-1e-8 ? Math.min(scene.maxZoom,goal) : goal);
  }
  $('#atom-key button').onclick=()=>{
    interrupt();
    clearPoint();
    camera.place({...camera.centre.site.focus,site:camera.centre.site},camera.middle,camera.z);
    redraw();
  };
  const spaceNav=$('#space-nav');
  function travel(topic) {
    interrupt();clearPoint();
    const from=camera.centre;
    const {target,pixel}=scene.space.view(topic,camera);
    const start=performance.now(),z=camera.z,to=Math.log10(camera.base/pixel);
    const offset=camera.navigation.offset(from,target,camera.pixel);
    const {x:dx,y:dy}=offset;
    // As the view widens, translate by a fraction of the visible width.
    // Linear interpolation would lose a small planet on the first frame.
    const short=Math.min(camera.w,camera.h);
    const far=Math.max(camera.pixel,pixel,2.4*Math.hypot(dx,dy)/short);
    const bottom=Math.log10(camera.base/far);
    const out=z-bottom,back=to-bottom;
    const split=out/(out+back || 1);
    function move(f) {
      if(f>=1) return camera.place(target,camera.middle,to);
      const leaving=f<split;
      const t=leaving ? f/split : (1-f)/(1-split);
      const smooth=t*t*(3-2*t);
      const zoom=leaving ? z-out*smooth : to-back*smooth;
      const near=leaving ? camera.base*10**-z : pixel;
      const progress=(camera.base*10**-zoom-near)/(far-near || 1);
      const fraction=leaving ? progress : 1-progress;
      const k=split===0 || split===1 ? fraction : leaving ? fraction/2 : .5+fraction/2;
      camera.place({site:from.site,x:from.x+dx*k,y:from.y+dy*k},camera.middle,zoom);
    }
    if(reduced.matches) move(1);
    else animation=now=>{
      const t=Math.max(0,Math.min(1,(now-start)/1150));
      move(t);
      if(t===1) animation=null;
      else redraw();
    };
    redraw();
  }
  spaceNav.onclick=e=>{if(e.target.dataset.target) travel(e.target.dataset.target);};
  $('#home').onclick = reset;
  $('#inspect .close').onclick = clearPoint;
  // Stop at the molecule and shell diagram before the larger jumps.
  function nextStop() {
    if(camera.z<scene.maxZoom-.001) return scene.maxZoom;
    const shell=Math.log10(camera.base*Math.min(camera.w,camera.h)/shellSpan);
    if(camera.z<shell-.001) return shell;
    return camera.maxZoom;
  }
  $('#closer').onclick = () => {
    if(compact.matches) inspector.hidden=true;
    const distance=Math.min(1,nextStop()-camera.z);
    zoom(camera.z+distance,undefined,620*distance);
  };
  const pos = e => ({x:e.clientX,y:e.clientY});
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  // Let a series of one-finger zooms stay centred. Pinches follow both fingers.
  function zoomAnchor(p) {
    if(!scene.globe) return p;
    const r=distance(p,camera.middle);
    if(inSpace(camera.centre)) {
      const body=scene.space.closest(camera.world(p),22*camera.pixel,camera.pixel);
      if(body) return camera.screen({...body,site:camera.centre.site});
      return p;
    }
    if(r*camera.pixel>scene.globe.R) return camera.middle;
    if(camera.centre.site?.atom) {
      const centre=camera.screen({...nearestAtom(camera.world(p)),site:camera.centre.site});
      if(distance(p,centre)<(compact.matches?32:18)) return centre;
    }
    if(r<(compact.matches?25:14))
      return camera.middle;
    return p;
  }
  const pointers = new Map();
  let gesture, tap, previousTap;
  function fingers() {
    const [a,b] = pointers.values();
    return b ? {point:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},span:Math.max(1,distance(a,b))} : {point:a,span:1};
  }
  function begin(time,doubleTap=false) {
    const {point:input,span} = fingers();
    const pinch=pointers.size===2 && inSpace(camera.centre);
    const point=doubleTap || pinch ? zoomAnchor(input) : input;
    const z=camera.z;
    // Keep the initial screen offset from a small planet. The first
    // pinch sample should not translate the planet to the midpoint.
    const offset=pinch ? {x:point.x-input.x,y:point.y-input.y} : null;
    gesture = {anchor:camera.world(point),point,offset,span,z,doubleTap,startY:input.y,samples:[{point,time,z}]};
  }
  // Measure velocity in screen pixels and log magnification per millisecond.
  // Keep the last pair even when a slow frame spans the sampling window.
  function sampleMotion(point,time) {
    const {samples}=gesture;
    const windowMs=pointers.size===2 || gesture.doubleTap ? 520 : 110;
    // The second tap can be held for seconds before the slide starts.
    // Count only the movement when estimating a one-event flick.
    if(gesture.doubleTap && samples.length===1)
      samples[0].time=Math.max(samples[0].time,time-120);
    // The two pointer moves in one touch frame often share a timestamp.
    if(samples.length>1 && samples.at(-1).time===time) samples.pop();
    while(samples.length>1 && time-samples[0].time>windowMs) samples.shift();
    samples.push({point,time,z:camera.z});
  }
  function zoomVelocity(samples,first,last,release) {
    // Hands slow as the fingers spread. Use the speed of the broader
    // stroke even when the last few frames change scale by very little.
    // A deliberate reversal still takes precedence over that history.
    const tail=last.z-first.z;
    const recent=Math.abs(tail)>.02 ? tail/Math.max(48,last.time-first.time) : 0;
    const start=samples[0],change=last.z-start.z;
    if(Math.abs(change)<.06 || recent*change<0) return recent;

    // Stationary touch events and subpixel jitter should not defeat a
    // hold to brake. Allow a short taper at the end of a moving pinch.
    let i=samples.length-1;
    while(i>0 && Math.abs(last.z-samples[i-1].z)<.008) i--;
    if(release-samples[i].time>170) return 0;
    const average=change/Math.max(90,last.time-start.time);
    const carry=Math.min(.002,Math.abs(average));
    return Math.sign(change)*Math.max(Math.abs(recent),carry);
  }
  function glide(time,zoomGesture=false) {
    const {samples}=gesture;
    const note=zoomGesture?reportZoom:()=>{};
    if(samples.length<2) return note('No zoom movement recorded');
    const last=samples.at(-1);
    // Like MapLibre GL JS, favour the last 60 ms of a zoom. Keep at
    // least two intervals so one staggered pair of pointer events cannot
    // decide the direction by itself when the display is running slowly.
    let startIndex=0;
    if(zoomGesture) {
      while(startIndex<samples.length-3 && last.time-samples[startIndex].time>60 &&
        last.time-samples[startIndex+1].time>=40) startIndex++;
    }
    const first=samples[startIndex];
    // A short delay before pointerup is common. Fade out the velocity
    // over a longer pause so users can place a target precisely.
    const pause=time-last.time;
    const weight=Math.min(1,zoomGesture ? (170-pause)/95 : (110-pause)/65);
    if(weight<=0) return note('Held for '+Math.round(pause)+' ms');
    if(last.time-first.time>(zoomGesture?800:200)) return note('Too few movement samples');
    const rate=weight/Math.max(zoomGesture?48:24,last.time-first.time);
    const vx=(last.point.x-first.point.x)*rate;
    const vy=(last.point.y-first.point.y)*rate;
    const vz=zoomGesture ? weight*zoomVelocity(samples,first,last,time) : 0;
    const speed=Math.hypot(vx,vy);
    const zooming=Math.abs(vz)>.00022;
    if(!zooming && speed<.13) return note('Slow release · '+samples.length+' samples');

    // Borrow the normal iOS scroll decay for log zoom. Integrate it
    // over elapsed time so a slow frame does not change the distance.
    // Stop the tail once it contributes very little, or after 1.5 s.
    const decay=-Math.log(.998);
    const zoomRate=Math.sign(vz)*Math.min(Math.abs(vz),.004);
    const duration=zooming ? Math.min(1500,Math.log(Math.abs(zoomRate)/.00015)/decay) :
      Math.min(800,550+200*speed);
    const panScale=Math.min(1,2.3/speed);
    const point=last.point;
    const anchor=camera.world(point), z=camera.z;
    const start=performance.now();
    let frames=0;
    note(zooming?'Zoom released':'Two-finger pan');
    animation=now=>{
      const t=Math.max(0,Math.min(1,(now-start)/duration));
      // Pans retain their shorter cubic easing.
      const d=zooming ? -Math.expm1(-decay*t*duration)/decay : duration/3*(1-(1-t)**3);
      if(zooming) {
        const goal=z+zoomRate*d;
        camera.move(anchor,point,goal);
        if(Math.abs(camera.z-goal)>1e-8) {
          note('Reached zoom limit');
          return interrupt();
        }
        if(report) note('After release '+(10**(camera.z-z)).toFixed(2)+'× · '+(++frames)+' frames');
      } else camera.move(anchor,{x:point.x+vx*d*panScale,y:point.y+vy*d*panScale},z);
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
  let hovered,hold;
  function hover(label) {
    if(hovered===label) return;
    hovered?.group.classList.remove('hovered');
    hovered=label;
    hovered?.group.classList.add('hovered');
    view.classList.toggle('over-label',!!label);
  }
  view.onpointerleave=()=>hover(null);
  view.onpointerdown = e => {
    if(e.button!==0) return;
    interrupt();
    hover(null);
    clearTimeout(hold);
    const touch=e.pointerType==='touch';
    if(touch || compact.matches) {
      if(selected) clearPoint();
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
    if(pointers.size===2) reportZoom('Two fingers down');
    else if(twice && touch) reportZoom('Slide to zoom');
    if(twice && selected) clearPoint();
    if(touch && !twice && tap) hold=setTimeout(()=>{
      if(!tap || pointers.size!==1) return;
      inspect(tap,true,labels.hit(tap,camera));
      tap=null;
    },520);
  };
  view.onpointermove = e => {
    if(!pointers.has(e.pointerId)) {
      if(e.pointerType==='mouse' && !compact.matches) hover(labels.hit(pos(e),camera));
      return;
    }
    pointers.set(e.pointerId,pos(e));
    const {point,span}=fingers();
    if(gesture.offset && pointers.size===2) {
      point.x+=gesture.offset.x;
      point.y+=gesture.offset.y;
    }
    const touch=e.pointerType==='touch';
    const dragZoom=gesture.doubleTap && touch;
    if(tap) {
      const travel=dragZoom ? Math.abs(point.y-tap.y) : distance(tap,point);
      if(travel<(touch ? touchTap : mouseTap).slop) return;
      tap=null;
    }
    if(gesture.trailing) {
      // Ignore lift jitter. A deliberate drag takes over at the current
      // zoom, not at the scale when the other finger left the screen.
      const grace=e.timeStamp-gesture.samples[0].time<150;
      if(distance(gesture.point,point)<(grace?32:8)) return;
      interrupt();
      reportZoom('Remaining finger started a pan');
      begin(e.timeStamp);
      return;
    }
    if(dragZoom) {
      // Anchor to the second touch, even when the thumb drifts sideways.
      const dy=point.y-gesture.startY;
      camera.move(gesture.anchor,gesture.point,gesture.z+dy/230);
    } else {
      const dz=Math.log10(span/gesture.span);
      camera.move(gesture.anchor,point,gesture.z+dz);
    }
    sampleMotion(dragZoom ? gesture.point : point,e.timeStamp);
    if(report && (pointers.size===2 || dragZoom))
      reportZoom((dragZoom?'Slide':'Pinch')+' · '+(10**(camera.z-gesture.z)).toFixed(2)+'×');
    redraw();
  };
  view.onpointerup = view.onpointercancel = view.onlostpointercapture = e => {
    if(!pointers.delete(e.pointerId)) return;
    clearTimeout(hold);
    if(tap && e.type==='pointerup') {
      if(gesture.doubleTap) {
        reportZoom('Double tap · no slide');
        const label=inSpace(camera.centre) && labels.hit(tap,camera);
        const body=inSpace(camera.centre) && scene.space.closest(label?.point ?? camera.world(tap),16*camera.pixel,camera.pixel);
        if(camera.centre.site?.span>=cosmos.start && (label?.detail || body))
          travel((label?.detail ?? body).topic);
        else if(label?.detail?.topic==='rings') travel('rings');
        else if(body && !label?.detail?.interior && (label || body.r<5*camera.pixel))
          travel(scene.space.approach(body,camera.pixel));
        else zoom(camera.z+Math.log10(3),zoomAnchor(tap),240);
      } else {
        // A map tap dismisses the card on touch screens. A caption
        // is an explicit target, even on a compact desktop window.
        const mobile=e.pointerType==='touch' || compact.matches;
        const label=camera.centre===lastCentre ? labels.hit(tap,camera,mobile) : null;
        if(label || !mobile) inspect(tap,true,label);
        previousTap={...tap,time:e.timeStamp,type:e.pointerType};
      }
    } else if(e.type==='pointerup') {
      // A pinch ends on the first lift. Waiting for the second finger
      // can lose the entire flick when one thumb stays on the glass.
      if(pointers.size===1) glide(e.timeStamp,true);
      else if(!pointers.size && !gesture.trailing) {
        const slide=gesture.doubleTap && e.pointerType==='touch';
        if(!slide) reportZoom('Pan · no double tap detected');
        glide(e.timeStamp,slide);
      }
    } else if(pointers.size===1 || gesture.trailing || gesture.doubleTap) {
      interrupt();
      reportZoom('Browser sent '+e.type);
    }
    tap=null;
    if(pointers.size) {
      begin(e.timeStamp);
      gesture.trailing=pointers.size===1;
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
    const pointer=zoomAnchor(pos(e));
    const scrolling=animation?.wheel && Math.sign(animation.goal-camera.z)===-Math.sign(change);
    const previous=scrolling ? animation.goal : camera.z;
    const goal=Math.min(camera.maxZoom,Math.max(camera.minZoom,previous-change));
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
        camera.move(anchor,pointer,goal);
        animation=null;
      } else {
        camera.move(anchor,pointer,goal-left);
        // A gap between molecules has no finer representation. Do not
        // keep easing towards an unreachable target after hitting it.
        if(camera.z<goal-left-1e-8) animation=null;
        else redraw();
      }
    };
    animation.goal=goal;
    animation.wheel=true;
    animation.last=last;
    redraw();
  }, {passive:false});
  const dialog = $('dialog');
  function openGuide(mode) {
    for(const name of ['guide','compare','reading','lookup','atlas-map','copy-manually']) $('#'+name).hidden=mode!==name;
    if(mode==='atlas-map') dialog.setAttribute('aria-labelledby','map-title');
    else if(mode==='reading') dialog.setAttribute('aria-labelledby','reading-title');
    else if(mode==='copy-manually') dialog.setAttribute('aria-labelledby','copy-title');
    else if(mode==='lookup') dialog.setAttribute('aria-labelledby','lookup-title');
    else if(mode==='guide') dialog.setAttribute('aria-labelledby','guide-title');
    else dialog.removeAttribute('aria-labelledby');
    if(!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
  }
  async function comparePatch() {
    interrupt();
    const {x,y,site}=selected && !$('#pin').hidden ? selected : camera.centre;
    const pixel=camera.pixel;
    const id='leaf';
    const [left,right]=$('#compare').querySelectorAll('canvas');
    const side=left.width;
    $('#patch').textContent='Earth · '+lengthLabel(pixel*side)+' across';
    $('#metrics').textContent='Rendering…';
    $('.pair').hidden=true;
    openGuide('compare');
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const [sample]=await checkContinuity({id,x,y,site,pixel,side,steps:0,keepImages:true});
    left.getContext('2d').putImageData(sample.coarse,0,0);
    right.getContext('2d').putImageData(sample.fine,0,0);
    $('.pair').hidden=false;
    $('#metrics').textContent='Mean absolute RGB difference '+sample.error.toFixed(1)+' / 255';
  }
  stage.onclick=()=>{
    interrupt();
    previousTap=null;
    read(context,true);
  };
  pointButton.onclick=()=>{
    dialog.close();
    interrupt();
    previousTap=null;
    if(selected && !$('#pin').hidden) {inspector.hidden=false;redraw();}
    else inspect(camera.middle,true);
  };
  let noticeTimer;
  function notice(message) {
    const status=$('#link-status');
    clearTimeout(noticeTimer);
    status.textContent=message;
    noticeTimer=setTimeout(()=>status.textContent='',2600);
  }
  $('#copy-location').onclick=async()=>{
    interrupt();
    const link=atlasLocation.link(camera);
    try {
      await navigator.clipboard.writeText(link);
      notice('Location link copied');
    } catch {
      const input=$('#location-link');
      input.value=link;
      openGuide('copy-manually');
      input.focus();
      input.select();
    }
  };
  setupSearch(()=>{interrupt();openGuide('lookup')},path=>{
    dialog.close();
    view.focus();
    if(location.hash==='#'+path) route();
    else location.hash=path;
  },text=>atlasLocation.parse(text,scene));
  $('#help').onclick=()=>openGuide('guide');
  $('dialog .close').onclick = () => dialog.close();
  dialog.onclick = e => {
    if(e.target!==dialog) return;
    const b=dialog.getBoundingClientRect();
    if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) dialog.close();
  };
  $('#full').hidden = !document.fullscreenEnabled;
  $('#full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  window.addEventListener('keydown',e => {
    if (!camera || $('#atlas').inert || dialog.open || e.ctrlKey || e.metaKey || e.altKey) return;
    const point = camera.middle;
    switch(e.key) {
      case '/': $('#search').click(); break;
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
      camera.move(camera.centre,point,camera.z);
      redraw();
    }
    e.preventDefault();
  });
  let returnPath='#leaf/earth';
  dialog.addEventListener('close',()=>{
    if(location.hash==='#map' && !dialog.open) history.replaceState(null,'',returnPath);
  });
  async function route(event) {
    const [id,landmark,detail]=location.hash.slice(1).split('/');
    if(id==='map') {
      if(event?.oldURL) returnPath=new URL(event.oldURL).hash || '#leaf/earth';
      if(!camera) await show('earth');
      if(!camera || location.hash!=='#map') return;
      interrupt();
      const panel=$('#atlas-map');
      if(!panel.querySelector('.branches').childElementCount) buildAtlasMap(panel);
      openGuide('atlas-map');
      return;
    }
    if(dialog.open) dialog.close();
    if(id==='view') return show('view');
    if(id==='leaf') return show(landmark,detail);
    if(id) history.replaceState(null,'','#leaf/earth');
    return show('earth');
  }
  window.addEventListener('resize',() => { if (camera) resize(); });
  $('#retry').onclick=route;
  window.addEventListener('hashchange',route);
  route();
}
start();

// A short address for the view. Keep the two nearest ancestors on small
// screens, and never let a selected point redefine the surrounding scene.
function sceneTrail(scene,current,sample) {
  const {topic,title}=current;
  let path=[];
  if(scene.globe) {
    const index=earthViews.findIndex(row=>row[0]===topic);
    if(current.trail) path=current.trail;
    else if(index>=0) path=earthViews.slice(0,index).map(row=>row[1]);
    else if(topic==='forest') path=['Earth','Forest'];
    else if(sample.ground) {
      path=[current.groundParent ?? 'Forest floor',sample.origin,...sample.lineage.map(h=>h.title)];
      if(sample.organelle) path.push(sample.organelle);
    }
    else {
      path=[current.leafParent ?? 'Forest floor','Leaf'];
      if(topic==='blade') path.pop();
      else if(!['surface','lower','midrib','petiole','vein','outside'].includes(topic)) {
        path.push('Epidermis');
        if(topic==='stoma') return path.slice(-2).join('  ›  ');
        const tissue=sample.layers[0]?.name;
        if(tissue==='Guard cell') path.push('Stoma','Guard cell');
        if(topic==='guard' || topic==='pavement' || topic==='elongated')
          return path.slice(0,tissue==='Guard cell'?-1:undefined).slice(-2).join('  ›  ');
        if(sample.organelle) path.push(sample.organelle);
        else if(sample.cytoplasm) path.push('Cytoplasm');
        else if(sample.wall) path.push(sample.wall);
        if(['chromatin','nucleosome','dna','histone'].includes(topic)) path.push('Nucleus','Chromatin');
        if(sample.part) path.push('Granum');
        if(sample.pigmentName) path.push('LHCII protein');
      }
    }
  }
  const at=path.indexOf(title);
  if(at>=0) path.length=at;
  return [...new Set(path)].slice(-2).join('  ›  ');
}
