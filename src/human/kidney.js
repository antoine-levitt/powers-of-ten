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
function kidneySection(scenes,pen) {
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
  function region(q) {
    pen.lineWidth=5;pen.lineCap='round';
    if(pen.isPointInStroke(pelvis,q.x,q.y)) return 'renalPelvis';
    if(pyramids.some(u=>pen.isPointInPath(u.path,q.x,q.y))) return 'renalPyramid';
    return 'renalCortex';
  }
  const opacity=span=>1-refinement(span,.19,.36);
  const micro=(q,scale)=>({x:(q.x-25)*1000*scale,y:q.y*1000*scale});
  // A staggered field of renal corpuscles. Keep the example at (0,0).
  function centre(i,j) {
    const h=i||j?terrain.hash(i,j):0;
    return {x:i*680+(j&1)*340+h%119,y:j*590+(h>>8)%117};
  }
  function tubule(i,j) {
    const h=terrain.hash(i,j);
    return {x:i*62+(j&1)*31+(h%7)-3,y:j*54+((h>>5)&7)-3,r:25+((h>>9)&3),h};
  }
  // One short capillary crosses the centre of each tuft. Positions in
  // the blood sample are in screen axes, even in the reflected kidney.
  const crossing=new Path2D('M-29 -6 Q-36 0 -29 6 H29 Q36 0 29 -6Z');
  function singleFile(q,r,visit) {
    for(let i=-2;i<=2;i++)
      visit({x:11*i,y:1.1*Math.sin(i*7),r:3.85,b:3.4,a:0});
  }
  function fluid(p) {
    const q=local(p);
    if(region(q)!=='renalCortex') return;
    const a=micro(q,p.body.scale),j=Math.round(a.y/590);
    const u=centre(Math.round((a.x-(j&1)*340)/680),j);
    const x=a.x-u.x,y=a.y-u.y,r=Math.hypot(x,y),s=p.xMM<0?-1:1;
    if(pen.isPointInPath(crossing,x,y))
      return {x:s*x*1e-6,y:y*1e-6,host:scenes.glomerulus,visit:singleFile,
        marginX:(29-Math.abs(x))*1e-6,marginY:(6-Math.abs(y))*1e-6};
    if(r>94 && r<115 && !(x<0 && Math.abs(y)<28) && !(x>100 && Math.abs(y)<18))
      return {x:s*x*1e-6,y:(y-106)*1e-6,host:scenes.bowmanCapsule,water:true};
    if(r<121 || x<155 && Math.abs(y)<27 && x> -155) return;
    const row=Math.round(a.y/54),col=Math.round((a.x-(row&1)*31)/62);
    const t=tubule(col,row);
    if(Math.hypot(a.x-t.x,a.y-t.y)<8+t.h%8)
      return {x:s*(a.x-col*62-(row&1)*31)*1e-6,y:(a.y-row*54)*1e-6,host:scenes.renalTubule,water:true};
  }
  function inspect(p,context) {
    const span=p.site.span/p.body.scale;
    if(opacity(span)<.5 || context && span>.081) return scenes.kidney;
    const q=local(p),key=region(q);
    if(key!=='renalCortex' || p.site.span>(context ? .00065 : .005)) return scenes[key];
    const a=micro(q,p.body.scale),j=Math.round(a.y/590);
    const u=centre(Math.round((a.x-(j&1)*340)/680),j);
    const r=Math.hypot(a.x-u.x,a.y-u.y);
    if(r<=94) return {...scenes.glomerulus,observation:'Diameter · 188 µm',
      measure:{axis:{x:1,y:0},start:(u.x-a.x-94)*1e-6,end:(u.x-a.x+94)*1e-6,offset:(u.y-a.y)*1e-6}};
    if(p.site.span<.0018 && a.x-u.x>103 && a.x-u.x<154 && Math.abs(a.y-u.y)<17) return scenes.renalTubule;
    if(r<=121) return scenes.bowmanCapsule;
    if(p.site.span>.0018) return scenes.renalCortex;
    const row=Math.round(a.y/54),col=Math.round((a.x-(row&1)*31)/62);
    const t=tubule(col,row);
    return Math.hypot(a.x-t.x,a.y-t.y)<t.r ? scenes.renalTubule : scenes.renalCortex;
  }
  function minSpan(p) {
    return region(local(p))==='renalCortex' ? .00012 : .012*p.body.scale;
  }
  function stroke(c,path,col,w) {
    c.strokeStyle=col;c.lineWidth=w;c.stroke(path);
  }
  function disc(c,x,y,r,col) {
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill();
  }
  const loops=new Path2D(`M-145 -16 C-90 -17 -70 -6 -56 -45
    C-36 -98 6 -74 -19 -49 C-53 -13 -14 1 4 -46
    C22 -96 71 -47 38 -34 C-12 -14 9 20 44 -6
    C92 -42 100 31 52 21 C3 10 5 41 39 45
    C76 50 31 99 10 64 C-8 29 -41 37 -27 63
    C-12 92 -71 75 -57 39 Q-47 16 -145 16
    M-70 -22 C-24 -38 -3 39 -44 21 C-107 -6 -70 60 -27 39
    M-6 -20 C-21 25 64 6 56 -32 M-52 -48 Q-77 -16 -53 4`);
  const outlet=new Path2D('M109 0 L151 0');
  const lumen=new Path2D('M103 0 L151 0');
  function cortex(c,q,scale,reach,span,side,fillBlood) {
    if(span>=.011) return;
    const a=micro(q,scale),r=reach*1000*scale;
    c.save();c.translate(25,0);c.scale(.001/scale,.001/scale);
    c.globalAlpha*=1-refinement(span,.004,.011);
    const fine=span<.0018;
    if(fine) {
      for(let j=Math.floor((a.y-r)/54);j<=Math.ceil((a.y+r)/54);j++)
        for(let i=Math.floor((a.x-r-31)/62);i<=Math.ceil((a.x+r)/62);i++) {
          const {x,y,r:radius,h}=tubule(i,j);
          disc(c,x,y,radius,'#873a50');disc(c,x,y,radius-2,h&1?'#ee997e':'#f7b190');
          disc(c,x,y,8+h%8,'#fff2c7');
          if(span<.00085) for(let n=0;n<9;n++) {
            const t=n*.698+h;
            disc(c,x+(radius-7)*Math.cos(t),y+(radius-7)*Math.sin(t),2.8,'#89405b');
          }
        }
    }
    for(let j=Math.floor((a.y-r-270)/590);j<=Math.ceil((a.y+r+270)/590);j++)
      for(let i=Math.floor((a.x-r-620)/680);i<=Math.ceil((a.x+r+270)/680);i++) {
        const u=centre(i,j);
        if(Math.abs(u.x-a.x)>r+150 || Math.abs(u.y-a.y)>r+125) continue;
        c.save();c.translate(u.x,u.y);
        disc(c,0,0,121,'#85334b');disc(c,0,0,115,'#ffe8b6');
        disc(c,0,0,94,'#9b354b');
        if(fine) {
          stroke(c,outlet,'#ee997e',34);stroke(c,lumen,'#ffe8b6',18);
          stroke(c,loops,'#712038',20);stroke(c,loops,'#e95253',14);
          stroke(c,loops,'#ff9b78',4);
          stroke(c,crossing,'#712038',3);
          c.fillStyle='#e95253';c.fill(crossing);
          if(span<.00016) {
            c.save();c.clip(crossing);
            fillBlood({x:side*(a.x-u.x)*1e-6,y:(a.y-u.y)*1e-6,visit:singleFile});
            c.restore();
          }
        }
        c.restore();
      }
    c.restore();
  }
  // The named filter sits well inside the exposed strip of cortex on
  // either kidney. At cell scale, distant millimetre outlines can span
  // millions of pixels and cover the sample on some canvas backends.
  function closeup(c,p,reach,px,dpr,fillBlood) {
    const q=local(p),s=p.xMM<0?-1:1,scale=p.body.scale;
    if(Math.hypot(q.x-25,q.y)+reach>.45) return false;
    const k=.001*scale*dpr/px,{width:w,height:h}=c.canvas;
    c.save();c.resetTransform();c.fillStyle='#bc5961';c.fillRect(0,0,w,h);
    c.setTransform(s*k,0,0,k,w/2-q.x*s*k,h/2-q.y*k);
    c.lineCap=c.lineJoin='round';
    cortex(c,q,scale,reach,p.site.span,s,fillBlood);
    c.restore();
    return true;
  }
  function paint(c,p,k,path,reach,fillBlood) {
    const scale=p.body.scale,alpha=opacity(p.site.span/scale),q=local(p,k);
    if(!alpha || Math.abs(q.x)>reach+35 || Math.abs(q.y)>reach+52) return;
    c.save();c.lineCap='round';c.clip(path);c.translate(k.x,k.y);c.scale(k.s,1);
    c.globalAlpha*=alpha;c.fillStyle='#bc5961';c.fillRect(-35,-52,70,104);
    cortex(c,q,scale,reach,p.site.span,k.s,fillBlood);
    for(const {path,rays} of pyramids) {
      c.fillStyle='#f29976';c.fill(path);stroke(c,path,'#84344b',.65);
      stroke(c,rays,'#ffe5ab',.55);
    }
    stroke(c,pelvis,'#933d41',6);stroke(c,pelvis,'#ffda91',5);stroke(c,pelvis,'#fff0bf',2);
    c.restore();
  }
  return {inspect,minSpan,paint,fluid,closeup};
}
