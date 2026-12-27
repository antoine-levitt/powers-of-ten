// The forest floor shares the leaf's metre coordinates. Keep the leaf
// origin fixed so that all existing molecular bookmarks stay exact.
const woodlandObjects=[
  // Topic, title, label anchor in the background plate, approximate outline,
  // in front-to-back order. The unbounded soil sits underneath.
  ['lichen','Lichen',253,808,
    'M106 766L163 738L183 719L241 729L231 770L310 793L326 836L280 878L214 848L159 800L120 797Z M418 921L447 896L484 935L436 944Z'],
  ['twig','Twig',378,909,
    'M0 598 Q130 714 271 799 T584 994 L627 997 L685 1024 H440 Q347 943 194 844 L0 688Z'],
  ['cone','Pine cone',319,504,
    'M184 569 Q170 490 230 449 L232 414 L274 421 L265 392 L303 391 Q318 321 346 399 Q365 352 401 387 L419 378 L410 424 Q472 412 442 464 Q477 502 429 504 L435 537 L410 542 Q436 569 396 584 Q392 633 371 623 Q322 664 262 648 Q197 664 184 569Z'],
  ['acorn','Acorn',1091,302,
    'M1033 272 Q1038 210 1133 231 L1156 200 Q1173 198 1173 212 L1151 245 Q1207 297 1151 345 L1141 346 Q1093 409 1036 389 Q994 345 1033 272Z'],
  ['pebble','Pebble',1101,711,
    'M1003 710 C1016 631 1178 570 1211 662 C1242 751 1086 865 1018 786 Q992 752 1003 710Z'],
  ['moss','Moss',271,116,
    'M0 0 H760 L745 155 L692 97 L465 161 L309 239 L246 317 L90 357 L0 410Z M810 1024 L932 882 L1043 897 L1286 705 L1373 524 L1536 461 V1024Z'],
  ['needle','Pine needle',1247,427,
    'M1192 505 Q1238 425 1319 306 L1327 311 L1233 451 L1392 339 L1398 346 L1199 512Z M996 0 L1008 0 Q1035 66 1052 178 L1043 168 Q1024 62 996 0Z M1026 0 L1042 0 Q1080 106 1157 189 L1147 182 Q1070 109 1026 0Z M423 768 L606 860 L406 845 L596 871 L601 859Z'],
  ['soil','Soil',567,377,null]
];

function forestFloor(leaf,image,earth) {
  const {centre,blade}=leaf,unit=.00016;
  const world=(x,y)=>({x:centre.x+(x-768)*unit,y:centre.y+(y-512)*unit});
  const local=p=>({x:(p.x-centre.x)/unit+768,y:(p.y-centre.y)/unit+512});
  const objects=woodlandObjects.map(([topic,title,x,y,d])=>({
    topic,title,point:world(x,y),path:d && new Path2D(d)
  }));
  // The cup sits on top of the nut, in the coordinates of the photograph.
  const nut=objects.find(o=>o.topic==='acorn');
  objects.unshift({...nut,field:'cup',path:new Path2D(
    'M1033 272 Q1038 210 1133 231 L1156 200 Q1173 198 1173 212 L1151 245 Q1207 297 1151 345 L1141 346 Q1093 287 1033 272Z')});
  const anchors=new Map(objects.map(o=>[o.topic,o.point]));
  const coverage=modelCoverage({});
  const detail=forestFields(leaf);
  const test=document.createElement('canvas').getContext('2d');
  // At close range the model follows the air immediately around the
  // specimen. Elsewhere the ground remains the visible surface.
  const airPocket=new Path2D();
  airPocket.ellipse(768,512,151,226,0,0,2*Math.PI);
  const inAir=(x,y)=>test.isPointInPath(airPocket,x,y);
  function inspect(point,level=0) {
    return blade.contains(point) ? leaf.inspect(point,level) : outside(point,level);
  }
  function outside(point,level) {
    const {x,y}=local(point);
    if(level>=-3 && inAir(x,y)) return leaf.inspect(point,level);
    const {topic,title,field}=objects.find(o=>!o.path || test.isPointInPath(o.path,x,y));
    const root={topic,title,ground:true,layers:[]};
    return detail.inspect(field??topic,point,level,root);
  }
  const stage=pixel=>pixel>42e-6 ? -4 : leaf.stage(pixel);
  function context(camera,sample) {
    const forest={title:'Forest floor',topic:'forest'};
    if(camera.z<-.16) return forest;
    if(sample.ground) {
      const span=camera.pixel*Math.min(camera.w,camera.h);
      if(span>=.032) return forest;
      if(span<9e-6 && (sample.organelle || sample.fluid || sample.host || sample.wall))
        return leaf.context(camera,sample);
      if(span<.001 && sample.lineage.length) return sample.lineage.at(-1);
      return {title:sample.origin,topic:sample.originTopic};
    }
    return leaf.context(camera,sample);
  }
  function labelAt(point,pixel,gaps,anchor) {
    if(blade.contains(point)) {
      if(anchor?.context==='Forest floor' && pixel>42e-6) {
        anchor.detail={title:'Leaf',topic:'blade',layers:[]};
        return 'Leaf';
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
    if(camera.z<-.16) yield world(830,452);
    for(const p of anchors.values()) yield p;
    if(camera.z>=-.16 && Math.abs(camera.centre.x-centre.x)<leaf.width+camera.w*camera.pixel/2 &&
       Math.abs(camera.centre.y-centre.y)<leaf.height+camera.h*camera.pixel/2) yield* leaf.labelPoints(camera);
  }
  const extent={min:world(0,0),max:world(1536,1024)};
  const overview=(w,h)=>unit*Math.max(Math.min(1160/w,2520/h),Math.min(1536/w,1024/h));
  return {...leaf,extent,overview,stage,coverage,inspect,labelAt,labelPoints,context,
    floor:{image,earth,local,unit,airPocket,detail,objects,anchors}};
}

function loadWoodland(signal) {
  return Promise.all(['woodland.webp','humus.webp'].map(src=>loadImage(src,signal)));
}

// Start loading within a few zoom steps of the ground. A jump straight
// from the globe to the forest can beat the network. The interim drawing
// then follows the same outlines as the inspector, including the acorn cup.
function woodlandLayer(scene,section,invalidate) {
  const {floor}=scene;
  const request=new AbortController();
  let render,pending=false,retry=0;
  function warm() {
    if(floor.image || pending || request.signal.aborted || performance.now()<retry) return;
    pending=true;
    loadWoodland(request.signal).then(([image,earth])=>{
      if(request.signal.aborted) return;
      floor.image=image;floor.earth=earth;
      render=null;
      invalidate?.();
    },error=>{
      if(request.signal.aborted) return;
      console.warn('Using woodland outlines',error.message);
      retry=performance.now()+5000;
      pending=false;
    });
  }
  function paint(c,view,dpr) {
    render??=forestRenderer(scene,section);
    render(c,view,dpr);
  }
  return {warm,paint,cancel:()=>request.abort()};
}
function woodlandOutline(objects) {
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=256;
  const c=canvas.getContext('2d');
  c.scale(.25,.25);
  const colors={lichen:'#a3a46d',twig:'#865332',cone:'#6b422d',acorn:'#be843b',
    cup:'#71523a',pebble:'#a28d7e',moss:'#637038',needle:'#a77d34',soil:'#49372e'};
  for(let i=objects.length-1;i>=0;i--) {
    const {path,field,topic}=objects[i];
    c.fillStyle=colors[field ?? topic];
    if(path) c.fill(path);
    else c.fillRect(0,0,1536,1024);
  }
  return canvas;
}

function forestRenderer(scene,section) {
  const {earth,local,unit,airPocket,detail,objects}=scene.floor;
  const image=scene.floor.image ?? woodlandOutline(objects);
  const {blade}=scene;
  const probe=document.createElement('canvas').getContext('2d');
  // Continue the plate on tall screens and when the user pans past its
  // edges. Prepare the feathered margin once, never during a zoom.
  const plate=document.createElement('canvas');
  plate.width=image.width;plate.height=image.height;
  const g=plate.getContext('2d');
  g.drawImage(image,0,0);
  g.globalCompositeOperation='destination-in';
  for(const [x,y] of [[plate.width,0],[0,plate.height]]) {
    const fade=g.createLinearGradient(0,0,x,y);
    for(const [n,a] of [[0,0],[.06,1],[.94,1],[1,0]]) fade.addColorStop(n,'rgba(0,0,0,'+a+')');
    g.fillStyle=fade;g.fillRect(0,0,plate.width,plate.height);
  }
  // Bake the shadow only, so the blade can use its original resolution
  // independently of the surrounding photograph.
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
    if(x<94 || y<63 || x+w/k>1442 || y+h/k>961) {
      // Keep the extension in the same world frame as the central plate.
      const dirt=earth ? ctx.createPattern(earth,'repeat') : '#49372e';
      const scale=1.8*k;
      if(earth) dirt.setTransform(new DOMMatrix([scale,0,0,scale,dx-154*k,dy-871*k]));
      ctx.globalAlpha=1-refinement(pixel,.00048,.0021);
      ctx.fillStyle=dirt;ctx.fillRect(0,0,w,h);
      ctx.globalAlpha=1;
    }
    ctx.drawImage(plate,dx,dy,1536*k,1024*k);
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
      for(const [i,o] of visible.entries()) {
        ctx.save();
        ctx.setTransform(k,0,0,k,dx,dy);
        if(o.path) ctx.clip(o.path);
        if(near) {
          const mask=new Path2D();
          mask.rect(x-1,y-1,w/k+2,h/k+2);mask.addPath(airPocket);ctx.clip(mask,'evenodd');
        }
        for(let j=0;j<i;j++) {
          const outside=new Path2D();
          outside.rect(x-1,y-1,w/k+2,h/k+2);
          outside.addPath(visible[j].path);ctx.clip(outside,'evenodd');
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
        ctx.drawImage(plate,dx,dy,1536*k,1024*k);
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
