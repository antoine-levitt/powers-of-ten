// The forest floor shares the leaf's metre coordinates. Keep the leaf
// origin fixed so that all existing molecular bookmarks stay exact.
const woodlandObjects=[
  // The anchors also register the microscopic samples in search.js.
  ['lichen','Lichen',253,808],['twig','Twig',378,909],
  ['cone','Pine cone',319,504],['acorn','Acorn',1091,302],
  ['pebble','Pebble',1101,711],['moss','Moss',271,116],
  ['needle','Pine needle',1247,427],['soil','Soil',567,377]
];

function forestFloor(leaf) {
  const {centre,blade}=leaf,unit=.00016;
  const world=(x,y)=>({x:centre.x+(x-768)*unit,y:centre.y+(y-512)*unit});
  const local=p=>({x:(p.x-centre.x)/unit+768,y:(p.y-centre.y)/unit+512});
  const anchors=new Map(woodlandObjects.map(([topic,,x,y])=>[topic,world(x,y)]));
  const names=new Map(woodlandObjects);
  let seed=9421;
  const art=forestArt(()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296,blade);
  const items=[];
  function patch(field,r,angle) {
    const {x,y}=anchors.get(field);
    art.object(items,field,x,y,r,angle);
  }
  patch('moss',44,.23);
  patch('pebble',20,-.44);
  const cone=anchors.get('cone'),nut=anchors.get('acorn');
  art.pineCone(items,cone.x,cone.y,.32,58);
  art.object(items,'acorn',nut.x+.0007,nut.y-.00095,12,.7);
  art.segment(items,world(-80,635),world(685,1092),14,8,0);
  patch('lichen',21,.39);
  art.pineNeedles(items,world(1214,446),-.41);
  // Register the first needle exactly on the search anchor.
  const needle=items.at(-2);
  needle.pose.x+=anchors.get('needle').x-needle.x;
  needle.pose.y+=anchors.get('needle').y-needle.y;
  const objects=items.map(({field,pose,path})=>{
    const {x,y}=local(pose),{cs,sn}=pose,k=pose.unit/unit;
    const mask=new Path2D();
    mask.addPath(path,new DOMMatrix([cs*k,sn*k,-sn*k,cs*k,x,y]));
    const topic=field==='cup'?'acorn':field;
    return {topic,title:names.get(topic),field,path:mask};
  }).reverse();
  objects.push({topic:'soil',title:'Soil',path:null});
  const coverage=modelCoverage({});
  const detail=forestFields(leaf);
  const sections=leafSections(leaf,detail);
  const test=document.createElement('canvas').getContext('2d');
  // At close range the model follows the air immediately around the
  // specimen. Elsewhere the ground remains the visible surface.
  const airPocket=new Path2D();
  airPocket.ellipse(768,512,151,226,0,0,2*Math.PI);
  const inAir=(x,y)=>test.isPointInPath(airPocket,x,y);
  function inspect(point,level=0) {
    return sections.inspect(point,level) ?? (blade.contains(point) ? leaf.inspect(point,level) : outside(point,level));
  }
  function outside(point,level) {
    const {x,y}=local(point);
    if(level>=-3 && inAir(x,y)) return leaf.inspect(point,level);
    const {topic,title,field}=objects.find(o=>!o.path || test.isPointInPath(o.path,x,y));
    const root={topic,title,ground:true,layers:[]};
    return detail.inspect(field??topic,point,level,root);
  }
  // The ground can be picked in detail once it dominates the drawing.
  const stage=pixel=>detail.soilOpacity(pixel)<.5 ? -4 : leaf.stage(pixel);
  function context(camera,sample) {
    const forest={title:'Forest floor',topic:'forest'};
    if(camera.z<-.16) return forest;
    if(sample.cut) return sections.context(camera,sample);
    if(sample.ground) {
      const span=camera.pixel*Math.min(camera.w,camera.h);
      if(span>=.032) return forest;
      if(sample.topic==='outside' && sample.originTopic==='moss') return {title:sample.title,topic:sample.topic};
      if(sample.topic==='vacuole' && span<5e-6) return {title:sample.title,topic:sample.topic};
      if(span<9e-6 && (sample.organelle || sample.fluid || sample.host || sample.wall))
        return leaf.context(camera,sample);
      if(sample.topic==='cotyledon' && span<.001) return {title:sample.title,topic:sample.topic};
      if(sample.topic==='wax' && span<35e-6) return {title:sample.title,topic:sample.topic};
      if(span<.001 && sample.lineage.length) return sample.lineage.at(-1);
      return {title:sample.origin,topic:sample.originTopic};
    }
    return leaf.context(camera,sample);
  }
  function labelAt(point,pixel,gaps,anchor) {
    if(blade.contains(point)) {
      if(anchor?.context==='Forest floor' && stage(pixel)===-4) {
        anchor.detail={title:'Leaf',topic:'blade',layers:[]};
        return 'Leaf';
      }
      const cut=sections.inspect(point,stage(pixel));
      if(cut) {
        if(pixel>1e-6) {
          if(anchor) anchor.detail=cut.cut;
          return cut.cut.title;
        }
        if(anchor) anchor.detail=cut;
        if(pixel>.22e-6 && !['xylem','phloem','chloroplast','leafAir'].includes(cut.topic)) return;
        return leaf.cellLabel(inspect,point,pixel,stage(pixel),gaps,anchor);
      }
      return leaf.labelAt(point,pixel,gaps,anchor);
    }
    const hit=outside(point,stage(pixel));
    if(!hit.ground) return leaf.labelAt(point,pixel,gaps,anchor);
    if(hit.todo) gaps?.add(hit.todo);
    if(anchor) anchor.detail=hit;
    if(hit.topic==='soil' && pixel<35e-6 || hit.topic==='betweenGas') return;
    if(hit.topic==='water' && pixel<.012e-9) return;
    if(hit.organelle && pixel>.4e-6) return;
    return hit.title.split(' · ')[0];
  }
  function* labelPoints(camera) {
    if(camera.pixel<=1.3e-6 && camera.pixel>5e-9) {
      yield* sections.cuts;
      const p=sections.cuts[0];
      yield {x:p.x,y:p.y+52e-6};
      yield {x:p.x+14.8e-6,y:p.y+48e-6};
    }
    if(camera.z<-.16) yield world(830,452);
    for(const p of anchors.values()) yield p;
    if(camera.z>=-.16 && Math.abs(camera.centre.x-centre.x)<leaf.width+camera.w*camera.pixel/2 &&
       Math.abs(camera.centre.y-centre.y)<leaf.height+camera.h*camera.pixel/2) yield* leaf.labelPoints(camera);
  }
  const extent={min:world(0,0),max:world(1536,1024)};
  const overview=(w,h)=>unit*Math.max(Math.min(1160/w,2520/h),Math.min(1536/w,1024/h));
  function previewBudget(pixel,point) {
    if(detail.accelerated(pixel) && inspect(point,-4).topic==='soil') return 1680000;
  }
  return {...leaf,sections,extent,overview,stage,coverage,inspect,labelAt,labelPoints,context,previewBudget,
    floor:{art,items,local,unit,airPocket,detail,objects,anchors}};
}

function forestRenderer(scene,section) {
  const {art,items,local,unit,airPocket,detail,objects}=scene.floor;
  const {blade}=scene;
  const probe=document.createElement('canvas').getContext('2d');
  const earth=art.groundPattern();
  const plate=document.createElement('canvas');
  plate.width=2304;plate.height=1792;
  const g=plate.getContext('2d');
  function drawItems(ctx,p,scale,w,h) {
    const radius=.003+Math.hypot(w,h)/(2*scale);
    ctx.save();
    for(const shift of [.0013,0]) {
      ctx.globalAlpha=shift?.34:1;
      for(const o of items) {
        if(Math.hypot(o.x-p.x,o.y-p.y)>radius+o.radius) continue;
        art.drawItem(ctx,o,p,scale,w,h,shift,0);
      }
    }
    ctx.restore();
  }
  drawItems(g,scene.centre,1/unit,plate.width,plate.height);
  const shadow=document.createElement('canvas');
  shadow.width=360;shadow.height=490;
  const c=shadow.getContext('2d');
  c.shadowColor='#080700dc';c.shadowBlur=14;c.shadowOffsetX=6;c.shadowOffsetY=11;
  const sw=blade.width/unit,sh=blade.height/unit;
  const stamp=()=>c.drawImage(blade.source,(shadow.width-sw)/2,(shadow.height-sh)/2,sw,sh);
  stamp();
  c.shadowColor='transparent';
  c.globalCompositeOperation='destination-out';stamp();
  return (ctx,viewport,dpr)=>{
    const {pixel,min}=viewport,k=dpr*unit/pixel;
    const {x,y}=local(min),{width:w,height:h}=ctx.canvas;
    const dx=-x*k,dy=-y*k;
    const r=Math.hypot(w,h)/k/2;
    const u=x+w/k/2,v=y+h/k/2;
    const distance=Math.hypot((u-768)/151,(v-512)/226);
    const air=refinement(unit/pixel,3.8,15);
    const inside=distance+r/151<1;
    const near=distance-r/151<1;
    ctx.save();ctx.resetTransform();
    function atmosphere() {
      ctx.fillStyle='#0a2827';ctx.fillRect(0,0,w,h);
      if(pixel<.5e-6) drawAir(ctx,viewport,dpr);
    }
    if(inside && air===1) {
      atmosphere();ctx.restore();return;
    }
    const dirt=ctx.createPattern(earth,'repeat'),scale=1.8*k;
    dirt.setTransform(new DOMMatrix([scale,0,0,scale,dx-154*k,dy-871*k]));
    ctx.fillStyle=dirt;ctx.fillRect(0,0,w,h);
    // Resolve the original silhouettes after the overview runs out of
    // pixels. Once every surface is microscopic the plate only adds light.
    if(k<=1.25) ctx.drawImage(plate,dx-384*k,dy-384*k,plate.width*k,plate.height*k);
    else if(pixel>6e-6) {
      const centre={x:min.x+w*pixel/(2*dpr),y:min.y+h*pixel/(2*dpr)};
      drawItems(ctx,centre,dpr/pixel,w,h);
    }
    if(near) ctx.drawImage(shadow,dx+(768-shadow.width/2)*k,dy+(512-shadow.height/2)*k,
      shadow.width*k,shadow.height*k);
    if(pixel<80e-6 && !inside) {
      // Only a narrow strip at a boundary needs two or more fields.
      // Keep mask coordinates local when a single object fills the view.
      probe.lineWidth=2*r+.01;
      const visible=[];
      for(const o of objects) {
        if(o.path && probe.isPointInStroke(o.path,u,v)) visible.push(o);
        else if(!o.path || probe.isPointInPath(o.path,u,v)) {
          visible.push({...o,path:null});
          break;
        }
      }
      // Compound silhouettes use nonzero winding. Subtracting them with
      // even-odd would let a twig show through overlapping lichen lobes.
      // Paint the visible stack back to front, just like the plate.
      for(const o of visible.reverse()) {
        ctx.save();
        ctx.setTransform(k,0,0,k,dx,dy);
        if(o.path) ctx.clip(o.path);
        if(near) {
          const mask=new Path2D();
          mask.rect(x-1,y-1,w/k+2,h/k+2);mask.addPath(airPocket);ctx.clip(mask,'evenodd');
        }
        ctx.resetTransform();
        detail.paint(o.field??o.topic,ctx,viewport,dpr,section);
        ctx.restore();
      }
      // Preserve the lighting and large-scale landmarks of the plate
      // until the microscopic drawings become clear.
      if(pixel>1e-6) {
        ctx.save();
        ctx.globalCompositeOperation='soft-light';
        ctx.globalAlpha=.78*refinement(unit/pixel,2,7)*(1-refinement(unit/pixel,15,160));
        ctx.drawImage(plate,dx-384*k,dy-384*k,plate.width*k,plate.height*k);
        ctx.restore();
      }
    }
    if(air && near) {
      if(!inside) {
        ctx.setTransform(k,0,0,k,dx,dy);ctx.clip(airPocket);ctx.resetTransform();
      }
      ctx.globalAlpha=air;atmosphere();
    }
    ctx.restore();
  };
}
