// Garden positions in metres. Leave a strip behind the house for
// the blanket. The central tree is also the garden search landmark.
const gardenLayouts=[
  [[6,-2,1.08],[7.35,-4.83,1.28],[-4.5,6.3,1.1],[8,5.25,1.17],[-6.3,-6.2,1.12],[2.5,6.35,1.15],[4,-6.35,1.18],[-1.3,5.8,1.25]],
  [[6,-2,1.15],[6.9,5.5,.92],[-6.4,-5.7,1.31],[8.6,-6.1,1.37]],
  [[6,-2,1.04],[3.3,-6,1.14],[6.7,-6,1.02],[-6.3,-6,1.25],[6.7,5.8,1.1],[-5.7,5.8,1.06],[-2.2,5.8,1.13],[1.3,5.8,1.02],[8.75,-1.7,1.1],[8.52,3.8,1.34]],
  [[6,-2,1.18],[-6.2,-6.45,.95],[4.3,-6,1.23],[-.5,6.3,.97],[8.3,4.1,1.3],[7.7,6.58,1.2],[5.3,5.62,1.24],[8,-5.7,1.34],[8.74,-3,1.06]]
];
// Park crowns are shared by the land-cover raster and the vector plan.
const parkGroves=Array.from({length:8},(_,seed)=>{
  let i=0;
  const random=()=>terrain.hash(i++,seed+142)/4294967296;
  return Array.from({length:21},()=>[-8+random()*15,-11+random()*22,1.3+random()*1.8]);
});
function avenueTree(site,i) {
  if(i<0 || i>=4) return;
  const y=-8+i*5.25;
  if(site.court && Math.abs(site.court)===3 && Math.abs(y)<6) return;
  if(!site.walk && !site.court && ((site.code>>>i)&1)) return;
  const wide=site.walk || Math.abs(site.court)===4;
  const x=wide?12+(i%2)*5:site.court && courtX(site.court,y)<15?18.8:11.2;
  return [x,y,wide?2.15:1.26];
}
// A residential street can enter a group of four lots from either end.
// Its centre bends through the first two lots and ends in a turning circle.
function courtX(step,y) {
  const d=(Math.abs(step)-1)*26+13+Math.sign(step)*y;
  return 15+1.9*Math.sin(Math.min(d,65)*Math.PI*2/65);
}
function onCourt(step,x,y) {
  if(Math.abs(step)===4 || x<10 || x>=20) return false;
  const end=Math.abs(step)===3;
  return (!end || step*y<=0) && Math.abs(x-courtX(step,y))<2.5 ||
    end && (x-15)**2+y*y<4.85**2;
}
// Each section starts and ends at an arterial junction. Reserve the
// crossed parcels as green space. The adjacent corners also meet the road.
function diagonal(col,row) {
  const band=Math.floor(row/32),run=Math.floor((col-1)/16);
  const x=col-16*run-1;
  const seed=terrain.hash(run,band+903);
  if(seed%5===0) return 0;
  const dir=seed&1?1:-1;
  const slope=x<8?dir:-dir;
  const y=band*32+12+dir*(x<8?x:16-x)+(slope<0?-1:0);
  const delta=y-row;
  // Signed code encodes slope and row offset without an allocation in
  // the pixel sampler. Abs(code) === 2 runs through the parcel centre.
  return Math.abs(delta)<=1?slope*(delta+2):0;
}
function diagonalY(code,u) {
  return (Math.abs(code)-2)*26+Math.sign(code)*u*26/30;
}
const diagonalRoad=(code,x,y)=>code && Math.abs(y-diagonalY(code,x))<5.3;
// Point inspection and the surrounding scene use the lot drawn by
// landscape.js. Green spaces enter the shared tree model at ground level.
// One generated neighbourhood, with offsets in metres from the garden.
const citySite=[-74,40.71];
const cityViews=[
  ['city','City',...citySite,1.1,'urban buildings',89],
  ['street','Street',...citySite,.03,'road crossing',78],
  ['garden','Garden',...citySite,.016,'green space trees'],
  ['paving','Concrete paving',...citySite,.008,'pavers street sidewalk paving slabs',89],
  ['concrete','Concrete',...citySite,.00012,'aggregate cement',89],
];

function cityScene(globe,absolute,detail) {
  const {fraction,hash,clip,noise}=terrain;
  // The regional sampler and the detailed view use the same metre grid.
  // Leave the hot per-pixel lookup allocation-free, including in the worker.
  const avenue=globe.position(...citySite);
  const origin={x:avenue.x+62,y:avenue.y};
  const width=30,height=26;
  // House origins stay on the same grid at every scale. A block tends
  // to share one building style, with some individual infill.
  const plans=[
    {left:-5.6,end:4,roof:[202,115,74]},
    {left:-7.4,end:4,roof:[98,119,135]},
    {left:-7.4,end:7,roof:[212,203,177],flat:true},
    {left:-5.6,end:6,roof:[150,84,65]},
    {left:-7.9,end:7.7,roof:[149,166,163],flat:true,storeys:5,use:'Apartments'},
    {left:-7.7,end:6.8,roof:[219,208,184],flat:true,storeys:3,use:'Flats over a shop'},
    {left:-6.4,end:5.4,roof:[93,113,132],storeys:2,use:'Slate roof'},
    {left:-6.1,end:4.7,roof:[172,92,55],storeys:2,use:'Tiled roof'},
    // Insets around the specimen room form different street frontages.
    // These rectangles are also used by the close view and the picker.
    {left:-8,end:4,roof:[169,84,53],use:'Courtyard block',storeys:4,
      wings:[[-8,4,17.4,5.5],[4,-7.8,5.4,8.8],[-8,-9.8,17.4,2],[-8,-7.8,2.6,3.8]]},
    {left:-6.2,end:4,roof:[190,136,90],use:'Attached houses',storeys:2,
      wings:[[4,-4,5.7,5],[-8,4,9,4.7],[1,4,8.7,5.6]]},
    {left:-8,end:7.8,roof:[106,139,153],flat:true,use:'Residential tower',storeys:18,
      wings:[[4,-4,4.5,5],[4,2.2,4.5,5.6]]},
    {left:-8,end:7.8,roof:[201,202,192],flat:true,use:'Apartment building',storeys:7,
      wings:[[4,-7.9,5.7,8.9],[4,2.2,5.7,5.6]]},
    {left:-8,end:8,roof:[157,173,178],flat:true,use:'Industrial hall',hall:true,
      wings:[[-8.5,-9.4,17,18.8]]},
    {left:-6.6,end:4,roof:[212,190,154],flat:true,use:'Low-rise block',storeys:2,
      wings:[[-7.5,4,6,4.5],[4,-6,5.5,7],[1,4,5,4]]}
  ];
  // The furnished core fits the smallest home. Extra floor area
  // extends away from it, keeping the landmarks in local coordinates.
  const variants=plans.map((p,style)=>gardenLayouts.map((trees,i)=>{
    const variable=style<8;
    const left=variable?[p.left,-5.6,-7.95,-6.5][i]:p.left;
    const end=variable?[p.end,4,7.95,6][i]:p.end;
    // Reserve enough lawn for the widest blanket, including the
    // feathered edge. Offsets are relative to the searchable specimen.
    const clear=(x,y,w,h)=>!p.wings?.some(([u,v,a,b])=>x<u+a && x+w>u && y<v+b && y+h>v);
    const candidates=[[-3.72,.24],[7.42,11.82],[0,0],[1.71,-.25]];
    const [dx,dy]=candidates.slice(i).concat(candidates.slice(0,i)).find(([x,y])=>
      clear(x-3.15,y-7.46,4.61,2.82))??[0,0];
    const plantings=trees.filter(([x,y,r])=>!(y>4 && x<4 && end>4) &&
      clear(x,y,.01,.01) && Math.hypot(Math.max(dx-3.15-x,x-dx-1.46,0),
        Math.max(dy-7.46-y,y-dy+4.64,0))>r);
    const palette=[[169,101,72],[160,127,99],[153,109,84],[129,121,113]];
    const roof=style===8 || style===9?palette[i]:p.roof;
    return {...p,left,end,plantings,variant:i,dx,dy,roof};
  }));
  // Main routes stay continuous. Infill streets appear more often
  // in dense districts. Only the broad regional palette uses geography.
  const equator=globe.position(0,0),north=globe.position(0,1);
  // The paths inside a superblock vary, but its four outer streets
  // always meet the neighbours. Service lanes alternate in industrial areas.
  const layout=(col,row)=>hash(Math.floor(col/12),Math.floor(row/12))%7;
  const crosses=(col,boundary)=>{
    if(boundary%4===0) return true;
    const form=layout(col,boundary);
    if(hash(Math.floor(col/4),Math.floor(boundary/4))%11===1) return false;
    if(form===6 || form===1) return false;
    if(form===0 || form===5) return boundary%2===0;
    if(form===4) return false;
    return hash(Math.floor(col/4),boundary)%5 <= (hash(Math.floor(col/32),Math.floor(boundary/36))%2);
  };
  function architecture(district,h,code,row,form) {
    // Change the mix at neighbourhood scale, with a little infill.
    if(form===1 || form===6) return [0,1,3,6,7][(code>>>10)%5];
    if(code%8 && h%9) {
      if(form===0) return code%3 ? 8 : 9;
      if(form===2) return code%3 ? 9 : 13;
      if(form===3) return code%5 ? 11 : 4;
      if(form===4) return h%5 ? 12 : 5;
      if(form===5) return code%4 ? 10 : 11;
    }
    const infill=code%5===1,variant=infill ? code>>>14 : h>>>6;
    if(infill) return variant&3;
    if(district%3===2 && h%4!==0) return h%3===0 ? 5 : 4;
    const latitude=Math.abs((origin.y+row*height-equator.y)/(north.y-equator.y));
    if(latitude>47 && h%3!==0) return 6;
    if(latitude<28 && h%3!==0) return 2;
    if(latitude<45 && h%3===1) return 7;
    return variant&3;
  }
  // Shared by the map sampler and the open-house picker. Cross streets
  // lie outside the detailed block, which ends at the kerb.
  const street=(lane,u)=>lane?u>=12.5 && u<17.5:u>=10 && u<20;
  function ground(plan,u,v) {
    if(plan.wings) {
      for(let i=0;i<plan.wings.length;i++) {
        const a=plan.wings[i];
        if(u>=a[0] && u<a[0]+a[2] && v>=a[1] && v<a[1]+a[3]) return 'extension';
      }
      if(plan.hall) return 'paving';
    }
    if(u>=plan.left && u<4 && v>=-4 && v<plan.end) return 'roof';
    if(u>=-8 && u<10 && v>=-8 && v<8 && !(u>=4 && v>=1 && v<2.2)) return 'garden';
    return 'paving';
  }
  function parcel(site,x,y) {
    if(diagonalRoad(site.diagonal,x,y)) return 'street';
    if(x>=10) {
      if(site.court) return onCourt(site.court,x,y)?'street':'garden';
      if(!site.walk && street(site.lane,x)) return 'street';
    }
    if(site.park) return 'garden';
    if(!site.occupied) return 'paving';
    const type=ground(site.plan,x,y);
    if(type==='paving' && site.suburb && (x<4 || y<1 || y>=2.2)) return 'garden';
    return type;
  }
  // Raster rows visit the same parcel many times. Compute its layout
  // once per run and reuse it for both the street and footprint tests.
  function configure(q,col,row,district,h) {
    const code=hash(col,row+60);
    const form=layout(col,row);
    const cut=diagonal(col,row);
    const green=h%11===1;
    q.diagonal=cut;
    const park=green || Math.abs(cut)===2 || code%9===0 || (district%3===0 && code%5===0) ||
      (form===6 && code%3===0);
    const occupied=!park && code%13!==0;
    const suburban=(form===1 || form===6) && col%4!==0 && !green;
    const i=row&3;
    q.court=suburban ? (col&1 ? h&16 ? i-4 : i+1 : 4) : 0;
    q.park=park;
    q.north=crosses(col,row);
    q.crossing=crosses(col,row+1);
    const lane=col%4!==0 && (form===0 || form===2 || hash(col,Math.floor(row/4))%4!==0);
    const walk=col%4!==0 && (green || form===6 && (col&1)===0 || (col&1)===1 && (form===0 || form===3 || form===4 || form===5));
    q.lane=lane || suburban;q.walk=walk;
    q.avenue=q.lane || walk;
    // A block shares its streets. Let the building mix carry across
    // those boundaries instead of tinting a whole square district.
    const quarter=hash(Math.floor((col+.34*row)/5),Math.floor((row-.25*col)/7))%7;
    // Preserve the furnished search address at (0,0).
    const local=col===0 && row===0 || code%4===0;
    const style=architecture(district,h,code,row,local?form:code%4===1?(code>>>9)%7:quarter);
    q.suburb=style<8 && (suburban || code%3!==0);
    q.plan=variants[style][(code>>>8)&3];
    q.style=style;q.code=code;
    q.col=col;q.row=row;q.occupied=occupied;
  }
  function block(x,y,q,distant=false) {
    const east=x-origin.x,south=y-origin.y;
    const col=Math.floor((east+10)/width),row=Math.floor((south+13)/height);
    const u=east-col*width,v=south-row*height;
    const district=hash(Math.floor(col/32),Math.floor(row/36));
    const h=hash(Math.floor(col/4),Math.floor(row/4));
    q.X=east-15;q.Y=south+13;q.district=district;q.h=h;
    // District shading has no dependence on the individual house.
    if(distant) return;
    if(q.col!==col || q.row!==row || !q.plan) configure(q,col,row,district,h);
    const {lane,walk}=q;
    q.u=east;q.v=south;
    q.U=u;q.V=v;
    const across=u>=15?u-width:u;
    const cross=v>=0?q.crossing:q.north;
    const along=walk?99:(15-Math.abs(across))*(lane?2.16:1.08);
    const acrossRoad=cross?(13-Math.abs(v))*1.8:99;
    q.edge=Math.min(along,acrossRoad);
    q.horizontal=acrossRoad<along;
    q.cross=cross;
    q.px=u+6.6;q.py=v*1.75+9;q.length=10.6;
    q.surface=cross && (v< -10 || v>=10)?'street':parcel(q,u,v);
  }
  function lot(p) {
    const q={};
    block(p.x,p.y,q);
    return {x:origin.x+q.col*width,y:origin.y+q.row*height,occupied:q.occupied,
      style:q.style,park:q.park,suburb:q.suburb,lane:q.lane,walk:q.walk,north:q.north,crossing:q.crossing,court:q.court,plan:q.plan,code:q.code,diagonal:q.diagonal};
  }
  function urban(p) {
    const q={};
    block(p.x,p.y,q);
    return q.surface==='extension'?'roof':q.surface;
  }
  // The regional and parcel views use the same staggered bonds.
  const toJoint=t=>.5-Math.abs(fraction(t)-.5);
  function prepare(pixel,fade,mix,parcels) {
    const blocks=fade(8,50),houses=fade(2.5,15),detail=fade(.35,4),districts=fade(95,530);
    const markings=fade(.06,.68),slabs=fade(.018,.19),finish=fade(.0008,.014);
    return (x,y,q,l)=>{
      let r,g,b;
      // A district sets the density and street layout.
      block(x,y,q,!blocks);
      const {X,Y,district,h,u,v,U,V,edge,px,py,length,surface}=q;
      r=173;g=156;b=137;
      // A main street runs through every fourth block. Keep those
      // axes visible as the smaller lanes resolve between them.
      const distance=Math.min(toJoint(X/960)*960,toJoint(Y/936)*936);
      const arterial=Math.min(toJoint(X/120)*120,toJoint(Y/104)*104);
      l=l*.38+q.density*(42-18*parcels);
      l+=districts*12*noise(X/380,Y/340)+blocks*5*noise(X/80,Y/95);
      const boulevard=clip(.5+(12-distance)/pixel)*Math.min(1,28/pixel);
      const avenueLine=clip(.5+(5-arterial)/pixel)*Math.min(1,12/pixel);
      l-=districts*(1-detail)*(1-.72*blocks)*Math.max(boulevard*48,avenueLine*37);
      if(!houses && district%4===0) {r-=4*districts;b+=3*districts;}
      if(!blocks && h%11===1) l-=districts*5;
      if(!blocks) {
        q.r=r;q.g=g;q.b=b;q.light=l;
        return;
      }
      const oblique=q.diagonal && Math.abs(V-diagonalY(q.diagonal,U));
      if(surface==='street') {
        r-=blocks*79;g-=blocks*60;b-=blocks*37;
        l+=blocks*(arterial<5?-6:9)*(1-detail);
        // The two halves of a junction are unmarked asphalt.
        const junction=q.cross && Math.abs(V)>=10 && !q.walk && street(q.lane,U);
        if(!(q.diagonal && oblique<5.3) && !junction && edge<.4 && (q.horizontal || !q.lane)) l+=detail*48;
      } else if(q.park) {
        r-=blocks*69;g-=blocks*26;b-=blocks*57;
        l+=houses*43*noise(u/6,v/6);
      } else if(houses) {
        if(surface==='garden') {
          r-=houses*50;g-=houses*14;b-=houses*52;
          l+=houses*45*noise(u/4,v/5);
        } else if(surface==='roof' || surface==='extension') {
          const {roof,end}=q.plan;
          r=mix(r,roof[0],houses);g=mix(g,roof[1],houses);b=mix(b,roof[2],houses);
          if(q.plan.hall) l+=houses*(fraction((U+8.5)/3.4)<.22?-53:16);
          else if(surface==='extension') l+=houses*(fraction((V+8)/4)<.5?8:-10);
          else if(!q.plan.flat) {
            const ridge=9+(end-4)*.875;
            l+=houses*(py<ridge?22:-18);
            if(Math.abs(py-ridge)<.38) l+=detail*38;
          }
          if(q.style===1 && px<7 && py>10 && py<15) l-=detail*56;
        } else if(q.occupied && px>4 && px<length+4 && py>5 && py<20) l-=houses*66;
        else l+=houses*20;
      }
      if(houses && surface!=='street') {
        let crown;
        if(U>=10 && q.avenue) crown=avenueTree(q,Math.round((V+8)/5.25));
        else if(surface==='garden') {
          const trees=q.park?parkGroves[q.code%8]:q.plan.plantings;
          for(let j=0;j<trees.length;j++) {
            const t=trees[j];
            if((U-t[0])**2+(V-t[1])**2<t[2]*t[2]) {crown=t;break;}
          }
        }
        if(crown) {
          const dx=(U-crown[0])/crown[2],dy=(V-crown[1])/crown[2];
          if(dx*dx+dy*dy<1) {
            r=mix(r,82,houses);g=mix(g,118,houses);b=mix(b,60,houses);
            l-=houses*(9+19*(dx+dy));
          }
        }
      }
      if(q.occupied && q.style>=10 && q.style<=11 && surface!=='roof' && surface!=='extension')
        l-=houses*(q.style===10?22:12)*clip((U+8)/2)*clip((V+4)/3);
      if(markings) {
        if(q.court && U>=10 && !q.cross) l+=markings*15;
        else if(q.diagonal && oblique<5.3) {
          if(oblique>4.99 || oblique<.095 && fraction(u/4)<.52) l+=markings*95;
        } else if(surface==='street') {
          const cross=q.cross && Math.abs(V)>=10;
          const stripe=!q.walk && !q.lane && q.cross && V>=6.65 && V<9.45 &&
            U>=10.7 && U<19.6 && fraction((U-10.7)/.89)<.57;
          const dash=cross ? U<9 && 13-Math.abs(V)<.065 && fraction((U+10)/4)<.525 :
            !q.walk && !q.lane && Math.abs(U-15)<.06 && (!q.cross || V<6.65) && fraction(V/4)<.525;
          if(stripe || dash) l+=markings*113;
          if(edge>4.89) l+=markings*(edge<5.04?-25:51);
        }
        if(surface==='roof') {
          const seam=Math.min(fraction(px*1.8),fraction(py*2.7));
          l+=slabs*(seam<.05?-26:seam<.13?12:0);
          if(Math.abs(py-9)<.17) l+=markings*20;
        }
        if(surface==='paving') {
          const path=q.occupied && U>=4 && U<10 && V>=1 && V<2.2;
          const row=path?(V-1)/.4:V/.4;
          const col=path?(U-4)/.6:U/.6+.5*(Math.floor(row)&1);
          const du=toJoint(col)*.6,dv=toJoint(row)*.4;
          const joint=Math.min(du,dv),aa=Math.max(pixel,.001);
          const grout=clip((.005+aa*.5-joint)/aa)*Math.min(1,.018/aa);
          const bevel=clip((.013+aa*.5-joint)/aa)*Math.min(1,.027/aa);
          const shade=hash(Math.floor(row),Math.floor(col))%3;
          l+=slabs*((shade===0?-5:shade===1?8:0)+
            (bevel-grout)*(fraction(du<dv?col:row)<.5?25:-19)-64*grout);
          if(edge<5.75) l+=markings*(edge>5.67?-44:30);
        }
        if(surface==='garden') l+=markings*65*noise(x*.72,y*.72);
        l+=markings*13*noise(x/.52,y/.52)+slabs*15*noise(x/.082,y/.082)
          +finish*(26*noise(x/.019,y/.019)+19*noise(x/.005,y/.005));
      }
      q.r=r;q.g=g;q.b=b;q.light=l;
    };
  }

  const illustration=terrain.scene;
  const city=illustration('city','City','Earth');
  const concrete=illustration('concrete','Concrete','Earth','City');
  const surfaces={
    paving:illustration('paving','Concrete paving','Earth','City'),
    street:illustration('street','Street','Earth','City'),
    garden:illustration('garden','Garden','Earth','City'),
    roof:illustration('roof','Roof','Earth','City')
  };
  function citySurface(p) {return surfaces[urban(absolute(p))];}
  const surfacePixel=.00054,aggregatePixel=85e-6;
  function context(px,p,span=450*px,hit) {
    if(span>16) return city;
    if(span>=.2) return citySurface(p);
    if(span>.001) return concrete;
    // The mineral model records which side of a crack or inclusion
    // the centre occupies. A high magnification alone says nothing about it.
    const route=[...(hit?.lineage ?? []),hit].filter(Boolean);
    const has=topic=>route.some(entry=>entry.topic===topic);
    if(has('inclusion') && span<8e-6) return span<1e-7 ?
      illustration('water','Water · H₂O','Quartz','Fluid inclusion') :
      illustration('inclusion','Fluid inclusion','Concrete','Quartz');
    if(has('rockCrack') && span<2e-6) return illustration('rockCrack','Crack in rock','Concrete','Quartz');
    if(span<60e-9) return illustration('silica','Silicon–oxygen network','Concrete','Quartz');
    return has('quartz') ? illustration('quartz','Quartz','City','Concrete') : concrete;
  }
  function inspect(p,px,level) {
    if(px>surfacePixel) return px<1?citySurface(p):city;
    if(px>aggregatePixel) return concrete;
    return {...detail.inspect('concrete',p,level,concrete),illustration:true};
  }
  function paint(c,v,dpr) {
    c.globalAlpha=1;
    c.fillStyle='#bcad99';c.fillRect(0,0,c.canvas.width,c.canvas.height);
    detail.paint('concrete',c,v,dpr);
  }
  return {context,inspect,prepare,paint,lot,origin,width,height,
    parcel,
    surfacePixel,closePixel:.00021,maxLabelPixel:aggregatePixel,
    garden:surfaces.garden,
    habitat:p=>urban(p)==='garden'?'garden':'city',
    landmark:(p,px)=>px<.72 && px>surfacePixel ? citySurface(p) : null};
}

function cityGuide(add,example,modis) {
  add('city','Buildings and paved surfaces cover much of the ground in a city.',
    'Rain flows quickly across roofs and pavement. Trees and open ground slow that flow and allow some water to soak into the soil.',
    example+' The urban areas come from a coarse map that can miss small towns. Districts include gardens, courtyard blocks, apartment towers and industrial halls. Roofs draw on examples such as slate, clay tiles and pale flat roofs. Their distribution is invented. Homes open onto a shared example room. Industrial halls and side wings stop at the roof. Streets and paving use a representative concrete sample. Green spaces lead to a stand of young trees.',modis);
  add('garden','Plants cool a city by shading surfaces and releasing water vapour through their leaves.',
    'Rain can soak into garden soil. Some of that water enters roots and travels up the stems to the leaves.',
    'The green spaces are invented. The close view uses the same small trees and ground cover as the woodland.');
  add('street','A street carries people and vehicles and also channels rainwater.',
    'Water runs off a paved surface towards drains. A slight slope helps keep puddles from forming.',
    'The road network is invented. We use a mix of grids, diagonal avenues and cul-de-sacs inspired by European and North American neighbourhoods. We use concrete as an example of a paving material and omit paint and the layers below the surface.');
  add('roof','A roof keeps rain out of a building and carries water towards its edges or drains.',
    'Overlapping tiles let water run downhill from one tile to the next. Tiles can be made from clay, concrete or stone.',
    'The main roof of each home fades to show a room. Side wings and industrial roofs stay closed.');
  add('paving','Paving slabs distribute the weight of people and vehicles over the ground beneath them.',
    'Joints separate neighbouring slabs. This lets a damaged slab be replaced without removing a whole path.',
    'The model uses rectangular concrete slabs about 60 cm long and 40 cm wide. It omits the layers underneath and shows a worn surface with exposed grains.');
  add('concrete','Concrete contains grains of sand and larger pieces of stone held together by hardened cement paste.',
    'When water reacts with cement, new minerals grow around the grains. These products bind the mixture into a solid. The sand and stone make up its aggregate.',
    'The model follows quartz in coarse fragments and in fine sand. The finest view uses a quartz sample throughout. It omits the chemistry of the surrounding cement paste.');
}
