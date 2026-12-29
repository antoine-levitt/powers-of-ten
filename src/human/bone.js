// A transverse section laid over the middle of the shaft. Distances on
// the plate are in mm. The osteons use µm, independent of body size.
const boneViews=[
  ['compactBone','Compact bone',125,149,.052,'cortical bone femur shaft cross section'],
  ['marrow','Bone marrow',134,149,.022,'yellow marrow medullary cavity fat'],
  ['osteon','Osteon',125,149,.00036,'haversian system lamellae compact bone'],
  ['centralCanal','Central canal',125,149,.00012,'haversian canal blood vessels osteon']
];
const boneKeys=boneViews.map(row=>row[0]);
function femurSection(scenes) {
  const radius=14,marrow=6.5;
  const distance=p=>Math.hypot(p.xMM-134,p.yMM-149);
  const opacity=span=>1-refinement(span,.09,.19);
  const point=p=>({x:(p.xMM-125)*1000*p.body.scale,y:(p.yMM-149)*1000*p.body.scale});
  // Stagger the rows and keep the named canal at the origin.
  function unit(i,j) {
    const h=terrain.hash(i,j),fixed=!i&&!j;
    return {x:i*250+(j&1)*125+(fixed?0:(h&31)-16),
      y:j*218+(fixed?0:((h>>5)&31)-16),r:fixed?110:88+((h>>10)&15),
      canal:30+((h>>14)&7),phase:(h>>>17)/5000};
  }
  function vessel(p) {
    const q=point(p),j=Math.round(q.y/218);
    const u=unit(Math.round((q.x-(j&1)*125)/250),j);
    const x=q.x-u.x,y=q.y-u.y;
    if(distance(p)<=radius && distance(p)>marrow+.25 && Math.hypot(x,y)<10)
      return {x:x*1e-6,y:y*1e-6,host:scenes.centralCanal};
  }
  function inspect(p,context) {
    const span=p.site.span/p.body.scale,d=distance(p);
    if(d>radius || opacity(span)<.5) return scenes.femur;
    if(d<marrow) return scenes.marrow;
    if(p.site.span>(context ? .00055 : .005)) return scenes.compactBone;
    const q=point(p),row=Math.round(q.y/218);
    for(let j=row-1;j<=row+1;j++) {
      const col=Math.round((q.x-(j&1)*125)/250);
      for(let i=col-1;i<=col+1;i++) {
        const u=unit(i,j),r=Math.hypot(u.x-q.x,u.y-q.y);
        if(r>u.r) continue;
        const canal=r<u.canal && (!context || p.site.span<.00017);
        const size=canal?u.canal:u.r;
        return {...scenes[canal?'centralCanal':'osteon'],
          observation:'Diameter · '+2*size+' µm',
          measure:{axis:{x:1,y:0},start:(u.x-q.x-size)*1e-6,end:(u.x-q.x+size)*1e-6,offset:(u.y-q.y)*1e-6}};
      }
    }
    return scenes.compactBone;
  }
  function minSpan(p) {
    const d=distance(p);
    return d>radius ? .065*p.body.scale : d<marrow ? .006*p.body.scale : 65e-6;
  }
  function paint(c,p,reach,fillBlood) {
    const scale=p.body.scale,alpha=opacity(p.site.span/scale),d=distance(p);
    if(!alpha || d>reach+radius) return;
    function disc(x,y,r,col) {
      c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=col;c.fill();
    }
    c.save();c.translate(134,149);
    c.globalAlpha*=alpha;
    disc(0,0,radius+.45,'#845344');
    disc(0,0,radius,'#efca91');
    c.clip();
    for(let i=0;i<8;i++) disc(0,0,radius-.16*i,i%2?'#f2d198':'#ddb07a');
    // Even before the rings resolve, the canals are visible as pores.
    const detail=1-refinement(p.site.span,.009,.027);
    if(detail && d+reach>marrow) {
      c.save();c.translate(-9,0);c.scale(.001/scale,.001/scale);
      c.globalAlpha*=detail;
      const q=point(p),limit=reach*1000*scale+130;
      const left=Math.max(q.x-limit,-5000*scale-130),right=Math.min(q.x+limit,23000*scale+130);
      const top=Math.max(q.y-limit,-14000*scale-130),bottom=Math.min(q.y+limit,14000*scale+130);
      const pores=p.site.span>.005;
      if(pores) c.beginPath();
      for(let j=Math.ceil(top/218);j<=bottom/218;j++)
        for(let i=Math.ceil((left-(j&1)*125)/250);i<=(right-(j&1)*125)/250;i++) {
          const u=unit(i,j);
          if(pores) {
            c.moveTo(u.x+u.canal,u.y);c.arc(u.x,u.y,u.canal,0,2*Math.PI);
            continue;
          }
          disc(u.x,u.y,u.r,'#965e46');
          if(p.site.span<.0028) {
            for(let r=u.r-3,n=0;r>u.canal;r-=6,n++) {
              disc(u.x,u.y,r,n%2?'#dda774':'#ffdda0');
              if(p.site.span>.0012 || r<u.canal+6) continue;
              const count=Math.floor(r*.18);
              c.beginPath();
              for(let k=0;k<count;k++) {
                const a=k*2*Math.PI/count+u.phase+n*1.7+.09*Math.sin(k*7+n);
                const x=u.x+(r-3)*Math.cos(a),y=u.y+(r-3)*Math.sin(a);
                c.moveTo(x,y);c.ellipse(x,y,2,5,a,0,2*Math.PI);
              }
              c.fillStyle='#784238';c.fill();
            }
          } else disc(u.x,u.y,u.r-4,'#edc28a');
          disc(u.x,u.y,u.canal,'#89423d');
          disc(u.x,u.y,u.canal-3,'#f3a481');
          if(p.site.span<.0016) {
            disc(u.x,u.y,13,'#8e2d38');disc(u.x,u.y,10,'#ee5d48');
            if(p.site.span<.00016) {
              c.save();c.clip();
              fillBlood({x:(q.x-u.x)*1e-6,y:(q.y-u.y)*1e-6});
              c.restore();
            }
          }
        }
      if(pores) {c.fillStyle='#b57352';c.fill();}
      c.restore();
    }
    if(d-reach>marrow+.25) {c.restore();return;}
    disc(0,0,marrow+.25,'#9b543a');
    disc(0,0,marrow,'#c87339');c.clip();
    for(let j=-9;j<=9;j++) for(let i=-9;i<=9;i++) {
      const h=terrain.hash(i,j);
      disc(i*.85+(j&1)*.43+(h&15)*.018,j*.76+((h>>4)&15)*.018,
        .33+((h>>8)&15)*.009,['#ffc355','#ffdd87','#f6a944','#ffe4a3'][(h>>12)&3]);
    }
    c.restore();
  }
  return {inspect,minSpan,paint,vessel};
}
