// Lay out one example of each visible kind. The specimen supplies world
// points and names, while the layout works entirely in CSS pixels.
function placeLabels(groups,width,top,bottom,obstacles,measure,bounds) {
  const placed=[];
  const compact=width<600, height=compact?23:26, margin=compact?12:24;
  const contains=(box,p)=>p.x>=box.left && p.x<=box.right && p.y>=box.top && p.y<=box.bottom;
  const overlap=(a,b)=>a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top;
  const side=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const crosses=(a,b,c,d)=>side(a,b,c)*side(a,b,d)<=0 && side(c,d,a)*side(c,d,b)<=0;
  function through(a,b,box) {
    if(!overlap({left:Math.min(a.x,b.x),right:Math.max(a.x,b.x),
                 top:Math.min(a.y,b.y),bottom:Math.max(a.y,b.y)},box)) return false;
    const tl={x:box.left,y:box.top},br={x:box.right,y:box.bottom};
    return contains(box,a) || contains(box,b) || crosses(a,b,tl,br) ||
      crosses(a,b,{x:box.left,y:box.bottom},{x:box.right,y:box.top});
  }
  function fit(name,a,left,y,w,keeping=false) {
    // Leave a little more space when first placing a label than we
    // require to retain it, so a one-pixel change won't dislodge it.
    const pad=keeping?3:6;
    const box={left:left-pad,right:left+w+pad,top:y-height/2-pad,bottom:y+height/2+pad};
    if(box.top<top || box.bottom>bottom || box.left<0 || box.right>width) return;
    const b={x:Math.min(left+w,Math.max(left,a.x)),y};
    const length=Math.hypot(a.x-b.x,a.y-b.y);
    if(length<(keeping?28:34) || (keeping && length>270)) return;
    if(obstacles.some(o=>overlap(box,o)||through(a,b,o))) return;
    if(placed.some(p=>overlap(box,p.box) || through(a,b,p.box) || through(p.a,p.b,box) ||
      crosses(a,b,p.a,p.b) || Math.hypot(p.a.x-a.x,p.a.y-a.y)<(compact?12:22)+pad ||
      Math.abs(p.b.y-y)<height+9+2*pad && Math.abs(p.left-left)<60)) return;
    return {name,a,b,box,left,w,height};
  }
  // Reserve the surviving labels together, before a new or displaced
  // caption can trigger a cascade of changes to the rest of the diagram.
  const remaining=[];
  for(const [name,points] of groups) {
    const w=Math.ceil(measure(name))+14;
    const a=points[0], old=a.previous;
    if(old) {
      const {left,y}=followLabel(old,a);
      const kept=fit(name,a,left,y,w,true) || fit(name,a,old.left,old.y,w,true);
      if(kept) {
        placed.push(kept);
        continue;
      }
    }
    remaining.push({name,points,w});
  }
  // Give structures with few possible anchors first choice of remaining space.
  remaining.sort((a,b)=>a.points.length-b.points.length);
  for(const {name,points,w} of remaining) {
    let best, bestScore=Infinity;
    function tryLabel(a,left,y,score) {
      if(score>=bestScore) return;
      const label=fit(name,a,left,y,w);
      if(label) {best=label;bestScore=score;}
    }
    for(const a of points) {
      const centre=Math.abs(a.y-(top+bottom)/2);
      const cost=centre*.16+(a.previous?-120:a.preferred?0:38);
      for(const dir of [-1,1]) {
        const distance=dir<0 ? a.x-margin-w : width-margin-w-a.x;
        if(distance<10) continue;
        const length=Math.min(distance,compact?185:200);
        const left=Math.round(a.x+dir*length)-(dir<0?w:0);
        for(const offset of [0,-42,42,-86,86,-132,132]) {
          const y=Math.round(a.y+offset);
          const score=cost+Math.abs(length-(compact?64:96))*.5+Math.abs(offset)*.53+
            (offset===0?13:0)+Math.max(0,distance-length)*.24;
          tryLabel(a,left,y,score);
        }
      }
      // A lone landmark at the edge should not need a leader across
      // the entire specimen just to reach the opposite margin.
      if(a.landmark && groups.size===1) {
        const left=Math.round(Math.max(margin,Math.min(width-margin-w,a.x-w/2)));
        for(const dy of [-78,78]) tryLabel(a,left,Math.round(a.y+dy),cost+60);
      }
      // Use the margins above or below a specimen that fills the width.
      if(bounds) for(const dir of [-1,1]) {
        const edge=dir<0?bounds.top:bounds.bottom;
        if(Math.abs(edge-a.y)>175) continue;
        for(const shift of [0,-65,65,-135,135]) for(const gap of [41,96,151]) {
          const left=Math.round(Math.max(margin,Math.min(width-margin-w,a.x-w/2+shift)));
          const y=Math.round(edge+gap*dir);
          const score=cost+Math.abs(shift)*.24+Math.abs(a.y-y)*.51-70;
          tryLabel(a,left,y,score);
        }
      }
    }
    if(best) placed.push(best);
  }
  return placed;
}

// Captions aligned with a margin stay there. Floating captions keep their
// offset from the same world point, even through many subpixel nudges.
function followLabel(old,a) {
  const dx=a.x-old.anchor.x, dy=a.y-old.anchor.y;
  return {dx,dy,left:old.fixed ? old.left : old.left+dx,y:old.y+dy};
}

function labelOverlay(svg,key) {
  const measure=document.createElement('canvas').getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let timer, last;
  function clear() {
    last=null;
    hide();
  }
  function hide() {
    clearTimeout(timer);
    key.hidden=true;
    svg.classList.remove('visible','following');
    svg.style.removeProperty('opacity');
    if(svg.childElementCount) {
      svg.setAttribute('aria-hidden','true');
      svg.replaceChildren();
    }
  }
  function update(scene,camera,inspector,pin,context,animating=false,selection) {
    clearTimeout(timer);
    if(!scene.labelAt) return clear();
    // Keep an inspected label attached to its original example.
    if(selection && last?.centre===camera.centre && last.labels.includes(selection)
        && last.width===camera.w && last.height===camera.h) return;
    if(last && (last.centre.site!==camera.centre.site || last.width!==camera.w || last.height!==camera.h)) last=null;
    const scale=last ? last.pixel/camera.pixel : 1;
    const shift=last ? camera.screen(last.centre) : camera.middle;
    const distance=Math.hypot(shift.x-camera.w/2,shift.y-camera.h/2);
    if(scale<.67 || scale>1.5 || distance>Math.min(camera.w,camera.h)*.4) last=null;
    // Keep gentle wheel and pinch adjustments visible. This preview
    // only projects a handful of points, with no geometry queries.
    // Measure travel from the last layout, not the last input event.
    // Fade while still following the same points. Crossing a context
    // boundary alone shouldn't wipe out all of the surviving captions.
    const travel=distance+Math.abs(scale-1)*Math.hypot(camera.w,camera.h)/2;
    if(last && svg.childElementCount && travel<64 && last.inspectorHidden===inspector.hidden) {
      const fade=reduced.matches ? 0 : Math.max(0,(travel-16)/48);
      svg.classList.add('following');
      svg.style.opacity=String(1-fade*fade*(3-2*fade));
      for(const old of last.labels) {
        const {dx,dy}=followLabel(old,camera.screen(old.point));
        old.group.setAttribute('transform',`translate(${dx} ${dy})`);
        if(old.fixed) {
          old.text.setAttribute('transform',`translate(${-dx} 0)`);
          old.rect.setAttribute('transform',`translate(${-dx} 0)`);
          for(const line of old.lines) line.setAttribute('x2',old.end-dx);
        }
      }
    } else hide();
    if(animating) return;
    // Never compete with a pinch or the renderer's full resolution redraw.
    timer=setTimeout(()=>{
      const top=Math.max(document.querySelector('header').getBoundingClientRect().bottom,
                         document.querySelector('aside').getBoundingClientRect().bottom)+8;
      const footer=document.querySelector('footer');
      const bottom=footer.offsetHeight ? footer.getBoundingClientRect().top-10 : camera.h-12;
      const obstacles=[inspector,pin,document.querySelector('#space-nav'),document.querySelector('#centre-nucleus'),document.querySelector('#zoom-hint')].filter(el=>!el.hidden).map(el=>{
        const {left,right,top,bottom}=el.getBoundingClientRect();
        return {left:left-7,right:right+7,top:top-7,bottom:bottom+7};
      });
      const groups=new Map(), visibleGaps=new Set();
      function* probes() {
        for(const previous of last?.labels ?? []) if(!previous.landmark) yield {...camera.screen(previous.point),previous};
        for(const target of scene.labelPoints?.(camera) ?? []) {
          const landmark=target.title;
          const previous=landmark && last?.labels.find(label=>label.landmark===landmark);
          yield {...camera.screen(target),preferred:true,landmark,previous};
        }
        // A bounded low-discrepancy sample covers arbitrary off-axis pans.
        for(let i=0;i<112;i++) yield {
          x:camera.w*((.5+i*.754877666)%1),y:top+(bottom-top)*((.5+i*.569840296)%1)
        };
      }
      const points=probes();
      function batch() {
        const until=performance.now()+4;
        for(;;) {
          if(performance.now()>until) {
            timer=setTimeout(batch,0);
            return;
          }
          const {value:a,done}=points.next();
          if(done) break;
          if(a.x<10 || a.x>camera.w-10 || a.y<top+8 || a.y>bottom-8) continue;
          const point=a.previous?.point ?? camera.world(a);
          a.context=context;
          const name=scene.labelAt(point,camera.pixel,visibleGaps,a);
          if(name && name!==context && (!a.previous || a.previous.name===name)) {
            if(!groups.has(name)) groups.set(name,[]);
            const group=groups.get(name);
            if(group.length<14) group.push(a);
          }
        }
        // Reuse the same probes for the legend, including regions whose
        // names were omitted because they duplicate the enclosing scene.
        key.hidden=!visibleGaps.size;
        if(!key.hidden && footer.offsetHeight) obstacles.push(key.getBoundingClientRect());
        const size=camera.w<600?15:17;
        measure.font=size+'px Georgia, serif';
        const bounds=scene.fit && camera.z>=-.16 && {top:camera.screen({x:0,y:0}).y,
          bottom:camera.screen({x:0,y:scene.height}).y};
        const labels=placeLabels(groups,camera.w,top,bottom,obstacles,name=>measure.measureText(name).width,bounds);
        const node=(name,attrs)=>{
          const el=document.createElementNS('http://www.w3.org/2000/svg',name);
          for(const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
          return el;
        };
        // Retaining the SVG group preserves an in-flight fade across
        // small camera updates. Only a genuinely new caption fades in.
        const removed=new Set(svg.children);
        last={width:camera.w,height:camera.h,pixel:camera.pixel,centre:camera.centre,
          inspectorHidden:inspector.hidden,labels:[]};
        for(const {name,a,b,left,w,height} of labels) {
          const group=a.previous?.group.isConnected ? a.previous.group : node('g',{});
          removed.delete(group);
          group.removeAttribute('transform');
          const line={x1:a.x,y1:a.y,x2:b.x,y2:b.y};
          if(a.clearance) {
            const length=Math.hypot(b.x-a.x,b.y-a.y);
            const t=Math.min(.92,a.clearance/length);
            line.x1+=t*(b.x-a.x);line.y1+=t*(b.y-a.y);
          }
          const text=node('text',{x:left+7,y:b.y+size*.33,'font-size':size});
          text.textContent=name;
          const lines=[node('line',{...line,class:'halo'}),node('line',line)];
          const rect=node('rect',{x:left,y:b.y-height/2,width:w,height,rx:3});
          const dot=a.clearance?[]:[node('circle',{cx:a.x,cy:a.y,r:3})];
          group.replaceChildren(...lines,...dot,rect,text);
          const margin=camera.w<600?12:24;
          last.labels.push({name,landmark:a.landmark,detail:a.detail,point:a.previous?.point ?? camera.world(a),left,y:b.y,
            fixed:left===margin || left+w===camera.w-margin,
            anchor:{x:a.x,y:a.y},end:b.x,group,text,rect,lines});
          if(!group.isConnected) svg.append(group);
        }
        for(const group of removed) group.remove();
        if(labels.length) {
          svg.setAttribute('aria-label',labels.map(label=>label.name).join(', '));
          svg.removeAttribute('aria-hidden');
        } else svg.setAttribute('aria-hidden','true');
        svg.style.removeProperty('opacity');
        svg.classList.remove('following');
        svg.classList.add('visible');
      }
      batch();
    },100);
  }
  // The overlay stays transparent to drags, wheel and touch gestures.
  // Read the transformed bounds only after a completed tap or click.
  function hit(p,camera,captionOnly=false) {
    if(!last || !svg.classList.contains('visible') || parseFloat(svg.style.opacity)<.5) return;
    return last.labels.find(item=>{
      const r=item.rect.getBoundingClientRect(), a=camera.screen(item.point);
      return (p.x>=r.left && p.x<=r.right && p.y>=r.top && p.y<=r.bottom) || !captionOnly &&
        Math.hypot(p.x-a.x,p.y-a.y)<=8;
    });
  }
  return {clear,update,hit};
}
