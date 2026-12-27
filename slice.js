// An independent transverse section, in µm. This is a second cutting
// plane through representative tissue, not a reconstruction from the image.
function makeSlice() {
  const organism=leafCells(true);
  const width=264e-6,height=168e-6;
  const world=(x,y)=>({x:x*1e-6,y:y*1e-6});
  const all=[],plastids=[],nuclei=[],mitochondria=[];
  const patch={plastids,nuclei,mitochondria};
  const hit=document.createElement('canvas').getContext('2d');
  const tau=Math.PI*2;
  let seed=139;
  const random=()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
  const kinds={
    upper:['Upper epidermis','Under the waxy cuticle, these cells form a protective skin that lets light reach the palisade below.','#dcf5c2','#62b9a2'],
    lower:['Lower epidermis','The lower skin contains openings called stomata. Look for an opening between two green guard cells.','#c6ead4','#509b96'],
    cuticle:['Cuticle','A waxy coating helps limit evaporation from the surface.','#fff6a0','#dfa449'],
    guard:['Guard cell','Two guard cells flank a passage between the outside air and the spongy tissue.','#daf267','#569b35'],
    palisade:['Palisade mesophyll','These tall cells intercept sunlight. Chloroplasts line the sides of each cell around a central vacuole.','#e6f798','#68b948'],
    spongy:['Spongy mesophyll','Air passes between these irregular cells. Carbon dioxide can diffuse from the air to their chloroplasts.','#d8ed9c','#49a66c'],
    sheath:['Bundle sheath','A ring of cells surrounds the conducting tissues of this vein.','#fbe583','#b68e40'],
    vein:['Leaf vein','In this section xylem is above the phloem. The vein is enclosed by a bundle sheath.','#f6d280','#b26d37'],
    xylem:['Xylem vessel','Water and dissolved minerals travel through the hollow interiors of these reinforced tubes. Zoom into the blue water.','#a8f4ec','#218aa9'],
    phloem:['Phloem','This tissue carries sugars made in the leaf to other parts of the plant. The pink profiles represent sieve tubes and their neighbours.','#ffd2a2','#cf6662']
  };
  const cellTypes=new Set(['upper','lower','spongy','palisade','guard','sheath']);
  function cell(kind,x,y,a,b,shape='box',angle=0) {
    const path=new Path2D();
    if(kind==='cuticle') path.roundRect(x-a,y-b,2*a,2*b,b*.7);
    else if(shape==='oval') path.ellipse(x,y,a,b,angle,0,tau);
    else {
      const corners=shape==='box';
      const n=corners ? 24 : 10;
      const points=Array.from({length:n},(_,i)=>{
        const t=tau*i/n;
        if(corners) {
          const round=t=>Math.sign(t)*Math.abs(t)**.52;
          return [x+(a+.38*Math.sin(3*t+y))*round(Math.cos(t)),y+(b+.65*Math.sin(4*t+x))*round(Math.sin(t))];
        }
        const phi=t+.22*Math.sin(3*t+x);
        const r=i%2 ? .72+.22*random() : .94+.28*random();
        return [x+a*r*Math.cos(phi),y+b*r*Math.sin(phi)];
      });
      const mid=i=>points[i].map((v,j)=>(v+points[(i+1)%n][j])/2);
      path.moveTo(...mid(n-1));
      points.forEach((p,i)=>path.quadraticCurveTo(...p,...mid(i)));
      path.closePath();
    }
    const o={kind,path,x,y,a,b,sites:[],radius:Math.max(a,b)*1.25+1};
    all.push(o);
    return o;
  }
  function site(o,u,v,a,b,angle,list=plastids) {
    // A lobe can be too narrow for a chloroplast near its tip.
    if(o.kind==='spongy') {
      hit.lineWidth=2*b+.5;
      for(let j=0;j<3 && hit.isPointInStroke(o.path,o.x+u,o.y+v);j++) {
        u*=.9;v*=.9;
      }
    }
    const p={...placement(o.x+u,o.y+v,angle),a,b};
    list.push(p);
    if(list===plastids) o.sites.push(p);
  }
  function skin(kind,start,end,n,y) {
    for(let i=0;i<n;i++) {
      const a=(end-start)/(n*2),o=cell(kind,start+a*(2*i+1),y,a,8.5);
      site(o,random()*a-a*.5,random()*6-3,2.7,1.9,random()-.5,nuclei);
    }
  }
  skin('upper',0,264,11,18);
  for(let i=0;i<16;i++) {
    const x=(i+.5)*16.5;
    const bottom=73+random()*5-14*Math.exp(-((x-132)**2)/1100);
    const b=(bottom-27)/2;
    const o=cell('palisade',x,27+b,8+random()*.2,b);
    const count=Math.floor(b/2.95);
    for(const s of [-1,1]) for(let j=0;j<count;j++)
      site(o,s*(4.95+random()*.95),b*(2*(j+.5)/count-1)*.92+.52*Math.sin(i*3+j),2.05+random()*.56,1.35,1.33+.47*random());
    site(o,0,random()*b-b*.5,3.3,2.65,1.45,nuclei);
    site(o,1.8,b-2.7,.76,.35,.3,mitochondria);
  }
  for(const [x,y,a,b] of [
    [10,92,12,14],[36,89,14,12],[64,92,13,14],[89,89,12,11],
    [174,91,12,12],[200,90,14,12],[231,91,15,12],[256,89,10,12],
    [23,113,17,11],[81,114,15,12],[104,115,10,10],[159,118,12,11],
    [187,114,14,13],[219,112,14,11],[250,116,15,13],
    [7,132,11,10],[34,133,13,10],[71,136,12,9],[96,135,13,10],
    [125,133,15,12],[149,137,10,8],[176,135,14,9],[209,135,16,10],[239,136,13,9],[262,134,10,9]
  ]) {
    const o=cell('spongy',x,y,a,b,'lobed');
    for(let j=0;j<7;j++) {
      const t=(j+.2*random())*tau/7;
      site(o,(a-3.7)*Math.cos(t),(b-3.6)*Math.sin(t),1.85,1.14,t+1.57);
    }
    site(o,-.9,.4,2.6,2.02,random(),nuclei);
  }
  skin('lower',0,41,2,152);
  skin('lower',67,264,9,152);
  for(const side of [-1,1]) {
    const o=cell('guard',54+side*7.9,152,5.3,7.8,'oval',side*.17);
    for(const y of [-4,0,4]) site(o,.6,y,1.7,1.3,side*.4);
  }
  cell('cuticle',132,9,132,1.15);
  cell('cuticle',21,160,21,1);
  cell('cuticle',165,160,99,1);
  cell('vein',132,91,27,24,'oval');
  for(let j=0;j<15;j++) {
    const a=tau*j/15+.022*Math.sin(j*23);
    cell('sheath',132+25.8*Math.cos(a),91+23.5*Math.sin(a),5.53,4.62+.51*Math.sin(j*2.7),'oval',a+1.57);
  }
  for(const [x,y,r] of [[132,84,7.55],[119,87,5.2],[145,87,5.2],[122,77,3.6],[142,77,3.6]])
    cell('xylem',x,y,r,r,'oval');
  for(const [x,y,r] of [[117,96,3],[125,96,4.5],[135,97,5.3],[145,96,4],[122,103,2.3],[130,105,3.6],[139,104,2.9]])
    cell('phloem',x,y,r,r*.91,'oval');
  const visibleAt=(o,x,y)=>Math.abs(x-o.x)<o.radius && Math.abs(y-o.y)<o.radius;
  function inspect(point,level=0) {
    const x=point.x*1e6,y=point.y*1e6;
    const o=all.findLast(c=>visibleAt(c,x,y) && hit.isPointInPath(c.path,x,y));
    if(!o) return air.inspect(point,level,y<10||y>160||x<0||x>264 ? 'Outside air' : 'Air space',
      'Air occupies the spaces between the cells. Follow the open channel between the guard cells to the outside.');
    const [title,description,color]=kinds[o.kind];
    const layers=[{name:title,color}];
    hit.lineWidth=o.kind==='xylem' ? 2.4 : .56;
    if(hit.isPointInStroke(o.path,x,y) && o.kind!=='cuticle')
      return {title:o.kind==='xylem'?'Vessel wall':'Cell wall',description:'The wall supports this cell. The xylem vessels have especially thick walls.',layers,todo:organism.coverage.at('wall',level)};
    const inner=organism.inspectOrganelles(patch,x,y,false,point,world,level,layers);
    if(inner) return inner;
    const result={title,description,layers:[]};
    if(o.kind==='xylem') {
      if(level<4) result.find={label:'See water molecules',span:2.1e-9,target:()=>world(o.x,o.y)};
      return water.inspect(point,level,result);
    }
    if(o.sites.length) {
      const d=p=>Math.hypot(p.x-x,p.y-y);
      const p=o.sites.reduce((a,b)=>d(a)<d(b)?a:b);
      result.find={label:'Explore a chloroplast',span:7e-6,target:()=>world(p.x,p.y)};
    }
    if(cellTypes.has(o.kind) && level>=2) {
      hit.lineWidth=4;
      if(hit.isPointInStroke(o.path,x,y)) return cytoplasm.inspect(point,level,layers,organism.coverage);
      return water.inspect(point,level,{title:'Vacuole',description:'The pale centre is filled with water and dissolved substances.',layers,todo:organism.coverage.at('vacuole',level)});
    }
    if(!cellTypes.has(o.kind)) result.todo=organism.coverage.at('transport',level);
    return result;
  }
  function paintTissue(c,viewport,dpr,{visible,stroke,fill,wash,linear,markIncomplete,paintCytoplasm,level}) {
    c.save();c.resetTransform();
    c.fillStyle='#102d36';c.fillRect(0,0,c.canvas.width,c.canvas.height);
    drawAir(c,viewport,dpr);
    c.restore();
    for(const {x,y,a,b,radius,path,kind} of all) {
      if(!visible(x,y,radius)) continue;
      const [,,light,dark]=kinds[kind];
      const tube=kind==='xylem';
      fill(path,a>b*3 ? linear(x,y-b,x,y+b,light,dark) :
        wash(x-.18*a,y-.22*b,Math.max(a,b)*1.39,light,light,dark,dark));
      c.save();c.clip(path);
      if(tube || cellTypes.has(kind)) drawWater(c,viewport,dpr);
      if(!tube && !cellTypes.has(kind)) markIncomplete('transport',path);
      if(cellTypes.has(kind)) {
        if(level<4) markIncomplete('vacuole',path);
        stroke(path,8,dark+'36');stroke(path,5.9,dark+'55');
        stroke(path,4.2,dark);
        stroke(path,3.8,light);stroke(path,3.55,dark);
        stroke(path,1.5,'#23584e');
        stroke(path,1.2,'#dcdf7c');
        paintCytoplasm(path,4);
      }
      if(tube) {
        stroke(path,2.7,'#723d2a');stroke(path,2.28,'#ffc56d');stroke(path,.89,'#a74e30');
      }
      c.restore();
      stroke(path,.32,kind==='cuticle'?'#ffde87':'#274c42');
      if(kind!=='cuticle') markIncomplete('wall',path,tube?2.4:.56);
    }
  }
  const views={
    xylem:()=>({target:world(132,84),span:37e-6}),
    water:()=>({target:world(132,84),span:2.1e-9}),
    cytoplasm:()=>({target:cytoplasm.nearest(world(53,29),inspect),span:320e-9}),
    palisade:()=>({target:world(57.75,42),span:48e-6}),
    pore:()=>({target:world(54,151),span:41e-6})
  };
  function labelAt(point,pixel,coverage,anchor) {
    const level=Math.max(0,organism.stage(pixel));
    return organism.cellLabel(inspect,point,pixel,level,coverage,anchor);
  }
  function* labelPoints(camera) {
    const {pixel}=camera;
    if(pixel<5e-9) return yield* air.labelPoints(camera);
    for(const o of all) yield world(o.x,o.y);
    if(pixel<=350e-9) for(const o of nuclei) yield world(o.x,o.y);
    if(pixel<=155e-9) for(const o of mitochondria) yield world(o.x,o.y);
  }
  return {...organism,labelAt,labelPoints,width,height,fit:true,focus:width/2,maxZoom:5.85,views,inspect,paintTissue,
    stage:pixel=>Math.max(0,organism.stage(pixel)),
    neighbourhood:p=>({x:p.x*1e6,y:p.y*1e6,patch,world})};
}
