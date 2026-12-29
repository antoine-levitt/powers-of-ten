// The crossing used by both the weave tile and the microscopic sample.
// Dimensions in metres. A plain crossing alternates, denim floats over three.
const cottonPitch=key=>key==='blanket'?.0007:.0004;
const warpAbove=(i,j,twill)=>twill?((i-j)&3)!==0:(i+j)%2===0;
const textile=key=>key==='fabric' || key==='denim' || key==='blanket';

// Textiles and hair share the atmospheric model with the leaf.
// Keep the host's article until individual molecules resolve.
function fibreAir(title,...trail) {
  const gap=terrain.scene('outside',title,...trail);
  gap.article={...fieldGuide.get('betweenGas'),
    short:'The spaces between fibres contain air.',
    more:'Still air conducts heat poorly. Clothes help keep you warm by trapping air close to your skin.'};
  return gap;
}

function cottonSample() {
  const fibre=terrain.scene('cotton','Cotton fibre','Woven fabric','Yarn');
  const cellulose=terrain.scene('cellulose','Cellulose microfibril','Yarn','Cotton fibre');
  const chain=terrain.scene('glucan','Cellulose chain','Cotton fibre','Cellulose microfibril');
  const gap=fibreAir('Air in the weave','Woven fabric');
  const axis=Math.atan(.448);
  const yarns=[];
  function crossing(p,key) {
    const pitch=cottonPitch(key);
    const x=(p.x-picnic.x)/pitch,y=(p.y-picnic.y)/pitch;
    const i=Math.floor(x),j=Math.floor(y);
    const warp=Math.abs(x-i-.5)<.46,weft=Math.abs(y-j-.5)<.46;
    if(!warp && !weft) return;
    const vertical=warp && (!weft || warpAbove(i,j,key==='denim'));
    const id=vertical?1:0;
    if(!yarns[id]) {
      const angle=axis+id*Math.PI/2;
      const model=celluloseModel(angle);
      // Pick the origin of the crystal at a carbon, so the centre of
      // a crossing gives a continuous route to an actual nucleus.
      const cs=Math.cos(angle),sn=Math.sin(angle);
      const u=model.sites[0].x,v=model.chainOffset(1)+model.sites[0].y;
      yarns[id]={model,cs,sn,dx:(cs*u-sn*v)*1e-9,dy:(sn*u+cs*v)*1e-9};
    }
    const yarn=yarns[id];
    const q={x:p.x-(picnic.x+(i+.5)*pitch),y:p.y-(picnic.y+(j+.5)*pitch)};
    q.x+=yarn.dx;q.y+=yarn.dy;
    return {yarn,q,vertical,pitch};
  }
  function inspect(p,key,px) {
    const at=crossing(p,key);
    if(!at) return px<air.pickPixel ? air.inspect(p,4,gap.title,gap.topic) : gap;
    if(px>1.3e-9) return fibre;
    return at.yarn.model.inspect(at.q,px<water.pickPixel?5:px<air.pickPixel?4:3,fibre);
  }
  function context(p,key,span) {
    if(!crossing(p,key)) return gap;
    if(span<15e-9) return chain;
    if(span<470e-9) return cellulose;
    return {...fibre,trail:[key==='denim'?'Denim':'Woven fabric','Yarn']};
  }
  // Draw only the visible fibres. Each finer family resolves along the
  // same thread axes, from micrometre ribbons to an aligned cellulose sheet.
  function bands(c,w,h,k,at,size,opacity,colors) {
    const {q,yarn:{cs,sn}}=at;
    const scale=k*size;
    const u=(q.x*cs+q.y*sn)/size,v=(q.y*cs-q.x*sn)/size;
    const r=Math.hypot(w,h)/(2*scale);
    c.setTransform(scale*cs,scale*sn,-scale*sn,scale*cs,w/2,h/2);
    c.globalAlpha=opacity;
    for(let i=Math.floor(v-r)-1;i<v+r+1;i++) {
      const y=i-v,t=terrain.hash(i,73)*.003;
      const g=c.createLinearGradient(0,y-.5,0,y+.5);
      colors.forEach((color,j)=>g.addColorStop(j/(colors.length-1),color));
      c.fillStyle=g;c.fillRect(-r,y-.505,2*r,1.01);
      if(scale<7) continue;
      for(let j=0;j<6;j++) {
        const a=t+2*j;
        c.strokeStyle=j%3?'#5e38193d':'#fffde693';c.lineWidth=.014;
        c.beginPath();
        for(let l=0;l<=32;l++) {
          const x=r*(l/16-1);
          c.lineTo(x,y+.135*(j-2.5)+.07*Math.sin(a+.38*(x+u)));
        }
        c.stroke();
      }
    }
  }
  function draw(c,p,key,px,dpr,at) {
    const k=dpr/px,{width:w,height:h}=c.canvas;
    c.save();c.resetTransform();
    const alpha=1-refinement(px,3.8e-7,1.55e-6);
    if(!at) {
      c.globalAlpha=alpha;c.fillStyle='#213944';c.fillRect(0,0,w,h);
      if(px<4e-9) drawAir(c,{pixel:px,min:{x:p.x-w/(2*k),y:p.y-h/(2*k)}},dpr);
      c.restore();return;
    }
    const {pitch,vertical,yarn,q}=at;
    const blue=vertical && key==='denim';
    const palette=blue?['#172334','#627d8f','#94baca','#4e748e','#20334b']:
      ['#87603f','#dfbc8e','#fff3d4','#ebcd9e','#b58961'];
    if(px>1.6e-9) {
      bands(c,w,h,k,at,pitch*(key==='blanket'?.028:.056)*Math.cos(axis),alpha,palette);
      if(px<18e-9) bands(c,w,h,k,at,116e-9,1-refinement(px,3e-9,18e-9),
        ['#776849','#c9b284','#e5dfae','#d0b181','#93734f']);
    }
    if(px<4e-9) {
      c.resetTransform();
      yarn.render??=wallRenderer(yarn.model);
      const view={pixel:px,min:{x:q.x-w/(2*k),y:q.y-h/(2*k)}};
      c.globalAlpha=1-refinement(px,1.6e-9,4e-9);
      c.fillStyle=yarn.render(c,view,dpr,false);c.fillRect(0,0,w,h);
    }
    c.restore();
  }
  function paint(c,p,key,px,dpr) {
    const {width:w,height:h}=c.canvas;
    const k=dpr/px,pitch=cottonPitch(key);
    // Split only at visible crossing edges, so a gap does not turn
    // the whole viewport into air when the camera crosses a yarn.
    function edges(n,offset) {
      const centre=offset/pitch,half=n/(k*pitch*2);
      const out=[0];
      for(let i=Math.floor(centre-half);i<=centre+half;i++)
        for(const z of [.04,.96]) {
          const s=Math.round(n/2+(i+z-centre)*pitch*k);
          if(s>out.at(-1) && s<n) out.push(s);
        }
      out.push(n);
      return out;
    }
    const xs=edges(w,p.x-picnic.x),ys=edges(h,p.y-picnic.y);
    for(let i=1;i<xs.length;i++) for(let j=1;j<ys.length;j++) {
      const x=xs[i-1],y=ys[j-1],dx=xs[i]-x,dy=ys[j]-y;
      const a=(x+dx/2-w/2)/k,b=(y+dy/2-h/2)/k;
      const at=crossing({x:p.x+a,y:p.y+b},key);
      if(at) {at.q.x-=a;at.q.y-=b;}
      c.save();c.resetTransform();c.beginPath();c.rect(x,y,dx,dy);c.clip();
      draw(c,p,key,px,dpr,at);
      c.restore();
    }
  }
  return {context,inspect,paint};
}
