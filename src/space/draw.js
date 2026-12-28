// Fixed illustrative lunar albedo. Foreshorten crater rims towards the
// limb and light the globe separately so the relief survives reductions.
function* lunarDisc(size) {
  const mid=size/2,canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const c=canvas.getContext('2d'),img=c.createImageData(size,size);
  const {noise,clip}=terrain;
  const seas=[[-.39,-.25,.4,.32],[-.18,-.46,.32,.26],[.16,-.28,.19,.2],
    [.38,-.1,.19,.17],[.57,.14,.12,.17],[.65,-.27,.13,.1],[-.62,.12,.14,.2],[-.32,.16,.13,.11]];
  for(let j=0,k=0;j<size;j++) {
    if(j%8===0) yield;
    for(let i=0;i<size;i++,k+=4) {
      const x=(i+.5-mid)/mid,y=(j+.5-mid)/mid,d=x*x+y*y;
      if(d>1) continue;
      const z=Math.sqrt(1-d),u=x/(.5+.5*z),v=y/(.5+.5*z);
      const hills=noise(u*13,v*13),stone=noise(u*57,v*57),sand=noise(200*u,200*v);
      let basin=-1;
      for(const [a,b,r,s] of seas) basin=Math.max(basin,1-((x-a)/r)**2-((y-b)/s)**2);
      const patch=noise(6*x+4,6*y-7);
      const plain=clip(3.4*(basin+.48*patch+.46*hills+.29*stone+.14*sand-.07));
      const shade=174+29*noise(u*6,v*6)+35*hills+26*stone+30*sand-59*plain;
      const light=.48+.67*Math.sqrt(Math.max(0,.94*z-.32*x-.23*y));
      const l=light*shade;
      img.data[k]=l+9;img.data[k+1]=l+5;img.data[k+2]=l-1+plain*5;img.data[k+3]=255;
    }
  }
  c.putImageData(img,0,0);
  c.translate(mid,mid);c.scale(mid,mid);
  c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.clip();
  let seed=812;
  const random=()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296;
  for(let i=0;i<4200;i++) {
    if(i%180===0) yield;
    const t=random()*Math.PI*2,r=Math.sqrt(random());
    const x=r*Math.cos(t),y=r*Math.sin(t);
    const a=.0012+.021*random()**8;
    if(seas.some(([u,v,m,n])=>((x-u)/m)**2+((y-v)/n)**2<.77) && random()<.84) continue;
    c.save();c.translate(x,y);c.rotate(t);c.scale(a*Math.sqrt(1-r*r),a);
    c.beginPath();c.arc(0,0,1,0,Math.PI*2);
    c.fillStyle='#3130394c';c.fill();
    c.strokeStyle='#fffae57d';c.lineWidth=.28;c.beginPath();c.arc(0,0,1,-t-.97,2.1-t);c.stroke();
    c.restore();
  }
  c.translate(-.15,.62);
  for(let i=0;i<62;i++) {
    c.rotate(random()*1.7);
    c.fillStyle='#fff7e714';c.beginPath();c.moveTo(-.014,0);c.lineTo(0,.08+.68*random()**2);c.lineTo(.013,0);c.fill();
  }
  c.beginPath();c.arc(0,0,.027,0,Math.PI*2);c.fillStyle='#868580';c.fill();
  c.strokeStyle='#f9ebce';c.lineWidth=.006;c.stroke();
  return filteredImage(canvas);
}

function spaceRenderer(globe,planet,invalidate) {
  const distant=deepSky(invalidate);
  let earth,face,earthSize=0,revision;
  function disc(facing,size) {
    const resolution=size<125?144:size<430?352:896;
    if(earth && face.x===facing.x && face.y===facing.y && revision===planet.revision && earthSize>=resolution) return earth;
    const c=document.createElement('canvas');
    earthSize=c.width=c.height=resolution;
    const ctx=c.getContext('2d');
    const step=2.16*globe.R/c.width;
    if(resolution<896) planet.thumbnail(ctx,facing,step);
    else planet.satellite(ctx,facing,30000,step);
    // Keep only the atmospheric halo around the disc.
    ctx.globalCompositeOperation='destination-in';
    const a=resolution/2;
    const halo=ctx.createRadialGradient(a,a,a/1.08,a,a,a);
    halo.addColorStop(0,'black');halo.addColorStop(1,'transparent');
    ctx.fillStyle=halo;ctx.fillRect(0,0,resolution,resolution);
    face=facing;revision=planet.revision;
    return earth=filteredImage(c);
  }
  // Continue the same generator when a pan cancels the last frame's
  // time slice. Only one non-Earth disc can fill the screen at a time.
  const textures=new Map();
  function texture(b,size,defer,ahead) {
    const generate=n=>b===worlds.moon?lunarDisc(n):planetDisc(b,n);
    const resolution=b===worlds.moon?960:768;
    const sample=textures.get(b) ?? {};
    textures.delete(b);
    textures.set(b,sample);
    if(textures.size>4) textures.delete(textures.keys().next().value);
    function finish(rows) {
      let result;
      do {result=rows.next();} while(!result.done);
      return result.value;
    }
    const detail=size>112;
    if(!sample.image && (!detail || defer)) sample.image=finish(generate(128));
    if(!sample.full && (detail || (ahead && size>24))) {
      // The same generator can start early, continue on a gesture, or
      // finish synchronously when exporting. Idle work never repaints.
      function advance() {
        if(sample.full) return true;
        sample.job??=generate(resolution);
        const result=sample.job.next();
        if(!result.done) return false;
        sample.full=result.value;
        sample.job=null;
        return true;
      }
      if(!detail) ahead(()=>{
        const end=performance.now()+4;
        do { if(advance()) return false; } while(performance.now()<end);
        return true;
      });
      else if(defer && invalidate) defer(()=>{
        if(!advance()) return false;
        invalidate();
        return true;
      });
      else sample.full=finish(sample.job ?? generate(resolution));
    }
    if(detail && sample.full) {
      sample.job=null;
      return sample.full(size);
    }
    return sample.image(size);
  }
  function halo(g,x,y,r,color) {
    const fade=g.createRadialGradient(x,y,0,x,y,r);
    fade.addColorStop(0,color+'c0');fade.addColorStop(.33,color+'43');fade.addColorStop(1,color+'00');
    g.fillStyle=fade;g.fillRect(x-r,y-r,r*2,r*2);
  }
  return (g,v,dpr)=>{
    // Once Earth fits in its small preview, drop the full-size maps
    // even on a direct jump to a different part of the Solar System.
    if(2.16*worlds.earth.r*dpr/v.pixel<430) planet.release();
    if(v.site.ring) return saturnRings.closeup(g,v,dpr);
    const {width:w,height:h}=g.canvas,step=v.pixel/dpr;
    const p={x:(v.min.x+v.max.x)/2,y:(v.min.y+v.max.y)/2};
    g.save();g.resetTransform();
    g.fillStyle='#040a15';g.fillRect(0,0,w,h);
    const span=v.site.span ?? Math.min(w,h)*step;
    const stars=Math.min(1800,w*h/(760*dpr*dpr));
    g.globalAlpha=1-refinement(span,16*lightYear,160*lightYear);
    for(let i=0;g.globalAlpha && i<stars;i++) {
      const t=terrain.hash(i,80);
      g.fillStyle=['#a3baca72','#c3dbfc59','#d7dde539','#f8e6c94a'][i%4];
      const r=dpr*(.58+(i%17===0?.85:.38));
      g.fillRect(w*(t&65535)/65536,h*(t>>>16)/65536,r,r);
    }
    g.globalAlpha=1;
    if(span>28*astronomicalUnit) distant(g,v,dpr,step,span);
    if(span>=cosmos.start) {g.restore();return;}
    const planetary=1-refinement(span,78*astronomicalUnit,cosmos.start);
    // Draw the same orbits during a pan, with the smaller orbits
    // emerging as the distance between them becomes legible.
    g.lineWidth=dpr;
    for(const b of solarBodies) {
      if(!b.host || b===worlds.moon) continue;
      const r=b.orbit/step;
      if(r<4*dpr || r>5e4*dpr) continue;
      const sx=(b.host.x-v.min.x)/step,sy=(b.host.y-v.min.y)/step;
      if(Math.abs(Math.hypot(sx-w/2,sy-h/2)-r)>Math.hypot(w,h)/2) continue;
      g.globalAlpha=planetary*refinement(r/dpr,4,22)*(1-refinement(r/dpr,1300,50000));
      g.strokeStyle='#88afd473';
      g.beginPath();g.arc(sx,sy,r,0,Math.PI*2);g.stroke();
    }
    g.globalAlpha=1;
    for(const b of solarBodies) {
      const cx=(b.x-v.min.x)/step,cy=(b.y-v.min.y)/step,r=b.r/step;
      const reach=Math.max(16*dpr,r*(b===worlds.saturn?2.36:b===worlds.sun?3:1.08));
      if(cx+reach<0 || cy+reach<0 || cx-reach>w || cy-reach>h) continue;
      const marker=bodyMarker(b,v.pixel),visibility=bodyVisibility(b,v.pixel);
      if(!visibility) continue;
      if(b===worlds.sun) {
        g.globalAlpha=planetary;
        halo(g,cx,cy,Math.max(33*dpr,r*2.7),b.color);
      }
      if(marker) {
        g.globalAlpha=marker*visibility*planetary;
        const size=dpr*(b===worlds.sun?5:3.1);
        halo(g,cx,cy,size*3.7,b.color);
        g.fillStyle=b.color;g.beginPath();g.arc(cx,cy,size,0,Math.PI*2);g.fill();
        g.strokeStyle=b.color+'88';g.lineWidth=.8*dpr;
        g.beginPath();g.arc(cx,cy,size+3*dpr,0,Math.PI*2);g.stroke();
        g.globalAlpha=1;
      }
      if(marker===1) continue;
      g.globalAlpha=1-marker;
      const saturn=b===worlds.saturn;
      if(r<1e6 && cx+r*1.08>0 && cy+r*1.08>0 && cx-r*1.08<w && cy-r*1.08<h) {
        const a=b===worlds.earth?r*1.08:r;
        const source=b===worlds.earth?disc(v.site.facing,2*a)(2*a):texture(b,2*a,v.defer,v.ahead);
        g.drawImage(source,cx-a,cy-a,2*a,2*a);
        interiors.draw(g,b,v.site.span,cx,cy,r);
      }
      if(saturn) saturnRings.draw(g,p,step,v.pixel);
      g.globalAlpha=1;
    }
    g.restore();
  };
}
