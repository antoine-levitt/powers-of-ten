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
    {left:-6.1,end:4.7,roof:[172,92,55],storeys:2,use:'Tiled roof'}
  ];
  // Main routes stay continuous. Infill streets appear more often
  // in dense districts. Only the broad regional palette uses geography.
  const equator=globe.position(0,0),north=globe.position(0,1);
  const crosses=(col,boundary)=>boundary%4===0 ||
    hash(Math.floor(col/4),boundary)%5 <= (hash(Math.floor(col/32),Math.floor(boundary/36))%2);
  function architecture(district,h,code,row) {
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
    if(u>=plan.left && u<4 && v>=-4 && v<plan.end) return 'roof';
    if(u>=-8 && u<10 && v>=-8 && v<8 && !(u>=4 && v>=1 && v<2.2)) return 'garden';
    return 'paving';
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
    const code=hash(col,row+60);
    const park=h%11===1 || code%9===0 || (district%3===0 && code%5===0);
    const occupied=!park && code%13!==0;
    const across=u>=15?u-width:u;
    q.u=east;q.v=south;
    q.U=u;q.V=v;q.park=park;
    const boundary=row+(v>=0?1:0);
    const cross=crosses(col,boundary);
    const lane=col%4!==0 && hash(col,Math.floor(row/4))%4!==0;
    q.lane=lane;
    const along=(15-Math.abs(across))*(lane?2.16:1.08);
    const acrossRoad=cross?(13-Math.abs(v))*1.8:99;
    q.edge=Math.min(along,acrossRoad);
    q.horizontal=acrossRoad<along;
    q.cross=cross;
    const style=architecture(district,h,code,row);
    const plan=plans[style];
    q.style=style;
    q.code=code;q.px=u+6.6;q.py=v*1.75+9;q.length=10.6;
    q.col=col;q.row=row;q.occupied=occupied;
    q.surface=street(lane,u) || (cross && (v< -10 || v>=10))?'street':
      park?'garden':occupied?ground(plan,u,v):'paving';
  }
  function lot(p) {
    const q={};
    block(p.x,p.y,q);
    return {x:origin.x+q.col*width,y:origin.y+q.row*height,occupied:q.occupied,
      style:q.style,park:q.park,lane:q.lane,north:crosses(q.col,q.row),crossing:crosses(q.col,q.row+1),plan:plans[q.style],code:q.code};
  }
  function urban(p) {
    const q={};
    block(p.x,p.y,q);
    return q.surface;
  }
  // The regional and parcel views use the same staggered bonds.
  const toJoint=t=>.5-Math.abs(fraction(t)-.5);
  function prepare(pixel,fade,mix,parcels) {
    const blocks=fade(8,50),houses=fade(2.5,15),detail=fade(.35,4),districts=fade(95,530);
    const markings=fade(.06,.68),slabs=fade(.018,.19),finish=fade(.0008,.014);
    return (x,y,q,l)=>{
      let r,g,b;
      // A district sets the density, block size and roof type.
      block(x,y,q,!blocks);
      const {X,Y,district,h,u,v,U,V,edge,px,py,length,surface}=q;
      r=173;g=156;b=137;
      // A main street runs through every fourth block. Keep those
      // axes visible as the smaller lanes resolve between them.
      const distance=Math.min(toJoint(X/960)*960,toJoint(Y/936)*936);
      const arterial=Math.min(toJoint(X/120)*120,toJoint(Y/104)*104);
      l=l*.5+q.density*(48-22*parcels)+districts*((district>>>27)-13)+blocks*((h&31)-15);
      l+=parcels*((district>>>27)-15)*.65;
      const boulevard=clip(.5+(12-distance)/pixel)*Math.min(1,28/pixel);
      const avenueLine=clip(.5+(5-arterial)/pixel)*Math.min(1,12/pixel);
      l-=districts*(1-detail)*(1-.72*blocks)*Math.max(boulevard*48,avenueLine*37);
      if(district%4===0) {r-=19*districts;b+=12*districts;}
      if(h%11===1) l-=districts*12;
      if(!blocks) {
        q.r=r;q.g=g;q.b=b;q.light=l;
        return;
      }
      if(surface==='street') {
        r-=blocks*86;g-=blocks*68;b-=blocks*46;
        l+=blocks*(arterial<5?-6:9)*(1-detail);
        // The two halves of a junction are unmarked asphalt.
        const junction=q.cross && Math.abs(V)>=10 && street(q.lane,U);
        if(!junction && edge<.4 && (q.horizontal || !q.lane)) l+=detail*48;
      } else if(h%11===1) {
        r-=blocks*80;g-=blocks*24;b-=blocks*67;
        l+=houses*53*noise(u/6,v/6);
      } else if(houses) {
        if(surface==='garden') {
          r-=houses*65;g-=houses*17;b-=houses*69;
          l+=houses*45*noise(u/4,v/5);
        } else if(surface==='roof') {
          const {roof,end}=plans[q.style];
          r=mix(r,roof[0],houses);g=mix(g,roof[1],houses);b=mix(b,roof[2],houses);
          if(!plans[q.style].flat) {
            const ridge=9+(end-4)*.875;
            l+=houses*(py<ridge?22:-18);
            if(Math.abs(py-ridge)<.38) l+=detail*38;
          }
          if(q.style===1 && px<7 && py>10 && py<15) l-=detail*56;
        } else if(q.occupied && px>4 && px<length+4 && py>5 && py<20) l-=houses*66;
        else l+=houses*20;
      }
      if(markings) {
        if(surface==='street') {
          const cross=q.cross && Math.abs(V)>=10;
          const stripe=!q.lane && q.cross && V>=6.65 && V<9.45 &&
            U>=10.7 && U<19.6 && fraction((U-10.7)/.89)<.57;
          const dash=cross ? U<9 && 13-Math.abs(V)<.065 && fraction((U+10)/4)<.525 :
            !q.lane && Math.abs(U-15)<.06 && (!q.cross || V<6.65) && fraction(V/4)<.525;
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
    parcel:({plan,lane},x,y)=>street(lane,x)?'street':ground(plan,x,y),
    surfacePixel,closePixel:.00021,maxLabelPixel:aggregatePixel,
    garden:surfaces.garden,
    habitat:p=>urban(p)==='garden'?'garden':'city',
    landmark:(p,px)=>px<.72 && px>surfacePixel ? citySurface(p) : null};
}

function cityGuide(add,example,modis) {
  add('city','Buildings and paved surfaces cover much of the ground in a city.',
    'Rain flows quickly across roofs and pavement. Trees and open ground slow that flow and allow some water to soak into the soil.',
    example+' The urban areas come from a coarse map that can miss small towns. Districts vary in density. Some buildings contain flats above shops. Roofs draw on examples such as slate, clay tiles and pale flat roofs. Their distribution is invented. Each building opens onto an example room. Streets and paving use a representative concrete sample. Green spaces lead to a stand of young trees.',modis);
  add('garden','Plants cool a city by shading surfaces and releasing water vapour through their leaves.',
    'Rain can soak into garden soil. Some of that water enters roots and travels up the stems to the leaves.',
    'The green spaces are invented. The close view uses the same small trees and ground cover as the woodland.');
  add('street','A street carries people and vehicles and also channels rainwater.',
    'Water runs off a paved surface towards drains. A slight slope helps keep puddles from forming.',
    'The streets are generated. We use concrete as an example of a paving material and omit paint and the layers below the surface.');
  add('roof','A roof keeps rain out of a building and carries water towards its edges or drains.',
    'Overlapping tiles let water run downhill from one tile to the next. Tiles can be made from clay, concrete or stone.',
    'The tiles fade as the house fills the screen, revealing the room beneath them.');
  add('paving','Paving slabs distribute the weight of people and vehicles over the ground beneath them.',
    'Joints separate neighbouring slabs. This lets a damaged slab be replaced without removing a whole path.',
    'The model uses rectangular concrete slabs about 60 cm long and 40 cm wide. It omits the layers underneath and shows a worn surface with exposed grains.');
  add('concrete','Concrete contains grains of sand and larger pieces of stone held together by hardened cement paste.',
    'When water reacts with cement, new minerals grow around the grains. These products bind the mixture into a solid. The sand and stone make up its aggregate.',
    'The model follows quartz in coarse fragments and in fine sand. The finest view uses a quartz sample throughout. It omits the chemistry of the surrounding cement paste.');
}
