// The same blood sample fills a coronary vessel and the small vessels
// alongside an air sac. Local coordinates are relative to a red cell.
function bloodSample() {
  const tau=Math.PI*2;
  const cell=terrain.scene('redCell','Red blood cell','Blood');
  const hb=terrain.scene('haemoglobin','Haemoglobin','Blood','Red blood cell');
  const haem=terrain.scene('haem','Haem','Red blood cell','Haemoglobin');
  const plasma=terrain.scene('plasma','Blood plasma','Blood');
  // The plasma bookmark is 4 µm below and to the left of the first
  // red cell. Put a water oxygen there and keep the field fixed on pan.
  const liquid=terrain.scene('water','Water · H₂O','Blood','Blood plasma');
  const solvent=p=>({x:p.x+4e-6+water.molecules[0].x*1e-9,y:p.y-4e-6+water.molecules[0].y*1e-9});
  // Keep the search point fixed. Pack neighbours across the seam
  // so a pan into the next repeat never cuts a cell or a protein.
  function packing(size,gap,count,seed,origin) {
    const rand=sampleRandom(seed),list=[{...origin,a:0,r:3.85,b:3.7}];
    const wrap=x=>x-size*Math.round(x/size);
    for(let i=0;i<2400 && list.length<count;i++) {
      const x=rand()*size,y=rand()*size;
      if(list.some(d=>wrap(d.x-x)**2+wrap(d.y-y)**2<gap**2)) continue;
      list.push({x,y,a:tau*rand(),r:3.58+rand()*.4,b:2.52+rand()*1.14});
    }
    return (q,r,visit)=>{
      const reach=r+4;
      for(const d of list) {
        const x=q.x+wrap(d.x-q.x),y=q.y+wrap(d.y-q.y);
        if(reach<size/2) {
          if(Math.abs(x-q.x)<=reach && Math.abs(y-q.y)<=reach) visit({...d,x,y});
          continue;
        }
        // Overview tiles and wide screens can contain several periods.
        for(let i=Math.ceil((q.x-x-reach)/size);i<=(q.x-x+reach)/size;i++)
          for(let j=Math.ceil((q.y-y-reach)/size);j<=(q.y-y+reach)/size;j++)
            visit({...d,x:x+i*size,y:y+j*size});
      }
    };
  }
  const nearby=packing(80,8,66,21,{x:0,y:0});
  function inside(q,visit=nearby) {
    let found=false;
    visit(q,0,d=>{
      const x=q.x-d.x,y=q.y-d.y,c=Math.cos(d.a),s=Math.sin(d.a);
      if(((x*c+y*s)/d.r)**2+((y*c-x*s)/d.b)**2<=1) found=true;
    });
    return found;
  }
  function paintDisc(c,d) {
    c.save();c.translate(d.x,d.y);c.rotate(d.a);c.scale(d.r,d.b);c.lineCap='round';
    const g=c.createRadialGradient(-.06,-.07,0,0,0,1);
    for(const [t,col] of [[0,'#ffb188'],[.32,'#ef8966'],[.58,'#b32833'],[.8,'#de4240'],[.94,'#ce2928'],[1,'#771e32']])
      g.addColorStop(t,col);
    c.beginPath();c.arc(0,0,1,0,tau);c.fillStyle=g;c.fill();
    c.beginPath();c.arc(0,0,.83,3.54,4.87);c.strokeStyle='#ffcf9985';c.lineWidth=.09;c.stroke();
    c.restore();
  }
  // Capillary cells have individual positions, but the same profile.
  // Paint it once while the whole disc is only a few pixels across.
  const disc=sampledDrawing(1024,(c,n)=>paintDisc(c,{x:n/2,y:n/2,a:0,r:n/2,b:n/2}),96);
  const cells=sampledDrawing(768,(c,n)=>{
    c.scale(n/80,n/80);nearby({x:40,y:40},40,d=>paintDisc(c,d));
  });

  // One measured projection per molecule. Vary the orientation
  // around its centre, keeping the iron search point at the origin.
  let atoms,protein,atomicImage;
  const centre={x:-1.3,y:-.2},period=7.6;
  function prepare() {
    if(atoms) return;
    atoms=[];
    const bytes=Uint8Array.from(atob(haemoglobinData),ch=>ch.charCodeAt(0));
    const data=new DataView(bytes.buffer);
    for(let i=0;i<bytes.length;i+=5) {
      const code=bytes[i+4],el=['C','N','O','S','Fe'][code&7];
      atoms.push({x:data.getInt16(i,true)*.001,y:data.getInt16(i+2,true)*.001,el,group:code>>3});
    }
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
    canvas.width=canvas.height=512;
    g.scale(512/period,512/period);
    g.translate(period/2-centre.x,period/2-centre.y);
    const colours=['#ffad78','#e86550','#cb4044','#943352','#fff49d','#60d5ed'];
    for(const {x,y,group} of atoms)
      chemistry.sphere(g,x,y,group>=4?.104:.142,colours[group],group>=4?'#a27330':'#642335');
    protein=filteredImage(canvas);
  }
  // The projection, including the depth order of overlapping atoms,
  // is the same in every copy. Rasterise it once before applying the
  // molecule's angle and blend the complete images as units.
  function elementImage() {
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
    canvas.width=canvas.height=1536;
    g.scale(canvas.width/period,canvas.height/period);
    g.translate(period/2-centre.x,period/2-centre.y);
    for(const a of atoms) chemistry.atom(g,a.x,a.y,a.el,0);
    return filteredImage(canvas);
  }
  // Reserve space around each projected protein atom for the oxygen
  // and both hydrogens. Index the one source projection in 0.1 nm bins.
  const occupied=new Set();
  function solventMask(p,r) {
    if(!occupied.size) for(const {x,y} of atoms)
      for(let i=Math.round(10*x)-3;i<=Math.round(10*x)+3;i++)
        for(let j=Math.round(10*y)-3;j<=Math.round(10*y)+3;j++)
          if((i-10*x)**2+(j-10*y)**2<9) occupied.add(i*256+j);
    const around=[];
    proteins(p,r+.2,d=>around.push({...d,cs:Math.cos(d.a),sn:Math.sin(d.a)}));
    return (x,y)=>!around.some(d=>{
      const u=x*1e9-d.x,v=y*1e9-d.y;
      if(Math.abs(u)>4 || Math.abs(v)>4) return false;
      const i=Math.round(10*(u*d.cs+v*d.sn+centre.x)),j=Math.round(10*(v*d.cs-u*d.sn+centre.y));
      return occupied.has(i*256+j);
    });
  }
  const cellWater=terrain.scene('water','Water inside a red cell','Red blood cell','Haemoglobin');
  const field=8*period,proteins=packing(field,6.35,57,38,centre);
  const tile=sampledDrawing(768,(c,n)=>{
    const size=field;
    c.scale(n/size,n/size);
    proteins({x:size/2,y:size/2},size/2,d=>{
      c.save();c.translate(d.x,d.y);c.rotate(d.a);
      c.drawImage(protein(n/8),-period/2,-period/2,period,period);c.restore();
    });
  });
  const point=(p,scale)=>({x:p.x*scale,y:p.y*scale});
  function inspect(p,px,host,visit) {
    if(px>1.8e-6 || (visit && px>.68e-6)) return host;
    if(!inside(point(p,1e6),visit))
      return px<1e-9 ? water.inspect(solvent(p),px<water.pickPixel?5:4,liquid) : plasma;
    if(px>3e-9) return cell;
    if(px>48e-12) return hb;
    prepare();
    const q=point(p,1e9);
    let hit=hb;
    proteins(q,0,d=>{
      const cs=Math.cos(d.a),sn=Math.sin(d.a);
      const x=(q.x-d.x)*cs+(q.y-d.y)*sn+centre.x,y=(q.y-d.y)*cs-(q.x-d.x)*sn+centre.y;
      for(let i=atoms.length-1;i>=0;i--) {
        const a=atoms[i],dx=a.x-x,dy=a.y-y;
        if(dx*dx+dy*dy>.069**2) continue;
        const parent=a.group>=4?haem:hb;
        hit=px>3.5e-12 ? parent :
          chemistry.identify(a.el,parent,atomOffset(dx*cs-dy*sn,dx*sn+dy*cs));
        break;
      }
    });
    if(hit===hb && px<water.pickPixel) {
      const wet=water.inspect(p,5,cellWater,solventMask(q,0));
      if(wet.offsetAtom) return wet;
    }
    return hit;
  }
  function context(p,span,host,visit) {
    if(span>.000065) return host;
    if(!inside(point(p,1e6),visit)) return span<.3e-6 ? liquid : plasma;
    if(span>5.5e-7) return {...cell,trail:[host.title,'Blood']};
    if(span<3.6e-9 && inspect(p,6e-12,host,visit)===haem) return haem;
    return hb;
  }
  function paint(c,p,px,dpr,visit=nearby) {
    const {width:w,height:h}=c.canvas;
    const k=1e-6*dpr/px,q=point(p,1e6),radius=Math.hypot(w,h)/(2*k);
    c.save();c.resetTransform();
    const opacity=c.globalAlpha;
    c.globalAlpha*=refinement(1e-6/px,.032,.27);
    c.fillStyle='#edb27b';c.fillRect(0,0,w,h);
    if(k<8 && visit===nearby) {
      tissuePattern(c,cells,80,k,q);c.restore();return;
    }
    c.globalAlpha=opacity;
    if(px<1e-9) {
      const a=solvent(p);
      drawWater(c,{pixel:px,min:{x:a.x-w*px/(2*dpr),y:a.y-h*px/(2*dpr)}},dpr);
    }
    c.setTransform(k,0,0,k,w/2-q.x*k,h/2-q.y*k);
    const rx=w/(2*k),ry=h/(2*k);
    const sprite=k<200 && disc(k*8);
    visit(q,radius,d=>{
      if(Math.abs(q.x-d.x)>rx+d.r || Math.abs(q.y-d.y)>ry+d.r) return;
      if(sprite && !d.a) c.drawImage(sprite,d.x-d.r,d.y-d.b,2*d.r,2*d.b);
      else paintDisc(c,d);
    });
    if(px<1e-9/.085) {
      const path=new Path2D();
      visit(q,radius,d=>{
        const ring=new Path2D();ring.ellipse(d.x,d.y,d.r,d.b,d.a,0,tau);
        path.addPath(ring);
      });
      c.clip(path);c.resetTransform();
      prepare();
      const a=point(p,1e9),s=k*.001,t=refinement(1e-9/px,.085,.86);
      c.globalAlpha=t;c.fillStyle='#35172a';c.fillRect(0,0,w,h);
      if(s<22) tissuePattern(c,tile,field,s,a);
      else {
        const r=Math.hypot(w,h)/(2*s)+.07,alpha=refinement(1e-9/px,32,140);
        if(px<12e-12)
          drawWater(c,{pixel:px,min:{x:p.x-w*px/(2*dpr),y:p.y-h*px/(2*dpr)},acceptWater:solventMask(a,r)},dpr);
        proteins(a,r,d=>{
          c.save();c.translate(w/2+(d.x-a.x)*s,h/2+(d.y-a.y)*s);
          c.scale(s,s);c.rotate(d.a);
          if(alpha<1) {
            c.globalAlpha=1-alpha;c.drawImage(protein(period*s),-period/2,-period/2,period,period);
          }
          if(alpha) {
            c.globalAlpha=alpha;
            if(s*.069<=13) {
              atomicImage??=elementImage();
              c.drawImage(atomicImage(period*s),-period/2,-period/2,period,period);
            } else {
              // At symbol scale preserve upright letters and exact atom
              // outlines. Cull in screen axes, including rotated copies.
              c.translate(-centre.x,-centre.y);
              const cs=Math.cos(d.a),sn=Math.sin(d.a);
              const x=a.x-d.x,y=a.y-d.y,rx=w/(2*s)+.07,ry=h/(2*s)+.07;
              for(const atom of atoms) {
                const dx=atom.x-centre.x,dy=atom.y-centre.y;
                if(Math.abs(cs*dx-sn*dy-x)<=rx && Math.abs(sn*dx+cs*dy-y)<=ry)
                  chemistry.atom(c,atom.x,atom.y,atom.el,s);
              }
            }
          }
          c.restore();
        });
      }
    }
    c.restore();
  }
  return {inspect,context,paint,inside:(p,visit)=>inside(point(p,1e6),visit)};
}

function tissuePattern(c,image,size,k,q) {
  const tile=image(size*k),pat=c.createPattern(tile,'repeat');
  const scale=size*k/tile.width;
  pat.setTransform(new DOMMatrix([scale,0,0,scale,c.canvas.width/2-q.x%size*k,c.canvas.height/2-q.y%size*k]));
  c.fillStyle=pat;c.fillRect(0,0,c.canvas.width,c.canvas.height);
}
