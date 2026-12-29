// Shared house plan, in metres relative to the leaf on each table.
// The frame stores an absolute address, while molecular offsets stay local.
function neighbourhoodBlock(land,city,tree,crop,leaf,absolute) {
  function frame(span,origin=city.origin) {
    const {plan,style,lane,walk,crossing,code,occupied,diagonal,court,suburb}=origin.plan?origin:city.lot(origin);
    const opening=1-refinement(span,12,22);
    // Keep an unchanged local frame reusable throughout a pan or pinch.
    if(origin.kind==='block' && origin.span===span) return origin;
    return {x:origin.x,y:origin.y,plan,style,lane,walk,crossing,code,occupied,diagonal,court,suburb,kind:'block',focus:{x:0,y:0},opening,span};
  }
  const scene=terrain.scene;
  const closed=frame(24);
  const detail=leaf.floor?.detail;
  const visitor=picnicScene(leaf);
  const box=(x,y,w,h)=>({x,y,w,h});
  const lot=box(-9,-10,29,20);
  const gardenBeds=({left,end})=>[box(4,-8,6,9),box(4,2.2,6,5.8),box(-8,-8,12,4),
    box(-8,end,12,8-end),box(-8,-4,left+8,end+4)];
  const table=box(-1.32,-.5,2.24,1);
  const pot={...crop.stalk,r:.119};
  const within=(b,p)=>p.x>=b.x && p.x<b.x+b.w && p.y>=b.y && p.y<b.y+b.h;
  const overlap=(a,b)=>a.x+a.w>b.x && b.x+b.w>a.x && a.y+a.h>b.y && b.y+b.h>a.y;
  const covers=(a,b)=>within(a,b) && b.x+b.w<=a.x+a.w && b.y+b.h<=a.y+a.h;
  // Back to front, in the same metre frame as drawBlock. A surface
  // without a specimen keeps its own outline and stops at object scale.
  const interior=[];
  function part(title,material,colour,x,y,w,h) {
    const bounds=w ? box(x,y,w,h) : null;
    const item={bounds,material,colour,view:scene('room',title,'House','Living room')};
    if(!material) {
      item.view.note='Surface only';
      item.view.todo={note:'No microscopic sample for this surface.'};
    }
    if(bounds) interior.push(item);
    return item;
  }
  part('Wall',null,'#f7e9be',-5.6,-4,9.6,8);
  part('Floorboards','wood','#deb887',-5.32,-3.72,9.04,7.44);
  for(const x of [-4.8,-1.62,1.58]) part('Window',null,'#91c7ca',x,-3.97,1.65,.23);
  part('Bookshelf','wood','#73442f',-5.21,-3.37,.48,4.8);
  part('Books',null,'#99624d',-5.15,-3.29,.34,4.58);
  part('Rug','fabric','#b9543b',-4.37,-2.16,2.45,4.47);
  part('Sofa','fabric','#376b66',-4.5,-1.42,1.04,2.85);
  part('Cushion','fabric','#edd195',-4.39,-1.12,.43,.48);
  for(const x of [-.84,.42]) for(const dir of [-1,1]) {
    part('Chair','wood','#90563c',x-.22,dir*.77-.22,.44,.44);
    part('Seat cushion','fabric','#66938b',x-.2,dir*.77-.2,.4,.4);
    part('Chair back','wood','#493531',x-.25,dir*.99-.04,.5,.08);
  }
  part('Threshold','wood','#e8cfa6',3.7,1,.32,1.2);
  const doorPanel=part('Door','wood','#84552c');
  const angle=Math.atan2(.52,1.03),cs=Math.cos(angle),sn=Math.sin(angle);
  const doorPoint=p=>({x:(p.x-2.7)*cs+(p.y-1.66)*sn,y:(p.y-1.66)*cs-(p.x-2.7)*sn+.04});
  const rim=part('Plant pot',null,'#883f28');
  const other=part('Interior',null,'#d7b186');
  function fixture(p) {
    if(within(table,p)) return rim;
    if(within(box(0,0,1.16,.08),doorPoint(p))) return doorPanel;
    for(let i=interior.length-1;i>=0;i--)
      if(within(interior[i].bounds,p)) return interior[i];
    return other;
  }
  function minSpan(p) {
    if(p.site?.kind!=='block' || !p.site.occupied) return 0;
    if(!p.site.plan.hall && visitor.inside(p)) return visitor.minSpan(p);
    const key=city.parcel(p.site,p.x,p.y);
    if(key==='extension') return .85;
    if(key!=='roof') return 0;
    if(within(table,p)) {
      const d=Math.hypot(p.x-pot.x,p.y-pot.y);
      return d>=pot.r && d<.14 ? .028 : 0;
    }
    const item=fixture(p);
    return item.material ? 0 : .15;
  }
  const cotton=cottonSample(),patterns=picnicMaterials();
  // Centre a crossing on the furniture grid. The coarse weave and its
  // microscopic fibres use the same local coordinates at every scale.
  const halfPitch=cottonPitch('fabric')/2;
  const clothPoint=p=>({x:picnic.x+p.x+halfPitch,y:picnic.y+p.y+halfPitch});
  function sample(item,p,px,level) {
    const {view,material}=item;
    if(material==='fabric') {
      if(px<2.8e-7) return cotton.inspect(clothPoint(p),'fabric',px);
      if(px<.000084) return scene('fabric','Woven fabric','Living room',view.title);
    }
    if(material==='wood' && px<.00015) {
      const host=scene('wood','Wood','Living room',view.title);
      return px>1.3e-6 ? host : detail.inspect('wood',p,level,host);
    }
    return view;
  }
  const garden={...closed,x:closed.x+6,y:closed.y-2,habitat:'garden'};
  const single={...closed,habitat:'pot',single:true};
  const plantPoint=p=>({x:p.x,y:p.y,site:single});
  const gardenPoint=p=>({x:p.x-6,y:p.y+2,site:{...garden,plantings:p.site.plan.plantings}});
  function local(anchor,dx,dy,span) {
    const site=anchor.site;
    if(site && site.kind!=='block') return;
    const x=anchor.x-dx,y=anchor.y-dy;
    if(site?.occupied && x>=-10 && x<20 && y>=-13 && y<13)
      return visitor.select({x,y,site:frame(span,site)});
    const point=absolute({x,y,site});
    if(land.kind(point)!=='city') return;
    const origin=city.lot(point);
    // The street does not change renderer when the adjoining house
    // gives way to a park. Green ground still enters the tree model.
    if(!origin.occupied && city.habitat(point)==='garden') return;
    return visitor.select({x:x+((site?.x??0)-origin.x),y:y+((site?.y??0)-origin.y),site:frame(span,origin)});
  }
  const objects={
    roof:scene('roof','Roof','City','House'),
    house:scene('house','House','City','Residential block'),
    room:scene('room','Living room','City','House'),
    table:scene('table','Wooden table','House','Living room'),
    pot:scene('pot','Potted plant','Living room','Wooden table'),
    paving:scene('paving','Concrete paving','City','Residential block'),
    garden:scene('garden','Garden','City','Residential block'),
    street:scene('street','Street','Earth','City')
  };
  function surface(p) {
    if(!p.site.occupied || !within(lot,p)) return;
    if(!p.site.plan.hall && visitor.inside(p)) return 'picnic';
    const key=city.parcel(p.site,p.x,p.y);
    if(key==='roof') {
      if(!(p.site.opening>=.5)) return 'roof';
      if(within(table,p)) {
        const d=Math.hypot(p.x-pot.x,p.y-pot.y);
        return d<pot.r?'pot':d<.14?'room':'table';
      }
      return 'room';
    }
    return key;
  }
  function inspect(p,px,level) {
    const key=surface(p);
    if(!key) return city.inspect(p,px,level);
    if(key==='extension') return closedRoof(p.site.plan);
    if(key==='picnic') return visitor.inspect(p,px);
    if(key==='pot' && px<.00052) return crop.inspect(plantPoint(p),px,level);
    if(key==='garden' && px<.005) return tree.inspect(gardenPoint(p),px,level);
    if(key==='room') return px>.004 ? objects.room : sample(fixture(p),p,px,level);
    if(key==='table') return px>1.3e-6 ? objects.table :
      detail.inspect('wood',p,level,objects.table);
    if(px<city.surfacePixel && key!=='pot' && key!=='garden') return city.inspect(p,px,level);
    if(key==='roof' && p.site.plan.use) {
      const {use,storeys}=p.site.plan;
      return {...objects.roof,observation:use+' · '+storeys+' storeys'};
    }
    return objects[key];
  }
  function closedRoof(plan) {
    return {...objects.roof,title:plan.hall?plan.use:'Side roof',trail:['City',plan.use],
      note:'Roof only',todo:{note:'Only the exterior is modelled here.'}};
  }
  function woodContext(hit,parent,span) {
    if(hit?.topic==='lignin') return {...scene('lignin','Lignin','Wood','Secondary wall'),note:'Ring fragments'};
    if(span<50e-6 && hit?.topic==='woodWall') return scene('woodWall','Secondary wall',parent,'Wood');
    return scene('wood','Wood','Living room',parent);
  }
  function context(px,p,span,hit) {
    const key=surface(p);
    if(!key || span>36) return city.context(px,p,span,hit);
    if(key==='extension') return closedRoof(p.site.plan);
    if(key==='roof') return p.site.plan.use ? {...objects.house,note:p.site.plan.use} : objects.house;
    if(key==='picnic') return span>5.8 ? objects.garden : visitor.context(p,span,px,hit);
    if(key==='pot') {
      if(span>.55) return span>4?objects.room:objects.table;
      if(span>.09 || px>=.00011) return objects.pot;
      return {...crop.context(px,plantPoint(p),span,hit),leafParent:'Potted plant',groundParent:'Plant pot'};
    }
    if(key==='room') {
      if(span>1.6) return objects.room;
      const item=fixture(p);
      if(item.material==='fabric') {
        if(span<.00017) return cotton.context(clothPoint(p),'fabric',span);
        if(span<.045) return scene('fabric','Woven fabric','Living room',item.view.title);
      }
      if(item.material==='wood' && span<.072) return woodContext(hit,item.view.title,span);
      return item.view;
    }
    if(key==='table') {
      if(span>4) return objects.room;
      if(span<.001) return woodContext(hit,'Wooden table',span);
    } else if(key==='garden') {
      if(span<2.1) return tree.context(px,gardenPoint(p),span,hit);
    } else if(span<.2) return city.context(px,p,span,hit);
    return objects[key];
  }
  function* labels(c) {
    const site=c.centre.site;
    if(site.occupied && !site.plan.hall) yield* visitor.landmarks(c.centre,c.pixel);
    for(const [x,y] of [[0,0],[-.83,.21],[-2.2,2],[6,-2],[6,1.6],[13,-1]])
      yield {x,y,site};
  }
  const labelAt=(p,px,gaps,anchor)=>{
    const hit=inspect(p,px,leaf.stage(px));
    if(!visitor.labelVisible(anchor?.context,hit)) return;
    // Keep the entire lung label dot clear of the vessels crossing it.
    if(hit.topic==='lung') {
      const r=5*px;
      for(const [x,y] of [[r,0],[-r,0],[0,r],[0,-r]])
        if(inspect({...p,x:p.x+x,y:p.y+y},px,leaf.stage(px)).topic!=='lung') return;
    }
    if(hit.title===anchor?.context) return;
    if(anchor) anchor.detail=hit;
    return hit.title;
  };
  const stamps=new Map();
  // Unbuilt parcels also have to meet the road at the kerb.
  function openParcel(c,site,area) {
    if(!site.park && area) {
      c.save();c.beginPath();c.rect(-10,-13,20,26);c.clip();
      drawPaving(c,area);
      c.restore();return;
    }
    const key=site.park ? -1-(site.code%8) : -9;
    if(!stamps.has(key)) {
      const tile=document.createElement('canvas');
      tile.width=200;tile.height=260;
      const g=tile.getContext('2d');
      g.fillStyle=site.park?'#799350':'#c5bca9';g.fillRect(0,0,200,260);
      if(site.park) {
        for(const [u,v,radius] of parkGroves[site.code%8]) {
          const x=100+10*u,y=130+10*v,r=radius*10;
          for(let j=0;j<14;j++) {
            const a=j*2.4,t=Math.sqrt(j/14)*r*.77;
            g.fillStyle=j===0?'#34462673':Math.sin(a)+Math.cos(a)>0?'#416237':j%3?'#54753d':'#799341';
            g.beginPath();
            g.arc(x+(j?t*Math.cos(a):6),y+(j?t*Math.sin(a):8),j?r*.4:r,0,Math.PI*2);g.fill();
          }
        }
      } else {
        g.setTransform(10,0,0,10,100,130);
        drawPaving(g,box(-10,-13,20,26));
      }
      stamps.set(key,tile);
    }
    c.drawImage(stamps.get(key),-10,-13,20,26);
  }
  function tile(site) {
    const key=site.style*8+site.plan.variant*2+Number(site.suburb);
    if(stamps.has(key)) return stamps.get(key);
    if(stamps.size>=48) stamps.delete(stamps.keys().next().value);
    const stamp=document.createElement('canvas');
    const s=14;
    stamp.width=19*s;stamp.height=lot.h*s;
    const g=stamp.getContext('2d');
    g.setTransform(s,0,0,s,-lot.x*s,-lot.y*s);
    drawBlock(g,false,1/s,lot,site);

    stamps.set(key,stamp);
    return stamp;
  }
  // Keep the variable people separate from the much larger roof cache.
  const picnics=new Map();
  function lawnStamp(c,site) {
    const key=(figureId(site)*8+groupIndex(site))*4+(site.code>>>30);
    const b=visitor.box(site);
    if(!picnics.has(key)) {
      const tile=document.createElement('canvas');
      tile.width=Math.round(b.w/.05);tile.height=56;
      visitor.paint(tile.getContext('2d'),{pixel:.05},1,{x:b.x+b.w/2,y:b.y+b.h/2,site});
      picnics.set(key,tile);
    }
    c.drawImage(picnics.get(key),b.x,b.y,b.w,b.h);
  }
  function anticipate(px,p) {
    // The central parcel and its neighbours often share a house drawing.
    if(px>=.24 && px<.72) return ()=>{
      const site=city.lot(p);
      if(site.occupied) tile(site);
    };
    if(px>=.019 && px<.057 && p.site?.kind==='block' && surface(p)==='garden') return tree.warm;
  }
  function street(c,p,area,k,alpha,map,distant) {
    const {width:w,height:h}=city;
    const lots=[];
    let regional=false;
    for(let i=Math.floor((area.x+10)/w);i*w-10<area.x+area.w;i++)
      for(let j=Math.floor((area.y+13)/h);j*h-13<area.y+area.h;j++) {
        const x=i*w,y=j*h;
        const origin={x:p.site.x+x,y:p.site.y+y};
        if(land.kind(origin)!=='city') {regional=true;continue;}
        lots.push({x,y,site:city.lot(origin)});
      }
    // A cross street lies outside both house footprints. Complete the
    // parcels here instead of sampling an entire landscape behind them.
    if(regional || alpha<1) map(!regional);
    else {
      c.fillStyle='#c7b9a2';c.fillRect(0,0,c.canvas.width,c.canvas.height);
    }
    c.save();
    c.setTransform(k,0,0,k,-area.x*k,-area.y*k);
    c.globalAlpha=alpha;
    for(const {x,y,site} of lots) {
      c.save();c.translate(x,y);
      if(!site.occupied) openParcel(c,site,!x && !y && k>12 ? area : null);
      drawStreet(c,site);
      if(site.occupied && (x || y || distant)) {
        c.drawImage(tile(site),lot.x,lot.y,19,lot.h);
        if(!site.plan.hall) lawnStamp(c,site);
      }
      if(site.diagonal) drawDiagonal(c,site.diagonal);
      c.restore();
    }
    c.restore();
  }
  function paint(c,v,dpr,p,alpha,moving,child) {
    const px=v.pixel,k=dpr/px,w=c.canvas.width,h=c.canvas.height;
    const area=box(p.x-w/(2*k),p.y-h/(2*k),w/k,h/k);
    const lawn=visitor.box(p.site);
    const feather=Math.min(.21,px*60);
    if(p.site.occupied && !p.site.plan.hall && covers(lawn,box(area.x-feather,area.y-feather,area.w+2*feather,area.h+2*feather)))
      return visitor.paint(c,v,dpr,p,child);
    const outer=absolute(p);
    const normal=()=>c.setTransform(k,0,0,k,-area.x*k,-area.y*k);
    const clip=b=>{
      if(!covers(b,area)) {
        normal();c.beginPath();c.rect(b.x,b.y,b.w,b.h);c.clip();c.resetTransform();
      }
    };
    const close=1-refinement(px,.00021,.00147);
    const vector=1-refinement(px,.165,.24);
    const map=(underlay=false)=>{
      if(close) city.paint(c,v,dpr);
      if(close<1) land.paint(c,{...v,defer:null},dpr,outer,1-close,moving || underlay);
    };
    // Paint neighbouring lots too. Only the lot in focus needs the
    // full vector paths, the opening roof and sub-millimetre materials.
    const distant=!p.site.occupied || px>=.045 && !p.site.opening;
    if(!covers(lot,area) || distant) street(c,p,area,k,vector,map,distant);
    else if(vector<1) map();
    if(distant || !overlap(lot,area)) return;
    const {plan}=p.site;
    const on=plan.hall ? 0 : p.site.opening ?? 0;
    const room=box(p.site.plan.left,-4,4-p.site.plan.left,p.site.plan.end+4);
    const beds=plan.hall ? [] : gardenBeds(plan);
    if(p.site.suburb) beds.push(box(-9,-10,19,2),box(-9,8,19,2),box(-9,-8,1,16));
    const inBed=beds.some(b=>covers(b,area));
    const r=Math.hypot(area.w,area.h)/2;
    const potDistance=Math.hypot(p.x-pot.x,p.y-pot.y);
    const potVisible=on && potDistance<pot.r+r;
    const inPot=potVisible && potDistance+r<pot.r;
    const tableVisible=on && overlap(table,area);
    // At high magnification cull complete layers before building any
    // large paths. All surfaces use the original block axes.
    if(close===1 && !inBed && !(on && covers(room,area))) city.paint(c,v,dpr);
    if(close<1) {
      c.save();normal();
      c.globalAlpha=vector*(1-close);
      drawBlock(c,on,px,area,p.site);
      if(p.site.diagonal) drawDiagonal(c,p.site.diagonal);
      if(on>0 && on<1) {
        // Fade one opaque roof. Fading individual overlapping tiles would
        // make the roof seams opaque long after the room had appeared.
        const g=buffer(w,h);
        g.clearRect(0,0,w,h);
        g.save();g.setTransform(c.getTransform());
        drawBlock(g,false,px,area,p.site,true);
        g.restore();
        c.resetTransform();c.globalAlpha*=1-on;
        c.drawImage(g.canvas,0,0);
      }
      c.restore();
      if(close) {
        const g=buffer(w,h);
        city.paint(g,v,dpr);
        c.save();clip(lot);c.globalAlpha=close;c.drawImage(g.canvas,0,0);c.restore();
      }
    }
    if(px<.019 && beds.some(b=>overlap(b,area))) {
      c.save();
      if(!inBed) {
        normal();c.beginPath();
        for(const b of beds) if(overlap(b,area)) c.rect(b.x,b.y,b.w,b.h);
        c.clip();c.resetTransform();
      }
      const q=gardenPoint(p);
      const blend=1-refinement(px,.004,.019);
      if(blend<1) {
        const g=buffer(w,h);
        g.drawImage(c.canvas,0,0);
        tree.paint(g,{...v,defer:null},dpr,q,1,moving,child);
        c.globalAlpha=blend;c.drawImage(g.canvas,0,0);
      } else tree.paint(c,{...v,defer:null},dpr,q,1,moving,child);
      c.restore();
    }
    if(plan.wings) {
      // The wings shade the garden and keep their own footprint as
      // the main roof opens. Repaint after the close tree layer.
      c.save();normal();
      for(const wing of plan.wings) if(overlap(area,box(...wing))) drawWing(c,plan,wing);
      c.restore();
      if(plan.hall) return;
    }
    if(overlap(lawn,area)) {
      // Only a camera crossing the lawn's edge needs the blend. Keep
      // the blanket and figure opaque and let the two grass textures mix.
      const g=buffer(w,h);
      g.clearRect(0,0,w,h);
      g.save();visitor.paint(g,v,dpr,p,child);g.restore();
      g.save();g.globalCompositeOperation='destination-in';
      function fade(x,y,dx,dy,span) {
        const ramp=g.createLinearGradient(x,y,x+dx,y+dy);
        ramp.addColorStop(0,'transparent');ramp.addColorStop(feather/span,'black');
        ramp.addColorStop(1-feather/span,'black');ramp.addColorStop(1,'transparent');
        g.fillStyle=ramp;g.fillRect(0,0,w,h);
      }
      fade((lawn.x-area.x)*k,0,lawn.w*k,0,lawn.w);
      fade(0,(lawn.y-area.y)*k,0,lawn.h*k,lawn.h);
      g.restore();
      c.drawImage(g.canvas,0,0);
    }
    // At room scale retain all drawn details, including book spines and
    // window frames. Clip the microscopic samples to the same footprints
    // used for picking, including when a pan straddles two objects.
    if(on && close) {
      if(overlap(room,area) && !covers(table,area)) {
        c.save();clip(room);
        if(px>.000018) {
          c.save();normal();
          drawBlock(c,true,px,area,p.site);
          c.restore();
        } else {
          c.fillStyle=other.colour;c.fillRect(0,0,w,h);
        }
        const visible=interior.filter(item=>overlap(area,item.bounds));
        const first=visible.findLastIndex(item=>covers(item.bounds,area));
        const amount=1-refinement(px,.000018,.00026);
        const show=item=>{
          if(!item.material) {
            if(px<=.000018) {c.fillStyle=item.colour;c.fillRect(0,0,w,h);}
          } else if(item.material==='wood') {
            c.save();c.globalAlpha=amount;
            timber(c,area,k,w,h,item.colour);
            c.restore();
            detail.paint('wood',c,v,dpr,child.section);
          } else {
            c.save();c.globalAlpha=amount;c.fillStyle=item.colour;c.fillRect(0,0,w,h);c.restore();
            if(px>3.8e-7) {
              c.save();
              const scale=k*.001;
              const x=area.x+halfPitch,y=area.y+halfPitch;
              c.setTransform(scale,0,0,scale,-x*k,-y*k);
              patterns.fabric(c,scale);
              c.fillRect(x*1000,y*1000,w/scale,h/scale);
              c.restore();
            }
            if(px<1.55e-6) cotton.paint(c,clothPoint(p),'fabric',px,dpr);
          }
        };
        if(amount) for(const item of visible.slice(Math.max(first,0))) {
          c.save();clip(item.bounds);show(item);c.restore();
        }
        if(amount && overlap(area,box(2.64,1.6,1.15,.64))) {
          c.save();normal();c.translate(2.7,1.66);c.rotate(angle);
          c.beginPath();c.rect(0,-.04,1.16,.08);c.clip();c.resetTransform();
          show(doorPanel);c.restore();
        }
        c.restore();
      }
    }
    if(!tableVisible || px>.006) return;
    if(!inPot) {
      c.save();clip(table);
      if(close) {
        // The grain uses metres. Restore screen coordinates before
        // applying the microscopic pattern and its own transform.
        c.save();c.globalAlpha=close;
        timber(c,area,k,w,h);
        c.restore();
        detail.paint('wood',c,v,dpr,child.section);
      }
      if(on && potDistance<.14+r) {
        normal();c.fillStyle='#883f28';c.beginPath();c.arc(pot.x,pot.y,.136,0,Math.PI*2);c.fill();
        c.strokeStyle='#edaf71';c.lineWidth=.009;c.stroke();
      }
      c.restore();
    }
    if(potVisible) {
      c.save();
      if(!inPot) {
        normal();c.beginPath();c.arc(pot.x,pot.y,pot.r,0,Math.PI*2);c.clip();c.resetTransform();
      }
      crop.paint(c,{...v,defer:null},dpr,plantPoint(p),1,moving,child);
      c.restore();
    }
  }
  let layer;
  function buffer(w,h) {
    layer??=document.createElement('canvas');
    if(layer.width!==w || layer.height!==h) {layer.width=w;layer.height=h;}
    return layer.getContext('2d');
  }
  function timber(c,a,k,w,h,colour='#be8149') {
    c.fillStyle=colour;c.fillRect(0,0,w,h);
    if(k>400000) return;
    c.setTransform(k,0,0,k,-a.x*k,-a.y*k);
    // Keep fine streaks in the same planks as the broader grain.
    const spacing=.0029;
    for(let i=Math.floor(a.y/spacing)-4;i<(a.y+h/k)/spacing+4;i++) {
      const rand=sampleRandom(terrain.hash(i,73));
      const y=spacing*(i+.58*rand());
      const b=y+.009*Math.sin(i*.08),d=y+.004*Math.cos(i*.11);
      const n=k*spacing>3?12:2;
      for(let j=0;j<n;j++) {
        const shift=(rand()-.5)*spacing;
        c.lineWidth=j ? .000035+rand()*.00014 : .00037+rand()*.00085;
        c.strokeStyle=j ? rand()<.6?'#5c240b29':'#ffeba02d' :
          i%4?'#783a1b47':'#ffdf9470';
        c.beginPath();c.moveTo(-6,y+shift);
        c.bezierCurveTo(-3,b+shift+.0007*rand(),0,d+shift,4,y+shift*.65);
        c.stroke();
      }
    }
  }
  return {frame,local,surface,minSpan,objects,context,inspect,paint,anticipate,labels,labelAt,maxLabelPixel:.09,
    previewBudget:px=>px<.0001?360000:undefined,localLabels:true,raster:px=>px>.0001};
}

// Roads occupy the full 30 × 26 m parcel. The first and last three
// metres join the neighbouring row. Keep paint out of the junction.
function streetTree(c,x,y,r) {
  for(const [dx,dy,size,colour] of [[.28,.4,1,'#34423477'],[0,0,1,'#416343'],
    [-.16,-.15,.82,'#5d803f'],[-.27,-.28,.55,'#849b49'],[.36,.1,.36,'#6e9340']]) {
    c.beginPath();c.arc(x+dx*r,y+dy*r,r*size,0,2*Math.PI);c.fillStyle=colour;c.fill();
  }
}

function drawDiagonal(c,code) {
  c.save();
  c.beginPath();c.rect(-10,-13,30,26);c.clip();
  c.beginPath();c.moveTo(-14,diagonalY(code,-14));c.lineTo(24,diagonalY(code,24));
  c.strokeStyle='#c9be9e';c.lineWidth=8;c.stroke();
  c.strokeStyle='#5b6164';c.lineWidth=7.6;c.stroke();
  c.setLineDash([2.6,2.7]);c.strokeStyle='#f3eacc';c.lineWidth=.14;c.stroke();
  c.restore();
}

function drawStreet(c,{lane,walk,north,crossing,court,park,code}) {
  const box=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
  const paint='#eee5c3',road='#626568';
  const pad=.6/c.getTransform().a;
  if(court) {
    box(10,-13,10,26,'#85a559');
    if(Math.abs(court)!==4) {
      c.save();c.beginPath();c.rect(10,-13,10,26);c.clip();
      const last=Math.abs(court)===3?0:14;
      c.beginPath();
      for(let t=-14;t<=last;t++) {
        const y=t*Math.sign(court);
        c.lineTo(courtX(court,y),y);
      }
      for(const [w,col] of [[6.2,'#dcd1b3'],[5,'#707271']]) {
        c.lineWidth=w;c.strokeStyle=col;c.stroke();
      }
      if(!last) {
        c.beginPath();c.arc(15,0,4.85,0,Math.PI*2);
        c.fillStyle='#707271';c.fill();c.lineWidth=.25;c.strokeStyle='#dcd1b3';c.stroke();
      }
      c.restore();
    }
  } else if(!walk && lane) {
    box(12.5,-13-pad,5,26+2*pad,'#707271');
    for(const x of [12.5,17.4]) box(x,-13,.1,26,'#aaa59a');
  } else if(!walk) {
    box(10,-13-pad,10,26+2*pad,road);
    box(10,-13,.2,26,'#d7cdb5');box(10.2,-13,.1,26,'#44444a');
    for(let i=-8;i<(crossing?6:12);i+=4) box(14.94,i,.12,2.1,paint);
    if(crossing) for(let i=0;i<10;i++) box(10.7+i*.89,6.65,.51,2.8,'#e7e4d9');
  }
  if(park && walk) box(10,-13,10,26,'#799350');
  if(court || lane || walk) {
    for(let i=0;i<4;i++) {
      const tree=avenueTree({walk,court,code},i);
      if(tree) streetTree(c,...tree);
    }
  }
  for(const end of [-1,1]) {
    if(!(end<0?north:crossing)) continue;
    box(-10-pad,end<0?-13-pad:10,30+2*pad,3+pad,road);
    box(-10,end<0?-10.13:10,19.95,.13,'#c9bdab');
    for(let x=-10;x<8;x+=4) box(x,end*13-.065,2.1,.13,paint);
  }
}

function drawPaving(c,area) {
  const box=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
  const colours=['#d6cbb7','#e4dac7','#ded3bf'];
  for(let i=Math.floor(Math.max(-13,area.y)/.4);i*.4<Math.min(13,area.y+area.h);i++) {
    const shift=(i&1)*.3,y=i*.4;
    for(let j=Math.floor((Math.max(-10,area.x)+shift)/.6);j*.6-shift<Math.min(12.5,area.x+area.w);j++) {
      const x=j*.6-shift;
      box(x,y,.6,.4,'#a19887');
      box(x+.009,y+.009,.58,.38,colours[terrain.hash(i,j)%3]);
      box(x+.01,y+.012,.575,.012,'#f5eddb');
    }
  }
}

// Small fittings need a visible rim and a cast shadow even at block scale.
function roofGlass(c,x,y,w,h) {
  c.save();c.translate(x,y);
  c.fillStyle='#37282166';c.fillRect(.12,.17,w,h);
  c.fillStyle='#fff0d4';c.fillRect(0,0,w,h);
  c.fillStyle='#5690a2';c.fillRect(.08,.08,w-.16,h-.16);
  c.fillStyle='#bce1e4';c.beginPath();c.moveTo(.08,.08);c.lineTo(w*.79,.08);
  c.lineTo(.08,h*.82);c.fill();
  c.fillStyle='#fff9e7';c.fillRect(w/2-.035,.06,.07,h-.12);
  c.restore();
}
function roofFan(c,x,y) {
  c.save();c.translate(x,y);
  c.fillStyle='#39313766';c.fillRect(-.45,-.37,1.24,1.24);
  c.fillStyle='#f6f2e3';c.fillRect(-.62,-.62,1.24,1.24);
  c.fillStyle='#5e737a';c.beginPath();c.arc(0,0,.51,0,Math.PI*2);c.fill();
  c.fillStyle='#c2d2cd';
  for(let i=0;i<5;i++) {
    c.rotate(Math.PI*2/5);
    c.beginPath();c.moveTo(0,0);c.lineTo(.33,-.24);c.quadraticCurveTo(.59,.04,.32,.13);c.fill();
  }
  c.fillStyle='#faf8e6';c.beginPath();c.arc(0,0,.12,0,Math.PI*2);c.fill();
  c.restore();
}

// Building plan in the same metres as the footprints used for picking.
function drawBlock(c,open,px,area,site,roofOnly=false) {
  const {style,plan}=site;
  const {left,end}=plan;
  const box=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
  const disc=(x,y,r,fill)=>{c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
  const line=(x,y,u,v,d,color)=>{
    c.strokeStyle=color;c.lineWidth=d;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  };
  const rect=(x,y,w,h,fill,edge,d)=>{
    box(x,y,w,h,fill);c.lineWidth=d;c.strokeStyle=edge;c.strokeRect(x,y,w,h);
  };
  const roof=(x,y,w,h)=>{
    const shade=style===10 ? 5.2 : style===11 ? 2.4 : style===4 ? 1.9 : style===5 ? 1.1 : .52;
    box(x+shade*.7,y+shade,w,h,'#503a3290');
    if(style>=8) {
      drawWing(c,plan,[x,y,w,h]);
      return;
    }
    if(style===4 || style===5) {
      const shop=style===5;
      rect(x+.11,y+.11,w-.22,h-.22,shop?'#d9cdb9':'#8a9e9c','#ede8da',.22);
      for(let j=1;j<h-1;j++) line(x+.3,y+j,x+w-.3,y+j,.023,'#47545977');
      // Roof access, light wells and a row of extractor fans.
      rect(x+.7,y+1,2.6,3.8,'#647177','#f2e7d4',.16);
      rect(x+1.6,y+1.3,1.3,2.8,'#a8c2c7','#384757',.09);
      for(let u=5;u<w-1.6;u+=1.9) roofFan(c,x+u,y+1.65);
      const n=Math.floor((w-1.5)/2.8);
      for(let j=0;j<n;j++) {
        const u=x+.64+j*2.8;
        rect(u,y+h-2.85,2.52,1.86,'#28486a','#e4e6d9',.1);
        for(let i=1;i<4;i++) box(u+i*.63,y+h-2.85,.042,1.86,'#98b9d1');
        box(u,y+h-1.94,2.52,.04,'#98b9d1');
      }
      if(shop) for(let j=0;j<Math.floor((h-1)/.4);j++)
        box(x+w-.95,y+.5+j*.4,.92,.4,j%2?'#b04732':'#f6e2b2');
      return;
    }
    if(style===6 || style===7) {
      const slate=style===6;
      box(x,y,w,h,slate?'#546674':'#98512d');
      box(x,y,w/2,h,slate?'#899aa7':'#d78344');
      for(let j=.24;j<h;j+=.24) box(x,y+j,w,.032,'#3a303863');
      for(let i=.24;i<w;i+=slate?.52:.22) box(x+i,y,.044,h,'#ffecdb57');
      box(x+w/2-.14,y,.28,h,slate?'#46515b':'#743626');
      box(x+w/2-.1,y,.08,h,'#ecdaba');
      if(plan.variant===0) roofGlass(c,x+w*.25-.52,y+h*.54,1.04,1.36);
      else if(plan.variant===2) {
        box(x+w*.68+.27,y+1.54,.8,.8,'#3f291e88');
        rect(x+w*.68,y+1.22,.7,.7,'#713e32','#f3d9b2',.14);
      }
      return;
    }
    if(style===2) {
      rect(x+.1,y+.1,w-.2,h-.2,'#bdb59f','#f3e8cf',.2);
      for(let i=1;i<w-1;i++) line(x+i,y+.3,x+i,y+h-.3,.026,'#918f84');
      roofFan(c,x+1.7,y+1.7);
      if(plan.variant%2) roofFan(c,x+3.46,y+1.7);
      roofGlass(c,x+w-3.1,y+h-2.6,1.85,1.22);
      return;
    }
    if(style===1) {
      box(x,y,w,h,'#425365');box(x,y,w,h/2,'#7c93a2');
      for(let i=.18;i<w;i+=.39) box(x+i,y,.05,h,'#b7c3ca');
      box(x,y+h/2-.07,w,.16,'#b1b8c2');
      box(x+1.3,y+h/2+.68,6.2,2.64,'#2d3747');
      for(let i=0;i<6;i++) for(let j=0;j<2;j++)
        rect(x+1.1+i,y+h/2+.48+j*1.27,.99,1.25,'#253c60','#99b9d1',.049);
      return;
    }
    box(x,y,w,h,'#693e33');
    c.save();c.beginPath();c.rect(x+.06,y+.06,w-.12,h-.12);c.clip();
    for(let i=0;i<Math.ceil(h/.25);i++) {
      const row=y+i*.25;
      for(let j=0;j<w/.34+1;j++) {
        const col=x+j*.34-(i%2)*.17;
        box(col,row,.34,.25,i<h*2?'#a95435':'#763b30');
        box(col,row,.312,.219,(i+2*j)%5?(i<h*2?'#db8352':'#b75f42'):(i<h*2?'#e5925a':'#c96a44'));
        box(col+.025,row,.036,.219,'#ffb87780');
      }
    }
    c.restore();
    box(x,y+h/2-.095,w,.21,'#78382a');box(x,y+h/2-.1,w,.14,'#f1ac6d');
    if(style===3) {
      box(x,y,w,h,'#6e201e60');
      if(plan.variant!==1) roofGlass(c,x+w*.55,y+1.5,1.22,1.52);
    }
    box(x+.88,y+1.06,.87,.82,'#65332399');
    rect(x+.7,y+.82,.66,.62,'#422f29','#edc596',.109);
  };
  if(roofOnly) return roof(left,-4,4-left,end+4);
  c.save();
  c.beginPath();c.rect(-9,-10,29,20);c.clip();
  box(-9,-12,29,24,'#c7b9a2');
  drawPaving(c,area);
  drawStreet(c,site);
  if(plan.hall) {
    drawWing(c,plan,plan.wings[0]);c.restore();return;
  }
  if(site.suburb) box(-9,-10,19,20,'#88a45b');
  box(-8,-8,18,16,'#7f9957');
  for(let i=0;i<620;i++) {
    const h=terrain.hash(i,41);
    disc(-7.93+17.83*(h&65535)/65536,-7.95+15.85*(h>>>16)/65536,.03+(h%13)*.009,
      i%3?'#a8b96266':'#44693560');
  }
  for(let i=0;i<10;i++) {
    box(4+i*.6,1,.6,1.2,'#aea486');
    for(let j=0;j<3;j++) box(4.015+i*.6,1.015+.4*j,.567,.369,'#e1cfad');
  }
  for(const [x,y,r] of plan.plantings) {
    disc(x+.35,y+.42,r,'#33432a88');
    for(let j=0;j<42;j++){
      const a=j*2.39,b=Math.sqrt(j/42)*r*.79;
      disc(x+Math.sin(a)*b,y+Math.cos(a)*b,r*(.27+.11*Math.cos(4*a)),
        ['#355f41','#527840','#699045','#779846','#8ba651'][Math.max(0,Math.min(4,Math.floor(2-b*(Math.sin(a)+Math.cos(a))/r*1.6+j%2)))]);
    }
  }
  if(plan.wings) for(const wing of plan.wings) drawWing(c,plan,wing);
  if(!open) roof(left,-4,4-left,end+4);
  else {
    if(style || left< -5.6 || end>4) {
      rect(left+.1,-3.9,3.8-left,end+3.8,'#d7b186','#6e523f',.2);
      if(end>4) {
        rect(-3,4.35,4.6,end-4.7,'#8eada3','#fbdda0',.09);
        for(let i=-2.6;i<1.6;i+=.46) box(i,4.45,.04,end-4.9,'#49685d');
      }
    }
    box(-5.6,-4,9.6,8,'#534139');
    box(-5.54,-3.94,9.48,7.88,'#f7e9be');
    box(-5.35,-3.75,9.1,7.5,'#564237');
    box(-5.32,-3.72,9.04,7.44,'#be8759');
    for(let i=0;i<31;i++){
      const y=-3.72+.24*i;
      box(-5.32,y,9.04,.225,['#deb887','#d6ae81','#dfbb91','#edcb95'][terrain.hash(20,i)%4]);
      for(let j=0;j<4;j++) box(-5.3+j*2.48+(i%3)*.65,y,.012,.23,'#ba8b5b');
    }
    box(3.7,1,.32,1.2,'#e8cfa6');
    line(3.73,2.18,2.7,1.66,.08,'#84552c');
    for(const x of [-4.8,-1.62,1.58]){
      rect(x,-3.97,1.65,.23,'#91c7ca','#725141',.043);
      line(x,-3.85,x+1.65,-3.85,.035,'#f2fcff');
      box(x+.8,-3.96,.052,.23,'#725141');
    }
    // Shelves, a reading rug and a sofa.
    rect(-5.21,-3.37,.48,4.8,'#73442f','#613a26',.06);
    for(let i=0;i<56;i++) box(-5.15,-3.29+i*.082,.28+.06*Math.sin(i),.071,
      ['#b77840','#6b9390','#edcd8c','#9e4f32','#54697f'][terrain.hash(i,73)%5]);
    rect(-4.37,-2.16,2.45,4.47,'#bd6743','#9b462e',.05);
    rect(-4.17,-1.96,2.05,4.07,'#b9543b','#f4c27c',.06);
    for(let i=0;i<8;i++) for(let j=0;j<4;j++){
      c.save();c.translate(-3.89+j*.5,-1.7+i*.5);c.rotate(Math.PI/4);
      box(-.115,-.115,.23,.23,(i+j)%2?'#e7ae65':'#f1d0a4');c.restore();
    }
    box(-4.37,-1.25,1.05,2.88,'#542c2790');
    rect(-4.5,-1.42,1.04,2.85,'#376b66','#294d49',.052);
    for(let i=0;i<3;i++) rect(-4.24,-1.23+i*.82,.73,.794,'#76a996','#426e63',.035);
    rect(-4.39,-1.12,.43,.48,'#edd195','#b79058',.024);
    for(const x of [-.84,.42]) for(const dir of [-1,1]) {
      rect(x-.22,dir*.77-.22,.44,.44,'#90563c','#5b382b',.025);
      box(x-.2,dir*.77-.2,.4,.4,'#66938b');box(x-.25,dir*.99-.04,.5,.08,'#493531');
    }
    box(-1.21,-.37,2.24,1,'#49332480');
    rect(-1.32,-.5,2.24,1,'#bc7e49','#714327',.039);
    for(let i=0;i<9;i++) box(-1.3,-.47+i*.106,2.2,.009,'#935831');
    if(px>.006) {
      disc(0,0,.137,'#cf7747');disc(0,0,.116,'#663d27');
      for(let i=0;i<9;i++) disc(.05*Math.cos(i*.7),.05*Math.sin(i*.7),.034,i%2?'#668c38':'#a3b746');
    }
  }
  c.restore();
}

// Roof modules share a local metre grid with the regional sampler.
function drawWing(c,plan,[x,y,w,h]) {
  c.save();c.translate(x,y);
  c.beginPath();c.rect(0,0,w,h);c.clip();
  const box=(x,y,w,h,colour)=>{c.fillStyle=colour;c.fillRect(x,y,w,h);};
  box(0,0,w,h,'rgb('+plan.roof.join(',')+')');
  if(plan.hall) {
    // Sawtooth skylights and transverse roof seams.
    for(let i=0;i<5;i++) {
      const u=i*w/5;
      box(u,0,.8,h,'#426073');box(u+.12,0,.58,h,'#91bfcc');
      box(u+.82,0,2.44,h,'#ced4cf');box(u+.82,0,.14,h,'#f9f9e1');
      for(let v=0;v<h;v+=1.17) box(u,v,3.4,.046,'#44576499');
      for(let v=0;v<h;v+=4.68) box(u,v,3.4,.13,'#58616a');
    }
  } else if(plan.flat) {
    const tower=plan.storeys>=10;
    box(.22,.22,w-.44,h-.44,tower?'#597888':'#aaaba2');
    box(.38,.38,w-.6,h-.6,tower?'#96b2bd':'#d5d3c9');
    for(let i=1;i<w;i+=1.02) box(i,.25,.035,h-.5,'#36415250');
    if(w>7 && h>5) {
      box(1.58,1.8,w*.33,h*.44,'#31445096');
      box(.9,.96,w*.33,h*.44,'#627480');
      box(1.1,1.15,w*.33-.4,h*.44-.4,'#e3dfce');
      for(let i=0;i<3;i++) box(1.32,1.5+i*.62,w*.33-.86,.33,'#5e8188');
    }
    if(w>3) for(let v=1.38;v<h-1;v+=3.8) roofFan(c,w-1.46,v);
  } else {
    // Hip roofs. Keep the ridge parallel to the long side of a wing.
    c.save();
    const rotated=h>w;
    if(rotated) {c.translate(w,0);c.rotate(Math.PI/2);[w,h]=[h,w];}
    const m=h/2,inset=Math.min(w*.38,m);
    box(0,0,w,m,'#ffd39757');box(0,m,w,m,'#4e283754');
    for(let i=0;i<w;i+=.28) box(i,0,.03,h,'#ffde9840');
    for(let j=0;j<h;j+=.26) box(0,j,w,.04,'#5d332953');
    for(const sign of [-1,1]) {
      const end=sign===1?0:w;
      c.beginPath();c.moveTo(end,0);c.lineTo(end+sign*inset,m);c.lineTo(end,h);
      c.fillStyle=sign===1?'#ffe5ab38':'#4a1f2e54';c.fill();
      c.strokeStyle='#ffddb7aa';c.lineWidth=.12;c.stroke();
    }
    box(inset,m-.11,w-2*inset,.22,'#77413a');
    box(inset,m-.11,w-2*inset,.09,'#f9d29d');
    if(h>4) {
      if(w>9 && plan.variant%2===0) roofGlass(c,w*.5-.55,m+.55,1.1,.94);
      box(w-inset-.28,m-.83,.78,.85,'#50353688');
      box(w-inset-.56,m-1.17,.73,.77,'#f4cb9c');
      box(w-inset-.42,m-1.03,.45,.49,'#54342e');
    }
    c.restore();
    if(rotated) [w,h]=[h,w];
  }
  c.lineWidth=.21;c.strokeStyle='#443d3f';c.strokeRect(0,0,w,h);
  c.restore();
}
