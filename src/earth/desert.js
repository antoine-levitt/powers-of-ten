// A dry sand sea. Coordinates are metres on the atlas's local plane.
// The large ridges, wind ripples and grains are sampled at the same
// position even when the camera changes its numerical origin.
// The map worker and the ground view share one relief model. At
// ground level we interpolate phase on a mesh before shading the crest.
const duneField=(()=>{
  const {noise,ease,clip,fraction,hash}=terrain;
  const pitch=.000225; // One seed per square, equivalent circle about 254 µm.
  const wind={x:.8,y:.6};
  const ridge=2350,dune=100,ripple=.10;
  // The integer contours of phase are crests. Distort across the wind
  // more than along it, so the slopes vary without reversing direction.
  function phase(u,v,spacing) {
    const x=u/spacing,y=v/spacing;
    if(spacing===ripple) return x+.05+.72*noise(x*.22-7,y*.23+8)
      +.22*noise(x*.48+81,y*.86)+.05*noise(x*.94,y*2.7)+.018*noise(x*2,y*6+5);
    return x-.33+1.46*noise(x*.18+12,y*.45-2)+.37*noise(x*.4-21,y*1.25+72)
      +.062*noise(x*.75,y*3.7)+.013*noise(x*2+9,y*9-5);
  }
  function amplitude(u,v,spacing) {
    const x=u/spacing,y=v/spacing;
    const strength=.8+.79*noise(x*.26+3,y*.39-11)+.36*noise(x*.64,y*1.1);
    // Let individual ridges peter out while preserving the crest positions.
    return spacing===dune ? strength*(.2+.8*ease(clip(.69+1.75*noise(x*.56-9,y*.25+32)))) : strength;
  }
  function profile(t,amp,sharp) {
    const shade=t<.18 ? -.59-.53*t :
      t<.34 ? -.685+.675*ease((t-.18)/.16) :
      -.01+.54*ease((t-.34)/.66);
    const lip=clip((t-.94)/.06);
    const brink=clip(.5-(t>.5?t-1:t)*sharp);
    const filtered=Math.abs(t-.5)>.5-.5/sharp ? -.59+1.29*brink : shade+lip*.16;
    return filtered*amp+.27*(amp-.78);
  }
  function map(globe,pixel,dx) {
    const origin=reference(globe),hills=refinement(dune/pixel,4,14);
    const broad=refinement(ridge/pixel,2,9)*(1-hills*.75);
    function band(u,v,s) {
      return profile(fraction(phase(u,v,s)),amplitude(u,v,s),s/(dx*1.2));
    }
    return (x,y)=>{
      x-=origin.x;y-=origin.y;
      const u=x*wind.x+y*wind.y,v=y*wind.x-x*wind.y;
      return broad*band(u,v,ridge)+(hills ? hills*band(u,v,dune) : 0);
    };
  }
  // Jittered Voronoi cells. The renderer reuses a single output object.
  function grain(x,y,out) {
    const u=x/pitch,v=y/pitch,i=Math.floor(u),j=Math.floor(v);
    let first=4,second=4,id=0,gx=0,gy=0;
    for(let b=j-1;b<=j+1;b++) for(let a=i-1;a<=i+1;a++) {
      const bits=hash(a,b);
      const dx=(u-a)-.18-(bits&1023)*(.64/1024);
      const dy=(v-b)-.18-((bits>>>10)&1023)*(.64/1024);
      const d=dx*dx+dy*dy;
      if(d<first) {
        second=first;first=d;id=bits;gx=dx;gy=dy;
      } else if(d<second) second=d;
    }
    out.id=id;out.x=gx;out.y=gy;out.r=Math.sqrt(first);
    out.edge=Math.sqrt(second)-out.r;
    return out;
  }

  // Evaluate slowly varying relief on a coarser mesh. The fine samples
  // inherit the illumination of the enclosing dune and ripple.
  function relief(x0,y0,dx,dy,w,h,spacing,amount) {
    if(!amount) return null;
    const small=spacing===ripple;
    const nx=Math.min(w,Math.ceil(w*dx*48/spacing)),ny=Math.min(h,Math.ceil(h*dy*48/spacing));
    const stride=nx+1;
    // Interpolate phase before shading so a crest remains sharp at any
    // magnification. Subtract the integer part before storing floats.
    const base=Math.floor((x0*wind.x+y0*wind.y)/spacing);
    // Rows are sampled in order. Interpolation only needs the rows on
    // either side of the current pixel, even for a screen-filling band.
    const phases=new Float32Array(stride*2),strength=new Float32Array(phases.length);
    let last=-2;
    function fill(j,k) {
      const y=y0+j*dy*h/ny;
      for(let i=0;i<=nx;i++,k++) {
        const x=x0+i*dx*w/nx;
        const u=x*wind.x+y*wind.y,v=y*wind.x-x*wind.y;
        phases[k]=phase(u,v,spacing)-base;
        strength[k]=amplitude(u,v,spacing);
      }
    }
    const sx=nx/w,sy=ny/h;
    function sample(data,k,f,g) {
      return (data[k]*(1-f)+data[k+1]*f)*(1-g)+(data[k+stride]*(1-f)+data[k+stride+1]*f)*g;
    }
    const sharp=Math.min(25000,spacing/(dx*1.2));
    return (i,j)=>{
      const x=i*sx,y=j*sy,a=Math.floor(x),b=Math.floor(y),k=a;
      if(last!==b) {
        if(last===b-1) {
          phases.copyWithin(0,stride);strength.copyWithin(0,stride);
        } else fill(b,0);
        fill(b+1,stride);
        last=b;
      }
      const t=fraction(sample(phases,k,x-a,y-b)),amp=sample(strength,k,x-a,y-b);
      if(small) {
        const rise=t<.35?1-t/.35:(t-.35)/.65;
        return (.63*ease(rise)-.315+.12*clip((rise-.86)/.14))*amp*amount;
      }
      return amount*profile(t,amp,sharp);
    };
  }
  // A beach can use these grains without also inheriting wind ripples.
  function surface({pixel,w,h,x0,y0,dx,dy},beach=false) {
    const hills=refinement(dune/pixel,4,14);
    const waves=refinement(ripple/pixel,3,11);
    const stones=refinement(pitch/pixel,.7,4);
    const quartz=refinement(1/pixel,3e5,14e6);
    const bands=beach ? [] : [
      [ridge,1-hills*.75],[dune,hills*(1-waves*.72)],[ripple,waves*(1-stones*.5)]
    ].map(([s,a])=>relief(x0,y0,dx,dy,w,h,s,a)).filter(Boolean);
    const cell={};
    const step=2**Math.ceil(Math.log2(dx));
    const f=step/dx-1;
    const streaks=beach ? 0 : refinement(1/pixel,1.2,12)*(1-refinement(1/pixel,200,1200));
    return (data,k,i,j,x,y)=>{
      let l=0;
      for(let n=0;n<bands.length;n++) l+=bands[n](i+.5,j+.5);
      const grit=noise(x/step,y/step)*(1-f)+noise(x*2/step,y*2/step)*f;
      l+=grit*(.18*(1-.84*stones)+(beach ? 0 : .16*waves*(1-stones)));
      if(streaks) {
        const u=x*wind.x+y*wind.y,v=y*wind.x-x*wind.y;
        l+=streaks*(noise(u*.17,v*1.5)*.11+noise(u*.4,v*5)*.062);
      }
      let pale=0;
      if(stones) {
        const a=grain(x,y,cell);
        const t=(a.id>>>20)/4096;
        const light=-(a.x*.46+a.y*.72);
        // Keep the grain boundary fixed. Recess the corners and
        // taper the rim where wear has rounded a projecting tip.
        const wear=clip((a.r-.31-.08*t)*4.1);
        const bevel=clip(a.edge*5.4+.12-.48*a.r-wear*wear*.95);
        const rim=clip(1-Math.abs(a.edge-.12-.14*wear)*10);
        const glint=clip(1-33*((a.x+.16)**2+(a.y+.24)**2));
        const reflection=clip(.52+light+.42*noise(x/pitch*7,y/pitch*7));
        const facets=noise(x/pitch*9,y/pitch*9)+.46*noise(x/pitch*32,y/pitch*32);
        l+=stones*(.75*t-.19+.78*light-.38*a.r-.78*(1-bevel)
          +rim*(.17+light*.66)+glint*.42+facets*(.12+reflection*.32));
        if(pixel<4e-6) {
          const u=(x+.42*y)*1e6,v=(y-.42*x)*1e6;
          const relief=noise(u/18,v/7)+.54*noise(u/3,v/2);
          const groove=clip(1-10*Math.abs(noise(u/48,v/12)+.09*relief));
          const fine=pixel<.55e-6 ? noise(u/.82,v/.58)*refinement(.55e-6/pixel,1,4) : 0;
          l+=refinement(4e-6/pixel,1,4)*(.28*relief-.22*groove+.17*fine);
        }
        pale=stones*(.62*t*t+.48*reflection*reflection);
      }
      const cool=quartz*.8,shine=Math.max(0,l-.09);
      data[k++]=210+108*l-50*cool+10*pale;
      data[k++]=135+103*l+15*shine+57*pale+20*cool;
      data[k++]=72+60*l+45*shine+105*pale+77*cool;
      data[k++]=255;
    };
  }
  // At close range use exactly the same relief as the grain view,
  // but write only pixels classified as sand by the terrain sampler.
  function local(globe,bounds) {
    const origin=reference(globe);
    const sample=surface({...bounds,x0:bounds.x0-origin.x,y0:bounds.y0-origin.y});
    return (data,k,i,j,x,y)=>sample(data,k,i,j,x-origin.x,y-origin.y);
  }
  const reference=globe=>globe.position(4,24);
  return {reference,map,local,wind,dune,ripple,phase,surface,grain,pitch};
})();

function sandSea(reference,absolute,detail) {
  const {wind,dune,ripple,phase,surface,grain,pitch}=duneField;
  const {fraction,scene,hash}=terrain;
  function location(p) {
    const q=absolute(p);
    return {x:q.x-reference.x,y:q.y-reference.y};
  }
  function coords(p,spacing) {
    const {x,y}=location(p);
    const u=x*wind.x+y*wind.y,v=y*wind.x-x*wind.y;
    return {u,v,t:phase(u,v,spacing)};
  }
  function crest(u,v,target,spacing) {
    let a=u-2.5*spacing,b=u+2.5*spacing;
    for(let i=0;i<20;i++) {
      const m=(a+b)*.5;
      if(phase(m,v,spacing)<target) a=m;
      else b=m;
    }
    return (a+b)*.5;
  }
  function spacingAt(p,spacing) {
    const {u,v,t}=coords(p,spacing),n=Math.floor(t);
    const a=crest(u,v,n,spacing)-u,b=crest(u,v,n+1,spacing)-u;
    return {start:a,end:b,axis:wind,value:b-a};
  }
  // Each grain owns an in-plane rotation of the same reference section
  // through quartz. Rotate about the local silicon site, never about the
  // camera. The inverse mapping is shared with the inspector.
  function frame(p,id) {
    const angle=(id>>>12)*(Math.PI/1048576);
    const cs=Math.cos(angle),sn=Math.sin(angle);
    const o=p.site.focus,x=p.x-o.x,y=p.y-o.y;
    return {x:o.x+cs*x+sn*y,y:o.y-sn*x+cs*y,cs,sn};
  }
  function crystalPoint(p) {
    const {x,y}=location(p);
    return frame(p,grain(x,y,{}).id);
  }

  // At this scale the view normally lies entirely in one grain. Near
  // an edge clip the adjoining lattices on the same bisector as grain().
  function domains(p,w,h,scale,visit) {
    const {x,y}=location(p),g=grain(x,y,{});
    const diameter=Math.hypot(w,h);
    if(g.edge*scale>diameter) return visit(g.id);
    const u=x/pitch,v=y/pitch,r=diameter*.5/scale;
    const sites=[];
    for(let i=Math.floor(u-r)-1;i<=Math.floor(u+r)+1;i++)
      for(let j=Math.floor(v-r)-1;j<=Math.floor(v+r)+1;j++) {
        const id=hash(i,j);
        const x=i-u+.18+(id&1023)*(.64/1024);
        const y=j-v+.18+((id>>>10)&1023)*(.64/1024);
        sites.push({x,y,id});
      }
    const a=w/(2*scale),b=h/(2*scale);
    for(const s of sites) {
      let area=[[-a,-b],[a,-b],[a,b],[-a,b]];
      for(const q of sites) {
        if(s===q) continue;
        const dx=q.x-s.x,dy=q.y-s.y;
        const c=(s.x+q.x)*dx/2+(s.y+q.y)*dy/2;
        const next=[];
        for(let i=0;i<area.length;i++) {
          const A=area[i],B=area[(i+1)%area.length];
          const da=A[0]*dx+A[1]*dy-c,db=B[0]*dx+B[1]*dy-c;
          if(da<=0) next.push(A);
          if((da<=0)!==(db<=0)) next.push(A.map((x,k)=>x+(B[k]-x)*da/(da-db)));
        }
        area=next;
        if(!area.length) break;
      }
      if(area.length) {
        const path=new Path2D();
        for(const [x,y] of area) path.lineTo(w/2+x*scale,h/2+y*scale);
        path.closePath();
        visit(s.id,path);
      }
    }
  }
  let crystal;
  function paintQuartz(c,v,dpr,p) {
    crystal??=document.createElement('canvas');
    const {width:w,height:h}=c.canvas,px=v.pixel/dpr;
    domains(p,w,h,pitch/px,(id,path)=>{
      const {x,y,cs,sn}=frame(p,id);
      // Rotation can more than double the backing store on a tall screen.
      const rw=Math.abs(w*cs)+Math.abs(h*sn),rh=Math.abs(h*cs)+Math.abs(w*sn);
      const scale=Math.min(1,3600/Math.max(rw,rh),Math.sqrt(3200000/(rw*rh)));
      const width=Math.ceil(rw*scale)+2,height=Math.ceil(rh*scale)+2;
      const off=crystal.getContext('2d');
      if(crystal.width!==width || crystal.height!==height) {
        crystal.width=width;crystal.height=height;
      } else off.clearRect(0,0,width,height);
      const min={x:x-width*px/(2*scale),y:y-height*px/(2*scale)};
      detail.paint('silicaSteps',off,{...v,min},dpr*scale);
      c.save();
      if(path) c.clip(path);
      c.setTransform(cs,sn,-sn,cs,w/2,h/2);
      c.scale(1/scale,1/scale);
      c.drawImage(crystal,-width/2,-height/2);
      c.restore();
    });
  }

  const sand=scene('desert','Desert','Earth');
  const hills=scene('dune','Sand dune','Earth','Desert');
  const ripples=scene('ripple','Wind ripples','Desert','Sand dune');
  const grains=scene('duneGrain','Quartz sand','Sand dune','Wind ripples');
  const quartz=scene('quartz','Quartz','Wind ripples','Quartz sand');
  const silica=scene('silica','Silicon–oxygen network','Quartz sand','Quartz');
  function context(px) {
    if(px>.55) return sand;
    if(px>.004) return hills;
    if(px>.000045) return ripples;
    if(px>1.3e-6) return grains;
    return px>.14e-9 ? quartz : silica;
  }
  function crystalHit(p,level,onLand) {
    const {x,y}=location(p),id=grain(x,y,{}).id;
    const q=frame(p,id),hit=rotateHit(detail.inspect('silicaSteps',q,level,quartz),q);
    if(!hit.repeat) return {...hit,illustration:true};
    const {cs,sn}=q,{length,x:u,y:v}=hit.repeat;
    // The full line must lie inside one grain. Check the ends of the
    // chord in the convex cell and avoid crossing the shore.
    function inside(t) {
      const a=x+t*cs-v*sn,b=y+t*sn+v*cs;
      return (!onLand || onLand(a,b)) && grain(a,b,{}).id===id;
    }
    const sign=inside(u+length)?1:inside(u-length)?-1:0;
    if(!sign || !inside(u)) return {...hit,illustration:true};
    const start=sign*u,axis={x:sign*cs,y:sign*sn};
    return {...hit,illustration:true,measure:{axis,start,end:start+length,offset:sign*v},
      observation:'Crystal repeat · '+(length*1e10).toFixed(2)+' Å'};
  }
  function inspect(p,px,level,onLand) {
    if(px>14) return sand;
    if(px<=1e-7 && p.site) return crystalHit(p,level,onLand);
    if(px<=1.3e-6) return quartz;
    if(px<=.000045) {
      const {x,y}=location(p),g=grain(x,y,{});
      const cx=x-g.x*pitch,cy=y-g.y*pitch;
      // Measure a horizontal chord through the generating point.
      function edge(direction) {
        let a=0,b=2*pitch;
        const test={};
        for(let i=0;i<13;i++) {
          const m=(a+b)/2;
          if(grain(cx+direction*m,cy,test).id===g.id) a=m;
          else b=m;
        }
        return a;
      }
      const left=edge(-1),right=edge(1);
      const measure={axis:{x:1,y:0},start:cx-x-left,end:cx-x+right,offset:cy-y};
      return {...grains,title:'Sand grain',measure,
        observation:'Model width · '+Math.round((left+right)*1e6)+' µm'};
    }
    const spacing=px>.004 ? dune : ripple;
    const t=fraction(coords(p,spacing).t);
    const crest=t<.028 || t>.972;
    const title=spacing===dune ? (crest?'Dune crest':t<.18?'Slip face':'Windward slope')
      : (crest?'Ripple crest':t>.28 && t<.47?'Ripple trough':'Wind ripples');
    const base=spacing===dune?hills:ripples;
    const measure=spacingAt(p,spacing);
    const length=spacing===dune ? Math.round(measure.value)+' m' : (measure.value*100).toFixed(1)+' cm';
    return {...base,title,measure,observation:'Crest spacing · '+length,article:notes[title] && {...fieldGuide.get(base.topic),short:notes[title]}};
  }
  // Guide the label sampler to the crest line itself. These are candidate
  // points, subject to the same collision checks as other atlas labels.
  function* labels(c) {
    if(c.pixel>8 || c.pixel<.00008) return;
    const s=c.pixel>.004 ? dune : ripple;
    const p=c.centre,{u,v,t}=coords(p,s);
    for(const delta of [0,-1,1]) {
      const d=crest(u,v,Math.round(t)+delta,s)-u;
      yield {x:p.x+d*wind.x,y:p.y+d*wind.y,site:p.site};
    }
  }
  const notes={};
  for(const [title,short] of [
    ['Dune crest','The ridge along the top of a dune separates the slope facing the wind from the sheltered side.'],
    ['Windward slope','Wind carries sand up the long, gentle side of a dune. Many grains travel in a series of short hops.'],
    ['Slip face','On the sheltered side, sand builds up just beyond the crest. When the slope becomes too steep, a thin layer slides down.'],
    ['Ripple crest','A ripple crest is the high line between two shallow troughs. Grains hopping in the wind strike the exposed side of the ripple.'],
    ['Ripple trough','A trough is the low stretch of sand between neighbouring ripple crests.']
  ]) notes[title]=short;

  const raster=terrain.raster();
  function prepare(bounds) {
    const sample=surface(bounds),{w,x0,dx}=bounds;
    return (data,j,y)=>{
      for(let i=0,k=4*j*w;i<w;i++,k+=4) sample(data,k,i,j,x0+(i+.5)*dx,y);
    };
  }
  function paint(c,viewport,dpr,p,alpha,moving) {
    if(viewport.pixel>=terrain.grainPixel) raster(c,viewport,dpr,location(p),alpha,moving,prepare);
    if(viewport.pixel<.13e-6) paintQuartz(c,viewport,dpr,p);
  }
  return {context,inspect,labels,paint,surface,paintQuartz,grain,pitch,spacingAt,coords,crystalPoint,
    anticipate:px=>detail.anticipate('silicaSteps',px),maxLabelPixel:8,localLabels:true,raster:px=>px>=terrain.grainPixel};
}
