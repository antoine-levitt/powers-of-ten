// A field is a drawing in µm with named regions. Each region can resolve
// into a different field. The same paths drive rendering and inspection.
// Only the visible branch needs to construct its detailed geometry.
function forestFields(leaf) {
  const tau=Math.PI*2;
  const fields={}, probe=document.createElement('canvas').getContext('2d');
  const mod=(a,n)=>a-n*Math.floor(a/n);
  const title=forestNames;
  const host=(topic,layers)=>({topic,title:title[topic],layers});
  function polygon(points) {
    const p=new Path2D();
    for(const [x,y] of points) p.lineTo(x,y);
    p.closePath();
    return p;
  }
  function oval(x,y,a,b=a,t=0) {
    const path=new Path2D();
    path.ellipse(x,y,a,b,t,0,tau);
    return path;
  }
  function random(seed) {
    return ()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296;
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
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=n;
    const c=canvas.getContext('2d');
    c.scale(n/size,n/size);
    c.lineJoin=c.lineCap='round';
    const zones=[],parts={plastids:[],mitochondria:[],nuclei:[]};
    function zone(topic,next,path,{separate=false,frame}={}) {
      // Merge adjacent masks with the same destination. Preserve overlap
      // order between different kinds of region.
      let z=zones.at(-1);
      if(frame || z?.frame || separate || !path || !z?.path || z.topic!==topic || z.next!==next) {
        z={topic,next,frame,path:path?new Path2D():null};
        zones.push(z);
      }
      if(path) z.path.addPath(path);
    }
    function fill(p,color) {c.fillStyle=color;c.fill(p);}
    function stroke(p,color,w) {c.strokeStyle=color;c.lineWidth=w;c.stroke(p);}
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
        c.save();c.clip(p);c.translate(x,y);c.rotate(t);
        for(let i=-2;i<=2;i++) for(let j=-1;j<=1;j++)
          fill(oval(i*a*.33,j*b*.46,.22,.12),'#22562a99');
        c.restore();
      }
      zone(type,'organelle',p);
    }
    const redraw=build({c,size,zone,fill,stroke,radial,organelle});
    const sample=filteredImage(canvas);
    // Inspection distinguishes each organelle, but section() already
    // draws all of them in depth order. Clip it once to their union.
    const layers=[];
    for(const z of zones) {
      if(z.next!=='organelle') layers.push(z);
      else {
        if(layers.at(-1)?.next!=='organelle') layers.push({next:z.next,path:new Path2D()});
        layers.at(-1).path.addPath(z.path);
      }
    }
    return {size,zones,layers,parts,sample,redraw};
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
        lineage.push({title:hit.title,topic:hit.topic});
        hit=host(z.topic,[{name:hit.title,color:'#698661'}]);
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
  const opacity=(field,pixel)=>field?refinement(field.pitch*1e-6/pixel,.55,1.9):0;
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
    // Bounds are in micrometres relative to the viewport centre. A
    // nested repeat only visits the portion inside its parent tile.
    function draw(key,x0=-w/(2*k),y0=-h/(2*k),x1=-x0,y1=-y0,pose) {
      const field=fields[key],alpha=opacity(field,v.pixel);
      if(!alpha) return;
      if(key==='clod' && accelerated(v.pixel) && composite.draw(c,v,dpr)) return;
      if(field.paint) {
        c.save();field.paint(c,v,dpr,alpha);c.restore();
        return;
      }
      const {size,layers,parts,sample,redraw}=field.get(),phase=field.phase;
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
      function base(blend=alpha) {
        // Vector relief stays sharp between the last texture sample
        // and the first visible lattice. Repeat only the visible tiles.
        if(redraw && size*k>1800 && blend===1 && !pose) {
          const left=Math.floor((x+x0)/size),right=Math.floor((x+x1)/size);
          const top=Math.floor((y+y0)/size),bottom=Math.floor((y+y1)/size);
          for(let i=left;i<=right;i++) for(let j=top;j<=bottom;j++) {
            c.save();c.globalAlpha=1;
            const tx=w/2-k*(x-i*size),ty=h/2-k*(y-j*size);
            clipTile(tx,ty);
            c.setTransform(k,0,0,k,tx,ty);
            redraw(c);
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
      if(!layers.some(z=>opacity(fields[z.next],v.pixel))) return base();
      const left=pose?0:Math.floor((x+x0)/size),right=pose?0:Math.floor((x+x1)/size);
      const top=pose?0:Math.floor((y+y0)/size),bottom=pose?0:Math.floor((y+y1)/size);
      const single=left===right && top===bottom;
      if(!single) base();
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
          const where=path && radius>size*.15 ? 0 : relation(path,cx,cy,radius);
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
  const composite=fieldComposite(fields,'clod','pores','siliceous');
  const accelerated=pixel=>composite.status==='ready' && pixel>=.3e-6 && pixel<=1.1e-6;
  const focus=fields.silicon.focus;
  const silicon={x:focus.x-shift,y:focus.y-shift};
  const soilOpacity=pixel=>opacity(fields.soil,pixel);
  return {inspect,paint,fields,silicon,composite,accelerated,soilOpacity,get resident(){return tiles.size;}};
}
