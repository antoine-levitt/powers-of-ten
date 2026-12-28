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
  function particle(p) {
    const dx=p.x-focus.x,dy=p.y-focus.y;
    for(const q of sample()) {
      const x=dx-q.x,y=dy-q.y;
      if((x-period*Math.round(x/period))**2+(y-period*Math.round(y/period))**2<=q.r*q.r) return q;
    }
  }
  function ice(c,i,x,y,r) {
    c.save();c.translate(x,y);c.scale(r,r);
    const seed=terrain.hash(i,341);
    c.rotate((seed%100-50)*.009);
    c.scale(.62+(seed>>>16)/172000,1);
    const pts=[];
    for(let j=0;j<12;j++) {
      const t=j*Math.PI/6,k=.72+(terrain.hash(i,j)%280)*.001;
      pts.push([k*Math.cos(t),k*Math.sin(t)]);
    }
    const face=(pts,fill)=>{
      c.beginPath();for(const p of pts) c.lineTo(...p);
      c.closePath();c.fillStyle=fill;c.fill();
    };
    face(pts,'#99a5b0');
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
    c.restore();
  }
  function chunks(c,p,step) {
    const {width:w,height:h}=c.canvas;
    const local=a=>a-period*Math.floor(a/period);
    const left=local(p.x-focus.x-w*step/2),top=local(p.y-focus.y-h*step/2);
    const size=period/step;
    const render=(ctx,k,x,y,width,height)=>{
      for(const [i,q] of sample().entries()) {
        const r=q.r*k;
        for(let a=(q.x-x)*k-k*period;a<width+r;a+=k*period) if(a>-r)
          for(let b=(q.y-y)*k-k*period;b<height+r;b+=k*period) if(b>-r) ice(ctx,i,a,b,r);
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
    const pattern=c.createPattern(tile,'repeat');
    pattern.setTransform(new DOMMatrix().translate(-left/step,-top/step).scale(size/tile.width));
    c.fillStyle=pattern;c.fillRect(0,0,w,h);
  }
  // Draw only the range of radii intersecting the screen. At high zoom
  // use the local tangent so huge canvas transforms cannot lose precision.
  function draw(c,p,step) {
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
        for(let wavelength=4e6;wavelength>spacing;wavelength/=5)
          light+=terrain.noise(q/wavelength,37)*.23*refinement(wavelength/spacing,1,6);
        const shade=(.48+.52*t)*(1+light);
        gradient.addColorStop(at(q),'rgba('+[238*shade,218*shade,188*shade,.35+.65*t].join(',')+')');
      }
      gradient.addColorStop(at(hi),'transparent');
    }
    gradient.addColorStop(1,'transparent');
    const resolve=1-refinement(step,.06,1.3);
    const alpha=c.globalAlpha;
    c.globalAlpha=alpha*(1-resolve);
    c.fillStyle=gradient;
    if(local) c.fillRect(0,0,w,h);
    else c.fillRect(-outer/step,-outer/step,outer*2/step,outer*2/step);
    c.restore();
    if(resolve && r>=inner && r<=outer) {
      c.save();c.globalAlpha=resolve*alpha;chunks(c,p,step);c.restore();
    }
  }
  return {draw,contains,coordinates,focus,particle,outer};
})();
