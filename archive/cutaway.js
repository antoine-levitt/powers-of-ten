// Each texture has a physical period in nm. Only its origin modulo that
// period is passed to Canvas, even when the yarn is centimetres long.
function cutawayRenderer(output,scene) {
  const {polymer:pe,origin,radius,warpAbove,columns,rows} = scene;
  const {b,c,bundle,fibril} = pe;
  const fade = (x,lo,hi) => {
    const t = Math.max(0,Math.min(1,(x-lo)/(hi-lo)));
    return t*t*(3-2*t);
  };
  function tile(width,height,w,h,paint) {
    const image=document.createElement('canvas');
    image.width=width;
    image.height=height;
    paint(image.getContext('2d'),width,height);
    const sample=filteredImage(image);
    const patterns=new WeakMap();
    return {w,h,at(width) {
      const level=sample(width);
      if(!patterns.has(level)) patterns.set(level,output.createPattern(level,'repeat'));
      return {pattern:patterns.get(level),width:level.width,height:level.height};
    }};
  }

  // Shading is translucent. The colour and large-scale relief underneath
  // remain visible when a band separates into its constituent strands.
  function relief(pixels,i,light) {
    const highlight=light>0;
    pixels[i]=highlight?255:5;
    pixels[i+1]=highlight?247:22;
    pixels[i+2]=highlight?223:39;
    pixels[i+3]=255*Math.abs(light);
  }

  function bands(micro) {
    const count=micro?24:12, wide=micro?fibril:bundle;
    return tile(1536,512,count*wide,micro?320:4100,(g,w,h)=>{
      const step=w/count;
      const image=g.createImageData(w,h);
      const tau=2*Math.PI;
      // Each axial wave has the same frequency in every column.
      const wave=(n,fn)=>Float64Array.from({length:h},(_,y)=>fn(n*y/h*tau));
      const c2=wave(2,Math.cos),s2=wave(2,Math.sin),c5=wave(5,Math.cos),s5=wave(5,Math.sin);
      for(let x=0;x<w;x++){
        const j=Math.floor(x/step), t=(x+.5)/step-j;
        const tint=.1*Math.sin(13.71*j+1.6)+.05*Math.cos(4.19*j);
        const round=.2*Math.sin(t*tau-.14)+.18*Math.sin(t*Math.PI)-.14;
        const edge=.31*Math.exp(-150*Math.min(t,1-t)**2);
        // Keep the seams at exact integer multiples of the child spacing.
        const base=tint+round-edge;
        const a=tau*(j*.16+t*.24), b=tau*(j*.37+t*.51);
        const ca=.054*Math.cos(a),sa=.054*Math.sin(a),cb=.023*Math.cos(b),sb=.023*Math.sin(b);
        for(let y=0;y<h;y++){
          const variation=c2[y]*ca-s2[y]*sa+s5[y]*cb+c5[y]*sb;
          relief(image.data,4*(x+y*w),base+variation);
        }
      }
      g.putImageData(image,0,0);
    });
  }

  // A soft surface over the very same projected C and H sites that will
  // later carry the ball-and-stick diagram. Purely illustrative lighting.
  function chainSurface(axialMean=false) {
    return tile(128,64,b,c,(g,w,h)=>{
      const image=g.createImageData(w,h);
      const sites=[-1,0,1,2].flatMap(j=>pe.group(j));
      for(let i=0;i<w;i++) for(let j=0;j<h;j++) {
        const u=(i+.5)*b/w, v=(j+.5)*c/h;
        let height=0, du=0, dv=0;
        for(const atom of sites) {
          const r=atom.element==='C'?.085:.064;
          const x=(u-atom.u)/r, y=(v-atom.v)/r;
          const bump=Math.exp(-.5*(x*x+y*y));
          height+=bump;
          du-=x*bump;
          dv-=y*bump;
        }
        const light=.19*(du+.46*dv)+.18*(height-.98);
        relief(image.data,4*(i+j*w),light);
      }
      if(axialMean) {
        // At first the chains are separable but their repeats are still
        // subpixel. Keep just the longitudinal average of this same shading.
        for(let i=0;i<w;i++){
          let mean=0;
          for(let j=0;j<h;j++) {
            const k=4*(i+w*j);
            mean+=(image.data[k]>128?1:-1)*image.data[k+3]/(255*h);
          }
          for(let j=0;j<h;j++) relief(image.data,4*(i+w*j),mean);
        }
      }
      g.putImageData(image,0,0);
    });
  }

  // Render the same two CH₂ groups for every repeat. Extend by an axial
  // period in each direction so bonds and spheres wrap through tile edges.
  function molecules(size,label,horizontal=false) {
    const rows=Math.max(1,Math.round(b/c));
    return tile(size,Math.round(size*rows*c/b),b,rows*c,(g,w,h)=>{
      const sx=w/b, sy=h/(rows*c);
      g.scale(sx,sy);
      const groups=Array.from({length:rows*2+4},(_,j)=>pe.group(j-2));
      for(let j=0;j<groups.length-1;j++){
        const atoms=[...groups[j],groups[j+1][0]];
        for(const [i,k] of pe.bonds) {
          const p=atoms[i],q=atoms[k];
          const dx=q.u-p.u, dy=q.v-p.v, len=Math.hypot(dx,dy);
          const width=k===3?.021:.014;
          const grad=g.createLinearGradient(p.u-dy*width/len,p.v+dx*width/len,p.u+dy*width/len,p.v-dx*width/len);
          grad.addColorStop(0,'#274250');
          grad.addColorStop(.38,'#dfe8df');
          grad.addColorStop(.7,'#98b1b8');
          grad.addColorStop(1,'#465966');
          g.strokeStyle=grad;
          g.lineWidth=width;
          g.beginPath();
          g.moveTo(p.u,p.v);
          g.lineTo(q.u,q.v);
          g.stroke();
        }
      }
      for(const atoms of groups) for(const atom of atoms) {
        const {u,v,radius:r,element}=atom;
        const carbon=element==='C';
        const grad=g.createRadialGradient(u-.32*r,v-.38*r,.02*r,u,v,r);
        const colors=carbon ? ['#94b6c8','#426379','#1b3347','#0d1729'] :
                              ['#ffffff','#fff8e7','#d6d5c9','#839ba5'];
        [0,.28,.8,1].forEach((stop,i)=>grad.addColorStop(stop,colors[i]));
        g.fillStyle=grad;
        g.beginPath();
        g.arc(u,v,r,0,2*Math.PI);
        g.fill();
        g.strokeStyle=carbon?'#98c3ce':'#173249';
        g.lineWidth=.0018;
        g.stroke();
        if(label) {
          g.save();
          g.translate(u,v);
          if(horizontal) g.rotate(-Math.PI/2);
          g.scale(.001,.001);
          g.fillStyle=carbon?'#fffbef':'#18374c';
          g.font='600 '+(carbon?27:18)+'px system-ui';
          g.textAlign='center';
          g.textBaseline='middle';
          g.fillText(element,0,-1);
          g.restore();
        }
      }
    });
  }
  const macro=bands(false), micro=bands(true), surface=chainSurface(), line=chainSurface(true);
  const links=molecules(96,false), atoms=molecules(640,true), across=molecules(640,true,true);

  // The pattern is evaluated in screen coordinates to keep its phase
  // constant when zooming, panning or approaching from another direction.
  function cover(ctx,texture,alpha,frame,k) {
    if(alpha<=0) return;
    const {w,h}=texture;
    const {pattern,width,height}=texture.at(w*k);
    const {u,v,cs,sn} = frame;
    const sx=w*k/width, sy=h*k/height;
    const x=(u%w)*k,y=(v%h)*k;
    pattern.setTransform(new DOMMatrix([cs*sx,-sn*sx,sn*sy,cs*sy,-cs*x-sn*y,sn*x-cs*y]));
    ctx.globalAlpha=alpha;
    ctx.fillStyle=pattern;
    ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
  }

  const dyes=scene.palette.map(({color})=>color.slice(1).match(/../g).map(s=>parseInt(s,16)));
  function paint(ctx,frame,k,res,dye) {
    // All fades are in log resolution. A doubling of magnification
    // should make the same progress at either end of a transition.
    const z=Math.log10(res);
    const undercoat=fade(z,-2.14,-.5);
    // Let the yarn's dye recede over the whole journey, independently of
    // when the surface shading gives way to the cutaway.
    const neutral=Math.max(0,Math.min(1,(z+2.35)/4.96));
    const molecular=fade(z,1,2.45);
    function wash(rgb,opacity) {
      ctx.fillStyle='rgb('+rgb.join(',')+')';
      ctx.globalAlpha=opacity;
      ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
    }
    if(undercoat>0 && neutral<1) wash(dye,undercoat);
    if(neutral>0) wash([74,115,130],neutral);
    cover(ctx,macro,fade(z,-2.65,-1.23)*(1-fade(z,-.95,.64)),frame,k);
    cover(ctx,micro,fade(z,-1.15,.22)*(1-fade(z,.65,2.35)),frame,k);
    const modulation=fade(z,.75,1.45);
    cover(ctx,line,fade(z,.17,1.1)*(1-modulation),frame,k);
    cover(ctx,surface,modulation*(1-fade(z,1.25,2.58)),frame,k);
    // Let the backbone resolve before the labels. Fade the entire stick
    // model together so that H and C never appear to change places.
    if(molecular>0) {
      const labels=fade(z,2.05,2.59);
      if(labels<1) cover(ctx,links,molecular,frame,k);
      cover(ctx,frame.sn<0?across:atoms,labels,frame,k);
    }
  }

  function repeatBox(ctx,trace,frame,k,dpr) {
    // Each highlighted b × c rectangle contains a single chain repeat.
    // The full orthorhombic cell also contains another chain out of plane.
    const {u,v,cs,sn}=frame;
    const x=(trace.chain*b-u)*k, y=(trace.repeat*c-v)*k;
    const w=b*k, h=c*k, extent=Math.hypot(ctx.canvas.width,ctx.canvas.height);
    ctx.save();
    ctx.transform(cs,-sn,sn,cs,0,0);
    ctx.globalAlpha=1;
    ctx.fillStyle='rgba(6,21,32,.54)';
    ctx.beginPath();
    ctx.rect(-extent,-extent,2*extent,2*extent);
    if (x+w>=-extent && x<=extent) ctx.rect(x,-extent,w,2*extent);
    ctx.fill('evenodd');
    ctx.strokeStyle='#ffcb6b';
    ctx.lineWidth=1.6*dpr;
    ctx.strokeRect(x,y,w,h);
    ctx.restore();
  }

  return function draw(ctx,viewport,dpr,trace) {
    const {x,y,right,bottom,scale}=scene.query(viewport);
    const res=1e-9/viewport.pixel;
    if(res<=.002) return;
    const size=scale*dpr;
    // Partition a crossing into the upper thread and the exposed parts
    // of the lower one. No polymer is drawn through a hole in the weave.
    const left=origin.x-.5, top=origin.y-.5;
    const i0=Math.max(0,Math.floor(x-left)),i1=Math.min(columns+1,Math.ceil(right-left));
    const j0=Math.max(0,Math.floor(y-top)),j1=Math.min(rows+1,Math.ceil(bottom-top));
    // Clip gas to complete openings, independently of crossing tile edges.
    const holes=new Path2D();
    let hasAir=false;
    for(let i=i0-1;i<i1;i++) for(let j=j0-1;j<j1;j++) {
      const px=i+origin.x-x, py=j+origin.y-y;
      const l=Math.max(0,(px+radius)*size), r=Math.min(ctx.canvas.width,(px+1-radius)*size);
      const t=Math.max(0,(py+radius)*size), btm=Math.min(ctx.canvas.height,(py+1-radius)*size);
      if(r<=l || btm<=t) continue;
      holes.rect(l,t,r-l,btm-t);
      hasAir=true;
    }
    if(hasAir) {
      ctx.save();
      ctx.clip(holes);
      drawAir(ctx,viewport,dpr);
      ctx.restore();
    }
    const edges=[-.5,-radius,radius,.5];
    for(let i=i0;i<i1;i++) for(let j=j0;j<j1;j++) {
      const px=i+origin.x-x, py=j+origin.y-y;
      const above=warpAbove(i,j);
      for (const vertical of [true,false]) {
        const path=new Path2D();
        let visible=false;
        for(const part of vertical===above ? [null] : [0,2]) {
          const start=part===null?-.5:edges[part], end=part===null?.5:edges[part+1];
          const x0=Math.max(0,(px+(vertical?-radius:start))*size);
          const x1=Math.min(ctx.canvas.width,(px+(vertical?radius:end))*size);
          const y0=Math.max(0,(py+(vertical?start:-radius))*size);
          const y1=Math.min(ctx.canvas.height,(py+(vertical?end:radius))*size);
          if(x1<=x0 || y1<=y0) continue;
          path.rect(x0,y0,x1-x0,y1-y0);
          visible=true;
        }
        if(!visible) continue;
        ctx.save();
        ctx.clip(path);
        const index=vertical?i:j;
        const frame=pe.frame(viewport.min,{index,vertical});
        paint(ctx,frame,res*dpr,res,dyes[vertical?scene.warp[i]:scene.weft[j]]);
        if(trace?.kind==='chain' && trace.vertical===vertical && trace.index===index)
          repeatBox(ctx,trace,frame,res*dpr,dpr);
        ctx.restore();
      }
    }
  };
}
