// Skin, the nail plate and the hair cortex meet at a common example
// of keratin. Coordinates below are nm in the plane of the specimen.
function keratinSample() {
  const pitch=10,length=16;
  let atoms,protein,elements;
  const points=[];
  // Stagger four copies of the measured pair along a filament. Both
  // the two-colour drawing and the element view use these same sites.
  function prepare() {
    if(atoms) return;
    const bytes=Uint8Array.from(atob(keratinData),c=>c.charCodeAt(0));
    const data=new DataView(bytes.buffer);
    const sites=[];
    for(let i=0;i<bytes.length;i+=5) {
      const code=String.fromCharCode(bytes[i+4]),el=code.toUpperCase();
      sites.push({el,light:code===el,x:data.getInt16(i,true)/1000,y:data.getInt16(i+2,true)/1000});
    }
    const centre=sites.findLast(a=>a.el==='C' && Math.hypot(a.x,a.y)<.28);
    // Small spatial bins keep atomic inspection local, including when
    // the shell view probes hundreds of points close to a nucleus.
    atoms=Array.from({length:pitch*length},()=>[]);
    for(const a of sites) for(let j=0;j<4;j++) {
      const x=repeatOffset(a.x-centre.x+j*2.5,pitch);
      const y=repeatOffset(a.y-centre.y+[0,5.7,11,3.8][j],length);
      points.push({...a,x,y});
      for(let u=Math.floor(x-.07);u<=x+.07;u++) for(let v=Math.floor(y-.07);v<=y+.07;v++)
        atoms[repeatOffset(u,pitch)+pitch*repeatOffset(v,length)].push({x:x-u,y:y-v,el:a.el});
    }
    protein=tileFor(48,.17,(g,x,y,a)=>
      chemistry.sphere(g,x,y,.17,a.light?'#f0aa61':'#76bebe',a.light?'#753927':'#243555'),'#252133');
  }
  function tileFor(k,r,draw,background) {
    const tile=document.createElement('canvas'),g=tile.getContext('2d');
    tile.width=pitch*k;tile.height=length*k;
    if(background) {g.fillStyle=background;g.fillRect(0,0,tile.width,tile.height);}
    g.scale(k,k);
    for(const a of points) {
      const {x,y}=a;
      for(const u of [x-pitch,x,x+pitch]) for(const v of [y-length,y,y+length]) {
        if(u< -r || v< -r || u>pitch+r || v>length+r) continue;
        draw(g,u,v,a);
      }
    }
    return filteredImage(tile);
  }
  function inspect(p,px,host) {
    if(px>6e-12) return host;
    prepare();
    const x=repeatOffset(p.x*1e9,pitch),y=repeatOffset(p.y*1e9,length);
    const i=Math.floor(x),j=Math.floor(y);
    const a=atoms[i+pitch*j].findLast(a=>(x-i-a.x)**2+(y-j-a.y)**2<=.069**2);
    return a ? chemistry.identify(a.el,host,atomOffset(a.x+i-x,a.y+j-y)) : host;
  }
  // The same wavy bundle drawing works at two scales. Its ends and
  // slopes match across the repeat. The large bands contain fine ones.
  function fibres(count,bend,seed) {
    return sampledDrawing(768,(g,n)=>{
      const step=n/count;
      g.fillStyle='#543732';g.fillRect(0,0,n,n);
      const waves=sampleRandom(seed);
      for(let i=0;i<count;i++) {
        // Neighbours share the large bends, with a slower drift in
        // direction across each bundle and small individual variations.
        const phase=waves()*6,shade=waves(),across=i*Math.PI*2/count;
        const path=new Path2D();
        for(let j=-4;j<=100;j++) {
          const t=j/96*Math.PI*2;
          const x=i+.5+.57*Math.sin(3*across+.36*Math.sin(t))+.21*Math.cos(2*across)+bend*(.68*Math.sin(t)+.24*Math.sin(2*t+.45))+
            .39*Math.sin(t+across)+.16*Math.sin(3*t+phase)+.13*Math.cos(2*t-across*2);
          path.lineTo(x*step,j/96*n);
        }
        for(const offset of [-n,0,n]) {
          g.save();g.translate(offset,0);
          for(const [width,color] of [[.99,'#764c42'],[.78,shade>.55?'#be805f':'#a86a54'],
              [.48,shade>.35?'#daa071':'#cc885d'],[.22,'#fde1a693']]) {
            g.lineWidth=step*width;g.strokeStyle=color;g.stroke(path);
          }
          g.restore();
        }
      }
    });
  }
  const bundles=fibres(24,2.1,14),filaments=fibres(16,.73,82);
  function paint(c,v,dpr) {
    const k=1e-9*dpr/v.pixel,res=1e-9/v.pixel;
    const {width:w,height:h}=c.canvas;
    const x=v.min.x*1e9,y=v.min.y*1e9;
    c.save();c.resetTransform();
    function layer(sample,size,alpha,period=size) {
      if(!alpha) return;
      const tile=sample(size*k),pat=c.createPattern(tile,'repeat');
      pat.setTransform(new DOMMatrix([size*k/tile.width,0,0,period*k/tile.height,
        -repeatOffset(x,size)*k,-repeatOffset(y,period)*k]));
      c.globalAlpha=alpha;c.fillStyle=pat;c.fillRect(0,0,w,h);
    }
    // Resolve the 10 nm filaments when their spacing reaches a pixel.
    // Leave the larger bundles visible under them during the handoff.
    const fine=refinement(res,.13,.8),pair=refinement(res,2.4,8);
    if(fine<1) {
      // Keep subpixel highlights near the mean fibre colour until the
      // highlights and gaps can both occupy a full pixel.
      const amount=refinement(res,.004,.024),contrast=refinement(res,.011,.036);
      if(contrast<1) {
        c.globalAlpha=amount*(1-contrast);c.fillStyle='#b57955';c.fillRect(0,0,w,h);
      }
      layer(bundles,6000,amount*(.34+.66*contrast));
    }
    if(pair<1) layer(filaments,160,fine);
    if(!atoms && !pair && res>.85) v.ahead?.(prepare);
    if(pair) {
      prepare();
      layer(protein,pitch,pair,length);
    }
    const alpha=refinement(res,25,94);
    if(alpha) {
      c.globalAlpha=.72*alpha;c.fillStyle='#161927';c.fillRect(0,0,w,h);
      // All repeats share the same atom coordinates. Reuse the projected
      // elements until the individual outlines or symbols need more pixels.
      if(k<=112) {
        elements??=tileFor(112,.069,(g,u,t,a)=>chemistry.atom(g,u,t,a.el,1));
        layer(elements,pitch,alpha,length);
        c.restore();
        return;
      }
      c.globalAlpha=alpha;
      const left=repeatOffset(x-.07,pitch)+.07,top=repeatOffset(y-.07,length)+.07;
      for(const a of points) {
        for(let u=a.x-left;u<=w/k+.07;u+=pitch) {
          if(u<-.07) continue;
          for(let t=a.y-top;t<=h/k+.07;t+=length)
            if(t>=-.07) chemistry.atom(c,u*k,t*k,a.el,1,.069*k);
        }
      }
    }
    c.restore();
  }
  return {inspect,paint};
}
