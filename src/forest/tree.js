// An overhead botanical illustration. Positions are metres. Branches
// and ground objects use local millimetres, blades use their own metres.
function youngTree(site,relative,leaf,mode='tree') {
  const meadow=mode==='meadow',crop=meadow || mode==='crop';
  const evergreen=mode==='evergreen',conifer=mode==='conifer';
  const local=p=>p.site?.habitat?p:relative(p,site);
  const {blade,floor}=leaf;
  const {scene}=terrain;
  const crown=scene('tree','Young tree','Forest');
  const shoot=scene('shoot','Leafy shoot','Forest','Young tree');
  const litter=scene('litter','Leaf litter','Forest','Forest floor');
  const patch=scene('meadow','Grass and low plants','Earth','Open vegetation');
  const soil=meadow?scene('soil','Soil','Open vegetation','Grass and low plants'):crop?scene('soil','Soil','Earth','Farmland'):scene('soil','Soil','Forest','Leaf litter');
  const tau=Math.PI*2;
  const period=1.28;
  let seed=8731;
  const rand=()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
  const polar=(p,a,l)=>({x:p.x+l*Math.cos(a),y:p.y+l*Math.sin(a)});
  // The axis starts at the end of the petiole. Keeping the same physical
  // dimensions on every copy also preserves the scale of the cells.
  const base={x:.016,y:.061};
  function at(p,angle,anchor) {
    const {x,y}=placement(p.x,p.y,angle).world(-anchor.x,-anchor.y);
    return placement(x,y,angle);
  }
  function bladeAt(p,angle,index,fallen=false,anchor=base) {
    const pose=at(p,angle,anchor);
    return {pose,index,fallen,field:'blade',...pose.world(leaf.centre.x,leaf.centre.y),radius:.038};
  }
  const {segment,object,pineCone,pineNeedles,pineSpray,drawItem,groundPattern}=forestArt(rand,blade,crop);
  // Alternate leaves along a curved shoot. Forks start on the parent
  // curve, so a change in its shape carries all its descendants with it.
  function spray(list,p,a,length,tone) {
    const bend=(rand()-.5)*53;
    const along=segment(list,p,polar(p,a,length),4,1.4,bend);
    for(let i=0;i<8;i++) {
      const t=.14+i*.11,side=i%2?1:-1;
      const direction=a+side*(1.15-.58*t+rand()*.28)+Math.atan((2-4*t)*bend/(length*1000));
      list.push(bladeAt(along(t),direction+Math.PI/2,(tone+(rand()*3|0))%6));
    }
    list.push(bladeAt(along(1),a+Math.PI/2,tone+1));
  }
  const tipAngle=.47;
  const tipPose=at({x:0,y:0},tipAngle,leaf.views.magnesium().target);
  const stalk=tipPose.world(base.x,base.y);
  // Successive tiers get shorter towards the tip. Retain one broadleaf
  // sapling at the stand origin so the central leaf keeps its address.
  function pine(list,root,variant) {
    for(let tier=0;tier<3;tier++) {
      const count=9-tier,turn=rand()*tau;
      for(let i=0;i<count;i++) {
        const a=turn+(i+.33*rand())*tau/count;
        const d=(.71-.21*tier)*(.86+rand()*.28)*(variant===1?1:.78);
        const along=segment(list,root,polar(root,a,d),18-5*tier,2,rand()*54-27);
        for(let j=0;j<7;j++) {
          const end=j===6;
          const start=along(end ? .79 : .32+j*.098);
          const angle=end?a:a+(j%2?1:-1)*(.73+.4*rand());
          const length=(end ? .21 : .35-.03*j)*d;
          segment(list,start,polar(start,angle,length),4,1,0);
          pineSpray(list,start,angle,length,tier);
        }
      }
    }
  }
  function grow(list,variant=0) {
    const root={x:-.11,y:.15};
    if(conifer && variant) return pine(list,root,variant);
    const limbs=(evergreen?8:conifer?4:7)-variant;
    if(!crop) for(let i=0;i<limbs;i++) {
      const a=(i-.5)*tau/limbs+variant*.83+(evergreen ? .57 : .24)*(rand()-.5);
      const length=.51+.19*rand()-variant*.082-(evergreen && i%3===1 ? .26 : 0);
      const limb=segment(list,root,polar(root,a,length),evergreen?32:42,11,125*(rand()-.5));
      for(let j=0;j<5;j++) {
        const angle=a+(j===4?0:(j%2?1:-1)*(.78+rand()*.39));
        const start=limb(.31+j*.1725);
        const fork=segment(list,start,polar(start,angle,.21+rand()*.068),13,4,50*(rand()-.5));
        const tone=(rand()*(evergreen?2:4))|0;
        for(const [t,b] of [[.28,-1],[.5,1],[.78,-.72],[1,.29]]) {
          if(!variant || rand()>.12*variant)
            spray(list,fork(t),angle+b+rand()*.38-.19,.112+.065*rand(),tone);
        }
      }
    }
    // A shoot above the central fork places an actual leaf over the
    // view centre. Zooming there reaches the same chlorophyll as the leaf view.
    const tip=bladeAt({x:0,y:0},tipAngle,4,false,leaf.views.magnesium().target);
    if(crop) {
      // A few reusable rosettes retain the same physical blade size.
      for(let j=0;j<7;j++) list.push(bladeAt(stalk,tipAngle+(j+1)*tau/8,1+j%5));
      list.push(tip);
      return;
    }
    const along=segment(list,root,stalk,7,2.4,-12);
    for(let i=0;i<6;i++) list.push(bladeAt(along(.14+i*.145),.64+(i%2?.95:-.95),1+i%5));
    list.push(tip);
  }
  // Move the viewport into each plant's frame. Inspection, tissue
  // clipping and both shadow passes visit the same plants in paint order.
  const varieties=[];
  function variety(id) {
    if(varieties[id]) return varieties[id];
    const saved=seed;
    seed=8731+id*173;
    const list=[];
    grow(list,id);
    seed=saved;
    indexCrown(list);
    return varieties[id]=list;
  }
  function grove(p,a,b,visit) {
    // Only the worldwide sample extends into a stand of saplings.
    // The named specimen has a clearing reserved for its litter.
    if(!p.site?.habitat) return visit(tree,p);
    if(p.site.plantings) {
      for(const [x,y] of p.site.plantings) {
        const q={x:p.x-(x-6),y:p.y-(y+2)};
        if(Math.abs(q.x)<a+1.27 && Math.abs(q.y-.15)<b+1.27) visit(tree,q);
      }
      return;
    }
    const pitch=evergreen?1.67:conifer?1.56:1.84,w=a+1.6,h=b+1.65;
    for(let j=Math.ceil((p.y-h)/pitch);j*pitch<=p.y+h;j++) {
      const shift=(j&1)*.5;
      for(let i=Math.ceil((p.x-w)/pitch-shift);(i+shift)*pitch<=p.x+w;i++) {
        if(!i && !j) continue;
        const code=terrain.hash(i,j);
        const x=(i+shift)*pitch+((code&255)-128)*.003;
        const y=j*pitch+((code>>>8&255)-128)*.003;
        const q={x:p.x-x,y:p.y-y};
        if(Math.abs(q.x)>a+1.27 || Math.abs(q.y-.15)>b+1.27) continue;
        const id=(code>>>16)%3;
        visit(variety(id),q);
      }
    }
    // The focal tree grows above its neighbours.
    if(Math.abs(p.x)<a+1.27 && Math.abs(p.y-.15)<b+1.27) visit(tree,p);
  }
  function plants(p,a,b,visit) {
    if(!crop) return grove(p,a,b,visit);
    if(meadow) return meadowPlants(varieties,p,a,b,visit);
    if(p.site?.single) return visit(tree,p);
    const {cs,sn,pitch,spacing,i,j}=p.site.rows;
    const u=p.x*cs+p.y*sn,v=p.y*cs-p.x*sn;
    const w=a+.11,h=b+.11;
    const du=Math.abs(cs)*w+Math.abs(sn)*h,dv=Math.abs(sn)*w+Math.abs(cs)*h;
    for(let m=Math.ceil((v-dv)/spacing);m*spacing<=v+dv;m++) {
      for(let n=Math.ceil((u-du)/pitch);n*pitch<=u+du;n++) {
        const x=p.x-cs*n*pitch+sn*m*spacing,y=p.y-sn*n*pitch-cs*m*spacing;
        if(Math.abs(x)>w || Math.abs(y)>h) continue;
        const code=plantHash(n+i,m+j);
        visit(varieties[code%varieties.length],{x:x-plantShift(code),y:y-plantShift(code>>>8)});
      }
    }
  }
  const coneCentre={x:.069,y:-.064};
  function scatter(list) {
    if(crop) {
      if(meadow) meadowGrass(list,period,rand);
      for(let i=0;i<110;i++) object(list,'pebble',period*(rand()-.5),period*(rand()-.5),2+rand()**3*16);
      return;
    }
    for(let i=0;i<20;i++)
      object(list,'moss',period*(rand()-.5),period*(rand()-.5),30+rand()*74);
    for(let i=0;i<47;i++)
      object(list,'pebble',period*(rand()-.5),period*(rand()-.5),3+rand()**2*24);
    for(let i=0;i<12;i++) {
      const p={x:period*(rand()-.5),y:period*(rand()-.5)},a=rand()*tau;
      const along=segment(list,p,polar(p,a,.1+rand()*.15),7,3,rand()*34-17);
      segment(list,along(.65),polar(along(.65),a-.73,.064),3,1,6);
    }
    for(let i=0;i<(conifer?9:evergreen?95:55);i++)
      list.push(bladeAt({x:period*(rand()-.5),y:period*(rand()-.5)},rand()*tau,6+(rand()*3|0),true));
    if(!conifer && !evergreen) for(let i=0;i<14;i++)
      object(list,'acorn',period*(rand()-.5),period*(rand()-.5),12);
    object(list,'moss',-.071,-.033,59);
    object(list,'pebble',.048,.053,21);
    if(!conifer && !evergreen) object(list,'acorn',0,0,12);
    list.push(bladeAt({x:-.035,y:.04},-.74,7,true));
    if(evergreen) {
      // Shoots of a trailing woody vine. Each internode picks up where
      // the previous one ended, so the leaves remain attached at any zoom.
      for(let j=0;j<7;j++) {
        let a=tau*(j+rand())/7,p=polar({x:0,y:0},a,.62);
        a+=Math.PI;
        for(let i=0;i<9;i++) {
          a+=rand()*1.7-.85;
          const next=polar(p,a,.051+rand()*.045);
          segment(list,p,next,6,6,(rand()-.5)*27);
          list.push(bladeAt(next,a+Math.PI/2+(i%2?1:-1)*(.85+.6*rand()),rand()*4|0));
          p=next;
        }
      }
      return;
    }
    for(let i=0;i<(conifer?115:28);i++) {
      const p={x:period*(rand()-.5),y:period*(rand()-.5)};
      if(Math.hypot(p.x,p.y)>.21) pineNeedles(list,p,tau*rand());
    }
    pineNeedles(list,{x:.021,y:-.033},-1.42);
    pineNeedles(list,{x:.048,y:-.018},-.52);
    pineCone(list,-.285,.23,-.83,55);
    pineCone(list,.37,.31,1.58,78);
    pineCone(list,coneCentre.x,coneCentre.y,.63,68);
    object(list,'lichen',-.063,.066,19);
    object(list,'lichen',.113,.04,24);
    object(list,'lichen',-.31,-.27,34);
  }
  let tree,ground,probe;
  // Label layout probes many points per frame. Bin the crown once,
  // preserving paint order within each bin for overlapping leaves.
  const crowns=new Map(),bin=x=>Math.floor(x*10);
  const key=(i,j)=>i+64*j;
  function prepare() {
    if(tree) return;
    probe=document.createElement('canvas').getContext('2d');
    tree=[];ground=[];
    grow(tree);scatter(ground);
    if(meadow) tree.push(ladybird());
    varieties.push(tree);
    if(crop) {
      for(let i=1;i<12;i++) {
        const leaves=[];
        for(let l=0;l<8;l++) leaves.push(bladeAt(stalk,i*.55+l*2.4+.22*rand(),1+(rand()*5|0)));
        varieties.push(leaves);
      }
      for(const list of varieties) crowns.set(list,{});
    } else indexCrown(tree);
    for(const o of ground) if(o.field!=='blade') o.fallen=true;
  }
  function indexCrown(list) {
    const bins=new Map();
    crowns.set(list,{bins,limbs:list.filter(o=>o.width>=10)});
    // Keep the forks behind the blades. A fork drawn over a neighbouring
    // leaf can look as if the stem grows out of the middle of that leaf.
    list.sort((a,b)=>(a.field!=='twig')-(b.field!=='twig'));
    for(const o of list) {
      for(let i=bin(o.x-o.radius);i<=bin(o.x+o.radius);i++)
        for(let j=bin(o.y-o.radius);j<=bin(o.y+o.radius);j++) {
          const id=key(i,j);
          if(!bins.has(id)) bins.set(id,[]);
          bins.get(id).push(o);
        }
    }
  }
  const visible=(o,p,w,h)=>Math.abs(o.x-p.x)<=w+o.radius && Math.abs(o.y-p.y)<=h+o.radius;
  function tiles(p,w,h,visit) {
    if(p.site?.single) return;
    const r=period/2+.24;
    for(let i=Math.ceil((p.x-w-r)/period);i<=(p.x+w+r)/period;i++)
      for(let j=Math.ceil((p.y-h-r)/period);j<=(p.y+h+r)/period;j++)
        visit({x:p.x-i*period,y:p.y-j*period},i*period,j*period);
  }
  function contains(o,p) {
    const {u,v}=o.pose.local(p.x,p.y);
    return o.field==='blade' ? blade.contains({x:u,y:v}) : probe.isPointInPath(o.path,u,v);
  }
  function pick(p) {
    prepare();
    let found;
    plants(p,0,0,(list,q)=>{
      const objects=crop?list:crowns.get(list).bins.get(key(bin(q.x),bin(q.y)));
      const o=objects?.findLast(o=>visible(o,q,0,0) && contains(o,q));
      if(o) found={o,p:q};
    });
    if(found) return found;
    tiles(p,0,0,q=>{
      const o=ground.findLast(o=>visible(o,q,0,0) && contains(o,q));
      if(o) found={o,p:q};
    });
    return found??{p};
  }
  function target(topic) {
    if(topic==='cone') return {x:period+coneCentre.x,y:coneCentre.y,site};
    if(topic==='litter') return {x:site.x+period,y:site.y};
    if(topic==='shoot') {
      // The more open northwestern shoot shows the alternating nodes.
      const {o}=pick({x:-.49,y:-.55});
      const {x,y}=leaf.views.magnesium().target;
      return {...o.pose.world(x,y),site};
    }
    return {x:site.x,y:site.y};
  }
  const names={ladybird:'Ladybird',grass:'Grass',cone:'Pine cone',needle:'Pine needle',lichen:'Lichen',twig:'Twig',moss:'Moss',pebble:'Pebble',acorn:'Acorn',cup:'Acorn cup'};
  const tissue=o=>o?.tissue??o?.field??'soil';
  function item(o) {
    if(!o) return soil;
    if(o.field==='twig' && o.width>10) return {...crown,title:'Branch'};
    if(o.field==='blade') return scene('blade',o.fallen?'Fallen leaf':'Leaf');
    return scene(o.field,names[o.field]);
  }
  function inspect(point,px,level) {
    const q=local(point),{o,p}=pick(q),parent=item(o);
    if(o?.field==='blade') {
      const {u,v}=o.pose.local(p.x,p.y);
      if(px<.00011) return {...rotateHit(leaf.inspect({x:u,y:v},level),o.pose),illustration:true};
      const {cs,sn}=o.pose;
      const dx=.01976-base.x,dy=.0004-base.y,length=Math.hypot(dx,dy);
      const a=dx/length,b=dy/length;
      const axis={x:cs*a-sn*b,y:sn*a+cs*b};
      const start=(base.x-u)*a+(base.y-v)*b,offset=(base.y-v)*a-(base.x-u)*b;
      return {...parent,observation:'Leaf length · '+(100*length).toFixed(1)+' cm',
        measure:{axis,start,end:start+length,offset}};
    }
    if(o?.field==='ladybird') return parent;
    if(o?.field==='cone') {
      if(px>8e-6) {
        const {u,v}=o.pose.local(p.x,p.y);
        if(px<=90e-6 && o.scales.some(s=>probe.isPointInPath(s.path,u,v))) return scene('coneScale','Cone scale');
        const axis={x:-o.pose.sn,y:o.pose.cs};
        return {...parent,observation:'Cone length · '+((o.bottom-o.top)/10).toFixed(1)+' cm',
          measure:{axis,start:(o.top-v)*.001,end:(o.bottom-v)*.001,offset:u*.001}};
      }
    } else if(level< -3) return parent;
    return {...floor.detail.inspect(tissue(o),q,level,parent),illustration:true};
  }
  function context(px,point,span,sample) {
    const p=local(point);
    if(meadow && span>.14) return patch;
    if(!p.site?.plantings && span>.53 && Math.hypot(p.x,p.y)<1.17) return crown;
    const {o}=pick(p);
    if(span>.53 && o && !o.fallen) return crown;
    if(o?.field==='cone' && span<.13 && span>=.006) return scene('cone','Pine cone','Forest','Leaf litter');
    if(o?.field==='ladybird' && span<.032) return item(o);
    if((o?.field==='grass' || o?.field==='needle') && span<.065 && span>=.001) return item(o);
    if(meadow && px>=.00011) return patch;
    if(crop && px>=.00011) return scene('cropRows','Crop rows','Earth','Farmland');
    if(px>=.00011) return o && !o.fallen ? shoot : litter;
    if(!sample) sample=inspect(point,px,leaf.stage(px));
    if(o?.field==='blade') {
      const parent=leaf.context({pixel:px,w:span/px,h:span/px,z:0},sample);
      return {...parent,leafParent:o.fallen?'Leaf litter':meadow?'Grass and low plants':crop?'Farmland':'Leafy shoot',illustration:true};
    }
    if(sample.ground) {
      const parent=leaf.context({pixel:px,w:span/px,h:span/px,z:0},sample);
      const groundParent=meadow?'Grass and low plants':crop?'Farmland':o && !o.fallen?'Leafy shoot':'Leaf litter';
      return {...parent,groundParent,illustration:true};
    }
    return item(o);
  }
  function labelAt(point,px,gaps,anchor) {
    const {o,p}=pick(local(point));
    if(meadow && px>.00011 && o?.field==='grass') {
      if(anchor) anchor.detail=item(o);
      return names.grass;
    }
    if((px>=.001 || anchor?.context===shoot.title) && (!o || o.fallen)) return;
    if(px>=.003 && o?.width<=10) return;
    if(o?.field==='blade' && px<.00011) {
      const {u:x,v:y}=o.pose.local(p.x,p.y);
      const name=leaf.labelAt({x,y},px,gaps,anchor);
      if(anchor && name) anchor.detail={...(anchor.detail??leaf.inspect({x,y},leaf.stage(px))),illustration:true};
      return name;
    }
    const hit=inspect(point,px,leaf.stage(px));
    if(hit.todo) gaps?.add(hit.todo);
    if(hit.topic==='soil' && px<35e-6 || hit.topic==='betweenGas' || hit.topic==='water' && px<.012e-9) return;
    if(anchor) anchor.detail=hit;
    return hit.title;
  }
  function* labels(c) {
    const p=local(c.centre);
    if(meadow && c.pixel<.00065) yield {...beetlePoint,site:p.site};
    if(c.pixel<.00011) {
      const {o,p:q}=pick(p);
      if(o?.field!=='blade') return;
      const {u,v}=o.pose.local(q.x,q.y);
      const r=c.pixel*Math.hypot(c.w,c.h)/2;
      const viewport={min:{x:u-r,y:v-r},max:{x:u+r,y:v+r}};
      for(const a of leaf.labelPoints({scene:leaf,viewport,centre:{x:u,y:v},pixel:c.pixel,z:0,w:c.w,h:c.h})) {
        const pt=o.pose.world(a.x,a.y);
        yield {x:c.centre.x+(pt.x-q.x),y:c.centre.y+(pt.y-q.y),site:c.centre.site};
      }
      return;
    }
    if(c.pixel>.012) return;
    prepare();
    if(c.pixel<.001) {
      const q={x:p.x-period*Math.round(p.x/period),y:p.y-period*Math.round(p.y/period)};
      for(const o of ground) if((['acorn','cone','needle','moss','lichen','pebble'].includes(o.field)) && visible(o,q,c.w*c.pixel/2,c.h*c.pixel/2))
        yield {x:c.centre.x+(o.x-q.x),y:c.centre.y+(o.y-q.y),site:c.centre.site};
    }
    if(crop) return;
    const anchors=[],w=c.w*c.pixel/2,h=c.h*c.pixel/2;
    plants(p,w,h,(list,q)=>{
      for(const o of crowns.get(list).limbs) if(visible(o,q,w,h))
        anchors.push({x:c.centre.x+(o.x-q.x),y:c.centre.y+(o.y-q.y),site:c.centre.site});
    });
    yield* anchors;
  }

  let transitionLayer;
  const groundSamples=1024;
  const overview=sampledDrawing(groundSamples,(g,n)=>drawGround(g,{x:0,y:0},n/period,n,n,0));
  const crownSamples=crop?128:896,crownSpan=crop ? .144 : 2.56;
  // At crown scale most leaves are only a few pixels wide. Composite
  // them once, then pan and zoom the whole crown as a single drawing.
  function crownImage(list) {
    const entry=crowns.get(list);
    if(entry.image) return entry.image;
    const c=document.createElement('canvas'),g=c.getContext('2d');
    const n=c.width=c.height=crownSamples;
    const centre=crop?stalk:{x:0,y:.15},span=crownSpan;
    for(const o of list) drawItem(g,o,centre,n/span,n,n,0,0,true);
    const mask=document.createElement('canvas'),m=mask.getContext('2d');
    mask.width=mask.height=n/2;
    m.drawImage(c,0,0,n/2,n/2);
    m.globalCompositeOperation='source-in';m.fillStyle='#372f26';m.fillRect(0,0,n/2,n/2);
    return entry.image={leaves:filteredImage(c),shadow:filteredImage(mask),centre,span};
  }
  // One reusable drawing per idle slot. The ordinary draw path still
  // works on a direct jump or when the browser has no spare time.
  let warmedFloor=false;
  function warm() {
    if(!tree) {prepare();return true;}
    const count=crop?varieties.length:3;
    for(let i=0;i<count;i++) {
      if(!varieties[i]) {variety(i);return true;}
      if(!crowns.get(varieties[i]).image) {
        crownImage(varieties[i]).leaves(crownSamples/8);
        return true;
      }
    }
    if(!warmedFloor) {overview(128);warmedFloor=true;return true;}
    groundPattern(300);
    return false;
  }
  function macro(c,p,step,pixel,w,h,{ground=1,foliage=1}={}) {
    const k=1/step;
    const far=refinement(pixel,.0006,.004);
    const real=refinement(1/pixel,4600,23000);
    if(ground) {
      c.save();
      c.globalAlpha=ground;
      groundLayer(c,p,k,pixel,w,h,real,far);
      c.restore();
    }
    const offset=crop ? .005+far*.007 : .014+far*.027;
    // Refine from the actual texel pitch, including high-density displays.
    const pitch=crownSpan/crownSamples;
    const cached=refinement(step,pitch*.9,pitch*1.35);
    // Between the whole crown and the close-up, resolve the shoots
    // but keep the soft crown shadow until needles reach a pixel wide.
    const distant=cached?'crown':'shoot',near=cached && !crop?'shoot':'leaf';
    const blend=cached || (crop ? 0 : refinement(pixel,.00031,.00062));
    // Interpolate complete composites. Fading the blades individually
    // would expose the hidden branches and darken overlapping shadows.
    if(blend>0 && blend<1) {
      transitionLayer??=document.createElement('canvas');
      if(transitionLayer.width!==w || transitionLayer.height!==h) {
        transitionLayer.width=w;transitionLayer.height=h;
      }
      const g=transitionLayer.getContext('2d');
      g.globalAlpha=1;
      g.drawImage(c.canvas,0,0);
      drawPlants(g,p,k,w,h,offset,real,foliage,distant);
      drawPlants(c,p,k,w,h,offset,real,foliage,near);
      c.globalAlpha=blend;c.drawImage(transitionLayer,0,0);
    } else {
      transitionLayer=null;
      drawPlants(c,p,k,w,h,offset,real,foliage,blend?distant:near);
    }
    c.globalAlpha=1;
  }
  function drawPlants(c,p,k,w,h,offset,real,foliage,level) {
    const a=w/(2*k),b=h/(2*k);
    for(const shadow of [offset,0]) {
      c.globalAlpha=foliage*(shadow ? .17 : 1);
      const aw=a+shadow*1.4,bh=b+shadow*1.4;
      plants(p,aw,bh,(list,q)=>{
        if(level==='crown' || (shadow && level==='shoot')) {
          const image=crownImage(list),width=image.span*k;
          const x=w/2+(image.centre.x-q.x+shadow)*k-width/2;
          const y=h/2+(image.centre.y-q.y+shadow*1.35)*k-width/2;
          c.drawImage((shadow?image.shadow:image.leaves)(width),x,y,width,width);
          return;
        }
        for(const o of list) if(visible(o,q,aw,bh)) drawItem(c,o,q,k,w,h,shadow,real,level==='shoot');
      });
    }
    c.resetTransform();
  }
  function groundLayer(c,p,k,pixel,w,h,real,far) {
    c.resetTransform();
    // Two sizes of soil crumb bridge the gap from the centimetre-scale
    // litter to the individual sand grains in the soil field.
    function soil(span,opacity) {
      if(!opacity) return;
      if(span===period && span*k<256) {
        c.fillStyle='#dbbc85';c.fillRect(0,0,w,h);
        return;
      }
      const paper=groundPattern(span*k),pattern=c.createPattern(paper,'repeat');
      const size=span*k/paper.width;
      pattern.setTransform(new DOMMatrix([size,0,0,size,w/2-(p.x%span)*k,h/2-(p.y%span)*k]));
      c.save();c.globalAlpha*=opacity;c.fillStyle=pattern;c.fillRect(0,0,w,h);c.restore();
    }
    const fineSpan=period/16,fine=detailOpacity(fineSpan/100,pixel);
    if(fine<1) soil(period,1);
    soil(fineSpan,fine);
    // Resolve the ground before adding pebbles, litter and plants. The
    // soil field owns its fade independently of the leaf tissue overlay.
    const grains=floor.detail.soilOpacity(pixel);
    if(grains) {
      const min={x:p.x-w/(2*k),y:p.y-h/(2*k)};
      floor.detail.paint('soil',c,{min,pixel},k*pixel);
    }
    // Keep the distant wash underneath the litter. Tinting the entire
    // illustration used to erase the grass until late in the transition.
    c.fillStyle='rgba(240,219,168,'+(.35*far)+')';c.fillRect(0,0,w,h);
    if(p.site?.plantings && pixel>.00002) {
      c.fillStyle='rgba(99,142,66,'+(.76*refinement(pixel,.00002,.002))+')';
      c.fillRect(0,0,w,h);
    }
    if(period*k<=groundSamples) {
      // The distant floor repeats the same objects as the close view.
      const image=overview(period*k);
      const pattern=c.createPattern(image,'repeat'),s=period*k/image.width;
      pattern.setTransform(new DOMMatrix([s,0,0,s,w/2-((p.x%period)+period/2)*k,h/2-((p.y%period)+period/2)*k]));
      c.fillStyle=pattern;c.fillRect(0,0,w,h);
    } else drawGround(c,p,k,w,h,real);
    c.resetTransform();
    if(grains===1) return;
    c.globalAlpha*=1-grains;
    const x=w/2+(.01-p.x)*k,y=h/2+(.2-p.y)*k;
    const shade=c.createRadialGradient(x,y,.12*k,x,y,1.31*k);
    shade.addColorStop(0,'#49352260');shade.addColorStop(.7,'#70513237');shade.addColorStop(1,'#71543500');
    c.fillStyle=shade;c.fillRect(0,0,w,h);
  }
  function drawGround(c,p,k,w,h,real) {
    const opacity=c.globalAlpha;
    const a=w/(2*k),b=h/(2*k);
    tiles(p,a,b,q=>{
      for(const o of ground) if(visible(o,q,a+.006,b+.006)) {
        c.globalAlpha=.29*opacity;drawItem(c,o,q,k,w,h,.003,0);
        c.globalAlpha=opacity;drawItem(c,o,q,k,w,h,0,real);
      }
    });
    c.resetTransform();
  }
  // Rasterise the child's own view in its local frame. A bounded scratch
  // canvas keeps the existing tissue and atom renderers independent of pose.
  let scratch;
  function bladeLayer(c,o,q,v,dpr,draw) {
    const {width:w,height:h}=c.canvas;
    const {cs,sn}=o.pose,{u:x,v:y}=o.pose.local(q.x,q.y);
    const rw=Math.abs(w*cs)+Math.abs(h*sn),rh=Math.abs(h*cs)+Math.abs(w*sn);
    const scale=Math.min(1,3600/Math.max(rw,rh),Math.sqrt(3000000/(rw*rh)));
    const width=Math.ceil(rw*scale)+2,height=Math.ceil(rh*scale)+2;
    const step=v.pixel/(dpr*scale);
    scratch??=document.createElement('canvas');
    if(scratch.width!==width || scratch.height!==height) {
      scratch.width=width;scratch.height=height;
    }
    const min={x:x-width*step/2,y:y-height*step/2};
    const max={x:x+width*step/2,y:y+height*step/2};
    const g=scratch.getContext('2d');
    surfaceAngle.set(g,o.pose.phi);
    draw(g,{min,max,pixel:v.pixel,hideCoverage:v.hideCoverage,ahead:v.ahead},dpr*scale);
    c.setTransform(cs/scale,sn/scale,-sn/scale,cs/scale,w/2,h/2);
    c.drawImage(scratch,-width/2,-height/2);
  }
  function micro(c,p,v,dpr,child,base) {
    const {width:w,height:h}=c.canvas,k=dpr/v.pixel;
    const a=w/(2*k),b=h/(2*k),r=Math.hypot(a,b);
    const view={...v,min:{x:p.x-a,y:p.y-b},max:{x:p.x+a,y:p.y+b}};
    const layers=[];
    // Discard everything behind an opaque surface that covers the view.
    function add(o,q) {
      if(!visible(o,q,a,b)) return;
      const {u,v:y}=o.pose.local(q.x,q.y);
      let full;
      if(o.field==='blade') {
        const rel=blade.relation({x:u-r,y:y-r},r*2,r*2);
        if(rel<0) return;
        full=rel===1;
      } else {
        probe.lineWidth=2000*r+.0001;
        const inside=probe.isPointInPath(o.path,u,y);
        const edge=probe.isPointInStroke(o.path,u,y);
        if(!inside && !edge && r<o.radius*.12) return;
        const d=r*1000;
        full=inside && !edge && r<o.radius*.12 &&
          probe.isPointInPath(o.path,u-d,y) && probe.isPointInPath(o.path,u+d,y) &&
          probe.isPointInPath(o.path,u,y-d) && probe.isPointInPath(o.path,u,y+d);
      }
      if(full) layers.length=0;
      layers.push({o,q,full});
    }
    tiles(p,a,b,q=>{for(const o of ground) add(o,q);});
    plants(p,a,b,(list,q)=>{for(const o of list) add(o,q);});
    if(!base && !layers[0]?.full) floor.detail.paint('soil',c,view,dpr,child.section);
    for(const {o,q,full} of layers) {
      c.save();
      const isLeaf=o.field==='blade';
      if(!full) {
        const {cs,sn,unit,x,y}=o.pose;
        const s=k*(isLeaf?blade.unit:unit);
        c.setTransform(s*cs,s*sn,-s*sn,s*cs,w/2+(x-q.x)*k,h/2+(y-q.y)*k);
        c.clip(isLeaf?blade.boundary:o.path);
        c.resetTransform();
      }
      // Each visible object refines its own opaque illustration.
      // Restoring that illustration within the exact silhouette also
      // handles compound paths (overlapping cone scales) without XOR.
      if(base && !full) c.drawImage(base,0,0);
      if(o.field==='ladybird') drawItem(c,o,q,k,w,h,0,1);
      else if(isLeaf) bladeLayer(c,o,q,v,dpr,child.draw);
      else floor.detail.paint(tissue(o),c,view,dpr,child.section);
      c.restore();
    }
  }
  let wide;
  function paint(c,v,dpr,point,alpha,moving,child,transition) {
    prepare();
    const p=local(point),{width:w,height:h}=c.canvas;
    c.save();c.resetTransform();c.globalAlpha=1;
    if(v.pixel>=3.5e-6) {
      v.ahead?.(floor.detail.anticipate('soil',v.pixel));
      if(alpha===1) macro(c,p,v.pixel/dpr,v.pixel,w,h,transition);
      else {
        wide??=document.createElement('canvas');
        if(wide.width!==w || wide.height!==h) {wide.width=w;wide.height=h;}
        macro(wide.getContext('2d'),p,v.pixel/dpr,v.pixel,w,h);
        c.globalAlpha=alpha;c.drawImage(wide,0,0);c.globalAlpha=1;
      }
    }
    if(v.pixel<3.5e-6) micro(c,p,v,dpr,child);
    else if(v.pixel<33e-6) {
      // Composite the surface as one layer. The tissue patterns use
      // different pitches and can already be opaque when first sampled.
      wide??=document.createElement('canvas');
      if(wide.width!==w || wide.height!==h) {wide.width=w;wide.height=h;}
      const g=wide.getContext('2d');
      g.resetTransform();g.globalAlpha=1;g.drawImage(c.canvas,0,0);
      micro(g,p,v,dpr,child,c.canvas);
      c.resetTransform();c.globalAlpha=1-refinement(v.pixel,12e-6,33e-6);
      c.drawImage(wide,0,0);
    }
    c.restore();
  }
  function minSpan(p) {
    const {o}=pick(p);
    return o?.field==='ladybird'?.009:0;
  }
  return {paint,context,inspect,labelAt,labels,pick,target,stalk,minSpan,warm,maxLabelPixel:.012};
}

// A stand adds the regional transition and address to an individual
// specimen. Local geometry and measurements stay in the plant frame.
function stand(plant,land,absolute,{canopy,garden,crop=false,wild}) {
  const rows=terrain.scene('cropRows','Crop rows','Earth','Farmland');
  const saplings=terrain.scene('saplings','Saplings','Earth','Forest');
  const overview=.005,canopyPixel=.014;
  // The solitary tree has a fixed bookmark instead of a generated stand.
  // Both need the same descent through the canopy.
  const woodland=p=>p.site?.habitat==='wood' || (!p.site?.habitat && !!canopy);
  const belowCanopy=p=>p.site?.habitat ? overview : .008;
  function context(px,p,span,sample) {
    if(wild) return px>overview?wild:plant.context(px,p,span,sample);
    if(crop && (px>overview || span>.14)) return rows;
    if(p.site?.habitat==='garden') {
      if(span>5.8) return garden;
      if(px>overview) return {...saplings,trail:['City','Garden']};
      const view=plant.context(px,p,span,sample);
      return view.trail ? {...view,trail:view.trail.map(name=>name==='Forest'?'Garden':name)} : view;
    }
    if(woodland(p) && px>belowCanopy(p)) return px<canopyPixel?{...saplings,note:'Below canopy'}:canopy;
    return plant.context(px,p,span,sample);
  }
  function inspect(p,px,level) {
    if(px<=belowCanopy(p) || (!woodland(p) && !p.site?.habitat)) return plant.inspect(p,px,level);
    if(!crop) return context(px,p,640*px);
    const {sn,cs,spacing}=p.site.rows;
    const axis={x:-sn,y:cs};
    const d=(p.x-plant.stalk.x)*axis.x+(p.y-plant.stalk.y)*axis.y;
    const start=Math.floor(d/spacing)*spacing-d;
    return {...rows,observation:'Row spacing · '+Math.round(spacing*100)+' cm',
      measure:{axis,start,end:start+spacing}};
  }
  function paint(c,v,dpr,p,alpha,moving,child) {
    if(woodland(p)) {
      const underlay=()=>plant.paint(c,v,dpr,p,1,moving,child);
      const floor=belowCanopy(p);
      if(v.pixel<=floor) return underlay();
      // Each canopy patch eases out at its own height. Progress through
      // the stand itself is linear in camera zoom.
      const descent=Math.log(earthScale.stand/v.pixel)/Math.log(earthScale.stand/floor);
      return land.canopy(c,v,dpr,absolute(p),moving,descent,underlay);
    }
    if(!p.site?.habitat) return plant.paint(c,v,dpr,p,alpha,moving,child);
    // Fine stems, litter and the gaps between leaves are visible well
    // before individual grass blades. Resolve those groups together.
    const ground=detailOpacity(.009,v.pixel);
    const foliage=crop || wild ? cropDetail(v.pixel) : detailOpacity(.017,v.pixel);
    const plants=()=>plant.paint(c,v,dpr,p,1,moving,child,{ground,foliage});
    // The block already painted this garden in the correct lot. Sampling
    // the regional map again here would cover it with a different address.
    if(ground<1 && !p.site.plantings) land.paint(c,v,dpr,absolute(p),1,moving,foliage?plants:null);
    else plants();
  }
  function labelAt(p,px,gaps,anchor) {
    if(px<=belowCanopy(p) || (!woodland(p) && !p.site?.habitat)) return plant.labelAt(p,px,gaps,anchor);
  }
  // Once foliage covers the land, most detail comes from cached
  // crown sprites or paths, independent of the terrain sample budget.
  function previewBudget(px,p) {
    if(p.site?.habitat && px<.032 && px>=.0001) return px>.004 ? 270000 : 520000;
    if(px<2e-9 && px>1e-10 && !plant.pick(p).o) return 170000;
  }
  return {...plant,paint,inspect,context,labelAt,previewBudget,raster:px=>px>=terrain.grainPixel};
}

// Shared by the stand, the planted rows and the close-up around the leaf.
// A path serves both as the painted outline and as the inspection mask.
function forestArt(rand,blade,crop=false) {
  const tau=Math.PI*2;
  function segment(list,p,q,width,end,bend) {
    const a=Math.atan2(q.y-p.y,q.x-p.x),length=1000*Math.hypot(q.x-p.x,q.y-p.y);
    const pose=placement(p.x,p.y,a,.001);
    const path=new Path2D(),glint=new Path2D();
    path.moveTo(0,-width/2);
    path.quadraticCurveTo(length*.5,bend-(width+end)/4,length,-end/2);
    path.arc(length,0,end/2,-Math.PI/2,Math.PI/2);
    path.quadraticCurveTo(length*.5,bend+(width+end)/4,0,width/2);
    path.arc(0,0,width/2,Math.PI/2,1.5*Math.PI);path.closePath();
    glint.moveTo(0,-width*.36);
    glint.quadraticCurveTo(length*.5,bend-(width+end)*.17,length,-end*.34);
    glint.quadraticCurveTo(length*.5,bend-.05*(width+end),0,-width*.065);
    glint.closePath();
    const along=t=>pose.world(t*length,2*t*(1-t)*bend);
    list.push({field:'twig',pose,path,glint,width,length,...along(.5),radius:(length+width+Math.abs(bend))*.0006});
    return along;
  }
  function object(list,field,x,y,r,angle=rand()*tau) {
    const pose=placement(x,y,angle,.001);
    const path=new Path2D(),marks=[];
    if(field==='acorn') {
      path.ellipse(0,0,8,12,0,0,tau);
    } else if(field==='lichen') {
      // Overlapping lobes spread from the centre of a leafy thallus.
      path.ellipse(0,0,r*.51,r*.45,0,0,tau);
      for(let j=0;j<21;j++) {
        const a=j*2.4,d=r*(.25+.49*rand()),w=r*(.13+.08*rand());
        const lobe=new Path2D();
        lobe.ellipse(d*Math.cos(a),d*Math.sin(a),w*1.74,w,a,0,tau);
        path.addPath(lobe);
        marks.push({lobe,x:d*Math.cos(a),y:d*Math.sin(a),r:w});
      }
    } else {
      const n=field==='moss'?32:10;
      for(let i=0;i<n;i++) {
        const a=tau*i/n,d=r*(.71+.29*rand());
        path.lineTo(d*Math.cos(a),.73*d*Math.sin(a));
      }
      path.closePath();
      if(field==='moss') for(let i=0;i<96;i++) {
        const a=rand()*tau,d=r*.75*Math.sqrt(rand());
        marks.push([d*Math.cos(a),.72*d*Math.sin(a),(.035+.088*rand())*r]);
      }
    }
    list.push({field,pose,path,x,y,radius:r*.001,r,marks});
    if(field==='acorn') {
      const cup=new Path2D();
      cup.ellipse(0,-6,8.2,5.6,0,0,tau);
      list.push({field:'cup',pose,path:cup,x,y,radius:.013});
    }
  }
  // Project successive turns of a helix onto the visible side of the
  // cone. Each scale owns the same outline for drawing and picking.
  function pineCone(list,x,y,angle,length) {
    const probe=document.createElement('canvas').getContext('2d');
    const pose=placement(x,y,angle,.001),path=new Path2D(),scales=[];
    path.ellipse(0,length*.055,length*.173,length*.417,0,0,tau);
    for(let i=0;i<94;i++) {
      const t=i/94,a=i*2.39996323,side=Math.sin(a),front=Math.cos(a);
      if(front<-.31) continue;
      const r=length*(.115+.094*t)*Math.sin(Math.PI*(.03+.94*t))**.62;
      const u=r*side,v=length*(.86*t-.393)+r*front*.24;
      const size=length*(.052+.036*Math.sin(Math.PI*t))*(.92+.16*rand());
      const m=new DOMMatrix().translate(u,v).rotate(38*side+5*rand())
        .scale(size*(.6+.44*front),size);
      function shape(d) {
        const part=new Path2D();
        part.addPath(new Path2D(d),m);
        return part;
      }
      const plate=shape('M-1 -.5 Q-.9 -1 .11 -1.32 Q.89 -1.05 1 -.58 L.6 .46 L0 1.15 L-.73 .28 Z');
      path.addPath(plate);
      scales.push({path:plate,light:front-.46*side+.38*rand(),
        face:shape('M-.94 -.54 Q-.84 -.99 .1 -1.26 Q.86 -1 .94 -.58 L.16 .04 L-.57 -.14 Z'),
        ridge:shape('M-.94 -.54 Q-.84 -.99 .1 -1.26 L.72 -.95 L.08 -.99 Z'),
        point:shape('M-.35 -.52 L.08 -.88 L.38 -.52 L.02 -.35 Z'),
        grain:shape('M-.69 -.23 L-.14 .48 M-.37 -.09 L-.1 .29 M.64 -.22 L.23 .5')});
    }
    // Intersect the actual outline with its long axis so the ruler
    // includes the tips of the scales at either end.
    function end(sign) {
      let lo=0,hi=length*.65;
      for(let i=0;i<14;i++) {
        const d=(lo+hi)/2;
        if(probe.isPointInPath(path,0,sign*d)) lo=d;
        else hi=d;
      }
      return sign*lo;
    }
    list.push({field:'cone',tissue:'bundles',pose,path,scales,x,y,radius:length*.00062,top:end(-1),bottom:end(1)});
  }
  function pineNeedles(list,p,a) {
    for(const side of [-1,1]) {
      const length=49+rand()*29,bend=9*rand()-3;
      const pose=placement(p.x,p.y,a+side*.13,.001),path=new Path2D(),glint=new Path2D();
      path.moveTo(0,-.52);path.quadraticCurveTo(length/2,bend-1,length,0);
      path.quadraticCurveTo(length/2,bend+1,0,.52);path.closePath();
      glint.moveTo(0,-.23);glint.quadraticCurveTo(length/2,bend-.6,length,0);
      glint.quadraticCurveTo(length/2,bend,0,.06);glint.closePath();
      list.push({field:'needle',pose,path,glint,...pose.world(length/2,bend/2),radius:length*.00055});
    }
  }
  // Bundle each shoot's needles into one silhouette for drawing, picking
  // and microscopic clipping. Shared starting points mark pairs of needles.
  function pineSpray(list,p,a,length,tier) {
    const pose=placement(p.x,p.y,a,.001),path=new Path2D(),glint=new Path2D();
    const d=length*1000,sprigs=new Path2D();
    for(let i=0;i<d/5;i++) {
      const x=d-i*5,angle=(i%2?1:-1)*(.46+.44*rand()+i*.008);
      for(const s of [-1,1]) {
        const phi=angle+s*.13,l=48+rand()*27,u=Math.cos(phi),v=Math.sin(phi);
        const tipX=x+l*u,tipY=l*v,bend=3*rand()-1;
        const mx=(x+tipX)*.5-v*bend,my=tipY*.5+u*bend;
        // Keep every needle in the distant drawing. A stroke along
        // the centreline approximates its width before the taper resolves.
        sprigs.moveTo(x,0);sprigs.quadraticCurveTo(mx,my,tipX,tipY);
        path.moveTo(x+.58*v,-.58*u);
        path.quadraticCurveTo(mx+v,my-u,tipX,tipY);
        path.quadraticCurveTo(mx-v,my+u,x-.58*v,.58*u);path.closePath();
        glint.moveTo(x,0);
        glint.quadraticCurveTo(mx+.63*v,my-.63*u,tipX,tipY);
        glint.quadraticCurveTo(mx,my,x,0);
      }
    }
    list.push({field:'needle',tissue:'greenNeedle',pose,path,glint,sprigs,tier,...pose.world(d/2,0),radius:length/2+.076});
  }
  // A small palette of botanical drawings shares the blade's
  // silhouette. At higher magnification the original surface takes over.
  const greens=[
    ['#174e46','#307451'],['#226344','#468c54'],['#33814d','#65a75a'],
    ['#4e9551','#99bd54'],['#75aa44','#c2d960'],['#387b64','#74ad69'],
    ['#ac5934','#dd8343'],['#c2802a','#f0b848'],['#936236','#c49054']
  ];
  const leaves=Array.from({length:10},(_,index)=>sampledDrawing(192,(g,n)=>{
    g.scale(n/1024,n/1024);
    g.clip(blade.boundary);
    if(index===9) {
      g.fillStyle='#372f26';g.fillRect(0,0,1024,1536);
      return;
    }
    const [dark,light]=greens[index];
    g.fillStyle=dark;g.fillRect(0,0,1024,1536);
    const rib=new Path2D('M494 9 C525 127 399 504 360 807 C321 1110 382 1360 398 1526');
    const side=new Path2D(rib);
    side.lineTo(0,1540);side.lineTo(0,0);side.closePath();
    g.fillStyle=light;g.fill(side);
    g.lineCap='round';
    if(n>48) {g.strokeStyle='#ffe39788';g.lineWidth=9;g.stroke(blade.veins);}
    g.strokeStyle='#f8e6a2';g.lineWidth=20;g.stroke(rib);
    g.strokeStyle='#1f392b80';g.lineWidth=24;g.stroke(blade.boundary);
  },48,1.5));
  function drawItem(c,o,p,k,w,h,shadow,real,simple=false) {
    const {x,y,cs,sn,unit}=o.pose,s=k*unit;
    c.setTransform(s*cs,s*sn,-s*sn,s*cs,w/2+k*(x-p.x+shadow),h/2+k*(y-p.y+shadow*1.35));
    if(o.field==='blade') {
      if(shadow) {c.drawImage(leaves[9](blade.width*k),0,0,blade.width,blade.height);return;}
      const alpha=c.globalAlpha;
      if(real<1) c.drawImage(leaves[o.index](blade.width*k),0,0,blade.width,blade.height);
      if(real) {
        c.globalAlpha=real*alpha;
        c.drawImage(blade.source,0,0,blade.width,blade.height);
        c.globalAlpha=alpha;
      }
      return;
    }
    c.fillStyle='#584030';
    if(shadow) {c.fill(o.path);return;}
    if(s<=.2 && !o.paint && o.field!=='needle') {
      c.fillStyle=({twig:'#795433',moss:'#8c9843',pebble:'#a19e92',cone:'#9b542b',lichen:'#84966b'})[o.field]??'#955325';
      c.fill(o.path);return;
    }
    if(o.paint) return o.paint(c,s);
    if(o.field==='cone') {
      c.fillStyle='#42251c';c.fill(o.path);
      c.lineJoin='round';
      for(const s of o.scales) {
        c.fillStyle=s.light>.85?'#a35930':'#703b24';c.fill(s.path);
        c.strokeStyle='#432318';c.lineWidth=.43;c.stroke(s.path);
        c.strokeStyle='#572717ad';c.lineWidth=.18;c.stroke(s.grain);
        c.fillStyle=s.light>1.3?'#e7ae68':s.light>.6?'#cc874a':'#a35c32';c.fill(s.face);
        c.fillStyle=s.light>.6?'#ffda90':'#d49858';c.fill(s.ridge);
        c.fillStyle='#71391f';c.fill(s.point);
      }
    } else if(o.field==='needle') {
      if(simple && o.sprigs) {
        c.strokeStyle=['#355b3a','#398054','#65a050'][o.tier];
        c.lineWidth=1.04;c.stroke(o.sprigs);
        return;
      }
      c.fillStyle=['#154134','#166252','#347455'][o.tier]??'#565424';c.fill(o.path);
      c.fillStyle=o.tier==null?'#d5ad4a':'#b0d46a';c.fill(o.glint);
    } else if(o.field==='twig') {
      c.fill(o.path);
      c.fillStyle='#b9814b';c.fill(o.glint);
    } else if(o.field==='acorn') {
      c.fillStyle='#a55325';c.fill(o.path);
      c.fillStyle='#e99c49';c.beginPath();c.ellipse(-2,3,4,8,-.13,0,tau);c.fill();
    } else if(o.field==='cup') {
      c.fillStyle='#674329';c.fill(o.path);
      c.fillStyle='#ba8c57';
      for(let j=0;j<3;j++) for(let i=-1;i<2;i++) c.fillRect(i*4-1+(j%2),-10+j*3,2,1.3);
    } else if(o.field==='lichen') {
      c.fillStyle='#74855a';c.fill(o.path);
      for(const {lobe,x,y,r} of o.marks) {
        c.fillStyle='#a6ae77';c.fill(lobe);
        c.strokeStyle='#d5da9f';c.lineWidth=.38;c.stroke(lobe);
        c.fillStyle='#72503a';c.beginPath();c.arc(x,y,r*.25,0,tau);c.fill();
      }
    } else if(o.field==='pebble') {
      c.fillStyle='#626566';c.fill(o.path);c.save();c.clip(o.path);
      c.translate(-.11*o.r,-.21*o.r);c.fillStyle='#9a9d92';c.fill(o.path);
      c.translate(-.16*o.r,-.3*o.r);c.fillStyle='#c1bfaa';c.fill(o.path);c.restore();
    } else {
      c.fillStyle='#67733b';c.fill(o.path);
      c.save();c.clip(o.path);
      for(let j=0;j<3;j++) {
        c.fillStyle=['#808d43','#a7aa4e','#c3bd60'][j];c.beginPath();
        for(let i=j;i<o.marks.length;i+=3) {
          const [x,y,r]=o.marks[i];
          for(let k=0;k<4;k++) {
            const angle=i*2.4+k*1.57+.23*Math.sin(i+k);
            const dx=r*Math.cos(angle),dy=r*Math.sin(angle);
            c.moveTo(x+dx,y+dy);
            c.ellipse(x+.44*dx,y+.44*dy,.56*r,.30*r,angle,0,tau);
          }
        }
        c.fill();
      }
      c.restore();
    }
  }
  let earth;
  function groundPattern(width=768) {
    if(earth) return earth(width);
    const c=document.createElement('canvas'),g=c.getContext('2d');
    const n=c.width=c.height=768;
    g.fillStyle='#d9b980';g.fillRect(0,0,n,n);
    for(let i=0;i<3400;i++) {
      const x=rand()*n,y=rand()*n;
      const r=rand()**4*16+1;
      g.fillStyle=i%2?'#fff0b823':'#8c5a3018';
      g.beginPath();g.ellipse(x,y,r,r*.62,rand()*3,0,tau);g.fill();
    }
    earth=filteredImage(c);return earth(width);
  }
  return {segment,object,pineCone,pineNeedles,pineSpray,drawItem,groundPattern};
}
