// A coarse satellite signal, a land/water/urban mask and a local drawing
// in metres. Only the first two come from a map. All smaller shapes are
// invented. The same sampler drives the picture and the point inspector.
function plantHash(i,j) {
  return i===0 && j===0 ? 0 : terrain.hash(i,j);
}
function plantShift(h) {
  return h ? ((h&255)-127.5)*.00008 : 0;
}
function landscapes(globe,cover,tones,fieldOrigin,stalk) {
  const {hash,noise,clip,ease,fraction}=terrain;
  const samples=new Uint8Array(1080*540);
  const bytes=atob(tones);
  let pos=0;
  function nibble() {
    const byte=bytes.charCodeAt(pos>>1);
    return pos++%2 ? byte&15 : byte>>4;
  }
  for(let i=0;i<samples.length;) {
    const t=nibble();
    if(t) samples[i++]=t;
    else i+=1+256*nibble()+16*nibble()+nibble();
  }
  const origin=globe.position(-180,90),end=globe.position(180,-90);
  const sx=5400/(end.x-origin.x),sy=2700/(end.y-origin.y);
  const kinds=['sea','wood','desert','city','farm','snow'];
  const mix=(a,b,t)=>a+(b-a)*t;
  function light(u,v) {
    u=u*.2-.5;v=v*.2-.5;
    const i=Math.floor(u),j=Math.max(0,Math.min(538,Math.floor(v)));
    const a=1080*j+(i+1080)%1080,b=1080*j+(i+1081)%1080;
    const tx=u-i,ty=clip(v-j);
    return mix(mix(samples[a],samples[b],tx),mix(samples[a+1080],samples[b+1080],tx),ty);
  }
  // Soften the steps in the map by interpolating the four neighbours.
  // Distort contours in world space so the coastline survives a pan.
  function sample(x,y,out) {
    let u=(x-origin.x)*sx,v=(y-origin.y)*sy;
    u+=.42*noise(x/7300,y/7300)+.11*noise(x/1200,y/1200);
    v+=.41*noise(x/6400+52,y/6400)+.09*noise(x/830,y/830);
    const i=Math.floor(u-.5),j=Math.floor(v-.5);
    const a=cover(i,j),b=cover(i+1,j),c=cover(i,j+1),d=cover(i+1,j+1);
    let kind=a;
    const relief=noise(x/1800,y/1800)+.45*noise(x/490,y/490)+.21*noise(x/110,y/110);
    out.relief=relief;
    out.coast=0;
    if(a!==b || a!==c || a!==d) {
      const fx=u-i-.5,fy=v-j-.5;
      const weight=k=>mix(mix(+(a===k),+(b===k),fx),mix(+(c===k),+(d===k),fx),fy);
      const wet=weight(0);
      const boundary=.5+.18*relief+.026*noise(x/52,y/52);
      out.coast=clip(1-Math.abs(wet-boundary)*4);
      kind=wet>boundary ? 0 : weight(3)>.47 ? 3 : weight(2)>boundary ? 2 : 1;
    }
    const tone=light(u,v);
    out.tone=tone;
    if(kind===1) {
      const lat=Math.abs(90-v/15);
      const snow=lat>68 ? 10.6 : 13.1;
      if(tone+relief>snow || v>2400) kind=5;
      else {
        const open=(tone-6.45)*.38+relief*1.45+1.18*noise(x/7700,y/7700)+.16*noise(x/39,y/39);
        if(open>0 && lat<63 && lat>12) kind=4;
      }
    }
    if(kind===3) {
      // Break up a mapped urban footprint into denser districts and
      // broad green corridors. Keep the centre of dense districts built.
      const density=noise(x/1800+31,y/1800)+.7*noise(x/680,y/680)+.18*relief;
      out.density=density;
      if(density<-.455) kind=1;
    }
    return out.kind=kind;
  }
  const probe={};
  const kind=p=>kinds[sample(p.x,p.y,probe)];
  // Layers disappear below their sampling limit without changing phase.
  const crops=[[172,184,80],[214,185,103],[136,157,63],[191,159,92],[113,146,69],
    [219,199,124],[151,169,74],[174,137,80],[204,177,89],[131,164,89]];
  const roofs=[[209,146,102],[191,107,76],[219,208,184],[233,187,127],[151,167,173],[177,180,167]];
  // Field boundaries meander. The planting lines inside each field
  // are straight. Both the raster and the individual leaves use metres
  // in the same frame so the gaps between plants stay put.
  function plot(x,y,q) {
    const u=.946*x+.324*y+165*noise(x/1230,y/1230)+680*noise(x/5300,y/5300);
    const v=.946*y-.324*x+160*noise(x/1450+5,y/1450)+780*noise(x/4100,y/4100);
    const a=Math.floor(u/1010),d=Math.floor(v/784),h=hash(a,d);
    const m=1+(h&3),n=1+((h>>>2)&3);
    const s=u*m/1010,t=v*n/784;
    const code=hash(Math.floor(s)^h,Math.floor(t));
    q.u=u;q.v=v;q.code=code;
    q.border=Math.min((.5-Math.abs(fraction(s)-.5))*1010/m,(.5-Math.abs(fraction(t)-.5))*784/n);
  }
  const ca=Math.cos(.33),sa=Math.sin(.33),spacing=.4,pitch=.156;
  function rows(x,y,q) {
    const turn=q.code&32;
    const cs=turn?-sa:ca,sn=turn?ca:sa;
    const dx=x-fieldOrigin.x,dy=y-fieldOrigin.y;
    q.cs=cs;q.sn=sn;
    q.i=(cs*dx+sn*dy)/pitch;
    q.j=(cs*dy-sn*dx)/spacing;
  }
  function planting(p) {
    const q={};
    plot(p.x,p.y,q);rows(p.x,p.y,q);
    const i=Math.round(q.i),j=Math.round(q.j);
    const a=(i-q.i)*pitch,b=(j-q.j)*spacing;
    return {i,j,cs:q.cs,sn:q.sn,pitch,spacing,
      x:p.x+q.cs*a-q.sn*b,y:p.y+q.sn*a+q.cs*b};
  }
  function prepare({w,x0,dx,pixel},centre) {
    const fade=(a,b)=>1-refinement(pixel,a,b);
    const plots=fade(65,400),hedges=fade(2,12),furrows=fade(.055,.32),plants=fade(.012,.068);
    const blocks=fade(8,50),houses=fade(2.5,15),detail=fade(.35,4),districts=fade(95,530);
    const crowns=fade(1,6),leaves=fade(.14,1.9);
    const slopes=[5200,1100,240,54,11,2.4,.51,.11,.023,.005,.001,.0002]
      .filter(s=>s>pixel*2 && s<pixel*750);
    const snow=slopes.map(s=>[1/s,fade(s/12,s/2)*refinement(pixel,s/750,s/125)]);
    const q={relief:0};
    const ice=fade(.000014,.00016);
    const curvature=globe.curvature(pixel);
    const distantPlant=refinement(pixel,.004,.009);
    const shoots=fade(.06,.56),tips=fade(.008,.075);
    return (data,j,rowY)=>{
      for(let i=0,k=j*w*4;i<w;i++,k+=4) {
        let x=x0+(i+.5)*dx,y=rowY;
        if(curvature) {
          const point=globe.offset(centre,x-centre.x,y-centre.y,false,curvature);
          x=point.x;y=point.y;
        }
        const type=sample(x,y,q);
        let r,g,b,l=q.relief*31;
        if(type===0) {
          const shore=q.coast;
          const wave=noise((x+y*.22)/6700,y/2600)+.45*noise(x/600,y/270);
          r=18+18*shore;g=80+86*shore;b=117+60*shore;l=14*wave;
        } else if(type===5) {
          // Long wind-sculpted ridges, shaded on their downwind side.
          let slope=0;
          for(let index=0;index<snow.length;index++) {
            const f=snow[index][0],a=snow[index][1];
            const u=(x+.46*y)*f,v=(y-.46*x)*f;
            const t=u+.72*noise(u*.47,v*.58);
            slope+=a*(noise(t+.24,v*.34)-noise(t-.24,v*.34));
          }
          const t=clip(.69+slope*.58+q.relief*.17);
          r=103+150*t;g=148+107*t;b=187+68*t;l=0;
          if(ice) {
            // A projection of rounded grains. Keep the centre of each
            // grain fixed as the wind relief gives way to the snowpack.
            const u=x/.00048,v=y/.00048;
            let surface=-1,z=0;
            for(let a=Math.floor(u)-1;a<=Math.floor(u)+1;a++)
              for(let d=Math.floor(v)-1;d<=Math.floor(v)+1;d++) {
                const h=hash(a,d);
                const U=u-a-.17-(h&255)*.0026,V=v-d-.17-((h>>8)&255)*.0026;
                const f=.23+(h>>>24)*.00096-U*U-V*V;
                if(f>surface) {
                  surface=f;
                  z=f<0 ? .12 : .61+.79*f-.23*U-.28*V;
                }
              }
            r=mix(r,76+179*z,ice);g=mix(g,124+131*z,ice);b=mix(b,162+93*z,ice);
          }
        } else if(type===2) {
          const stripe=(x*.8+y*.6)/820+.85*noise(x/2900,y/2300);
          r=214;g=165;b=98;
          l+=13*Math.sin(6.28*stripe)*plots+9*noise(x/320,y/260);
        } else if(type===4) {
          // Different subdivisions, planting directions and crop colours
          // within each kilometre-scale group of fields.
          plot(x,y,q);
          const {u,v,code,border}=q;
          const crop=crops[code%10];
          r=mix(166,crop[0],plots);g=mix(158,crop[1],plots);b=mix(79,crop[2],plots);
          const along=code&32?u:v,across=code&32?v:u;
          l+=plots*7*noise(u/23,v/34);
          l+=hedges*8*Math.sin(along*.42);
          if(furrows) {
            rows(x-stalk.x,y-stalk.y,q);
            const i=Math.round(q.i),j=Math.round(q.j);
            const h=plantHash(i,j),dx=plantShift(h),dy=plantShift(h>>>8);
            const a=(q.i-i)*pitch-q.cs*dx-q.sn*dy;
            const acrossRow=(q.j-j)*spacing+q.sn*dx-q.cs*dy;
            const strip=2*Math.abs(q.j-j);
            const tuft=clip(1.55-480*(a*a+acrossRow*acrossRow))*distantPlant;
            const canopy=mix(clip(1.13-strip*1.35),tuft,plants);
            r=mix(r,147-70*canopy,furrows);
            g=mix(g,104+46*canopy,furrows);
            b=mix(b,67-15*canopy,furrows);
            l+=furrows*(13*noise(along*2,across*1.3)+plants*27*noise(x*11,y*11));
          }
          if(border<4+pixel && pixel<20) {
            const f=clip((4+pixel*.5-border)/Math.max(.5,pixel))*Math.min(1,4/pixel);
            const lane=(code&16)===0;
            r=mix(r,lane?207:55,f);g=mix(g,lane?191:92,f);b=mix(b,lane?139:40,f);
          }
        } else if(type===3) {
          // A district sets the density, block size and roof type.
          const X=.953*x-.302*y+92*noise(x/870,y/870)+1700*noise(x/5200,y/5200);
          const Y=.953*y+.302*x+120*noise(x/1100,y/1100)+1400*noise(x/5300+37,y/5300);
          const A=Math.floor(X/1056),D=Math.floor(Y/970),district=hash(A,D);
          const m=6+(district&3)*2,n=6+((district>>2)&3)*2;
          const u=X*m/1056,v=Y*n/970;
          const a=Math.floor(u),d=Math.floor(v),h=hash(a^district,d);
          const U=fraction(u)*132,V=fraction(v)*97;
          const edge=Math.min(U,132-U,V,97-V);
          r=173;g=156;b=137;
          const distance=Math.min((.5-Math.abs(fraction(X/1056)-.5))*1056,
            (.5-Math.abs(fraction(Y/970)-.5))*970);
          l=l*.5+q.density*48+districts*((district>>>27)-13)+blocks*((h&31)-15);
          if(distance<24+pixel) l-=districts*clip((24+pixel*.5-distance)/pixel)*Math.min(47,850/pixel);
          if(district%4===0) {r-=19*districts;b+=12*districts;}
          if(edge<5.4) {
            r-=blocks*86;g-=blocks*68;b-=blocks*46;
            if(edge<.4) l+=detail*72;
          } else if(h%11===0) {
            r-=blocks*80;g-=blocks*24;b-=blocks*67;
            l+=houses*53*noise(u/6,v/6);
          } else if(houses) {
            const cols=3+(district>>8&3),lines=2+(h>>7&3);
            const s=(U-6)*cols/120,t=(V-6)*lines/85;
            const code=hash(a*5+Math.floor(s),d*4+Math.floor(t));
            const px=fraction(s)*24,py=fraction(t)*21.25;
            const roof=roofs[(district%4===1 ? (code&1)+2 : code%roofs.length)],length=12+(code>>4&7);
            const garden=code%8===0;
            if(garden) {
              r-=houses*65;g-=houses*17;b-=houses*69;
              l+=houses*45*noise(u/4,v/5);
            } else if(px>1 && px<length && py>2 && py<16) {
              r=mix(r,roof[0],houses);g=mix(g,roof[1],houses);b=mix(b,roof[2],houses);
              l+=houses*(py<9?22:-18);
              if(Math.abs(py-9)<.38) l+=detail*38;
              if((code&4) && px<6 && py>5 && py<8) l-=detail*67;
            } else if(px>4 && px<length+4 && py>5 && py<20) l-=houses*66;
            else l+=houses*20;
          }
        } else {
          const warmth=clip((q.tone-3)*.14+noise(x/2700,y/2700)*.62);
          r=37+warmth*49;g=83+warmth*33;b=53-warmth*13;
          l+=noise(x/3500,y/3500)*32+plots*noise(x/83,y/83)*35+hedges*noise(x/24,y/24)*31;
          const ridge=Math.abs(noise(x/1900,y/1900)+.35*noise(x/460,y/460));
          l+=clip(1-ridge*11)*14;
          if(crowns) {
            // Stagger the crowns and vary their heights and spread.
            const v=y/7.4+noise(x/16,y/16),u=x/8.1+noise(x/19+41,y/19)+.5*(Math.floor(v)&1);
            let best=-1,shade=0;
            for(let yy=Math.floor(v)-1;yy<=Math.floor(v)+1;yy++) {
              const shift=.5*((Math.floor(v)&1)-(yy&1));
              for(let xx=Math.floor(u)-1;xx<=Math.floor(u)+1;xx++) {
                const h=hash(xx,yy),a=u-shift-xx-.28-(h&255)*.0017;
                const d=v-yy-.28-((h>>8)&255)*.0017;
                const z=.19+(h>>>24)*.00154-a*a-d*d;
                if(z>best) {best=z;shade=53*z-27*a-32*d+((h>>16)&31)-21;}
              }
            }
            // Smaller tufts give the large crowns a broken edge. Keep
            // their lighting as finer scales of foliage come into view.
            const tuft=noise(x/1.1,y/1.1),branch=noise(x/2.5,y/2.5);
            const spray=shoots?noise(x/.34,y/.34)*shoots:0;
            const tip=tips?noise(x/.085,y/.085)*tips:0;
            const cover=clip(.5+9*best+leaves*(tuft+.75*branch)+spray*.65);
            l+=crowns*mix(-39,shade,cover)+leaves*(tuft*42+branch*29);
            l+=(spray*45+tip*36)*(.52+cover*.48);
            r+=crowns*13+spray*15;g+=crowns*12+tip*8;
          }
        }
        data[k]=r+l;data[k+1]=g+l;data[k+2]=b+l*.76;data[k+3]=255;
      }
    };
  }
  const render=terrain.raster({preview:24500,blend:105000});
  // At plant scale most of the terrain lies behind the foliage.
  const backdrop=terrain.raster({preview:12500,full:105000});
  function paint(c,v,dpr,p,alpha,moving,overlay) {
    const draw=overlay ? backdrop : render;
    draw(c,v,dpr,p,alpha,moving,bounds=>prepare(bounds,p),overlay);
  }
  return {kind,paint,planting};
}
