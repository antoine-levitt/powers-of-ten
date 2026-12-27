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
  function tile(key,level,pitch,size,build,n=768) {
    let model;
    fields[key]={level,pitch,get(){return model??=makeTile(size,build,n);}};
  }
  function makeTile(size,build,n) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=n;
    const c=canvas.getContext('2d');
    c.scale(n/size,n/size);
    c.lineJoin=c.lineCap='round';
    const zones=[],parts={plastids:[],mitochondria:[],nuclei:[]};
    function zone(topic,next,path,separate=false) {
      // Merge adjacent masks with the same destination. Preserve overlap
      // order between different kinds of region.
      let z=zones.at(-1);
      if(separate || !path || !z?.path || z.topic!==topic || z.next!==next) {
        z={topic,next,path:path?new Path2D():null};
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
      if(list==='plastids') {
        c.save();c.clip(p);c.translate(x,y);c.rotate(t);
        for(let i=-2;i<=2;i++) for(let j=-1;j<=1;j++)
          fill(oval(i*a*.33,j*b*.46,.22,.12),'#22562a99');
        c.restore();
      }
      zone(type,'organelle',p);
    }
    build({c,size,zone,fill,stroke,radial,organelle});
    const sample=filteredImage(canvas);
    return {size,zones,parts,sample};
  }

  // A leaf and its surroundings have a common world origin. Shift the
  // fields into positive coordinates for shared water and solute repeats.
  const shift=.25;
  const local=p=>({x:p.x+shift,y:p.y+shift});
  function inspect(key,p,level,parent) {
    const point=local(p);
    let branch=key,hit=parent;
    const lineage=[];
    while(fields[branch] && level>=fields[branch].level) {
      const field=fields[branch];
      if(field.inspect) {
        hit=field.inspect(point,level,hit);
        break;
      }
      const {size,zones,parts}=field.get();
      const x=mod(point.x*1e6,size),y=mod(point.y*1e6,size);
      let z;
      for(let i=zones.length-1;i>=0;i--) {
        const item=zones[i];
        if(!item.path || probe.isPointInPath(item.path,x,y)) {z=item;break;}
      }
      if(!z) break;
      if(z.topic && z.topic!==hit.topic) {
        lineage.push(hit.title);
        hit=host(z.topic,[{name:hit.title,color:'#698661'}]);
      }
      if(z.next==='organelle') {
        if(level>=0) hit=leaf.inspectOrganelles(parts,x,y,false,point,level,hit.layers) ?? hit;
        break;
      }
      branch=z.next;
    }
    return {...hit,ground:true,origin:parent.title,lineage};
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
    const k=1e-6*dpr/v.pixel,r=Math.hypot(w,h)/(2*k);
    // Some borrowed renderers have their own fade or only paint
    // individual molecules. Keep the parent visible under those layers.
    const opaque=field=>opacity(field,v.pixel)===1 && v.pixel<=(field.opaqueAt??Infinity);
    function draw(key) {
      const field=fields[key],alpha=opacity(field,v.pixel);
      if(!alpha) return;
      if(field.paint) {
        c.save();field.paint(c,v,dpr,alpha);c.restore();
        return;
      }
      const {size,zones,parts,sample}=field.get();
      const x=mod(v.min.x*1e6+w/(2*k),size),y=mod(v.min.y*1e6+h/(2*k),size);
      function base() {
        const image=sample(size*k),scale=size*k/image.width;
        const pattern=c.createPattern(image,'repeat');
        pattern.setTransform(new DOMMatrix([scale,0,0,scale,w/2-x*k,h/2-y*k]));
        c.save();c.globalAlpha=alpha;c.fillStyle=pattern;c.fillRect(0,0,w,h);c.restore();
      }
      if(!zones.some(z=>opacity(fields[z.next],v.pixel))) return base();
      const left=Math.floor((x-w/(2*k))/size),right=Math.floor((x+w/(2*k))/size);
      const top=Math.floor((y-h/(2*k))/size),bottom=Math.floor((y+h/(2*k))/size);
      if(left===right && top===bottom) {
        // If a single opaque child covers the field, skip all its ancestors.
        for(let i=zones.length-1;i>=0;i--) {
          const z=zones[i],where=relation(z.path,x,y,r);
          if(where<0) continue;
          if(where===1 && opaque(fields[z.next])) {
            if(z.next==='organelle') section(c,v,dpr,false,{x,y,patch:parts});
            else draw(z.next);
            return;
          }
          break;
        }
      }
      base();
      // Cull front to back, then paint in the same order as the original
      // drawing. A partially resolved foreground needs its original colour
      // back underneath it. This also handles overlapping subpaths without
      // inverting their winding rule at crossings.
      for(let i=left;i<=right;i++) for(let j=top;j<=bottom;j++) {
        const u=x-i*size,t=y-j*size;
        const layers=[];
        for(let m=zones.length-1;m>=0;m--) {
          const {path,next}=zones[m];
          const where=relation(path,u,t,r);
          if(where<0) continue;
          layers.push({mask:where?null:path,next});
          if(where===1) break;
        }
        let painted=false;
        for(const {mask,next} of layers.reverse()) {
          const active=opacity(fields[next],v.pixel);
          if(!active && !painted) continue;
          c.save();
          c.setTransform(k,0,0,k,w/2-u*k,h/2-t*k);
          if(left!==right || top!==bottom) {
            c.beginPath();c.rect(0,0,size,size);c.clip();
          }
          if(mask) c.clip(mask);
          c.resetTransform();
          if(painted && !opaque(fields[next])) base();
          if(active) {
            if(next==='organelle') section(c,v,dpr,false,{x:u,y:t,patch:parts});
            else draw(next);
            painted=true;
          }
          c.restore();
        }
      }
    }
    draw(key);
  }
  const api={tile,fields,host,polygon,oval,tau,random,mod};
  fields.organelle={pitch:.24};
  api.threads=forestBiology(api);
  forestGeology(api);
  forestChemistry(api,leaf);
  return {inspect,paint,fields};
}
