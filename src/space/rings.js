// Orthographic projection of the ring plane. Use the same coordinates
// for the bands, visibility behind the globe, picking and magnification.
const saturnRings=(()=>{
  const planet=worlds.saturn,tilt=-.31,cs=Math.cos(tilt),sn=Math.sin(tilt),ratio=.42;
  const inner=74660e3,outer=136770e3;
  const bands=[
    [inner,91980e3,.37],[91980e3,117500e3,1],[117500e3,122050e3,.12],
    [122050e3,133420e3,.76],[133750e3,outer,.71]
  ];
  const focus={x:planet.x+106e6*cs,y:planet.y+106e6*sn};
  function coordinates(p) {
    const x=p.x-planet.x,y=p.y-planet.y;
    const u=x*cs+y*sn,v=(y*cs-x*sn)/ratio;
    return {u,v,r:Math.hypot(u,v),hidden:v<0 && Math.hypot(x,y)<planet.r};
  }
  function contains(p) {
    const {r,hidden}=coordinates(p);
    return !hidden && r>=inner && r<=outer;
  }
  // A fixed sample of particles repeated in the projected image. The
  // anchor at the centre of the B ring passes through a particular block.
  const period=28;
  let pieces,texture;
  function sample() {
    if(pieces) return pieces;
    let seed=127;
    const random=()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
    pieces=[{x:0,y:0,r:1.04}];
    const bins=new Map(),index=(x,y)=>(x+period)%period+period*((y+period)%period);
    for(let i=0;i<3200;i++) {
      const x=period*random(),y=period*random(),r=.063+.88*random()**3;
      const a=Math.floor(x),b=Math.floor(y);
      let clear=true;
      for(let u=a-1;u<=a+1 && clear;u++) for(let v=b-1;v<=b+1 && clear;v++) {
        for(const q of bins.get(index(u,v))??[]) {
          const dx=Math.abs(q.x-x),dy=Math.abs(q.y-y);
          if(Math.min(dx,period-dx)**2+Math.min(dy,period-dy)**2<(r+q.r)**2) {clear=false;break;}
        }
      }
      if(!clear || Math.hypot(Math.min(x,period-x),Math.min(y,period-y))<1.04+r) continue;
      const q={x,y,r};
      pieces.push(q);
      for(let u=Math.floor(x-r);u<=x+r;u++) for(let v=Math.floor(y-r);v<=y+r;v++) {
        const key=index(u,v);
        if(!bins.has(key)) bins.set(key,[]);
        bins.get(key).push(q);
      }
    }
    return pieces;
  }
  // At close range keep coordinates relative to the nearest repeat of
  // the ice sample. An astronomical coordinate cannot resolve an atom.
  function origin(p) {
    return {x:focus.x+period*Math.round((p.x-focus.x)/period),
            y:focus.y+period*Math.round((p.y-focus.y)/period)};
  }
  function shape(q,i) {
    if(q.shape) return q.shape;
    const seed=terrain.hash(i,341),angle=(seed%100-50)*.009;
    const stretch=.62+(seed>>>16)/172000,pts=[];
    for(let j=0;j<12;j++) {
      const t=j*Math.PI/6,k=.72+(terrain.hash(i,j)%280)*.001;
      pts.push([k*Math.cos(t),k*Math.sin(t)]);
    }
    const path=new Path2D();
    for(const a of pts) path.lineTo(...a);
    path.closePath();
    return q.shape={pts,path,angle,stretch,seed};
  }
  // Share the outline and the repeat convention between the mask and
  // the picker. After switching frames one repeat exceeds the viewport.
  function* nearby(p,reach=0) {
    const dx=p.site?.ring?p.x:p.x-focus.x,dy=p.site?.ring?p.y:p.y-focus.y;
    const wrap=d=>d-period*Math.round(d/period);
    for(const [i,q] of sample().entries()) {
      const x=wrap(dx-q.x),y=wrap(dy-q.y);
      if(x*x+y*y<=(q.r+reach)**2) yield {q,x,y,...shape(q,i)};
    }
  }
  let pen;
  function particle(p) {
    for(const {q,x,y,path,angle,stretch} of nearby(p)) {
      const cs=Math.cos(angle),sn=Math.sin(angle);
      pen??=document.createElement('canvas').getContext('2d');
      if(pen.isPointInPath(path,(cs*x+sn*y)/(q.r*stretch),(cs*y-sn*x)/q.r)) return q;
    }
  }
  // Millimetre-scale relief on the faces of the larger fragments. The
  // two sides of each raised patch catch different amounts of light.
  let relief;
  function frost() {
    const tile=document.createElement('canvas'),n=512;
    tile.width=tile.height=n;
    const g=tile.getContext('2d'),rand=sampleRandom(882);
    for(let i=0;i<1050;i++) {
      const x=n*rand(),y=n*rand(),a=2+rand()**3*16,b=a*(.36+.56*rand());
      const turn=rand()*Math.PI,outline=[];
      for(let j=0;j<8;j++) {
        const t=j*Math.PI/4,r=.61+.53*rand();
        outline.push([a*r*Math.cos(t),b*r*Math.sin(t)]);
      }
      const top=Math.sin(turn)<Math.cos(turn)?4:0;
      g.globalAlpha=.38+.56*rand();
      for(const u of [x,x<n/2?x+n:x-n]) for(const v of [y,y<n/2?y+n:y-n]) {
        if(u< -2*a || u>n+2*a || v< -2*a || v>n+2*a) continue;
        g.save();g.translate(u,v);g.rotate(turn);
        for(const side of [0,4]) {
          g.beginPath();g.moveTo(-a*.28,-b*.18);
          for(let j=0;j<=4;j++) g.lineTo(...outline[(j+side)%8]);
          g.fillStyle=side===top?'#faffffc7':'#4363847a';
          g.fill();
        }
        g.restore();
      }
    }
    return filteredImage(tile);
  }
  function ice(c,i,x,y,r,pattern,opacity) {
    c.save();c.translate(x,y);c.scale(r,r);
    const {pts,angle,stretch,seed}=shape(pieces[i],i);
    c.rotate(angle);c.scale(stretch,1);
    const face=(pts,fill)=>{
      c.beginPath();for(const p of pts) c.lineTo(...p);
      c.closePath();c.fillStyle=fill;c.fill();
    };
    face(pts,'#99a5b0');c.clip();
    for(let j=0;j<12;j++) face([pts[j],pts[(j+1)%12],[-.26,-.27]],
      ['#7b8498','#556780','#3f5166','#626d84','#959eaf','#c7d0d5',
       '#e5eceb','#fcf8ec','#edece5','#dce3e5','#b6c1ca','#91a3b8'][j]);
    const pitch=((seed>>>8)%400)*.001-.2;
    c.translate(pitch,pitch*.45);
    c.rotate(2*pitch);
    face([[-.65,-.24],[-.29,-.64],[.38,-.34],[.49,.18],[-.29,.48]],'#d5dce1');
    face([[-.65,-.24],[-.29,-.64],[.38,-.34],[-.16,-.18],[-.29,.48]],'#eff0e9');
    if(r>14) for(let j=0;j<42;j++) {
      const s=terrain.hash(i+71,j);
      const a=6.28*(s&65535)/65536,d=.78*Math.sqrt((s>>>16)/65536);
      c.fillStyle=j%2?'#47567043':'#fff9ec99';
      c.beginPath();c.arc(d*Math.cos(a),d*Math.sin(a),.005+.033*(s%83)/83,0,Math.PI*2);c.fill();
    }
    if(pattern) {
      c.resetTransform();c.globalAlpha*=opacity;
      c.fillStyle=pattern;c.fillRect(x-r,y-r,2*r,2*r);
    }
    c.restore();
  }
  function chunks(c,p,step,pixel) {
    const {width:w,height:h}=c.canvas;
    const local=a=>a-period*Math.floor(a/period);
    const base=p.site?.ring ? {x:0,y:0} : focus;
    const left=local(p.x-base.x-w*step/2),top=local(p.y-base.y-h*step/2);
    const size=period/step;
    const opacity=detailOpacity(.002,pixel);
    let pattern;
    if(opacity) {
      relief??=frost();
      // The repeat divides the sample exactly and keeps the relief in
      // place when the camera changes from orbital to local coordinates.
      const pitch=period/224,image=relief(pitch/step);
      pattern=c.createPattern(image,'repeat');
      pattern.setTransform(new DOMMatrix().translate(-(left%pitch)/step,-(top%pitch)/step)
        .scale(pitch/(step*image.width)));
    }
    const render=(ctx,k,x,y,width,height)=>{
      for(const [i,q] of sample().entries()) {
        const r=q.r*k;
        for(let a=(q.x-x)*k-k*period;a<width+r;a+=k*period) if(a>-r)
          for(let b=(q.y-y)*k-k*period;b<height+r;b+=k*period) if(b>-r) ice(ctx,i,a,b,r,pattern,opacity);
      }
    };
    if(size>2200) return render(c,1/step,left,top,w,h);
    if(!texture) {
      const tile=document.createElement('canvas');
      tile.width=tile.height=1024;
      render(tile.getContext('2d'),1024/period,0,0,1024,1024);
      texture=filteredImage(tile);
    }
    const tile=texture(size);
    const field=c.createPattern(tile,'repeat');
    field.setTransform(new DOMMatrix().translate(-left/step,-top/step).scale(size/tile.width));
    c.fillStyle=field;c.fillRect(0,0,w,h);
  }
  // Unresolved groups of fragments modulate the brightness of a band.
  // Position the marks in ring-plane coordinates so the same patch
  // stays under the pointer while its smaller neighbours resolve.
  const groups=sampledDrawing(512,(g,n)=>{
    const rand=sampleRandom(406);
    for(let i=0;i<2300;i++) {
      const x=rand(),y=rand(),length=.005+rand()**3*.049;
      const width=length*(.08+.22*rand()),angle=1.17+.54*rand();
      g.fillStyle=i%3?'#1f233955':'#ffffee99';
      for(const u of [x,x<.5?x+1:x-1]) for(const v of [y,y<.5?y+1:y-1]) {
        if(u< -length || u>1+length || v< -length || v>1+length) continue;
        g.beginPath();g.ellipse(u*n,v*n,length*n,width*n,angle,0,Math.PI*2);g.fill();
      }
    }
  });
  function swarms(c,u,v,step,pixel,alpha) {
    const {width:w,height:h}=c.canvas;
    c.save();c.resetTransform();
    for(const period of [28000,3100,380]) {
      const scale=period/pixel;
      const strength=refinement(scale,32,260)*(1-refinement(scale,540,2900));
      if(!strength) continue;
      const image=groups(period/step);
      const pattern=c.createPattern(image,'repeat');
      pattern.setTransform(new DOMMatrix().translate(w/2,h/2).rotate(tilt*180/Math.PI)
        .scale(1,ratio).translate(-(u%period)/step,-(v%period)/step).scale(period/(image.width*step)));
      c.globalAlpha=alpha*strength*.4;
      c.fillStyle=pattern;c.fillRect(0,0,w,h);
    }
    c.restore();
  }
  // Draw only the range of radii intersecting the screen. At high zoom
  // use the local tangent so huge canvas transforms cannot lose precision.
  function draw(c,p,step,pixel=step) {
    const {width:w,height:h}=c.canvas;
    const {r,u,v,hidden}=coordinates(p),reach=Math.hypot(w,h)*step*.5/ratio;
    if(r-reach>outer || r+reach<inner) return;
    const start=Math.max(inner,r-reach),end=Math.min(outer,r+reach);
    if(end<=start || (hidden && reach<25000)) return;
    c.save();
    const local=reach<25000;
    let gradient;
    if(local) {
      const gx=(u*cs-v*sn/ratio)/r,gy=(u*sn+v*cs/ratio)/r;
      const k=step*(gx*gx+gy*gy);
      const point=a=>[w/2+(a-r)*gx/k,h/2+(a-r)*gy/k];
      gradient=c.createLinearGradient(...point(start),...point(end));
    } else {
      c.translate(w/2+(planet.x-p.x)/step,h/2+(planet.y-p.y)/step);
      c.rotate(tilt);
      // Cut the hidden semicircle out of a single continuous ring image.
      // Clipping and pasting two halves creates a seam on the long axis.
      c.beginPath();c.rect(-outer/step,-outer/step,2*outer/step,2*outer/step);
      c.moveTo(-planet.r/step,0);
      c.arc(0,0,planet.r/step,Math.PI,2*Math.PI);
      c.closePath();c.clip('evenodd');
      c.scale(1,ratio);
      gradient=c.createRadialGradient(0,0,start/step,0,0,end/step);
    }
    const at=a=>(a-start)/(end-start);
    gradient.addColorStop(0,'transparent');
    const spacing=Math.max(step, (end-start)/600);
    for(const [a,b,t] of bands) {
      const lo=Math.max(a,start),hi=Math.min(b,end);
      if(hi<=lo) continue;
      gradient.addColorStop(at(lo),'transparent');
      for(let d=lo;d<hi+spacing;d+=spacing) {
        const q=Math.min(hi,d);
        let light=0;
        for(let wavelength=4e6;wavelength>Math.max(spacing,250);wavelength/=5)
          light+=terrain.noise(q/wavelength,37)*.23*refinement(wavelength/spacing,1,6);
        const shade=(.48+.52*t)*(1+light);
        gradient.addColorStop(at(q),'rgba('+[238*shade,218*shade,188*shade,.35+.65*t].join(',')+')');
      }
      gradient.addColorStop(at(hi),'transparent');
    }
    gradient.addColorStop(1,'transparent');
    const resolve=1-refinement(pixel,.09,2.4);
    const alpha=c.globalAlpha;
    c.globalAlpha=alpha*(1-resolve);
    c.fillStyle=gradient;
    if(local) c.fillRect(0,0,w,h);
    else c.fillRect(-outer/step,-outer/step,outer*2/step,outer*2/step);
    c.restore();
    if(pixel<875 && resolve<1 && !hidden) {
      // Avoid drawing the density texture across a ring edge or limb.
      const margin=Math.min(r-inner,outer-r,v<0?Math.hypot(u,v*ratio)-planet.r:Infinity);
      if(margin>reach) swarms(c,u,v,step,pixel,alpha*(1-resolve)*refinement(margin/reach,1,3));
    }
    if(resolve && r>=inner && r<=outer) {
      c.save();c.globalAlpha=resolve*alpha;chunks(c,p,step,pixel);c.restore();
    }
  }
  // Camera-sized mask. Once the view fits within a fragment, avoid
  // sending the whole metre-sized polygon to Canvas at atomic zoom.
  function mask(c,p,step) {
    const {width:w,height:h}=c.canvas,reach=.5*Math.hypot(w,h)*step;
    const clip=new Path2D();
    let any=false;
    for(const {q,x,y,path,angle,stretch} of nearby(p,reach)) {
      if(Math.hypot(x,y)+reach<q.r*stretch*.69) return true;
      const matrix=new DOMMatrix().translate(w/2-x/step,h/2-y/step)
        .rotate(angle*180/Math.PI).scale(q.r*stretch/step,q.r/step);
      clip.addPath(path,matrix);
      any=true;
    }
    if(any) c.clip(clip);
    return any;
  }
  // Raster reductions when many grains fit, exact outlines close up.
  const grainPitch=.008,grainCount=15;
  let grain;
  function crystalGrains(c,v,step,alpha) {
    const size=768,pitch=grainPitch;
    if(!grain) {
      const tile=document.createElement('canvas');
      tile.width=tile.height=size;
      const g=tile.getContext('2d'),cells=[];
      g.fillStyle='#9eb5cf';g.fillRect(0,0,size,size);
      periodicCells(size,grainCount,583,({x,y,path,t})=>{
        const color='hsl('+(206+18*t)+' 39% '+(71+21*t)+'%)';
        g.fillStyle=color;g.fill(path(.99));g.strokeStyle='#ffffffba';g.stroke(path(.98));
        if(x>=0 && x<size && y>=0 && y<size)
          cells.push({x,y,color,body:path(.99),rim:path(.98)});
      });
      grain={image:filteredImage(tile),cells};
    }
    const {width:w,height:h}=c.canvas;
    const k=pitch/(step*size),x=v.min.x*size/pitch,y=v.min.y*size/pitch;
    c.save();
    c.globalAlpha=alpha;
    if(k<1.6) {
      const tile=grain.image(size*k);
      const fill=c.createPattern(tile,'repeat');
      fill.setTransform(new DOMMatrix().translate(-(x%size)*k,-(y%size)*k).scale(k*size/tile.width));
      c.fillStyle=fill;c.fillRect(0,0,w,h);
    } else {
      c.fillStyle='#9eb5cf';c.fillRect(0,0,w,h);
      c.scale(k,k);c.strokeStyle='#ffffffba';
      const reach=2*size/grainCount;
      for(const cell of grain.cells) {
        const a=size*Math.ceil((x-cell.x-reach)/size)-x;
        const b=size*Math.ceil((y-cell.y-reach)/size)-y;
        for(let i=a;i+cell.x<w/k+reach;i+=size) for(let j=b;j+cell.y<h/k+reach;j+=size) {
          c.save();c.translate(i,j);c.fillStyle=cell.color;
          c.fill(cell.body);c.stroke(cell.rim);c.restore();
        }
      }
    }
    c.restore();
  }
  function closeup(c,v,dpr) {
    const {width:w,height:h}=c.canvas,step=v.pixel/dpr;
    const p={x:v.min.x+w*step/2,y:v.min.y+h*step/2,site:v.site};
    c.save();c.resetTransform();
    c.fillStyle='#040a15';c.fillRect(0,0,w,h);
    // Let individual crystal outlines replace the relief once each
    // grain spans about ten pixels.
    const grains=refinement(grainPitch/(grainCount*v.pixel),.8,10);
    if(grains<1) chunks(c,p,step,v.pixel);
    if(grains && mask(c,p,step)) {
      if(v.pixel>1e-7) crystalGrains(c,v,step,grains);
      iceSurface.paint(c,v,dpr);
    }
    c.restore();
  }
  return {draw,closeup,contains,coordinates,focus,origin,particle,outer};
})();
