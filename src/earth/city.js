// Point inspection and the surrounding scene use the lot drawn by
// landscape.js. Green spaces enter the shared tree model at ground level.
// One generated neighbourhood, with offsets in metres from the garden.
const citySite=[-74,40.71];
const cityViews=[
  ['city','City',...citySite,1.1,'urban buildings',89],
  ['street','Street',...citySite,.03,'road crossing',78],
  ['roof','Roof',...citySite,.024,'building tile',-102],
  ['garden','Garden',...citySite,.016,'green space trees'],
  ['paving','Concrete paving',...citySite,.008,'pavers street sidewalk paving slabs',89],
  ['concrete','Concrete',...citySite,.00012,'aggregate cement',89],
];

function cityScene(globe,absolute,detail) {
  const {fraction,hash,clip,noise}=terrain;
  const roofs=[[209,146,102],[191,107,76],[219,208,184],[233,187,127],[151,167,173],[177,180,167]];
  // Drawing, labels and the descent to a material share the same lot.
  function block(x,y,q) {
    // A regular grid around the illustrated house. The same kerbs,
    // paths and roof edges continue through the regional raster.
    const east=x-avenue.x-62,south=y-avenue.y;
    if(Math.abs(east)<45 && Math.abs(south)<65) {
      const col=Math.floor((east+15)/30),row=Math.floor((south+13)/26);
      const u=east-col*30,v=south-row*26;
      const code=hash(col,row);
      q.U=(u+15)*132/30;q.V=(v+13)*97/26;
      q.X=east+500;q.Y=south+500;q.district=1;q.h=1;q.u=east;q.v=south;
      q.edge=5.4*Math.min((15-Math.abs(u))/5,(13-Math.abs(v))/3);
      q.code=code;q.px=u+6.6;q.py=v*1.75+9;q.length=10.6;
      q.surface=q.edge<5.4?'street':
        u>=-5.6 && u<4 && v>=-4 && v<4?'roof':
        u>=-8 && u<10 && Math.abs(v)<8 && !(u>=4 && v>=1 && v<2.2) &&
        !(col===1 && row===0)?'garden':'paving';
      if(col===1 && row===0 && u<0) q.surface=q.edge<5.4?'street':'paving';
      return;
    }
    const X=.953*x-.302*y+92*noise(x/870,y/870)+1700*noise(x/5200,y/5200);
    const Y=.953*y+.302*x+120*noise(x/1100,y/1100)+1400*noise(x/5300+37,y/5300);
    const A=Math.floor(X/1056),D=Math.floor(Y/970),district=hash(A,D);
    const m=6+(district&3)*2,n=6+((district>>2)&3)*2;
    const u=X*m/1056,v=Y*n/970;
    const a=Math.floor(u),d=Math.floor(v),h=hash(a^district,d);
    const U=fraction(u)*132,V=fraction(v)*97;
    const edge=Math.min(U,132-U,V,97-V);
    const cols=3+(district>>8&3),lines=2+(h>>7&3);
    const s=(U-6)*cols/120,t=(V-6)*lines/85;
    const code=hash(a*5+Math.floor(s),d*4+Math.floor(t));
    const px=fraction(s)*24,py=fraction(t)*21.25;
    const length=12+(code>>4&7);
    q.X=X;q.Y=Y;q.district=district;q.h=h;q.u=u;q.v=v;q.U=U;q.V=V;
    q.edge=edge;q.code=code;q.px=px;q.py=py;q.length=length;
    q.surface=edge<5.4?'street':h%11===0 || code%8===0?'garden':
      px>1 && px<length && py>2 && py<16?'roof':'paving';
  }
  function urban(p) {
    const q={};
    block(p.x,p.y,q);
    return q.surface;
  }
  const avenue=globe.position(...citySite);
  const ax=Math.cos(.307),ay=-Math.sin(.307);
  function prepare(pixel,fade,mix,parcels) {
    const blocks=fade(8,50),houses=fade(2.5,15),detail=fade(.35,4),districts=fade(95,530);
    const markings=fade(.06,.68),slabs=fade(.018,.19),finish=fade(.0008,.014);
    return (x,y,q,l)=>{
      let r,g,b;
      // A district sets the density, block size and roof type.
      block(x,y,q);
      const {X,Y,district,h,u,v,U,V,edge,code,px,py,length,surface}=q;
      r=173;g=156;b=137;
      const distance=Math.min((.5-Math.abs(fraction(X/1056)-.5))*1056,
        (.5-Math.abs(fraction(Y/970)-.5))*970);
      l=l*.5+q.density*(48-22*parcels)+districts*((district>>>27)-13)+blocks*((h&31)-15);
      l+=parcels*((district>>>27)-15)*.65;
      if(distance<24+pixel) l-=districts*clip((24+pixel*.5-distance)/pixel)*Math.min(47,850/pixel);
      if(district%4===0) {r-=19*districts;b+=12*districts;}
      if(edge<5.4) {
        r-=blocks*86;g-=blocks*68;b-=blocks*46;
        if(edge<.4) l+=detail*72;
      } else if(h%11===0) {
        r-=blocks*80;g-=blocks*24;b-=blocks*67;
        l+=houses*53*noise(u/6,v/6);
      } else if(houses) {
        const roof=roofs[(district%4===1 ? (code&1)+2 : code%roofs.length)];
        if(surface==='garden') {
          r-=houses*65;g-=houses*17;b-=houses*69;
          l+=houses*45*noise(u/4,v/5);
        } else if(surface==='roof') {
          r=mix(r,roof[0],houses);g=mix(g,roof[1],houses);b=mix(b,roof[2],houses);
          l+=houses*(py<9?22:-18);
          if(Math.abs(py-9)<.38) l+=detail*38;
          if((code&4) && px<6 && py>5 && py<8) l-=detail*67;
        } else if(px>4 && px<length+4 && py>5 && py<20) l-=houses*66;
        else l+=houses*20;
      }
      if(markings) {
        if(surface==='street') {
          const horizontal=Math.min(V,97-V)<Math.min(U,132-U);
          const along=horizontal?U:V,end=horizontal?132:97;
          const junction=Math.min(along,end-along);
          const stripe=junction>6.2 && junction<8.8 && edge<4.6 && fraction(edge*1.35)<.55;
          if(stripe || (edge<.16 && junction>10 && fraction(along/5)<.51))
            l+=markings*113;
          if(edge>4.89) l+=markings*(edge<5.04?-25:51);
        }
        if(surface==='roof') {
          const seam=Math.min(fraction(px*1.8),fraction(py*2.7));
          l+=slabs*(seam<.05?-26:seam<.13?12:0);
          if(Math.abs(py-9)<.17) l+=markings*20;
        }
        if(surface==='paving') {
          const dx=x-avenue.x,dy=y-avenue.y;
          const row=(dy*ax-dx*ay)/.4+.55;
          const col=(dx*ax+dy*ay)/.6+.38+.5*(Math.floor(row)&1);
          const du=(.5-Math.abs(fraction(col)-.5))*.6;
          const dv=(.5-Math.abs(fraction(row)-.5))*.4;
          const joint=Math.min(du,dv),aa=Math.max(pixel,.001);
          const grout=clip((.005+aa*.5-joint)/aa)*Math.min(1,.018/aa);
          const bevel=clip((.013+aa*.5-joint)/aa)*Math.min(1,.027/aa);
          l+=slabs*((hash(Math.floor(col),Math.floor(row))&31)-13+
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
  return {context,inspect,prepare,paint,closePixel:.00021,maxLabelPixel:aggregatePixel,
    garden:surfaces.garden,
    habitat:p=>urban(p)==='garden'?'garden':'city',
    landmark:(p,px)=>px<.72 && px>surfacePixel ? citySurface(p) : null};
}

function cityGuide(add,example,naturalEarth) {
  add('city','Buildings and paved surfaces cover much of the ground in a city.',
    'Rain flows quickly across roofs and pavement. Trees and open ground slow that flow and allow some water to soak into the soil.',
    example+' The urban areas come from a coarse map that can miss small towns. The blocks, streets and roofs are generated. Built surfaces use a representative concrete sample. Green spaces lead to a stand of young trees.',naturalEarth);
  add('garden','Plants cool a city by shading surfaces and releasing water vapour through their leaves.',
    'Rain can soak into garden soil. Some of that water enters roots and travels up the stems to the leaves.',
    'The green spaces are invented. The close view uses the same small trees and ground cover as the woodland.');
  add('street','A street carries people and vehicles and also channels rainwater.',
    'Water runs off a paved surface towards drains. A slight slope helps keep puddles from forming.',
    'The streets are generated. We use concrete as an example of a paving material and omit paint and the layers below the surface.');
  add('roof','A roof keeps rain out of a building and carries water towards its edges or drains.',
    'Overlapping tiles let water run downhill from one tile to the next. Tiles can be made from clay, concrete or stone.',
    'The roof shapes and colours are invented. The close view uses concrete as a sample roofing material.');
  add('paving','Paving slabs distribute the weight of people and vehicles over the ground beneath them.',
    'Joints separate neighbouring slabs. This lets a damaged slab be replaced without removing a whole path.',
    'The model uses rectangular concrete slabs about 60 cm long and 40 cm wide. It omits the layers underneath and shows a worn surface with exposed grains.');
  add('concrete','Concrete contains grains of sand and larger pieces of stone held together by hardened cement paste.',
    'When water reacts with cement, new minerals grow around the grains. These products bind the mixture into a solid. The sand and stone make up its aggregate.',
    'The model follows quartz in coarse fragments and in fine sand. The finest view uses a quartz sample throughout. It omits the chemistry of the surrounding cement paste.');
}
