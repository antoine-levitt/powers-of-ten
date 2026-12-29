// A field is a drawing in µm with named regions. Each region can resolve
// into a different field. The same paths drive rendering and inspection.
// Only the visible branch needs to construct its detailed geometry.
function forestFields(leaf) {
  const tau=Math.PI*2;
  const fields={}, probe=document.createElement('canvas').getContext('2d');
  const mod=repeatOffset;
  const title=forestNames;
  const host=(topic,layers)=>({topic,title:title[topic],layers});
  const polygon=samplePolygon,random=sampleRandom;
  function oval(x,y,a,b=a,t=0) {
    const path=new Path2D();
    path.ellipse(x,y,a,b,t,0,tau);
    return path;
  }
  // Register before building. The sample is a filtered image of a single
  // repeat. Its resolution never affects the inspector or the next level.
  const tiles=new Map();
  function tile(key,level,pitch,size,build,n=768,phase=0) {
    fields[key]={level,pitch,size,phase,get(){
      let model=tiles.get(key);
      if(model) tiles.delete(key);
      else model=makeTile(size,build,n);
      tiles.set(key,model);
      if(tiles.size>12) tiles.delete(tiles.keys().next().value);
      return model;
    }};
  }
  function makeTile(size,build,n) {
    // Keep the drawing instructions alongside the small overview. The
    // paths and gradients are built once and evicted with the same tile.
    // Replaying them into the viewport needs no giant intermediate bitmap.
    const commands=[];
    const c={
      createLinearGradient:(...args)=>probe.createLinearGradient(...args),
      createRadialGradient:(...args)=>probe.createRadialGradient(...args),
      fillRect(x,y,w,h) {
        const color=this.fillStyle;
        // The repeat is clipped at whole device pixels. Bleed the
        // background under that clip so rounding cannot expose a seam.
        const pad=x===0 && y===0 && w===size && h===size?size/n:0;
        commands.push(g=>{g.fillStyle=color;g.fillRect(x-pad,y-pad,w+2*pad,h+2*pad);});
      },
      set globalAlpha(value) {commands.push(g=>{g.globalAlpha=value;});}
    };
    for(const method of ['save','restore','clip','translate','rotate','transform'])
      c[method]=(...args)=>commands.push(g=>g[method](...args));
    function redraw(g,k,view,dpr) {
      g.lineJoin=g.lineCap='round';
      for(const draw of commands) draw(g,k,view,dpr);
    }
    const zones=[],parts={plastids:[],mitochondria:[],nuclei:[]};
    function zone(topic,next,path,{separate=false,frame,embedded=false}={}) {
      // Merge adjacent masks with the same destination. Preserve overlap
      // order between different kinds of region.
      let z=zones.at(-1);
      if(frame || z?.frame || separate || !path || !z?.path || z.topic!==topic || z.next!==next) {
        z={topic,next,frame,embedded,path:path?new Path2D():null};
        zones.push(z);
      }
      if(path) z.path.addPath(path);
    }
    // A liquid behind many overlapping objects can be rendered in
    // order, without cutting every object out of a screen-sized mask.
    // The sample tile itself has no molecular detail.
    function medium(topic,key) {
      zones.push({topic,next:key,embedded:true});
      commands.push((g,k,view,dpr)=>{
        if(view) fields[key].paint(g,view,dpr);
      });
    }
    function fill(p,color) {commands.push(g=>{g.fillStyle=color;g.fill(p);});}
    function stroke(p,color,w,spacing) {
      commands.push((g,k)=>{
        const alpha=spacing?detailOpacity(spacing,1/k):1;
        if(!alpha) return;
        if(alpha<1) {g.save();g.globalAlpha*=alpha;}
        g.strokeStyle=color;g.lineWidth=w;g.stroke(p);
        if(alpha<1) g.restore();
      });
    }
    function radial(x,y,r,...colors) {
      const g=c.createRadialGradient(x-.28*r,y-.32*r,0,x,y,r);
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
      return g;
    }
    function organelle(type,x,y,a,b,t) {
      const p=oval(x,y,a,b,t);
      const [list,colors]={chloroplast:['plastids',['#e8f85a','#64af27','#0d5433']],
        nucleus:['nuclei',['#c7e9ef','#6187a8','#283c63']],
        mitochondrion:['mitochondria',['#ffe897','#f7a74f','#a84424']]}[type];
      parts[list].push({...placement(x,y,t),a,b});
      fill(p,radial(x,y,a,...colors));
      stroke(p,colors[2],.1);
      if(list==='nuclei') {
        c.save();c.translate(x,y);c.rotate(t);
        fill(leaf.nucleolus(parts.nuclei.at(-1)).path,'#35436da9');
        c.restore();
      }
      if(list==='plastids') {
        let stacks;
        commands.push((g,k)=>{
          if(k<1.5) return;
          if(!stacks) {
            stacks=new Path2D();
            for(let i=-2;i<=2;i++) for(let j=-1;j<=1;j++) {
              const x=i*a*.33,y=j*b*.46;
              stacks.moveTo(x+.22,y);
              stacks.ellipse(x,y,.22,.12,0,0,tau);
            }
          }
          g.save();g.clip(p);g.translate(x,y);g.rotate(t);
          g.fillStyle='#22562a99';g.fill(stacks);g.restore();
        });
      }
      zone(type,'organelle',p);
    }
    build({c,size,zone,fill,stroke,radial,organelle,medium});
    // A pick needs the paths alone. Rasterise only on first display,
    // starting with a small drawing for distant repeats.
    const sample=sampledDrawing(n,(g,res)=>{
      g.scale(res/size,res/size);
      redraw(g,res/size);
    });
    // Inspection distinguishes each organelle, but section() already
    // draws all of them in depth order. Clip it once to their union.
    const layers=[];
    for(const z of zones) {
      if(z.embedded) continue;
      // A named feature on a surface can share the underlying tissue.
      // Keep its inspection mask without clipping or repainting that tissue.
      const back=layers.at(-1);
      if(back && !back.path && !back.frame && !z.frame && back.next===z.next) continue;
      if(z.next!=='organelle') layers.push(z);
      else {
        if(layers.at(-1)?.next!=='organelle') layers.push({next:z.next,path:new Path2D()});
        layers.at(-1).path.addPath(z.path);
      }
    }
    // When only a background is resolving, cache the gaps between
    // foreground outlines. Fine repeats can otherwise generate thousands
    // of clips while their enclosed grains still have no visible detail.
    const openings=sampledDrawing(n,(g,res)=>{
      g.fillRect(0,0,res,res);g.scale(res/size,res/size);
      g.globalCompositeOperation='destination-out';
      for(const z of layers) if(z.path) g.fill(z.path);
    });
    return {size,zones,layers,parts,sample,redraw,openings,resolution:n};
  }

  // A leaf and its surroundings have a common world origin. Shift the
  // fields into positive coordinates for shared water and solute repeats.
  const shift=.25;
  const local=p=>({x:p.x+shift,y:p.y+shift});
  function inspect(key,p,level,parent) {
    const point=local(p);
    let branch=key,hit=parent,localPoint;
    const lineage=[];
    while(fields[branch] && level>=fields[branch].level) {
      const field=fields[branch];
      if(field.inspect) {
        const enclosing=hit;
        hit=field.inspect(point,level,enclosing);
        if(hit.topic!==enclosing.topic) lineage.push({title:enclosing.title,topic:enclosing.topic});
        break;
      }
      const {size,zones,parts}=field.get(),phase=field.phase;
      const x=localPoint ? size/2+localPoint.u : mod(point.x*1e6+phase,size);
      const y=localPoint ? size/2+localPoint.v : mod(point.y*1e6+phase,size);
      let z;
      for(let i=zones.length-1;i>=0;i--) {
        const item=zones[i];
        if(!item.path || probe.isPointInPath(item.path,x,y)) {z=item;break;}
      }
      if(!z) break;
      if(z.topic && z.topic!==hit.topic) {
        // Once the shell is transparent it no longer encloses the
        // close-up as a material. The next tissue belongs to the seed.
        const parent=hit.topic==='shell' ? lineage.at(-1) : hit;
        if(parent===hit) lineage.push({title:hit.title,topic:hit.topic});
        hit=host(z.topic,[{name:parent.title,color:'#698661'}]);
      }
      if(z.next==='organelle') {
        // Up to this point the paths already identify the organelle.
        if(level>=2 || level===1 && z.topic==='nucleus') hit=leaf.inspectOrganelles(parts,x,y,false,point,level,hit.layers) ?? hit;
        else if(level>=0) hit={...hit,organelle:hit.title};
        break;
      }
      localPoint=z.frame?.local(x,y);
      branch=z.next;
    }
    return {...hit,ground:true,origin:parent.title,originTopic:parent.topic,lineage};
  }

  // Locate the part of a path that intersects a small view. Culling in
  // local coordinates avoids sending huge paths to the canvas at 1 Å.
  function relation(path,x,y,r) {
    if(!path) return 1;
    probe.lineWidth=2*r+.003;
    if(probe.isPointInStroke(path,x,y)) return 0;
    if(!probe.isPointInPath(path,x,y)) return -1;
    // A stroke wider than a closed loop can collapse in Canvas. Check
    // the extent before treating a tiny enclosed feature as full-screen.
    return probe.isPointInPath(path,x-r,y) && probe.isPointInPath(path,x+r,y)
      && probe.isPointInPath(path,x,y-r) && probe.isPointInPath(path,x,y+r)?1:0;
  }
  const opacity=(field,pixel)=>field ? (field.opacity?.(pixel) ?? detailOpacity(field.pitch*1e-6,pixel)) : 0;
  // Use the child's own visibility rule a little ahead of the camera.
  // Only prepare its small overview, in the same bounded cache as a draw.
  function anticipate(key,pixel) {
    const field=fields[key];
    if(!field?.get || tiles.has(key) || opacity(field,pixel) || !opacity(field,pixel/3)) return;
    return ()=>{field.get().sample(64);};
  }
  let gapsLayer;
  function paint(key,c,viewport,dpr,section) {
    const v={...viewport,min:local(viewport.min)};
    const {width:w,height:h}=c.canvas;
    const k=1e-6*dpr/v.pixel;
    // The composite applies only while both materials are fully visible
    // and no finer layer has started to resolve.
    if(key==='soil' && v.pixel<=4e-6 && v.pixel>=.3e-6) composite.warm();
    // Some borrowed renderers have their own fade or only paint
    // individual molecules. Keep the parent visible under those layers.
    const opaque=field=>opacity(field,v.pixel)===1 && v.pixel<=(field.opaqueAt??Infinity);
    // A repeating background and the holes exposing it generally have
    // different periods. Composite both once in world coordinates. Fall
    // back to per-tile clipping when either has visible child regions.
    function throughGaps(field,layers,openings) {
      const first=layers[0],under=fields[first.next];
      if(first.path || first.frame || !under?.get || !opacity(under,v.pixel)) return false;
      if(layers.some(z=>z!==first && (!z.path || opacity(fields[z.next],v.pixel)))) return false;
      const bg=under.get();
      if(under.size*k>bg.resolution || bg.layers.some(z=>opacity(fields[z.next],v.pixel))) return false;
      gapsLayer??=document.createElement('canvas');
      if(gapsLayer.width!==w || gapsLayer.height!==h) {gapsLayer.width=w;gapsLayer.height=h;}
      const g=gapsLayer.getContext('2d');
      function repeat({size,phase},sample) {
        const image=sample(size*k),scale=size*k/image.width;
        const pattern=g.createPattern(image,'repeat');
        pattern.setTransform(new DOMMatrix([scale,0,0,scale,
          -k*mod(v.min.x*1e6+phase,size),-k*mod(v.min.y*1e6+phase,size)]));
        g.fillStyle=pattern;g.fillRect(0,0,w,h);
      }
      g.globalCompositeOperation='copy';
      repeat(field,openings);
      g.globalCompositeOperation='source-in';
      repeat(under,bg.sample);
      c.save();c.globalAlpha=opacity(under,v.pixel);c.drawImage(gapsLayer,0,0);c.restore();
      return true;
    }
    // Bounds are in micrometres relative to the viewport centre. A
    // nested repeat only visits the portion inside its parent tile.
    function draw(key,x0=-w/(2*k),y0=-h/(2*k),x1=-x0,y1=-y0,pose) {
      const field=fields[key],alpha=opacity(field,v.pixel);
      if(!alpha) return v.ahead?.(anticipate(key,v.pixel));
      if(key==='clod' && accelerated(v.pixel) && composite.draw(c,v,dpr)) return;
      if(field.paint) {
        c.save();field.paint(c,v,dpr,alpha);c.restore();
        return;
      }
      const {size,layers,parts,sample,redraw,openings,resolution}=field.get(),phase=field.phase;
      // A placed child is a single sample centred inside its parent
      // outline. Its finer materials still share world coordinates.
      const centre=pose?.local(0,0);
      const x=centre ? size/2+centre.u : mod(v.min.x*1e6+w/(2*k)+phase,size);
      const y=centre ? size/2+centre.v : mod(v.min.y*1e6+h/(2*k)+phase,size);
      const cs=pose?.cs ?? 1,sn=pose?.sn ?? 0;
      // Neighbouring repeats must own whole pixels. Rounded screen
      // bounds also avoid precision loss at atomic magnification.
      function clipTile(tx,ty) {
        const l=Math.max(0,Math.round(tx)),t=Math.max(0,Math.round(ty));
        const r=Math.min(w,Math.round(tx+k*size)),b=Math.min(h,Math.round(ty+k*size));
        c.resetTransform();c.beginPath();c.rect(l,t,r-l,b-t);c.clip();
      }
      const left=pose?0:Math.floor((x+x0)/size),right=pose?0:Math.floor((x+x1)/size);
      const top=pose?0:Math.floor((y+y0)/size),bottom=pose?0:Math.floor((y+y1)/size);
      function base(blend=alpha) {
        // Once one texel spans more than a screen pixel, use the same
        // vector paths at display resolution, even inside rotated hosts.
        if(size*k>resolution*1.25 && blend===1) {
          for(let i=left;i<=right;i++) for(let j=top;j<=bottom;j++) {
            c.save();c.globalAlpha=1;
            const tx=w/2-k*(x*cs-y*sn-i*size),ty=h/2-k*(x*sn+y*cs-j*size);
            if(!pose) clipTile(tx,ty);
            c.setTransform(k*cs,k*sn,-k*sn,k*cs,tx,ty);
            redraw(c,k,v,dpr);
            c.restore();
          }
          return;
        }
        const image=sample(size*k),scale=size*k/image.width;
        const pattern=c.createPattern(image,'repeat');
        pattern.setTransform(new DOMMatrix([scale*cs,scale*sn,-scale*sn,scale*cs,
          w/2-k*(x*cs-y*sn),h/2-k*(x*sn+y*cs)]));
        c.save();c.globalAlpha=blend;c.fillStyle=pattern;c.fillRect(0,0,w,h);c.restore();
      }
      if(!layers.some(z=>opacity(fields[z.next],v.pixel))) {
        if(v.ahead && layers.length) {
          const child=layers.findLast(z=>!z.path || probe.isPointInPath(z.path,x,y));
          if(child) v.ahead(anticipate(child.next,v.pixel));
        }
        return base();
      }
      const single=left===right && top===bottom;
      if(!single) base();
      const repeats=(right-left+1)*(bottom-top+1);
      if(repeats>8 && size*k<=resolution && throughGaps(field,layers,openings)) return;
      for(let i=left;i<=right;i++) for(let j=top;j<=bottom;j++) {
        const u=x-i*size,t=y-j*size;
        const l=pose?x0:Math.max(-u,x0),r=pose?x1:Math.min(size-u,x1);
        const a=pose?y0:Math.max(-t,y0),b=pose?y1:Math.min(size-t,y1);
        const dx=(l+r)/2,dy=(a+b)/2,radius=Math.hypot(r-l,b-a)/2;
        const cx=u+dx*cs+dy*sn,cy=t+dy*cs-dx*sn;

        // Cull front to back, then paint in the original depth order.
        const visible=[];
        for(let m=layers.length-1;m>=0;m--) {
          const {path,next,frame}=layers[m];
          if(frame && Math.hypot(cx-frame.x,cy-frame.y)>radius+fields[next].size/Math.SQRT2) continue;
          // For a large view, clipping is cheaper than stroking the
          // entire contour to test for a possible intersection.
          // The outline of a placed sample can be much smaller than
          // its tile. A stroke wider than its minor axis can miss even
          // the centre of an ellipse. Keep its exact clip at this scale.
          const where=path && radius>(frame?fields[next].size*.09:size*.15) ? 0 : relation(path,cx,cy,radius);
          if(where<0) continue;
          visible.push({mask:where?null:path,next,frame});
          if(where===1) break;
        }
        const back=visible.at(-1);
        if(single && (!back || back.mask || !opaque(fields[back.next]))) base();
        let painted=false;
        for(const {mask,next,frame} of visible.reverse()) {
          const active=opacity(fields[next],v.pixel);
          if(!active && !painted) continue;
          c.save();
          if(!single || mask) {
            if(!single) clipTile(w/2-k*u,h/2-k*t);
            if(mask) {
              c.setTransform(k*cs,k*sn,-k*sn,k*cs,w/2-k*(u*cs-t*sn),h/2-k*(u*sn+t*cs));
              c.clip(mask);
            }
            c.resetTransform();
          }
          // Restore surface colour under a partially resolved foreground.
          if(painted && !opaque(fields[next])) base();
          if(active) {
            if(next==='organelle') {
              section(c,v,dpr,false,{x:u,y:t,patch:parts});
              if(active<1) base(1-active);
            } else if(frame) {
              const x=frame.x-u,y=frame.y-t;
              draw(next,l,a,r,b,placement(x*cs-y*sn,x*sn+y*cs,frame.phi+(pose?.phi ?? 0)));
            } else draw(next,l,a,r,b);
            painted=true;
          }
          c.restore();
        }
      }
    }
    draw(key);
  }
  const api={tile,fields,host,polygon,oval,tau,random,mod};
  // The tile already contains the bodies of the organelles. Reveal the
  // detailed models when their membranes and folds begin to resolve.
  fields.organelle={pitch:.031};
  api.threads=forestBiology(api);
  forestGeology(api);
  forestChemistry(api,leaf);
  leafSectionFields(api);
  const composite=fieldComposite(fields,'clod','pores','siliceous');
  const accelerated=pixel=>composite.status==='ready' && pixel>=.3e-6 && pixel<=1.1e-6;
  function atomicSite(field,x,y) {
    const focus=field.focus(x,y);
    return {x:focus.x-shift,y:focus.y-shift};
  }
  // The pebble has a dark grain boundary at the origin. Centre the
  // exposed rock example on a silicon site inside its central crystal.
  const silicon=atomicSite(fields.silicon,0),outcrop=atomicSite(fields.silicon,fields.pebble.size*500);
  // Anchor the living needle sample to a carbon in the nearest wax repeat.
  const needle=atomicSite(fields.waxChain,(1.11039+shift)*1e9,(4e-6+shift)*1e9);
  const soilOpacity=pixel=>opacity(fields.soil,pixel);
  return {inspect,paint,anticipate,fields,silicon,outcrop,needle,composite,accelerated,soilOpacity,get resident(){return tiles.size;}};
}
