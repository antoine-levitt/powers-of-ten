// A coarse satellite signal, a land/water/urban mask and a local drawing
// in metres. Only the first two come from a map. All smaller shapes are
// invented. The same sampler drives the picture and the point inspector.
function plantHash(i,j) {
  return i===0 && j===0 ? 0 : terrain.hash(i,j);
}
function plantShift(h) {
  return h ? ((h&255)-127.5)*.00008 : 0;
}
// A seamless eight-metre patch of foliage at 64 samples per metre.
// Cache just the light falling on the leaves. Each crown supplies its
// own colour, broad shading and offset into the patch.
function canopyLight() {
  const tile=new Int8Array(512*512).fill(-23);
  let seed=384;
  const random=()=>terrain.hash(seed++,173)/4294967296;
  function leaf(x,y,angle,length,light) {
    const cs=Math.cos(angle),sn=Math.sin(angle);
    const r=length*.5,w=r*(.36+.24*random());
    x+=r*cs;y+=r*sn;
    for(let j=Math.floor(y-r);j<=y+r;j++) for(let i=Math.floor(x-r);i<=x+r;i++) {
      const along=((i-x)*cs+(j-y)*sn)/r;
      const across=((j-y)*cs-(i-x)*sn)/w;
      if(Math.abs(across)+along*along>1) continue;
      const side=across*(sn-cs)>0 ? 8 : -6;
      tile[((j&511)<<9)+(i&511)]=light+side+along*6;
    }
  }
  for(let i=0;i<320;i++) {
    const x=random()*512,y=random()*512,start=random()*6.28,light=random()*27-19;
    const count=4+Math.floor(random()*5);
    for(let j=0;j<count;j++) {
      const a=start+6.28*(j+random()*.6)/count,cs=Math.cos(a),sn=Math.sin(a);
      const reach=11+random()*17;
      for(let n=0;n<6;n++) {
        const d=n*reach/5,angle=n===5 ? a : a+(n%2?1:-1)*(.5+random()*.65);
        leaf(x+d*cs,y+d*sn,angle,9+random()*8,light+random()*22-9+n*2);
      }
    }
  }
  return tile;
}
function landscapes(globe,cover,tones,fieldOrigin,stalk,city) {
  const {hash,noise,clip,ease,fraction}=terrain;
  const samples=new Uint8Array(1080*540);
  const bytes=atob(tones);
  let pos=0;
  function nibble() {
    const byte=bytes.charCodeAt(pos>>1);
    return pos++%2 ? byte&15 : byte>>4;
  }
  for(let i=0;i<samples.length;) {
    const t=nibble();
    if(t) samples[i++]=t;
    else i+=1+256*nibble()+16*nibble()+nibble();
  }
  const origin=globe.position(-180,90),end=globe.position(180,-90);
  const sx=5400/(end.x-origin.x),sy=2700/(end.y-origin.y);
  const kinds=['sea','wood','desert','city','farm','snow'];
  const mix=(a,b,t)=>a+(b-a)*t;
  function light(u,v) {
    u=u*.2-.5;v=v*.2-.5;
    const i=Math.floor(u),j=Math.max(0,Math.min(538,Math.floor(v)));
    const a=1080*j+(i+1080)%1080,b=1080*j+(i+1081)%1080;
    const tx=u-i,ty=clip(v-j);
    return mix(mix(samples[a],samples[b],tx),mix(samples[a+1080],samples[b+1080],tx),ty);
  }
  // Soften the steps in the map by interpolating the four neighbours.
  // Distort contours in world space so the coastline survives a pan.
  function sample(x,y,out) {
    let u=(x-origin.x)*sx,v=(y-origin.y)*sy;
    u+=.42*noise(x/7300,y/7300)+.11*noise(x/1200,y/1200);
    v+=.41*noise(x/6400+52,y/6400)+.09*noise(x/830,y/830);
    const i=Math.floor(u-.5),j=Math.floor(v-.5);
    const a=cover(i,j),b=cover(i+1,j),c=cover(i,j+1),d=cover(i+1,j+1);
    if(!(a|b|c|d)) return out.kind=0;
    let kind=a;
    const relief=noise(x/1800,y/1800)+.45*noise(x/490,y/490)+.21*noise(x/110,y/110);
    out.relief=relief;
    if(a!==b || a!==c || a!==d) {
      const fx=u-i-.5,fy=v-j-.5;
      const weight=k=>mix(mix(+(a===k),+(b===k),fx),mix(+(c===k),+(d===k),fx),fy);
      const wet=weight(0);
      const boundary=.5+.18*relief+.026*noise(x/52,y/52);
      kind=wet>boundary ? 0 : weight(3)>.47 ? 3 : weight(2)>boundary ? 2 : 1;
    }
    const tone=light(u,v);
    out.tone=tone;
    if(kind===1) {
      const lat=Math.abs(90-v/15);
      const snow=lat>68 ? 10.6 : 13.1;
      if(tone+relief>snow || v>2400) kind=5;
      else {
        const open=(tone-6.45)*.38+relief*1.45+1.18*noise(x/7700,y/7700)+.16*noise(x/39,y/39);
        if(open>0 && lat<63 && lat>12) kind=4;
      }
    }
    if(kind===3) {
      // Break up a mapped urban footprint into denser districts and
      // broad green corridors. Keep the centre of dense districts built.
      const density=noise(x/1800+31,y/1800)+.7*noise(x/680,y/680)+.18*relief;
      out.density=density;
      if(density<-.455) kind=1;
    }
    return out.kind=kind;
  }
  const probe={};
  const kind=p=>kinds[sample(p.x,p.y,probe)];
  // Layers disappear below their sampling limit without changing phase.
  const crops=[[172,184,80],[214,185,103],[136,157,63],[191,159,92],[113,146,69],
    [219,199,124],[151,169,74],[174,137,80],[204,177,89],[131,164,89]];

  // Field boundaries meander. The planting lines inside each field
  // are straight. Both the raster and the individual leaves use metres
  // in the same frame so the gaps between plants stay put.
  function plot(x,y,q) {
    const u=.946*x+.324*y+165*noise(x/1230,y/1230)+680*noise(x/5300,y/5300);
    const v=.946*y-.324*x+160*noise(x/1450+5,y/1450)+780*noise(x/4100,y/4100);
    const a=Math.floor(u/1010),d=Math.floor(v/784),h=hash(a,d);
    const m=1+(h&3),n=1+((h>>>2)&3);
    const s=u*m/1010,t=v*n/784;
    const code=hash(Math.floor(s)^h,Math.floor(t));
    q.u=u;q.v=v;q.code=code;q.group=h;
    q.border=Math.min((.5-Math.abs(fraction(s)-.5))*1010/m,(.5-Math.abs(fraction(t)-.5))*784/n);
  }
  const ca=Math.cos(.33),sa=Math.sin(.33),spacing=.4,pitch=.156;
  function rows(x,y,q) {
    const turn=q.code&32;
    const cs=turn?-sa:ca,sn=turn?ca:sa;
    const dx=x-fieldOrigin.x,dy=y-fieldOrigin.y;
    q.cs=cs;q.sn=sn;
    q.i=(cs*dx+sn*dy)/pitch;
    q.j=(cs*dy-sn*dx)/spacing;
  }
  function planting(p) {
    const q={};
    plot(p.x,p.y,q);rows(p.x,p.y,q);
    const i=Math.round(q.i),j=Math.round(q.j);
    const a=(i-q.i)*pitch,b=(j-q.j)*spacing;
    return {i,j,cs:q.cs,sn:q.sn,pitch,spacing,
      x:p.x+q.cs*a-q.sn*b,y:p.y+q.sn*a+q.cs*b};
  }
  // A motion preview needs the outlines of the land parcels, but
  // adjacent pixels often belong to the same parcel. Interpolate the
  // slow fields inside homogeneous blocks. Resample mixed blocks and
  // coastlines exactly. Inspection and detailed frames always use sample.
  function previewGrid({w,x0,y0,dx,dy}) {
    const stride=4,cols=Math.ceil(w/stride)+1;
    const line=()=>Array.from({length:cols},()=>({density:0}));
    let top=line(),bottom=line(),last=-2;
    function populate(row,j) {
      for(let i=0;i<cols;i++) sample(x0+(i*stride+.5)*dx,y0+(j+.5)*dy,row[i]);
    }
    return (i,j,x,y,out)=>{
      const row=Math.floor(j/stride),col=Math.floor(i/stride);
      if(last!==row) {
        if(last+1===row) [top,bottom]=[bottom,top];
        else populate(top,row*stride);
        populate(bottom,(row+1)*stride);
        last=row;
      }
      const a=top[col],b=top[col+1],c=bottom[col],d=bottom[col+1],kind=a.kind;
      if(!kind || kind!==b.kind || kind!==c.kind || kind!==d.kind)
        return sample(x,y,out);
      const u=i/stride-col,v=j/stride-row;
      out.relief=mix(mix(a.relief,b.relief,u),mix(c.relief,d.relief,u),v);
      out.tone=mix(mix(a.tone,b.tone,u),mix(c.tone,d.tone,u),v);
      if(kind===3) out.density=mix(mix(a.density,b.density,u),mix(c.density,d.density,u),v);
      return kind;
    };
  }
  let foliage;
  function prepare(bounds,centre,quick=false) {
    const {w,x0,dx,pixel}=bounds;
    const grid=quick && pixel<24 && pixel>.04 ? previewGrid(bounds) : null;
    const fade=(a,b)=>1-refinement(pixel,a,b);
    const plots=fade(65,400),hedges=fade(2,12),furrows=fade(.044,.19),plants=fade(.012,.053);
    const regional=refinement(pixel,24,160);
    const parcels=regional*fade(260,850);
    const urban=city.prepare(pixel,fade,mix,parcels);
    const dunes=duneField.map(globe,pixel,dx);
    const sand=fade(12,180);
    const crowns=fade(1,6),leaves=fade(.14,1.9);
    const stands=fade(26,140)*(1-crowns);
    const resolveCrowns=crowns && (!grid || dx<6);
    const slopes=[5200,1100,240,54,11,2.4,.51,.11,.023,.005,.001,.0002]
      .filter(s=>s>pixel*2 && s<pixel*750);
    const snow=slopes.map(s=>[1/s,fade(s/12,s/2)*refinement(pixel,s/750,s/125)]);
    const q={relief:0};
    const ice=fade(.000014,.00016);
    const curvature=globe.curvature(pixel);
    const distantPlant=refinement(pixel,.004,.009);
    // Wind ripples ride on a longer swell. Remove frequencies above
    // the sampling limit and fade the last crests into the bubble view.
    const waves=[64,12,2.1,.38,.064,.011].map((length,i)=>({
      length,weight:fade(length/24,length/4)*refinement(pixel,length/1200,length/210),
      cs:Math.cos(.42+.33*Math.sin(i*2.7)),sn:Math.sin(.42+.33*Math.sin(i*2.7))
    })).filter(a=>a.weight);
    const swell=waves.reduce((n,a)=>n+a.weight,0);
    const shoots=fade(.06,.56),tips=fade(.008,.075);
    // Resolve groups before single leaves. Fade both according to the
    // actual raster spacing so a coarse moving preview cannot sparkle.
    const spacing=Math.max(dx,pixel*.55);
    const detail=(1-refinement(spacing,.035,.115))*refinement(pixel,.005,.015);
    const groups=.76*(1-refinement(spacing,.116,.34))*refinement(pixel,.04,.13);
    return (data,j,rowY)=>{
      for(let i=0,k=j*w*4;i<w;i++,k+=4) {
        let x=x0+(i+.5)*dx,y=rowY;
        if(curvature) {
          const point=globe.offset(centre,x-centre.x,y-centre.y,false,curvature);
          x=point.x;y=point.y;
        }
        const type=grid?grid(i,j,x,y,q):sample(x,y,q);
        let r,g,b,l=q.relief*(31-18*regional);
        if(type===0) {
          // Open water has no terrain shading. Only add the waves
          // large enough to resolve at the current scale.
          l=0;
          let glint=0;
          for(const {length,weight,cs,sn} of waves) {
            const u=(cs*x+sn*y)/length,v=(cs*y-sn*x)/length;
            const bend=noise(u*.65,v*.87)+.46*noise(u*1.9,v*1.32);
            const crest=.5+.5*Math.cos(6.283*(u+.85*bend+.14*noise(u*2.4,v*3)));
            const wind=noise(u*.55,v*1.6);
            const ridge=crest*crest;
            l+=weight*((ridge-.375)*(25+wind*29)+25*bend);
            glint+=weight*ridge**5*clip(wind*5-.66);
          }
          r=18+133*glint;g=80+17*swell+102*glint;
          b=117+12*swell+80*glint;
        } else if(type===5) {
          // Long wind-sculpted ridges, shaded on their downwind side.
          let slope=0;
          for(let index=0;index<snow.length;index++) {
            const f=snow[index][0],a=snow[index][1];
            const u=(x+.46*y)*f,v=(y-.46*x)*f;
            const t=u+.72*noise(u*.47,v*.58);
            slope+=a*(noise(t+.24,v*.34)-noise(t-.24,v*.34));
          }
          const t=clip(.69+slope*.58+q.relief*.17);
          r=103+150*t;g=148+107*t;b=187+68*t;l=0;
          if(ice) {
            // A projection of rounded grains. Keep the centre of each
            // grain fixed as the wind relief gives way to the snowpack.
            const u=x/.00048,v=y/.00048;
            let surface=-1,z=0;
            for(let a=Math.floor(u)-1;a<=Math.floor(u)+1;a++)
              for(let d=Math.floor(v)-1;d<=Math.floor(v)+1;d++) {
                const h=hash(a,d);
                const U=u-a-.17-(h&255)*.0026,V=v-d-.17-((h>>8)&255)*.0026;
                const f=.23+(h>>>24)*.00096-U*U-V*V;
                if(f>surface) {
                  surface=f;
                  z=f<0 ? .12 : .61+.79*f-.23*U-.28*V;
                }
              }
            r=mix(r,76+179*z,ice);g=mix(g,124+131*z,ice);b=mix(b,162+93*z,ice);
          }
        } else if(type===2) {
          const shade=dunes(x,y);
          const light=shade*(38+70*sand);
          r=214-4*sand+light;g=165-30*sand+light;
          b=98-26*sand+light*.64;
          l=q.relief*9*(1-sand);
        } else if(type===4) {
          // Different subdivisions, planting directions and crop colours
          // within each kilometre-scale group of fields.
          plot(x,y,q);
          const {u,v,code,border}=q;
          const crop=crops[code%10];
          r=mix(166,crop[0],plots);g=mix(158,crop[1],plots);b=mix(79,crop[2],plots);
          // Show the larger groups of fields until their divisions
          // are wide enough for the individual crop colours.
          if(parcels) {
            const group=crops[q.group%10];
            r+=parcels*.49*(group[0]-166);
            g+=parcels*.49*(group[1]-158);
            b+=parcels*.49*(group[2]-79);
          }
          const along=code&32?u:v,across=code&32?v:u;
          l+=plots*7*noise(u/23,v/34);
          l+=hedges*8*Math.sin(along*.42);
          if(furrows) {
            rows(x-stalk.x,y-stalk.y,q);
            const i=Math.round(q.i),j=Math.round(q.j);
            const h=plantHash(i,j),dx=plantShift(h),dy=plantShift(h>>>8);
            const a=(q.i-i)*pitch-q.cs*dx-q.sn*dy;
            const acrossRow=(q.j-j)*spacing+q.sn*dx-q.cs*dy;
            const strip=2*Math.abs(q.j-j);
            const tuft=clip(1.55-480*(a*a+acrossRow*acrossRow))*distantPlant;
            const canopy=mix(clip(1.13-strip*1.35),tuft,plants);
            r=mix(r,147-70*canopy,furrows);
            g=mix(g,104+46*canopy,furrows);
            b=mix(b,67-15*canopy,furrows);
            l+=furrows*(13*noise(along*2,across*1.3)+plants*27*noise(x*11,y*11));
          }
          if(border<4+pixel && pixel<20) {
            const f=clip((4+pixel*.5-border)/Math.max(.5,pixel))*Math.min(1,4/pixel);
            const lane=(code&16)===0;
            r=mix(r,lane?207:55,f);g=mix(g,lane?191:92,f);b=mix(b,lane?139:40,f);
          }
        } else if(type===3) {
          urban(x,y,q,l);
          r=q.r;g=q.g;b=q.b;l=q.light;
        } else {
          const warmth=clip((q.tone-3)*.14+noise(x/2700,y/2700)*.62);
          r=37+warmth*49;g=83+warmth*33;b=53-warmth*13;
          l+=noise(x/3500,y/3500)*32;
          if(parcels) l+=parcels*12*(clip(.5+q.relief*6)-.5);
          // Map-scale differences between stands. Break the boundaries
          // into smaller clumps, then hand the shading to actual crowns.
          if(plots) {
            const u=.81*x+.59*y,v=.81*y-.59*x;
            const group=noise(u/175,v/123);
            const patch=noise((x-.3*y)/62,(y+.3*x)/54);
            const tuft=noise(u/19,v/16);
            const fleck=stands ? hash(Math.floor((x+.48*y)/9),Math.floor((y-.48*x)/9))/4294967296-.5 : 0;
            const shape=group+.62*patch+.32*tuft+.18*stands*fleck;
            const stand=clip(.5+shape*7)-.5;
            const sun=clip(.5+(patch+.65*tuft+.44*fleck)*4)-.5;
            r+=plots*(10+17*stand+8*group);
            g+=plots*(6+8*stand);
            b-=plots*(3+9*stand);
            l+=plots*(group*14+patch*11+stand*10)+stands*(sun*14+tuft*16+fleck*23);
          }
          if(resolveCrowns) {
            // Stagger the crowns and vary their heights and spread.
            const tuft=leaves?noise(x/1.1,y/1.1):0,branch=leaves?noise(x/2.5,y/2.5):0;
            const spray=shoots?noise((x+.38*y)/.34,(y-.38*x)/.34)*shoots:0;
            const tip=tips?noise((x-.61*y)/.095,(y+.61*x)/.095)*tips:0;
            const v=y/7.4+noise(x/16,y/16)+leaves*.12*tuft+.09*spray+.07*tip;
            const u=x/8.1+noise(x/19+41,y/19)+leaves*.12*branch+.08*tip-.05*spray+.5*(Math.floor(v)&1);
            let best=-1,shade=0,crown=0;
            for(let yy=Math.floor(v)-1;yy<=Math.floor(v)+1;yy++) {
              const shift=.5*((Math.floor(v)&1)-(yy&1));
              for(let xx=Math.floor(u)-1;xx<=Math.floor(u)+1;xx++) {
                const h=hash(xx,yy),a=u-shift-xx-.28-(h&255)*.0017;
                const d=v-yy-.28-((h>>8)&255)*.0017;
                const z=.19+(h>>>24)*.00154-a*a-d*d;
                if(z>best) {best=z;crown=h;shade=53*z-27*a-32*d+((h>>16)&31)-21;}
              }
            }
            // Smaller tufts give the large crowns a broken edge. Keep
            // their lighting as finer scales of foliage come into view.
            const cover=clip(.5+9*best+leaves*(tuft+.75*branch)+spray*.65);
            l+=crowns*mix(-39,shade,cover)+leaves*(tuft*42+branch*29);
            l+=(spray*27+tip*21)*(.52+cover*.48);
            r+=crowns*13+spray*15;g+=crowns*12+tip*8;
            if(detail || groups) {
              foliage ??=canopyLight();
              let light=0;
              if(groups) {
                const ix=(Math.floor(17*x-9*y)+(crown>>>9))&511;
                const iy=(Math.floor(17*y+9*x)+crown)&511;
                light=foliage[(iy<<9)+ix]*groups;
              }
              if(detail) {
                const ix=(Math.floor(59*x+25*y)+crown)&511;
                const iy=(Math.floor(59*y-25*x)+(crown>>>9))&511;
                light+=foliage[(iy<<9)+ix]*detail;
              }
              light*=.48+.52*cover;
              l+=light;
              r+=light*.22;b-=light*.48;
            }
          } else if(crowns) {
            r+=crowns*13;g+=crowns*12;
            l+=crowns*30*noise(x/7,y/7);
          }
        }
        data[k]=r+l;data[k+1]=g+l;data[k+2]=b+l*.76;data[k+3]=255;
      }
    };
  }
  const render=terrain.raster({preview:24500,blend:105000});
  // At plant scale most of the terrain lies behind the foliage.
  const backdrop=terrain.raster({preview:12500,full:105000});
  function paint(c,v,dpr,p,alpha,moving,overlay) {
    const draw=overlay || (alpha<1 && v.pixel<.003) ? backdrop : render;
    draw(c,v,dpr,p,alpha,moving,bounds=>prepare(bounds,p,moving),overlay);
  }
  return {kind,paint,planting,prepare,stalk};
}

// A single worker owns one overscanned landscape at a time.
function landscapeRefinement(globe,satellite) {
  let worker,failed=false,receive,sequence=0;
  function accepts(v) {
    if(failed || !window.Worker || v.site || v.pixel<.003) return false;
    const p={x:(v.min.x+v.max.x)/2,y:(v.min.y+v.max.y)/2};
    if(globe.blend(p,v.pixel)<.25) return false;
    const kind=globe.kind(p);
    return globe.regional(kind,v.pixel)===1 || kind==='snow';
  }
  function stop() {
    receive=null;
    worker?.terminate();
    worker=null;
  }
  function fail() {
    failed=true;
    const fallback=receive;
    stop();
    fallback?.(null);
  }
  function start(v,width,height,show) {
    if(!worker) {
      const url='src/earth/land-worker.js?v=50';
      try {
        worker=new Worker(url);
        worker.onerror=fail;
        worker.onmessage=({data:{id,w,h,data}})=>{
          if(receive && id===sequence) receive(new ImageData(data,w,h));
        };
        worker.postMessage({origin:globe.origin,cover:coverRuns,tones:landTones,stalk:globe.land.stalk});
      } catch {
        fail();
        return;
      } finally {
        if(url.startsWith('blob:')) URL.revokeObjectURL(url);
      }
    }
    const {min,max,pixel}=v;
    const centre={x:(min.x+max.x)/2,y:(min.y+max.y)/2};
    // Both layers are opaque. Drawing the satellite image last with
    // complementary opacity preserves the blend on every worker pass.
    const alpha=1-globe.blend(centre,pixel);
    const overlay=alpha ? ctx=>{
      ctx.save();
      ctx.globalAlpha=alpha;
      satellite(ctx,centre,pixel,(max.x-min.x)/ctx.canvas.width);
      ctx.restore();
    } : null;
    receive=image=>show(image,overlay);
    worker.postMessage({id:++sequence,centre,width,height,pixel,spanX:max.x-min.x,spanY:max.y-min.y});
    return ()=>{
      receive=null;
      worker?.postMessage({cancel:true});
    };
  }
  return {accepts,start,stop};
}
