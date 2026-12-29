// A projected patch of air sacs, in µm. Each shared edge has one
// capillary. The same outlines clip the blood and identify the air.
function lungSample(blood) {
  const size=1200;
  const gas=makeAir(true),drawGas=airRenderer(gas);
  const oxygen=gas.molecules.find(m=>m.gas.symbol==='O').atoms[0];
  const sac=terrain.scene('alveolus','Alveolus','Lung');
  const vessel=terrain.scene('capillary','Capillary','Lung','Alveolus');
  const lumen=new Path2D();
  const lobes=[],rows=[];
  // Place the red cells along each edge once, in single file. Keep
  // the central cell fixed when varying the spacing elsewhere.
  function row(a,b) {
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    const n=Math.max(1,Math.round(len/10.2) | 1);
    const angle=Math.atan2(dy,dx);
    for(let i=0;i<n;i++) {
      const shift=i===(n-1)/2 ? 0 : .075*Math.sin(5.1*i+angle);
      const t=(i+.5+shift)/n;
      rows.push({x:a.x+t*dx,y:a.y+t*dy,a:angle,r:3.88,b:3.1+.51*Math.sin(13*i+angle)});
    }
  }
  function nearby(q,r,visit) {
    const u=repeatOffset(q.x,size),v=repeatOffset(q.y,size);
    for(const d of rows) if(Math.abs(d.x-u)<r+4 && Math.abs(d.y-v)<r+4)
      visit({...d,x:d.x+(q.x-u),y:d.y+(q.y-v)});
  }
  // The origin lies halfway along a shared wall, with the bookmarked
  // air space 100 µm to its right. Choose a long edge facing that way.
  const cells=[];
  periodicCells(size,6,632,({x,y,vertices,t})=>{
    if(x>=0 && x<size && y>=0 && y<size) cells.push({x,y,vertices,t});
  });
  let ox,oy,best=Infinity;
  for(const {x,y,vertices} of cells) {
    vertices.forEach(([a,b],i)=>{
      const [u,v]=vertices[(i+1)%vertices.length];
      if(b-v<100) return;
      const score=Math.hypot((a+u)/2+100-x,(b+v)/2-y,a-u);
      if(score<best) {best=score;ox=(a+u)/2;oy=(b+v)/2;}
    });
  }
  for(const cell of cells) {
    const cx=repeatOffset(cell.x-ox,size),cy=repeatOffset(cell.y-oy,size);
    // Duplicate neighbours across the seam for the close-up blood clip.
    for(const x of [cx-size,cx,cx+size]) for(const y of [cy-size,cy,cy+size]) {
      if(x< -570 || y< -570 || x>size+570 || y>size+570) continue;
      const pts=cell.vertices.map(([u,v])=>({x:x+(u-cell.x),y:y+(v-cell.y)}));
      const n=pts.length;
      for(let i=0;i<n;i++) {
        const a=pts[i],b=pts[(i+1)%n];
        if(a.y>b.y && Math.hypot(a.x-b.x,a.y-b.y)>8) row(a,b);
      }
      function outline(scale) {
        const path=new Path2D();
        const points=pts.map(p=>({x:x+(p.x-x)*scale,y:y+(p.y-y)*scale}));
        const last=points.at(-1),first=points[0];
        path.moveTo((last.x+first.x)/2,(last.y+first.y)/2);
        for(let j=0;j<n;j++) {
          const a=points[(j+n-1)%n],b=points[j],d=points[(j+1)%n];
          path.lineTo(.76*b.x+.24*a.x,.76*b.y+.24*a.y);
          path.quadraticCurveTo(b.x,b.y,.76*b.x+.24*d.x,.76*b.y+.24*d.y);
        }
        path.closePath();return path;
      }
      const edge=outline(1);
      lumen.addPath(outline(.95));
      lobes.push({edge,x,y,t:cell.t});
    }
  }
  // Even-odd fill leaves a vascular mesh around the air spaces.
  lumen.rect(-250,-250,size+500,size+500);
  const probe=sectionProbe();
  const mesh=(q,r=0)=>probe(lumen,q.x,q.y,r,0,'evenodd');
  const um=p=>({x:repeatOffset(p.x*1e6,size),y:repeatOffset(p.y*1e6,size)});
  const sample=sampledDrawing(1200,(g,n)=>{
    g.scale(n/size,n/size);
    for(const {edge,x,y,t} of lobes) {
      const shade=g.createRadialGradient(x+24*t,y-9,8,x,y,116+36*t);
      shade.addColorStop(0,'#2b3345');shade.addColorStop(.63,'#563743');
      shade.addColorStop(.84,'#af5a59');shade.addColorStop(1,'#e69b88');
      g.fillStyle=shade;g.fill(edge);
      g.strokeStyle='#ecb59c';g.lineWidth=17;g.lineJoin='round';g.stroke(edge);
    }
    g.fillStyle='#aa3543';g.fill(lumen,'evenodd');
  });
  const airPoint=p=>({x:p.x-.0001+oxygen.x*1e-9,y:p.y+oxygen.y*1e-9});
  function inspect(p,px) {
    if(mesh(um(p))>0) return blood.inspect(p,px,vessel,nearby);
    return px<gas.pickPixel?gas.inspect(airPoint(p),4,sac.title,sac.topic):sac;
  }
  function context(p,span) {
    if(mesh(um(p))>0) return blood.context(p,span,vessel,nearby);
    return span<4e-6 ? {...sac,note:'Air space'} : sac;
  }
  // A low-contrast wash breaks up regularity at the scale of several
  // air sacs. It has no separate anatomy or hit target.
  const wash=sampledDrawing(384,(g,n)=>{
    const rand=sampleRandom(632);
    for(let i=0;i<480;i++) {
      const x=rand()*n,y=rand()*n,r=n*(.013+.09*rand());
      for(const u of [x,x<n/2?x+n:x-n]) for(const v of [y,y<n/2?y+n:y-n]) {
        if(u< -r || u>n+r || v< -r || v>n+r) continue;
        const tint=g.createRadialGradient(u,v,0,u,v,r);
        tint.addColorStop(0,i%3?'#7c293e47':'#ffce9699');tint.addColorStop(1,'#963e4600');
        g.fillStyle=tint;g.fillRect(u-r,v-r,2*r,2*r);
      }
    }
  });
  function paint(c,p,px,dpr) {
    c.save();c.resetTransform();
    const k=1e-6*dpr/px,q=um(p),{width:w,height:h}=c.canvas;
    const r=Math.hypot(w,h)/(2*k);
    // At full opacity the same mesh can rule out a whole layer. Mixed
    // views retain the clip, including across the periodic seam.
    const hit=r<75 && px<.5e-6 ? mesh(q,r) : 0;
    if(hit>0) {
      blood.paint(c,p,px,dpr,nearby);
      c.restore();return;
    }
    if(px>1.2e-6) {
      c.globalAlpha=refinement(1e-6/px,.02,.07)*(1-refinement(1e-6/px,.23,.8));
      tissuePattern(c,wash,6600,k,{x:p.x*1e6,y:p.y*1e6});
    }
    c.globalAlpha=refinement(1e-6/px,.029,.4);
    tissuePattern(c,sample,size,k,q);
    if(px<4e-6) {
      if(px<.5e-6) {
        const a=airPoint(p);
        drawGas(c,{min:{x:a.x-w*.5*px/dpr,y:a.y-h*.5*px/dpr},pixel:px},dpr);
      }
      // The visible portion of a microscopic view fits inside the
      // margin around the repeat. Farther out use the full texture.
      if(hit===0 && r<235) {
        c.globalAlpha=1-refinement(r,75,235);
        c.setTransform(k,0,0,k,w/2-q.x*k,h/2-q.y*k);
        c.clip(lumen,'evenodd');
        blood.paint(c,p,px,dpr,nearby);
      }
    }
    c.restore();
  }
  return {inspect,context,paint};
}
