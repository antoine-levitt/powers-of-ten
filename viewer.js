const $ = selector => document.querySelector(selector);
const view = $('#view');
const specimens = {
  print: {
    label:'Zoomable print of a lighthouse at sunset',
    async make() {
      const image = new Image();
      image.src = 'coast.png';
      await image.decode();
      return makePrint(image);
    },
    renderer:printRenderer
  },
  cloth: {
    label:'Zoomable swatch of striped woven cloth',
    make:makeCloth,
    renderer:clothRenderer
  },
  leaf: {
    label:'Lower leaf surface with an open stoma',
    make:makeLeaf,
    renderer:leafRenderer
  }
};

function start() {
  let scene, render, camera, trace, availableTrace;
  const picker = $('#specimen');
  async function switchTo(id,landmark) {
    const entry = specimens[id];
    previousTap=null;
    picker.value = id;
    $('#loading').hidden = false;
    try {
      if (!entry.scene) {
        const model = await entry.make();
        entry.draw = entry.renderer(view,model);
        entry.scene = model;
      }
    } catch (error) {
      console.error(error);
      $('#loading').textContent = 'Could not load the specimen. Open via localhost or use the standalone file.';
      return;
    }
    if (picker.value!==id) return;
    animation = null;
    render?.cancel();
    scene = entry.scene;
    render = entry.draw;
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
    buildScale();
    if(scene.views && Object.hasOwn(scene.views,landmark)) {
      const {target,span}=scene.views[landmark]();
      visit(target,span,false);
    }
    $('#loading').hidden = true;
  }
  const map = $('#overview canvas');
  const overview = map.getContext('2d');
  const slider = $('#zoom');
  const footer = $('footer');
  let decades, inspectedLevel, pinRadius;
  function buildScale() {
    const max=camera.maxZoom;
    slider.max=max;
    footer.classList.toggle('deep',max>3);
    footer.classList.toggle('many',max>5);
    footer.style.setProperty('--steps',max);
    decades=Array.from({length:max+1},(_,z)=>{
      const button=document.createElement('button');
      button.dataset.z=z;
      button.style.left=z/max*100+'%';
      const power = max>3 ? Math.floor(z/3) : 0;
      button.textContent = 10**(z-3*power)+['','k','M'][power]+'×';
      button.onclick = () => magnifyTo(z);
      return button;
    });
    $('#decades').replaceChildren(...decades);
  }
  function lengthLabel(m) {
    const [unit,label] = m>=.01 ? [.01,'cm'] : m>=.001 ? [.001,'mm'] :
      m>=1e-6 ? [1e-6,'µm'] : m>=1e-9 ? [1e-9,'nm'] : [1e-10,'Å'];
    return +(m/unit).toPrecision(3)+' '+label;
  }
  let dpr, selected, frame, animation, lastCentre;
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
  function locator() {
    $('#overview').hidden = camera.z < .06 && Math.abs(camera.centre.x-camera.home.x)<1e-8 && Math.abs(camera.centre.y-camera.home.y)<1e-8;
    if ($('#overview').hidden) return;
    const {width:w, height:h} = map;
    overview.drawImage(scene.image,0,0,w,h);
    const scale = w/scene.width;
    const dx = Math.max(5, camera.pixel*camera.w*scale);
    const dy = Math.max(5, camera.pixel*camera.h*scale);
    const x = camera.centre.x*scale-dx/2, y = camera.centre.y*scale-dy/2;
    overview.beginPath();
    overview.rect(0,0,w,h);
    overview.rect(x,y,dx,dy);
    overview.fillStyle = '#06142160';
    overview.fill('evenodd');
    overview.strokeStyle = '#102633';
    overview.lineWidth = 7;
    overview.strokeRect(x,y,dx,dy);
    overview.lineWidth = 4;
    overview.strokeStyle = '#fffbef';
    overview.strokeRect(x,y,dx,dy);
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
      render(camera.viewport,dpr,moving,trace);
      lastCentre = camera.centre;
    }
    slider.value = camera.z;
    slider.setAttribute('aria-valuetext', +(10**camera.z).toFixed(2)+'×');
    const max=camera.maxZoom;
    $('#scale').style.setProperty('--progress',camera.z/max*100+'%');
    for (const button of decades) button.classList.toggle('active',Math.abs(camera.z-button.dataset.z)<.01);
    $('#minus').disabled = camera.z===0;
    $('#plus').disabled = camera.z===max;
    $('#closer').hidden = camera.z>=max-.001;
    $('#closer').firstChild.textContent = camera.z>max-1 ? 'Zoom to '+decades[max].textContent+' ' : 'Zoom in 10× ';
    const focus=selected && !$('#pin').hidden ? selected : camera.centre;
    const level=scene.stage?.(camera.pixel,focus) ?? 0;
    stage.hidden=!compact.matches && !level;
    if(!stage.hidden) {
      const sample=scene.inspect(focus,level);
      const title=sample.title;
      $('#stage span').textContent=title;
      $('#stage b').hidden=!sample.todo;
      stage.setAttribute('aria-label','Inspect '+title);
      $('#stage output').textContent=lengthLabel(camera.w*camera.pixel)+' across';
    }
    if(selected && level!==inspectedLevel) {
      const wasTracing=!!trace?.stop;
      describe(level);
      if (wasTracing && availableTrace?.stop) setTrace(availableTrace);
    }
    ruler();
    locator();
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
        inspector.classList.toggle('right',x<camera.w/2);
      }
    }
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
    setTrace(null);
    selected = null;
    $('#inspect').hidden = $('#pin').hidden = true;
    redraw();
  }
  function inspect(point,open=!compact.matches) {
    selected = camera.world(point);
    inspector.hidden=!open;
    $('#pin').hidden=false;
    describe(scene.stage?.(camera.pixel,selected) ?? 0);
    redraw();
  }
  function describe(level) {
    inspectedLevel = level;
    const result = scene.inspect(selected,level);
    pinRadius=result.pinRadius;
    const find=$('#find');
    find.hidden=!result.find;
    find.textContent=result.find?.label;
    find.onclick=()=>{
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
    $('#description').textContent = result.description;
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
      camera.place(target,{x:start.x+(end.x-start.x)*f,y:start.y+(end.y-start.y)*f},from+(goal-from)*f);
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
    $('#hint').style.opacity = 0;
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
  function foldInspector() {
    if(compact.matches) inspector.hidden=true;
  }
  function magnifyTo(z) {
    // Limit speed in decades per second even on a long jump.
    foldInspector();
    const distance=Math.abs(camera.z-z);
    zoom(z,undefined,Math.min(1,distance)*220+400*distance);
  }
  function reset() {
    previousTap=null;
    clearPoint();
    zoom(0,camera.middle,480+Math.max(0,camera.z-3)*125,true);
  }
  const step = direction => zoom((animation?.goal ?? camera.z)+direction*Math.log10(2));
  $('#minus').onclick = () => step(-1);
  $('#plus').onclick = () => step(1);
  $('#home').onclick = reset;
  $('#inspect .close').onclick = clearPoint;
  $('#closer').onclick = () => magnifyTo(Math.min(camera.maxZoom,camera.z+1));
  slider.oninput = () => { foldInspector(); zoom(+slider.value,undefined,0); };
  const pos = e => ({x:e.clientX,y:e.clientY});
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const pointers = new Map();
  let gesture, tap, previousTap;
  function fingers() {
    const [a,b] = pointers.values();
    return b ? {point:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},span:Math.max(1,distance(a,b))} : {point:a,span:1};
  }
  function begin(doubleTap=false) {
    const {point,span} = fingers();
    gesture = {anchor:camera.world(point),point,span,z:camera.z,doubleTap};
  }
  view.onpointerdown = e => {
    if(e.button!==0) return;
    interrupt();
    foldInspector();
    view.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,pos(e));
    tap=pointers.size===1 ? pos(e) : null;
    // Decide on the second down so a held second tap can become a drag.
    const twice=tap && previousTap && previousTap.type===e.pointerType &&
      e.timeStamp-previousTap.time<330 && distance(previousTap,tap)<28;
    previousTap=null;
    begin(!!twice);
    if(twice) clearPoint();
  };
  view.onpointermove = e => {
    if(!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId,pos(e));
    if(tap && distance(tap,pos(e))<(e.pointerType==='touch'?7:4)) return;
    tap=null;
    const {point,span}=fingers();
    if(gesture.doubleTap && e.pointerType==='touch') {
      // One thumb. Keep the point under the second tap stationary, even
      // if the finger drifts sideways. A new finger starts a normal pinch.
      const dy=point.y-gesture.point.y;
      camera.place(gesture.anchor,gesture.point,gesture.z+dy/230);
    } else {
      camera.place(gesture.anchor,point,gesture.z+Math.log10(span/gesture.span));
    }
    redraw();
  };
  view.onpointerup = view.onpointercancel = view.onlostpointercapture = e => {
    if(!pointers.delete(e.pointerId)) return;
    if(tap && e.type==='pointerup') {
      if(gesture.doubleTap) zoom(camera.z+Math.log10(3),tap);
      else {
        inspect(tap);
        previousTap={...tap,time:e.timeStamp,type:e.pointerType};
      }
    }
    tap=null;
    if(pointers.size) begin();
  };
  view.oncontextmenu=e=>{ if(compact.matches) e.preventDefault(); };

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
  function locate(e) {
    interrupt();
    clearPoint();
    const r = map.getBoundingClientRect();
    camera.place({x:(e.clientX-r.left)/r.width*scene.width, y:(e.clientY-r.top)/r.height*scene.height},camera.middle,camera.z);
    redraw();
  }
  map.onpointerdown = e => { map.setPointerCapture(e.pointerId); locate(e); };
  map.onpointermove = e => { if (map.hasPointerCapture(e.pointerId)) locate(e); };
  const dialog = $('dialog');
  function openGuide(about,details=false,compare=false) {
    for (const id of Object.keys(specimens))
      $('#'+id+'-story').hidden = !about || picker.value!==id;
    $('#coverage').hidden=!about || !scene.coverage;
    $('#air-story').hidden = !(about || details) || picker.value==='print';
    $('#guide').hidden = about || details || compare;
    $('#compare').hidden = !compare;
    $('#detail').hidden = !details;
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
    openGuide(false,false,true);
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const [sample]=await checkContinuity({id,x,y,pixel,side,steps:0,keepImages:true});
    left.getContext('2d').putImageData(sample.coarse,0,0);
    right.getContext('2d').putImageData(sample.fine,0,0);
    $('.pair').hidden=false;
    $('#metrics').textContent='Mean absolute RGB difference '+sample.error.toFixed(1)+' / 255';
  }
  $('#check').onclick=comparePatch;
  $('#about').onclick = () => openGuide(true,picker.value==='cloth');
  stage.onclick=()=>{
    interrupt();
    previousTap=null;
    if(selected) inspector.hidden=false;
    else inspect(camera.middle,true);
  };
  $('#help').onclick = () => openGuide(false);
  $('dialog .close').onclick = () => dialog.close();
  dialog.onclick = e => { if (e.target===dialog) dialog.close(); };
  $('#full').hidden = !document.fullscreenEnabled;
  $('#full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  window.addEventListener('keydown',e => {
    if (!camera || dialog.open || e.target===picker || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target===slider && e.key.startsWith('Arrow')) return;
    const point = camera.middle;
    switch(e.key) {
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
    if(!landmark && scene && scene===specimens[id]?.scene) return reset();
    switchTo(Object.hasOwn(specimens,id) ? id : 'print',landmark);
  }
  window.addEventListener('resize',() => { if (camera) resize(); });
  window.addEventListener('hashchange',route);
  route();
}
start();
