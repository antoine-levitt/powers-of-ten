// A transverse section laid over the middle of the shaft. Distances on
// the plate are in mm. The osteons use µm, independent of body size.
const boneViews=[
  ['compactBone','Compact bone',125,149,.052,'cortical bone femur shaft cross section'],
  ['marrow','Bone marrow',134,149,.022,'yellow marrow medullary cavity fat'],
  ['osteon','Osteon',125,149,.00036,'haversian system lamellae compact bone'],
  ['centralCanal','Central canal',125,149,.00012,'haversian canal blood vessels osteon']
];
const boneKeys=boneViews.map(row=>row[0]);
const marrowRadiusMM=6.5;
function femurSection(scenes) {
  const radius=14,marrow=marrowRadiusMM;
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

// A field of adipocytes across the shaft. Distances are µm relative
// to the marrow bookmark. Only the enclosing cavity scales with the body.
function marrowField(levels,matter) {
  const [fat,drop]=levels;
  const liquid=terrain.scene('water','Water · H₂O','Bone marrow',fat.host.title);
  const sx=80,sy=69;
  function cells(x,y,w,h,visit) {
    for(let j=Math.ceil((y-h-40)/sy);j<=(y+h+40)/sy;j++) {
      const shift=(j&1)*sx/2;
      for(let i=Math.ceil((x-w-shift-40)/sx);i<=(x+w-shift+40)/sx;i++) {
        const seed=terrain.hash(i&7,j&7),fixed=!(i&7) && !(j&7);
        const u=i*sx+shift-x+(fixed ? 0 : (seed&7)*.5-1.75);
        const v=j*sy-y+(fixed ? 0 : ((seed>>3)&7)*.5-1.75);
        visit(u,v,29+((seed>>6)&15)*.25);
      }
    }
  }
  function locate(q,span,context) {
    let point;
    if(span<=(context ? 4*drop.radius : drop.show))
      cells(q.x*1e6,q.y*1e6,0,0,(x,y,r)=>{
        if(x*x+y*y<r*r) point={x:-x*1e-6,y:-y*1e-6};
      });
    return point ? {level:drop,q:point} : {level:fat,q};
  }
  function inspect({level,q},px,context) {
    if(level===drop) return context || px>9e-12 ? drop.host : matter.inspect('TGL',q,drop.host);
    if(px>=1e-9) return fat.host;
    return context ? liquid : water.inspect(q,px<water.pickPixel?5:4,liquid);
  }
  function overview(c,x,y,w,h,k) {
    c.setTransform(k,0,0,k,w*k/2,h*k/2);
    c.fillStyle='#a95244';c.fillRect(-w/2,-h/2,w,h);
    function oval(x,y,r,b,col,angle=0) {
      c.beginPath();c.ellipse(x,y,r,b,angle,0,2*Math.PI);c.fillStyle=col;c.fill();
    }
    cells(x,y,w/2,h/2,(u,v,r)=>{
      oval(u,v,r+5,r+5,'#ffeeae');
      oval(u,v,r,r,'#ffc35c');
      oval(u-9,v-13,15,6,'#ffe592',-.25);
      oval(u,v+r+2,10,2,'#58335a');
    });
  }
  const sheet=sampledDrawing(1024,(c,n)=>overview(c,sx*4,sy*4,sx*8,sy*8,n/(sx*8)),512,sy/sx);
  // A fixed stipple gives the eye a reference for motion through
  // otherwise uniform material. Fade it as molecules become visible.
  const grain=sampledDrawing(512,(g,n)=>{
    const rand=sampleRandom(74);
    for(let i=0;i<1800;i++) {
      const x=rand()*n,y=rand()*n;
      g.fillStyle=i%2?'#fffbd8':'#743223';
      g.beginPath();g.ellipse(x,y,1+rand()*3,1+rand(),rand()*Math.PI,0,2*Math.PI);g.fill();
    }
  },512);
  function stipple(c,x,y,k,w,h) {
    c.save();c.resetTransform();
    for(const pitch of [36,4,.45,.05]) {
      const size=pitch*k;
      if(size<80 || size>5000) continue;
      const tile=grain(size),s=size/tile.width,pattern=c.createPattern(tile,'repeat');
      pattern.setTransform(new DOMMatrix([s,0,0,s,w/2-x%pitch*k,h/2-y%pitch*k]));
      c.globalAlpha=.16*refinement(size,80,420)*(1-refinement(size,1100,5000));
      c.fillStyle=pattern;c.fillRect(0,0,w,h);
    }
    c.restore();
  }
  function paint(c,q,px,dpr) {
    const {width:w,height:h}=c.canvas,k=dpr*1e-6/px,x=q.x*1e6,y=q.y*1e6;
    c.resetTransform();
    if(k<1.5) {
      const tile=sheet(sx*8*k),pattern=c.createPattern(tile,'repeat');
      pattern.setTransform(new DOMMatrix([sx*8*k/tile.width,0,0,sy*8*k/tile.height,
        w/2-x%(sx*8)*k,h/2-y%(sy*8)*k]));
      c.fillStyle=pattern;c.fillRect(0,0,w,h);return;
    }
    if(px>1e-9/16) {
      overview(c,x,y,w/k,h/k,k);
      stipple(c,x,y,k,w,h);
      c.resetTransform();
    }
    if(px>=1e-9) return;
    // Clip both samples at the same interface, including when a pan
    // puts the centre on the other side of the droplet.
    const reach=.5*Math.hypot(w,h)/k,drops=[];
    cells(x,y,w/(2*k),h/(2*k),(u,v,r)=>{
      if(Math.hypot(u,v)<r+reach) drops.push({u,v,r});
    });
    const full=drops.some(({u,v,r})=>Math.hypot(u,v)+reach<r);
    if(!full) {
      c.save();
      c.beginPath();c.rect(0,0,w,h);
      for(const {u,v,r} of drops) {
        c.moveTo(w/2+(u+r)*k,h/2+v*k);
        c.arc(w/2+u*k,h/2+v*k,r*k,0,2*Math.PI);
      }
      c.clip('evenodd');
      drawWater(c,{pixel:px,min:{x:q.x-w*px/(2*dpr),y:q.y-h*px/(2*dpr)}},dpr);
      c.restore();
    }
    for(const {u,v,r} of drops) {
      c.save();
      if(!full) {
        c.beginPath();c.arc(w/2+u*k,h/2+v*k,r*k,0,2*Math.PI);c.clip();
      }
      matter.paint(c,'TGL',{x:-u*1e-6,y:-v*1e-6},px,dpr);
      c.restore();
    }
  }
  return {locate,inspect,paint,radius:p=>marrowRadiusMM*1000*p.body.scale};
}
