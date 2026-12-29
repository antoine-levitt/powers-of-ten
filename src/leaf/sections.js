// Two windows below the lower epidermis. The midrib window is turned
// into cross section. The neighbouring mesophyll stays in plan view.
const leafCuts=[
  {key:'vascularBundle',title:'Vascular bundle',dx:-6596,dy:11530,r:127},
  {key:'mesophyll',title:'Spongy mesophyll',dx:-6146,dy:11530,r:128}
];
function leafSections(leaf,detail) {
  const cuts=leafCuts.map(c=>({...c,x:leaf.centre.x+c.dx*1e-6,y:leaf.centre.y+c.dy*1e-6}));
  // forestFields shifts both axes by .25 m. Align the centres with
  // (160,160) in the 320 µm tiles. Keep the same frame at atomic scale.
  const local=(p,cut)=>({x:p.x-cut.x+80e-6,y:p.y-cut.y+80e-6});
  function at(p) {
    for(const cut of cuts)
      if(Math.abs(p.x-cut.x)<cut.r*1e-6 && Math.hypot(p.x-cut.x,p.y-cut.y)<cut.r*1e-6) return cut;
  }
  function inspect(p,level) {
    const cut=level>=-1 && at(p);
    if(!cut) return;
    const host={topic:cut.key,title:cut.title,layers:[]};
    const hit=detail.inspect(cut.key,local(p,cut),level,host);
    return {...hit,cut:host,ground:false};
  }
  function context(camera,sample) {
    const span=camera.pixel*Math.min(camera.w,camera.h);
    if(span>115e-6) return sample.cut;
    if(sample.topic==='sucrose' || sample.hostTopic==='sucrose')
      return span<6e-9 ? {topic:'sucrose',title:'Sucrose'} : {topic:'phloem',title:'Phloem'};
    if(span<9e-6 && (sample.organelle || sample.host || sample.fluid || sample.wall || sample.gas))
      return leaf.context(camera,sample);
    if(sample.organelle && span>9e-6) return sample.lineage.at(-1)??sample.cut;
    if(sample.lineage.length && sample.host) return sample.lineage.at(-1);
    return {topic:sample.topic,title:sample.title};
  }
  function paint(c,v,dpr,section,under) {
    const {width:w,height:h}=c.canvas,k=dpr/v.pixel;
    const p={x:v.min.x+w/(2*k),y:v.min.y+h/(2*k)};
    const reach=.5*Math.hypot(w,h)/k;
    const full=cuts.find(cut=>Math.hypot(p.x-cut.x,p.y-cut.y)+reach<cut.r*1e-6);
    if(full && v.pixel<=1e-6) {
      detail.paint(full.key,c,{...v,min:local(v.min,full)},dpr,section);
      return;
    }
    under();
    for(const cut of cuts) {
      if(Math.hypot(p.x-cut.x,p.y-cut.y)>reach+cut.r*1e-6) continue;
      const x=(cut.x-v.min.x)*k,y=(cut.y-v.min.y)*k,r=cut.r*1e-6*k;
      c.save();c.resetTransform();
      const ring=new Path2D();ring.arc(x,y,r,0,2*Math.PI);
      c.clip(ring);
      detail.paint(cut.key,c,{...v,min:local(v.min,cut)},dpr,section);
      c.resetTransform();c.globalAlpha=detailOpacity(2e-6,v.pixel);
      c.lineWidth=4*dpr;c.strokeStyle='#234d3e';c.stroke(ring);c.restore();
    }
  }
  // The mesophyll bookmark follows the chloroplast on the right of
  // the central cell all the way to its own chlorophyll magnesium.
  function pigment() {
    const {parts}=detail.fields.mesophyll.get();
    const o=parts.plastids.find(o=>Math.abs(o.x-175.1)<.01 && Math.abs(o.y-160)<.01);
    leaf.prepare(o);
    const p=leaf.antenna.nearest(o,0,0),q=o.world(p.x,p.y);
    return {x:cuts[1].x+(q.x-160)*1e-6,y:cuts[1].y+(q.y-160)*1e-6};
  }
  function carbon() {
    // Aim into the gap between the central cell and its neighbours.
    const m=air.molecules.find(m=>m.gas.symbol==='CO2').atoms.at(-1);
    const near=(um,nm)=>(Math.round((um*1000-nm)/air.size)*air.size+nm)*1e-9;
    return {x:cuts[1].x+near(19.5,m.x),y:cuts[1].y+near(10,m.y)};
  }
  return {cuts,inspect,context,paint,pigment,carbon};
}

function leafSectionFields({tile,fields,oval,random,tau}) {
  const sap=cellFluid('phloem');
  function fluid(key,offset,inspect,paint) {
    const point=p=>({x:p.x+offset.x,y:p.y+offset.y});
    fields[key]={pitch:.18,opaqueAt:1e-9/16,level:3,
      inspect:(p,l,h)=>inspect(point(p),l,h),
      paint(c,v,dpr,alpha) {
        const {width:w,height:h}=c.canvas,z=dpr*1e-6/v.pixel;
        if(v.pixel>1e-9/16)
          tissueGrain(c,v.min.x*1e6+w/(2*z),v.min.y*1e6+h/(2*z),z,w,h,alpha);
        paint(c,{...v,min:point(v.min)},dpr);
      }};
  }
  // 250080 µm is an integer number of both repeat periods.
  const oxygen=water.molecules[0];
  fluid('xylemSap',{x:oxygen.x*1e-9,y:oxygen.y*1e-9},water.inspect,drawWater);
  fluid('phloemSap',{x:8e-9,y:8e-9},sap.inspect,sap.paint);
  tile('vascularBundle',-1,2,320,({c,fill,stroke,zone,radial,organelle})=>{
    c.fillStyle='#426943';c.fillRect(0,0,320,320);
    zone('primaryWall','cellulose');
    const rand=random(801);
    for(let j=-7;j<=7;j++) for(let i=-6;i<=6;i++) {
      const x=160+22*i+(j&1)*11,y=160+19*j;
      const cell=oval(x,y,10.6,10.3,rand()*tau);
      fill(cell,rand()<.5?'#91b866':'#acc879');zone('vascularBundle','water',cell);
    }
    // A sheath around the transport tissues. Upper side of the leaf up.
    for(let n=0;n<36;n++) {
      const a=n*tau/36,x=160+104*Math.cos(a),y=158+99*Math.sin(a);
      const shell=oval(x,y,12,8.5,a);
      fill(shell,'#cbda85');stroke(shell,'#55733e',.7);zone('vascularBundle','water',shell);
    }
    const bundle=oval(160,158,95,89);
    fill(bundle,'#935938');zone('woodWall','woodWall',bundle);
    const lower=new Path2D('M72 184 Q160 210 248 184 C228 268 92 268 72 184Z');
    fill(lower,'#776332');zone('primaryWall','cellulose',lower);
    for(const [u,v,r] of [[0,0,27],[-49,-10,21],[49,-10,21],[-25,-44,20],[25,-44,20],
      [0,-69,11],[-54,-47,12],[54,-47,12],[-78,-3,8],[78,-3,8],[-32,17,8],[32,17,8]]) {
      const x=160+u,y=160+v;
      const rim=oval(x,y,r,r);
      fill(rim,'#ffc172');stroke(rim,'#693e28',1);zone('woodWall','woodWall',rim);
      stroke(oval(x,y,r*.89,r*.89),'#ce804a',.9);
      const vessel=oval(x,y,r*.79,r*.79);
      fill(vessel,radial(x,y,r,'#b8f4dc','#66c9cb','#29748c'));zone('xylem','xylemSap',vessel);
      for(let j=0;j<12;j++) {
        const a=tau*j/12;
        fill(oval(x+.83*r*Math.cos(a),y+.83*r*Math.sin(a),.48,r*.064,a),'#834934');
      }
    }
    for(const [u,v,r] of [[0,52,10],[-29,50,10],[29,50,10],[-56,41,9],[56,41,9],
      [-13,74,8],[13,74,8],[-40,65,7],[40,65,7],[-74,32,6],[74,32,6]]) {
      const x=160+u,y=160+v;
      const tube=oval(x,y,r,r);
      fill(tube,radial(x,y,r,'#fff2a1','#f5c45b','#de9240'));
      stroke(tube,'#fde999',.8);zone('phloem','phloemSap',tube);
      const a=x+(u<0?-1:1)*(r+4.8);
      const cell=oval(a,y,4.4,6.6);
      fill(cell,'#95d384');zone('companionCell','cyto',cell);
      organelle('nucleus',a,y+1.6,2.7,2.1,1.3);
    }
  },1024);
  tile('mesophyll',-1,2,320,({c,fill,zone,radial,organelle})=>{
    c.fillStyle='#163c41';c.fillRect(0,0,320,320);
    zone('leafAir','air');
    const rand=random(150);
    for(let j=-4;j<=4;j++) for(let i=-4;i<=4;i++) {
      const central=!i && !j;
      const x=160+i*39+(j&1)*19.5+(central?0:4*rand()-2);
      const y=160+j*34+(central?0:4*rand()-2);
      if(Math.hypot(x-160,y-160)>149) continue;
      const r=central?18:12.5+rand()*4.6;
      const angle=central?0:rand()*tau;
      const count=Math.floor(r*.7);
      const wall=oval(x,y,r,r*.94);
      fill(wall,'#d7e88b');zone('primaryWall','cellulose',wall);
      const cell=oval(x,y,r-.55,r*.94-.55);
      fill(cell,'#5da457');zone('mesophyll','cyto',cell);
      const vac=oval(x,y,r-5,r*.94-5);
      fill(vac,radial(x,y,r,'#bce3a2','#8cca83','#559861'));zone('vacuole','sap',vac);
      for(let n=0;n<count;n++) {
        const t=angle+n*tau/count;
        const u=x+(r-2.9)*Math.cos(t),v=y+(r*.94-2.9)*Math.sin(t);
        if(n===6) organelle('nucleus',u-.7*Math.cos(t),v-.7*Math.sin(t),2.9,2.4,t+Math.PI/2);
        else organelle('chloroplast',u,v,2.25,1.45,t+Math.PI/2);
      }
    }
  },1024);
}
