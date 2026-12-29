// Both kidneys use the same section, reflected at the midline. All
// coordinates here are mm from the top of the ureter, except in cortex().
const renalViews=[
  ['renalCortex','Renal cortex',118,-270,.036,'kidney outer layer nephron filtration'],
  ['renalPyramid','Renal pyramid',108,-270,.034,'kidney medulla collecting ducts'],
  ['renalPelvis','Renal pelvis',93,-270,.048,'kidney urine ureter calyces'],
  ['glomerulus','Glomerulus',118,-270,.00039,'kidney capillaries nephron blood filter'],
  ['bowmanCapsule','Bowman’s capsule',118,-269.894,.00029,'kidney glomerular capsule filtrate nephron'],
  ['renalTubule','Renal tubule',118.186,-270,.00017,'kidney nephron reabsorption']
];
const renalKeys=renalViews.map(row=>row[0]);
const kidneys=[{x:-150,y:-258,s:-1},{x:93,y:-270,s:1}];
function kidneySection(scenes) {
  const probe=sectionProbe(),pelvisWidth=5;
  const local=(p,k=p.xMM<0?kidneys[0]:kidneys[1])=>({x:(p.xMM-k.x)*k.s,y:p.yMM-k.y});
  const pyramids=[
    [-4,-24,-10,-37,6,-43],[3,-19,10,-41,19,-28],
    [7,-10,20,-25,23,-10],[8,0,23,-7,23,8],
    [6,12,22,11,19,26],[2,21,17,29,7,40],[-6,25,3,42,-12,36]
  ].map(([x,y,a,b,u,v])=>{
    const path=new Path2D(),rays=new Path2D();
    path.moveTo(x,y);path.lineTo(a,b);path.quadraticCurveTo((a+u)*.6-x*.2,(b+v)*.6-y*.2,u,v);path.closePath();
    for(let i=1;i<7;i++) {
      const t=i/7;
      rays.moveTo(x,y);rays.lineTo(a+(u-a)*t,b+(v-b)*t);
    }
    return {path,rays};
  });
  const pelvis=new Path2D('M-7 0 L0 0 L0 10 M0 0 Q-6 -10 -4 -24 M-3 -13 L3 -19 M-2 -6 L7 -10 M0 0 L8 0 M0 6 L6 12 M0 9 Q-5 15 -6 25 M-4 17 L2 21');
  // The pelvis crosses the pyramids, which in turn cover the cortex.
  // Stop as soon as the disc (or single point) is fully covered.
  function visible(p,r=0) {
    const {x,y}=local(p),layers=new Set();
    const tube=probe(pelvis,x,y,r,pelvisWidth);
    if(tube>=0) layers.add(scenes.renalPelvis);
    if(tube>0) return layers;
    for(const {path} of pyramids) {
      const hit=probe(path,x,y,r);
      if(hit>=0) layers.add(scenes.renalPyramid);
      if(hit>0) return layers;
    }
    layers.add(scenes.renalCortex);
    return layers;
  }
  const opacity=span=>1-refinement(span,.19,.36);
  const micro=(q,scale)=>({x:(q.x-25)*1000*scale,y:q.y*1000*scale});
  // Cell coordinates are in µm. Both queries and drawing visit the
  // staggered lattice in paint order, including jitter at row seams.
  function lattice(dx,dy,margin,make) {
    return (a,r,visit)=>{
      const reach=r+margin;
      for(let j=Math.ceil((a.y-reach)/dy);j<=Math.floor((a.y+reach)/dy);j++) {
        const shift=(j&1)*dx/2;
        for(let i=Math.ceil((a.x-reach-shift)/dx);i<=Math.floor((a.x+reach-shift)/dx);i++)
          visit(make(i*dx+shift,j*dy,terrain.hash(i,j)));
      }
    };
  }
  const tuft=94,capsule=115,rim=121,fineSpan=.0018;
  const loopWidth=14,wallWidth=20,crossingWidth=3;
  const corpuscles=lattice(680,590,168+118,(x,y,h)=>
    x||y ? {x:x+h%119,y:y+(h>>8)%117} : {x,y});
  const tubules=lattice(62,54,28+4,(u,v,h)=>({
    x:u+h%7-3,y:v+((h>>5)&7)-3,u,v,r:25+((h>>9)&3),inner:8+h%8,h
  }));
  // The crossing passes in front of the loops. Place the other cells
  // along their centreline, leaving room where the projections meet.
  const crossing=new Path2D('M-29 -6 Q-36 0 -29 6 H29 Q36 0 29 -6Z');
  let rows;
  function bloodRows() {
    const cells=[];
    for(let i=-2;i<=2;i++)
      cells.push({x:11*i,y:1.1*Math.sin(i*7),r:3.85,b:3.4,a:0});
    const line=document.createElementNS('http://www.w3.org/2000/svg','path');
    line.setAttribute('d',trace);
    const length=line.getTotalLength();
    for(let d=3;d<length;d+=10.5) {
      const {x,y}=line.getPointAtLength(d);
      if(Math.abs(x)<38 && Math.abs(y)<12 || cells.some(u=>(u.x-x)**2+(u.y-y)**2<72)) continue;
      cells.push({x,y,r:3.85,b:3.4,a:0});
    }
    // Blood is drawn in screen axes, including in the reflected kidney.
    return [1,-1].map(side=>{
      const list=cells.map(d=>({...d,x:d.x*side}));
      return (q,r,visit)=>{
        for(const d of list) if(Math.abs(q.x-d.x)<r+4 && Math.abs(q.y-d.y)<r+4) visit(d);
      };
    });
  }
  function bloodAt(x,y,side) {
    rows??=bloodRows();
    return {x:side*x*1e-6,y:y*1e-6,host:scenes.glomerulus,visit:rows[side===1?0:1],
      marginX:(29-Math.abs(x))*1e-6,marginY:(6-Math.abs(y))*1e-6};
  }
  // Keep the host and its fluid in one result. In particular a solid
  // wall in front of another loop must stop the search for blood.
  function at(p,span=p.site.span) {
    if(opacity(span/p.body.scale)<.5) return {host:scenes.kidney};
    const [host]=visible(p);
    if(host!==scenes.renalCortex || span>.005) return {host};
    const a=micro(local(p),p.body.scale),side=p.xMM<0?-1:1;
    const fine=span<fineSpan;
    const water=(host,x,y)=>({host,fluid:{host,x:side*x*1e-6,y:y*1e-6,water:true}});
    let hit;
    corpuscles(a,0,u=>{
      const x=a.x-u.x,y=a.y-u.y,r=Math.hypot(x,y);
      if(Math.abs(x)>168 || Math.abs(y)>rim) return;
      if(fine) {
        const crossingHit=probe(crossing,x,y)>0;
        const border=!crossingHit && probe(crossing,x,y,0,crossingWidth)>0;
        if(crossingHit || !border && probe(loops,x,y,0,loopWidth)>0)
          hit={host:scenes.glomerulus,fluid:bloodAt(x,y,side)};
        else if(border || probe(loops,x,y,0,wallWidth)>0) hit={host:scenes.glomerulus};
        else if(lumen.contains(x,y)) hit=water(scenes.renalTubule,x,y);
        else if(outlet.contains(x,y)) hit={host:scenes.renalTubule};
      }
      if(r<=tuft) {
        const dx=-side*x;
        hit={...hit,host:{...scenes.glomerulus,observation:'Diameter · '+2*tuft+' µm',
          measure:{axis:{x:1,y:0},start:(dx-tuft)*1e-6,end:(dx+tuft)*1e-6,offset:-y*1e-6}}};
      } else if(!hit && r<=rim) {
        hit=r<capsule ? water(scenes.bowmanCapsule,x,y-106) : {host:scenes.bowmanCapsule};
      }
    });
    if(!hit && fine) tubules(a,0,t=>{
      const d=Math.hypot(a.x-t.x,a.y-t.y);
      if(d<t.inner) hit=water(scenes.renalTubule,a.x-t.u,a.y-t.v);
      else if(d<t.r) hit={host:scenes.renalTubule};
    });
    return hit ? {...hit,cortex:true} : {host:scenes.renalCortex};
  }
  function context(p,hit) {
    if(p.site.span/p.body.scale>.081) return scenes.kidney;
    if(p.site.span>.00065 && hit.cortex) return scenes.renalCortex;
    return hit.host;
  }
  function stroke(c,path,col,w) {
    c.strokeStyle=col;c.lineWidth=w;c.stroke(path);
  }
  function disc(c,x,y,r,col) {
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill();
  }
  const trace=`M-145 -16 C-90 -17 -70 -6 -56 -45
    C-36 -98 6 -74 -19 -49 C-53 -13 -14 1 4 -46
    C22 -96 71 -47 38 -34 C-12 -14 9 20 44 -6
    C92 -42 100 31 52 21 C3 10 5 41 39 45
    C76 50 31 99 10 64 C-8 29 -41 37 -27 63
    C-12 92 -71 75 -57 39 Q-47 16 -145 16
    M-70 -22 C-24 -38 -3 39 -44 21 C-107 -6 -70 60 -27 39
    M-6 -20 C-21 25 64 6 56 -32 M-52 -48 Q-77 -16 -53 4`;
  const loops=new Path2D(trace);
  // Analytic distance avoids a Canvas round-cap miss at y close to zero.
  function channel(start,end,width) {
    const path=new Path2D();
    path.moveTo(start,0);path.lineTo(end,0);
    return {
      contains:(x,y)=>Math.hypot(Math.max(start-x,0,x-end),y)<=width/2,
      paint:(c,col)=>stroke(c,path,col,width)
    };
  }
  const outlet=channel(109,151,34),lumen=channel(103,151,18);
  // Canvas clips to filled paths only. Stroke the same mask as the
  // picker on a transparent blood layer, before painting the crossing.
  let layer;
  function loopBlood(c,q,fillBlood) {
    const {width:w,height:h}=c.canvas;
    layer??=document.createElement('canvas');
    if(layer.width!==w || layer.height!==h) {layer.width=w;layer.height=h;}
    const g=layer.getContext('2d');
    g.clearRect(0,0,w,h);
    fillBlood(q,g);
    g.save();g.setTransform(c.getTransform());g.lineCap=g.lineJoin='round';
    g.globalCompositeOperation='destination-in';stroke(g,loops,'black',loopWidth);g.restore();
    c.save();c.resetTransform();c.drawImage(layer,0,0);c.restore();
  }
  function cortex(c,q,scale,reach,span,side,fillBlood) {
    if(span>=.011) return;
    const a=micro(q,scale),r=reach*1000*scale;
    c.save();c.translate(25,0);c.scale(.001/scale,.001/scale);
    c.globalAlpha*=1-refinement(span,.004,.011);
    const fine=span<fineSpan;
    if(fine) tubules(a,r,({x,y,r:radius,inner,h})=>{
      disc(c,x,y,radius,'#873a50');disc(c,x,y,radius-2,h&1?'#ee997e':'#f7b190');
      disc(c,x,y,inner,'#fff2c7');
      if(span<.00085) for(let n=0;n<9;n++) {
        const t=n*.698+h;
        disc(c,x+(radius-7)*Math.cos(t),y+(radius-7)*Math.sin(t),2.8,'#89405b');
      }
    });
    corpuscles(a,r,u=>{
      if(Math.abs(u.x-a.x)>r+168 || Math.abs(u.y-a.y)>r+rim) return;
      c.save();c.translate(u.x,u.y);
      disc(c,0,0,rim,'#85334b');disc(c,0,0,capsule,'#ffe8b6');
      disc(c,0,0,tuft,'#9b354b');
      if(fine) {
        outlet.paint(c,'#ee997e');lumen.paint(c,'#ffe8b6');
        stroke(c,loops,'#712038',wallWidth);stroke(c,loops,'#e95253',loopWidth);
        stroke(c,loops,'#ff9b78',4);
        const blood=span<.00016 && a.x-u.x<r+tuft && Math.abs(a.y-u.y)<r+tuft && bloodAt(a.x-u.x,a.y-u.y,side);
        if(blood) loopBlood(c,blood,fillBlood);
        stroke(c,crossing,'#712038',crossingWidth);
        c.fillStyle='#e95253';c.fill(crossing);
        if(blood && Math.abs(u.x-a.x)<r+33 && Math.abs(u.y-a.y)<r+6) {
          c.save();c.clip(crossing);
          fillBlood(blood);
          c.restore();
        }
      }
      c.restore();
    });
    c.restore();
  }
  // Only for views fully covered by cortex. At cell scale a distant
  // organ outline can span millions of pixels on some canvas backends.
  function closeup(c,p,reach,px,dpr,fillBlood) {
    const q=local(p),s=p.xMM<0?-1:1,scale=p.body.scale;
    const k=.001*scale*dpr/px,{width:w,height:h}=c.canvas;
    c.save();c.resetTransform();c.fillStyle='#bc5961';c.fillRect(0,0,w,h);
    c.setTransform(s*k,0,0,k,w/2-q.x*s*k,h/2-q.y*k);
    c.lineCap=c.lineJoin='round';
    cortex(c,q,scale,reach,p.site.span,s,fillBlood);
    c.restore();
  }
  function paint(c,p,k,path,reach,fillBlood,fields) {
    const scale=p.body.scale,alpha=opacity(p.site.span/scale),q=local(p,k);
    if(!alpha || Math.abs(q.x)>reach+35 || Math.abs(q.y)>reach+52) return;
    c.save();c.lineCap='round';c.clip(path);c.translate(k.x,k.y);c.scale(k.s,1);
    c.globalAlpha*=alpha;c.fillStyle='#bc5961';c.fillRect(-35,-52,70,104);
    cortex(c,q,scale,reach,p.site.span,k.s,fillBlood);
    for(const {path,rays} of pyramids) {
      c.fillStyle='#f29976';c.fill(path);
      if(!fields) stroke(c,path,'#84344b',.65);
      stroke(c,rays,'#ffe5ab',.55);
      if(fields) paintField(c,path,fields.get(scenes.renalPyramid));
    }
    if(!fields) stroke(c,pelvis,'#933d41',6);
    stroke(c,pelvis,'#ffda91',pelvisWidth);stroke(c,pelvis,'#fff0bf',2);
    if(fields) paintField(c,pelvis,fields.get(scenes.renalPelvis),pelvisWidth);
    c.restore();
  }
  return {at,visible,context,paint,closeup};
}
