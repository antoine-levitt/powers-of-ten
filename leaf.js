// The blade is in metres. Work in a nearby frame in µm for the cell
// geometry and in nm inside each membrane, even at atomic magnification.
function makeLeaf(source) {
  const organism=leafCells();
  const {coverage}=organism;
  const blade=bladeModel(source);
  const {width,height}=blade;
  const centre={x:width/2,y:height/2};
  const margin=leafMargin(centre,organism);
  const pore=new Path2D('M0 -6.4 C -2.95 -3.2 -2.8 3.6 0 6.4 C 2.8 3.6 2.95 -3.2 0 -6.4 Z');
  const guard=new Path2D('M0 -10.6 C 4.7 -11 8.8 -6.3 8.95 -.2 C 9.1 6.1 5 11 0 10.6 L0 6.4 C 2.8 3.6 2.95 -3.2 0 -6.4 Z');
  const pavement=pavementField(guard,pore);
  const patches=new Map();
  // Rebase before passing coordinates to Canvas. Keep the final translation
  // back to the original leaf, even when the pavement motif repeats.
  function localFrame(point) {
    const x=(point.x-centre.x)*1e6, y=(point.y-centre.y)*1e6;
    const dx=Math.round(x/pavement.width)*pavement.width;
    const dy=Math.round(y/pavement.height)*pavement.height;
    const u=x-dx,v=y-dy;
    const world=(x,y)=>({x:centre.x+(x+dx)*1e-6,y:centre.y+(y+dy)*1e-6});
    return {x:u,y:v,world};
  }
  function neighbourhood(point,w=0,h=0) {
    const frame=localFrame(point);
    const left=104*Math.round(frame.x/104), top=88*Math.round(frame.y/88);
    const cols=Math.ceil(w/104)+1,rows=Math.ceil(h/88)+1;
    const key=[left,top,cols,rows].join(',');
    let patch=patches.get(key);
    if(!patch) {
      patch=pavement.patch(left-52*cols,top-44*rows,104*cols,88*rows);
      if(patches.size>=8) patches.delete(patches.keys().next().value);
      patches.set(key,patch);
    }
    return {patch,...frame};
  }
  const surfaceTopics={'Leaf blade':'blade',Midrib:'midrib',Petiole:'petiole',Vein:'vein','Lower epidermis':'lower'};
  function inspect(point,level=0) {
    if(!blade.contains(point)) return air.inspect(point,level,'Air around the leaf','outside');
    if(margin.enabled && level>=-1) {
      const place=margin.locate(point,level);
      if(place) return margin.inspect(point,level,place);
    }
    if(level<0) {
      const title=level===-1?'Lower epidermis':blade.feature(point);
      const span=level===-3?2.3e-3:level===-2?280e-6:42e-6;
      const find={label:level===-3?'Explore the surface':level===-2?'See the epidermis':'Find a stoma',span,target:()=>{
        if(level!==-1) return point;
        const {x,y,patch,world}=neighbourhood(point,160,160);
        const candidates=patch.stomata.filter(o=>blade.contains(world(o.x,o.y)));
        const d=o=>Math.hypot(o.x-x,o.y-y);
        const p=candidates.sort((a,b)=>d(a)-d(b))[0];
        return p ? world(p.x,p.y) : centre;
      }};
      return {title,topic:surfaceTopics[title],layers:[],find};
    }
    const {x,y,patch,world}=neighbourhood(point);
    const {onWall,stroke}=patch;
    const {u,v,inside,inPore}=patch.locate(x,y);
    const layers=[inside?{name:'Guard cell',color:'#69a638'}:{name:'Pavement cell',color:'#59b89b'}];
    const info=(title,topic,id)=>({title,topic,layers,todo:coverage.at(id,level)});
    if(stroke(pore,u,v,.75)) {
      layers.length=0;
      return info('Pore wall','poreWall','wall');
    }
    if(inPore) {
      const result=air.inspect(point,level,'Stomatal pore','pore');
      if(level<=1) {
        const d=o=>Math.hypot(x-o.x,y-o.y);
        const p=patch.plastids.filter(o=>o.side).sort((a,b)=>d(a)-d(b))[0];
        result.find={label:'Explore a chloroplast',span:7e-6,target:()=>world(p.x,p.y)};
      }
      return result;
    }
    if(stroke(guard,Math.abs(u),v,.63)) return info('Guard cell wall','guardWall','wall');
    if(!inside && onWall(x,y,.35)) {
      if(level>1 && onWall(x,y,.034)) return info('Middle lamella','middle','seam');
      if(level>1 && !onWall(x,y,.334)) return info('Plasma membrane','membrane','membrane');
      return level>1 ? info('Primary cell wall','primaryWall','wall') : info('Two adjoining walls','adjoining','wall');
    }
    const result=organism.inspectOrganelles(patch,x,y,inside,point,world,level,layers);
    if(result) return result;
    if(level>=2 && (inside || onWall(x,y,2.9))) return cytoplasm.inspect(point,level,layers,coverage);
    if(inside) return info('Guard cell','guard');
    if(onWall(x,y,2.9)) return info('Cytoplasm','cytoplasm');
    return level<2 ? info('Pavement cell','pavement') :
      water.inspect(point,level,info('Vacuole','vacuole','vacuole'));
  }
  // Named views refer to the model, so links survive changes in layout.
  const central=neighbourhood(centre);
  const {plastids,nuclei,mitochondria}=central.patch;
  const organelles=list=>list.filter(o=>o.side && Math.hypot(o.x,o.y)<11);
  const centreOf=o=>central.world(o.x,o.y);
  const chloroplast=()=>centreOf(organelles(plastids)[2]);
  const featured=()=>inspect(chloroplast()).find.target();
  const views={
    surface:()=>({target:centre,span:1.6e-3}),
    epidermis:()=>({target:centre,span:240e-6}),
    stoma:()=>({target:centre,span:45e-6}),
    cytoplasm:()=>({target:cytoplasm.nearest(central.world(.65,13),inspect),span:320e-9}),
    wall:()=>({target:central.world(.07,13),span:.83e-6}),
    chloroplast:()=>({target:chloroplast(),span:7e-6}),
    granum:()=>({target:chloroplast(),span:1e-6}),
    water:()=>({target:chloroplast(),span:2.4e-9}),
    chlorophyll:()=>({target:featured(),span:8e-9}),
    magnesium:()=>({target:featured(),span:1e-9}),
    mitochondrion:()=>({target:centreOf(organelles(mitochondria)[1]),span:2.4e-6}),
    nucleus:()=>{
      const nucleus=organelles(nuclei)[0];
      // Centre on the nucleus with its nucleolus visible beside the pin.
      const p=nucleus.world(-.26,0);
      return {target:central.world(p.x,p.y),span:2.6e-6};
    }
  };
  function labelAt(point,pixel,coverage,anchor) {
    const level=organism.stage(pixel);
    if(level<0 && !blade.contains(point)) return;
    if(level<-1) return blade.feature(point);
    if(level===-1 && !(margin.enabled && margin.locate(point))) {
      // The relief already shows pores. Check only the surface geometry.
      const {x,y}=localFrame(point);
      const {inside,inPore}=pavement.surface.locate(x,y);
      const title=inPore ? 'Stomatal pore' : inside ? 'Guard cell' : 'Pavement cell';
      const topic=inPore ? 'pore' : inside ? 'guard' : 'pavement';
      if(anchor) anchor.detail={...inspect(point,level),title,topic};
      return title;
    }
    return organism.cellLabel(inspect,point,pixel,level,coverage,anchor);
  }
  function* labelPoints(camera) {
    const {pixel}=camera;
    if(pixel<5e-9) return yield* air.labelPoints(camera);
    if(organism.stage(pixel)<-1) {
      // Source image coordinates on the midrib, blade, veins and petiole.
      for(const [x,y] of [[360,807],[396,1490],[733,1035],[670,650],[264,638],[552,842]])
        yield {x:x*blade.unit,y:y*blade.unit};
    } else {
      if(margin.enabled) {
        const {x,y}=margin.local(camera.centre);
        if(margin.nearby(x,y,camera.w*pixel*5e5,camera.h*pixel*5e5)) {
          for(const cell of margin.patch.cells) yield margin.world(cell.x+3,cell.y);
          if(pixel<=220e-9) for(const p of margin.patch.plastids) yield margin.world(p.x,p.y);
        }
      }
      const {world}=localFrame(camera.centre);
      const patch=organism.stage(pixel)===-1 ? pavement.surface : neighbourhood(camera.centre).patch;
      for(const o of patch.stomata) {
        yield world(o.x,o.y);
        const guard=o.world(5,0);
        yield world(guard.x,guard.y);
      }
      if(patch===pavement.surface) return;
      for(const list of [patch.nuclei,patch.plastids,patch.mitochondria]) {
        for(const o of list) yield world(o.x,o.y);
      }
    }
  }
  return {...organism,labelAt,labelPoints,views,blade,width,height,fit:true,focus:centre.x,maxZoom:8.1,inspect,
    centre,pore,guard,pavement,neighbourhood,margin,
    context(camera,sample) {
      const span=camera.pixel*Math.min(camera.w,camera.h);
      if(margin.enabled && span<400e-6) {
        const place=margin.locate(camera.centre);
        if(place && !place.outside && span>22e-6) return 'Spongy mesophyll';
      }
      return organism.context(camera,sample);
    }};
}
