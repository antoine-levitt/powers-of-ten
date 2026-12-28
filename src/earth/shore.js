// Local metres around one fixed point on the Namib coast. A positive
// depth means horizontally seaward, not water depth. All bands vanish
// at y=0, so the origin stays on the contact at every magnification.
function sandyShore(site,relative,detail) {
  const {clip,ease,noise,fraction,scene}=terrain;
  const local=p=>relative(p,site);
  const sand=sandSea(site.focus,p=>p,detail);
  const raster=terrain.raster();
  // Each bend has a radius and amplitude in metres. Only evaluate the
  // curve once per scan line. The beach continues beneath the thin wash.
  const coast=y=>.35*y+115*Math.sin(y/730)-15*Math.sin(y/95)+1.4*Math.sin(y/8);
  const swash=y=>.37*Math.sin(y/1.76)-.094*Math.sin(y/.41)
    +.028*Math.sin(y/.063)+.007*Math.sin(y/.012)-.0018*Math.sin(y/.0037)
    +.00024*Math.sin(y/.00053)-.000036*Math.sin(y/.000077);
  // A film reaches farther into a gap than across the middle of a
  // grain. The distance to the nearest seed has slope at most one, so
  // a coefficient below one gives exactly one crossing on each row.
  const centre=sand.grain(0,0,{}).r;
  const {pitch}=sand;
  const crossing={};
  function pastSurf(x,y,base) {
    if(Math.abs(x-base)>pitch) return x>base;
    return x-base>=.84*pitch*(sand.grain(x,y,crossing).r-centre);
  }
  function edge(y) {
    if(!y) return 0;
    const base=coast(y)+swash(y);
    let a=base-pitch,b=base+pitch;
    for(let i=0;i<34;i++) {
      const m=(a+b)*.5;
      if(pastSurf(m,y,base)) b=m;
      else a=m;
    }
    return (a+b)*.5;
  }
  // A second, closed body of water. Its centre and half-width depend
  // on y. The same ellipse equation gives both banks and a smooth damp
  // margin around the two ends of the pool.
  function basin(y) {
    if(Math.abs(y)>7) return;
    const x=8.5+.39*y+.38*Math.sin(1.63*y)+.076*Math.sin(6*y)+.022*Math.sin(18*y);
    const r=1.86+.25*Math.sin(2.4*y)+.11*Math.sin(4.2*y)+.04*Math.sin(13*y)
      +.018*Math.sin(25*y)+.006*Math.sin(93*y)+.00003*Math.sin(9100*y);
    const q=1-(y/3.6)**2,half=r*Math.sqrt(Math.max(0,q));
    return {x,r,q,left:x-half,right:x+half};
  }
  const depth=(b,x)=>b ? .5*b.r*(b.q-((x-b.x)/b.r)**2) : -Infinity;
  const poolBanks=y=>Math.abs(y)<3.6 ? basin(y) : null;
  const bands=[y=>({left:-Infinity,right:edge(y)}),poolBanks];
  function onLand(x,y) {
    return pastSurf(x,y,coast(y)+swash(y)) && depth(basin(y),x)<=0;
  }
  function profile(y) {
    const base=coast(y),line=edge(y);
    const spacing=9+1.6*Math.sin(y/17)+.29*Math.sin(y/4);
    const crest=base-3+.34*Math.sin(y/1.8)+.11*Math.sin(y/.53);
    return {line,crest,spacing};
  }
  // A crest with index n lies this many spacings offshore. The gaps
  // grow with distance from the beach. Invert once to shade and pick.
  const offshore=n=>n*(.89+.11*n);
  const phase=s=>s<=0 ? s/.89 : 2*s/(.89+Math.sqrt(.89*.89+.44*s));
  function waves(p) {
    const {spacing,crest}=profile(p.y);
    const d=crest-p.x;
    if(d<0) return;
    const n=Math.floor(phase(d/spacing));
    const start=d-offshore(n+1)*spacing,end=d-offshore(n)*spacing;
    return {axis:{x:1,y:0},start,end,value:end-start};
  }
  const beach=scene('shore','Sandy shore','Earth');
  const pool=scene('pool','Tide pool','Earth','Sandy shore');
  const line=scene('waterline','Waterline','Earth','Sandy shore');
  const contact=scene('contact','Water and quartz','Sandy shore','Waterline');
  const sea=scene('sea','Seawater','Earth','Sandy shore');
  const beachSand=scene('duneGrain','Beach sand','Earth','Sandy shore');
  const wet=scene('waterline','Wet sand','Earth','Sandy shore');
  wet.article={
    short:'Wet sand usually looks darker than dry sand. Water between the grains changes how much light escapes.',
    more:'Some of the light scattered by the grains reaches the surface of the water at a shallow angle. It can reflect back into the sand, giving the grains another chance to absorb it.',
    model:'The dark strip marks sand wetted by earlier waves. Its width and colour are invented. The drawing omits reflections of the sky on the surface.',
    sources:[['Why some things are darker when wet · Applied Optics','https://pubmed.ncbi.nlm.nih.gov/20531554/']]
  };
  // Less wash around the sheltered pool than on the open beach.
  const moisture=(sea,pool,stripes)=>1-ease(clip((-Math.max(sea,5*pool)-.7-.65*stripes)/2.3));
  const liquid=scene('water','Water · H₂O','Sandy shore','Seawater');
  const solid=scene('quartz','Quartz','Sandy shore','Beach sand');
  function context(px,point,span) {
    const p=local(point),b=basin(p.y),inside=depth(b,p.x);
    const d=Math.max(edge(p.y)-p.x,inside);
    if(px>.00035) return inside>0 && px<.036 ? pool : beach;
    if(Math.abs(d)<.48*span) return px>1.3e-6 ? line : contact;
    if(d>0) return px>.2e-9 ? sea : liquid;
    return px>1.3e-6 ? beachSand : solid;
  }
  // Leave room for both hydrogens when the molecules are individually
  // resolved. This is a drawing convention, not a hydration model.
  function fits(x,y) {
    for(const t of [y,y+.14e-9,y-.14e-9]) {
      if(onLand(x+.14e-9,t) || onLand(x-.14e-9,t)) return false;
    }
    return true;
  }
  function inspect(point,px,level) {
    const p=local(point),b=basin(p.y),inside=depth(b,p.x);
    const surf=edge(p.y)-p.x,d=Math.max(surf,inside);
    if(px>.9) return d>0 ? sea : beachSand;
    if(px>1.3e-6 && Math.abs(d)<px*1.6) return line;
    if(d>0) {
      if(px<.2e-9) {
        const hit=water.inspect(p,px<water.pickPixel ? 5 : 4,sea,px<=water.edgePixel ? fits : null);
        const title=hit.topic==='waterO' ? 'Oxygen in water' : hit.title;
        return {...hit,title,illustration:true};
      }
      if(px<.00035 || d>55) return sea;
      if(inside>0) return {...pool,
        measure:{axis:{x:1,y:0},start:b.left-p.x,end:b.right-p.x},
        observation:'Pool width · '+(b.right-b.left).toFixed(2)+' m'};

      const measure=waves(p);
      if(!measure) return {...line,title:'Swash',article:{...fieldGuide.get('waterline'),
        short:'After a wave breaks, a shallow sheet of water runs up the beach. Some drains back down the slope and some soaks into the sand.'}};
      const crest=Math.min(-measure.start,measure.end)<.075*measure.value;
      const article=crest ? undefined : {...fieldGuide.get('shore'),
        short:'The surf is the strip of water where waves break. As waves slow down on the approach to a beach, successive crests get closer together.'};
      return {...beach,title:crest?'Breaking wave':'Surf',measure,article,
        observation:'Crest spacing · '+measure.value.toFixed(1)+' m'};
    }
    if(px>.000045) {
      const stripes=noise(p.x*.65-p.y*.22,p.y*.07);
      return moisture(surf,inside,stripes)>.5 ? wet : beachSand;
    }
    const hit=sand.inspect(p,px,level,onLand);
    if(hit.topic==='atomO') return {...hit,title:'Oxygen in quartz'};
    if(hit.topic==='duneGrain' && hit.measure) {
      // Do not attribute a full width to a partly submerged grain.
      const {start,end,offset}=hit.measure;
      if(!onLand(p.x+start,p.y+offset) || !onLand(p.x+end,p.y+offset))
        return {...beachSand,title:'Sand grain'};
    }
    return hit;
  }
  function* labels(c) {
    if(c.pixel>.9 || c.pixel<=1.3e-6) return;
    const p=local(c.centre);
    if(c.pixel>.00035) yield {x:c.centre.x+(8.5-p.x),y:c.centre.y-p.y,site:c.centre.site};
    for(const delta of [-.22,.19,-.35,.32]) {
      const y=p.y+delta*c.h*c.pixel,{line,crest,spacing}=profile(y);
      const point=x=>({x:c.centre.x+(x-p.x),y:c.centre.y+(y-p.y),site:c.centre.site});
      yield point(line);
      const b=poolBanks(y);
      if(b) {yield point(b.left);yield point(b.right);}
      if(c.pixel>.003) {
        const n=Math.max(0,Math.round(phase((crest-p.x)/spacing)));
        yield point(crest-offshore(n+.015)*spacing);
      }
    }
  }

  function surface(bounds) {
    const {w,x0,dx,pixel}=bounds;
    const ground=sand.surface(bounds,true);
    const breakers=refinement(9/pixel,5,24);
    const froth=refinement(1/pixel,4,36);
    const close=refinement(1/pixel,420,13000);
    const clear=refinement(1/pixel,75000,900000);
    const cell={},fine=refinement(1/pixel,200,2700);
    const scale=2**Math.ceil(Math.log2(dx)),mix=scale/dx-1;
    return (out,j,y)=>{
      const {line,crest,spacing}=profile(y),bowl=basin(y);
      for(let i=0,k=4*j*w;i<w;i++,k+=4) {
        const x=x0+(i+.5)*dx,inside=depth(bowl,x),d=Math.max(line-x,inside);
        // The last thin film lets the grain pattern show through.
        // Reduce the tinted strip as the film itself resolves.
        const width=Math.min(.09,.000145+dx*2);
        if(d<=0 || (d<width && close && clear<1)) {
          ground(out,k,i,j,x,y);
          const stripes=noise(x*.65-y*.22,y*.07);
          const damp=moisture(line-x,inside,stripes);
          const tide=noise(x*3-y,.73*y)+.72*noise(x*32-y*10,y*12);
          const l=15*stripes-42*damp+19*noise(x*.037,y*.01)+tide*11;
          out[k]+=18+l;out[k+1]+=53+l;out[k+2]+=62+l;
          if(d<=0) continue;
        }
        // Wind streaks and a long swell. Blend detail out before its
        // physical wavelength falls below the sampling interval.
        const rough=noise(x/scale,y/scale)*(1-mix)+noise(x*2/scale,y*2/scale)*mix;
        const shallow=1/(1+d/18);
        let light=rough*12+16*noise(x*.04,y*.026)+12*noise(x*.17-y*.06,y*.085);
        let white=0;
        if(inside>0 && close<1) {
          const ripple=noise(x*6+y*3,y*19)+.45*noise(x*32+y*7,y*56);
          light+=(1-close)*(22*ripple+11*noise(x*2,y*2.7));
        } else if(breakers && close<1) {
          const u=phase((crest-x)/spacing);
          const warp=noise(x*1.9,y*1.8);
          const t=fraction(u+.5)-.5;
          const swell=Math.cos(6.283*t);
          const chop=noise(1.43*x-.47*y,.55*y)+.51*noise(4*x-1.3*y,1.3*y);
          light+=breakers*(15*swell+chop*35+27*clip(3*chop-.66));
          const reach=clip(1.27-d/57+warp*.18);
          const front=t<0 ? 1+t*19 : 1-t*3.4;
          const wash=clip(1-d/1.82+warp*.55);
          const foam=Math.max(.94*wash,clip(front)*reach);
          const lace=noise(4*x,4*y)+.65*noise(9*x,9*y);
          const strength=foam+.36*warp+.24*froth*lace+.18*rough;
          const ridge=clip(1-Math.abs(t+.046)*26);
          light-=ridge*reach*27*breakers;
          white=breakers*(.34*foam+.65*ease(clip((strength-.38)*2.1)));
          white=Math.max(white,breakers*clip(1-d/.13)*.9);
          white*=1-close;
        }
        const wash=shallow*(1-close);
        const pearl=clip(1-d/.65)*(1-close);
        light*=1-.76*close;
        const tint=(1-clear)*close*clip(1-d/width)**2;
        const r=out[k],g=out[k+1],b=out[k+2];
        out[k]=13+40*wash+78*pearl+light+white*(218-41*wash-72*pearl);
        out[k+1]=68+94*wash+17*pearl+light+white*(181-94*wash-16*pearl)+44*close;
        out[k+2]=92+61*wash+5*pearl+light+white*(158-60*wash-5*pearl)+40*close;
        out[k+3]=255;
        if(inside>0 && close<1) {
          const rim=clip(1-d/.45),glint=clip(1-Math.abs(d-.038)*42);
          const glow=light+glint*37;
          out[k]=out[k]*close+(1-close)*(38+137*rim+glow);
          out[k+1]=out[k+1]*close+(1-close)*(123+30*rim+glow);
          out[k+2]=out[k+2]*close+(1-close)*(122-17*rim+glow);
        }
        if(tint) {
          const sheen=clip(1-Math.abs(d/width-.18)*12);
          const a=tint*.62;
          out[k]=out[k]*(1-a)+a*r+47*sheen*tint;
          out[k+1]=out[k+1]*(1-a)+a*g+73*sheen*tint;
          out[k+2]=out[k+2]*(1-a)+a*b+81*sheen*tint;
        }
        if(fine && clear<1) {
          // A few air bubbles as scale cues, fading into the water film.
          sand.grain(x*.36,y*.36,cell);
          const radius=.035+.285*((cell.id>>>18)/16384)**3;
          const b=cell.r/radius;
          if(b<1.12) {
            const rim=clip(1-Math.abs(b-.89)*5);
            const glint=clip(1-13*((cell.x/radius+.42)**2+(cell.y/radius+.51)**2));
            const shade=fine*(1-clear)*(rim*65+glint*116-clip(1-Math.abs(b-1)*9)*45+clip(1-b)*20);
            out[k]+=shade;out[k+1]+=shade;out[k+2]+=shade;
          }
        }
      }
    };
  }
  // The microscopic layers use an exact clip. Draw only the materials
  // intersecting this viewport, even if the zoom centre is on the other side.
  function paint(c,view,dpr,point,alpha,moving) {
    const p=local(point),px=view.pixel;
    if(px>=terrain.grainPixel) raster(c,view,dpr,p,alpha,moving,surface);
    if(px>=.13e-6) return;
    const {width:w,height:h}=c.canvas,step=px/dpr;
    const min={x:p.x-step*w/2,y:p.y-step*h/2};
    const v={...view,min,site,max:{x:min.x+w*step,y:min.y+h*step}};
    const mask=terrain.mask(bands,min,step,w,h);
    if(mask!==true) sand.paintQuartz(c,v,dpr,p);
    if(!mask) return;
    c.save();
    if(mask!==true) c.clip(mask);
    if(mask!==true && px<=water.edgePixel) v.acceptWater=fits;
    c.fillStyle='#146f83';c.fillRect(0,0,w,h);
    drawWater(c,v,dpr);
    c.restore();
  }
  return {context,inspect,labels,paint,edge,waves,basin,closePixel:5,maxLabelPixel:14,localLabels:true,raster:px=>px>=terrain.grainPixel};
}

// A small patch of foam. Place one edge just outside the reference
// water molecule. Coordinates remain in the local sample down to atoms.
function openWater(detail,stage) {
  const {scene}=terrain;
  const open=scene('sea','Open sea','Earth');
  const maxLabelPixel=.000045,opaquePixel=1/24000;
  const sea=scene('sea','Seawater','Earth','Open sea');
  const bubble=scene('bubble','Air bubble','Earth','Open sea');
  const edge=scene('airWater','Air–water interface','Open sea','Air bubble');
  const liquid=scene('water','Water · H₂O','Earth','Open sea');
  const ox=water.molecules[0].x*1e-9,oy=water.molecules[0].y*1e-9;
  const circles=[
    [-.8,-.6,1],[.98,-1.2,.37],[-.38,1.04,.47],[.67,.61,.143],
    [.54,.93,.068],[.61,-.58,.082],[.35,-.65,.043],[.23,-.074,.042],
    [-.09,.24,.051],[.065,.097,.012],[.057,-.004,.008],[-.008,.03,.004],
    [2.4,1.8,.89],[.72,2.4,.51],[-2.63,1.3,.57],[2.5,-2.9,1.07],
    [-2.4,-3.9,1.58],[1.21,-.19,.28],[-3.4,.1,.48],[-2.6,-1.32,.36]
  ].map(([x,y,r])=>({x:ox+x*.001-.8*.17e-9,y:oy+y*.001-.6*.17e-9,r:r*.001}));
  function closest(p) {
    let circle,d=Infinity;
    for(const a of circles) {
      const t=Math.hypot(p.x-a.x,p.y-a.y)-a.r;
      if(t<d) {d=t;circle=a;}
    }
    return {circle,d};
  }
  // A sparse sample of suspended mineral dust. Store each outline in
  // metres so the drawing, hit test and transition to quartz agree.
  const dust=scene('quartz','Suspended quartz','Open sea','Seawater');
  const grains=[
    [160,110,24],[72,-34,11],[16,18,4.7],[-13,39,4],[33,7,3.8],
    [5.3,-1.7,.88],[-1.4,6,.64],[1.35,1.05,.42],[.34,-.16,.093],
    [-.045,.24,.046],[.062,.035,.012]
  ].map(([u,v,r],i)=>{
    const x=ox+u*1e-6,y=oy+v*1e-6;
    const points=Array.from({length:7},(_,j)=>{
      const phi=i*2.7+j*Math.PI*2/7,d=r*1e-6*(.88+.12*Math.sin(i+j*4));
      return [x+d*Math.cos(phi),y+.79*d*Math.sin(phi)];
    });
    return {x,y,r:r*1e-6,points};
  }).filter(a=>closest(a).d>a.r);
  function grainAt(p,px) {
    return grains.find(({x,y,r,points})=>r>px && Math.abs(p.x-x)<r && Math.abs(p.y-y)<r &&
      points.every(([u,v],i)=>{
        const [a,b]=points[(i+1)%points.length];
        return (a-u)*(p.y-v)>=(b-v)*(p.x-u);
      }));
  }
  function context(px,p,span) {
    if(!p.site || px>=maxLabelPixel) return open;
    const grain=grainAt(p,px);
    if(grain && grain.r>span*.45) return dust;
    const {d}=closest(p);
    if(Math.abs(d)<.48*span) return px>1.1e-6?bubble:edge;
    if(d<0) return bubble;
    return px<.2e-9?liquid:sea;
  }
  const fits=(x,y)=>closest({x,y}).d>.14e-9;
  function inspect(p,px) {
    if(!p.site || px>=maxLabelPixel) return open;
    const grain=grainAt(p,px);
    if(grain) return px<1e-7 && grain.r>15*px && detail
      ? detail.inspect('silicaSteps',p,stage(px),dust) : dust;
    const {circle:a,d}=closest(p);
    if(d<=0 && px<air.pickPixel)
      return {...air.inspect(p,4,'Air bubble','bubble'),illustration:true};
    if(d>0 && px<.2e-9)
      return {...water.inspect(p,px<water.pickPixel?5:4,sea,px<=water.edgePixel?fits:null),illustration:true};
    if(px<1.1e-6 && Math.abs(d)<1.5*px) return edge;
    if(d>1.5*px) return sea;
    return {...bubble,measure:{axis:{x:1,y:0},start:a.x-p.x-a.r,end:a.x-p.x+a.r,offset:a.y-p.y},
      observation:'Diameter · '+(a.r>=.0005?(2000*a.r).toFixed(1)+' mm':Math.round(2e6*a.r)+' µm')};
  }
  function* labels(c) {
    if(c.pixel>=maxLabelPixel) return;
    // A view centred on the water can contain gas as well. Sample
    // molecule positions on the gas side instead of relying on a grid.
    for(const p of air.labelPoints(c,q=>closest(q).d<0)) yield {...p,site:c.centre.site};
    for(const a of grains) if(a.r>4*c.pixel) yield {x:a.x,y:a.y,site:c.centre.site};
    for(const a of circles) if(a.r>6*c.pixel) yield {x:a.x,y:a.y,site:c.centre.site};
  }
  function paint(c,v,dpr) {
    const {width:w,height:h}=c.canvas,px=v.pixel,step=px/dpr;
    const alpha=1;
    c.save();c.resetTransform();c.globalAlpha=alpha;
    const wash=c.createLinearGradient(0,0,w,h);
    wash.addColorStop(0,'#30889b');wash.addColorStop(1,'#0e526c');
    c.fillStyle=wash;c.fillRect(0,0,w,h);
    if(px<3e-9) {
      // Only circles that can reach the viewport need a per-molecule
      // clearance test. Most deep views are entirely in one phase.
      const centre={x:v.min.x+w*step/2,y:v.min.y+h*step/2};
      const reach=Math.hypot(w,h)*step/2+.28e-9;
      const d=closest(centre).d;
      if(d> -reach) drawWater(c,px<=water.edgePixel && d<reach ? {...v,acceptWater:fits} : v,dpr);
    }
    for(const a of circles) {
      const x=(a.x-v.min.x)/step,y=(a.y-v.min.y)/step,r=a.r/step;
      if(r<.6 || x+r<0 || y+r<0 || x-r>w || y-r>h) continue;
      c.save();
      const depth=Math.hypot(x-w/2,y-h/2)-r,half=Math.hypot(w,h)/2;
      if(depth>half) {c.restore();continue;}
      // Use scanline intersections for the highly magnified arc. A
      // canvas circle millions of pixels wide loses subpixel precision.
      if(r>4*half) {
        const path=terrain.mask([row=>{
          const d=row-a.y;
          if(Math.abs(d)>a.r) return null;
          const dx=Math.sqrt((a.r-d)*(a.r+d));
          return {left:a.x-dx,right:a.x+dx};
        }],v.min,step,w,h);
        if(!path) {c.restore();continue;}
        if(path!==true) c.clip(path);
        c.fillStyle='#15394b';c.fillRect(0,0,w,h);
        drawAir(c,v,dpr);
      } else {
        const near=refinement(r/half,.55,3.8);
        const radial=c.createRadialGradient(x,y,0,x,y,r);
        radial.addColorStop(0,'#245971');radial.addColorStop(.69,'#133b53');
        radial.addColorStop(.89,'#5995a6');radial.addColorStop(.97,'#c7ffff');
        radial.addColorStop(1,'#103b54');
        c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();
        c.fillStyle=radial;c.fillRect(0,0,w,h);
        c.globalAlpha=alpha*(1-near);
        c.fillStyle='#e2ffff';c.beginPath();c.ellipse(x-.47*r,y-.58*r,.27*r,.072*r,-.72,0,Math.PI*2);c.fill();
        c.fillStyle='#8fe2ed';c.beginPath();c.arc(x+.43*r,y+.57*r,.074*r,0,Math.PI*2);c.fill();
        c.globalAlpha=alpha*near;c.fillStyle='#15394b';c.fillRect(0,0,w,h);
        if(px<.5e-6) drawAir(c,v,dpr);
      }
      c.restore();
    }
    for(const a of grains) {
      const x=(a.x-v.min.x)/step,y=(a.y-v.min.y)/step,r=a.r/step;
      if(r<.7 || x+r<0 || y+r<0 || x-r>w || y-r>h) continue;
      c.save();c.beginPath();
      for(const [u,t] of a.points) c.lineTo((u-v.min.x)/step,(t-v.min.y)/step);
      c.closePath();c.clip();
      const shade=c.createLinearGradient(x-r,y-r,x+r,y+r);
      shade.addColorStop(0,'#fff9ce');shade.addColorStop(.55,'#c2af7e');shade.addColorStop(1,'#563c3d');
      const amount=detail && px<1.2e-7 ? refinement(r/dpr,9,25) : 0;
      c.fillStyle=shade;c.fillRect(0,0,w,h);
      if(amount) {
        detail.paint('silicaSteps',c,v,dpr);
        c.globalAlpha=1-amount;
        c.fillStyle=shade;c.fillRect(0,0,w,h);
      }
      c.strokeStyle='#fff7bd';c.lineWidth=r*.09;c.stroke();
      c.restore();
    }
    c.restore();
  }
  function hideLabel(hit,px) {
    return hit.topic==='betweenGas' || (hit.topic==='water' && px<.012e-9);
  }
  return {context,inspect,labels,paint,hideLabel,closePixel:opaquePixel,maxLabelPixel};
}
