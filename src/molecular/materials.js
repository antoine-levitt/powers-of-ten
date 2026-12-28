// Representative atomic patches for objects whose full coordinates are
// unknown. Rendering and picking share the same periodic 2D projections.
const materials=(()=>{
  const atomOpacity=pixel=>refinement(1e-9/pixel,58,180);
  function patch(size,sites,heads=null) {
    let image;
    const wrap=x=>x-size*Math.round(x/size);
    function inspect(x,y,level,parent) {
      if(level<5) return parent;
      for(let i=sites.length-1;i>=0;i--) {
        const [el,u,v]=sites[i];
        if(wrap(x-u)**2+wrap(y-v)**2<=.069**2) return chemistry.identify(el,parent,atomOffset(wrap(u-x),wrap(v-y)));
      }
      return parent;
    }
    function bake() {
      const tile=document.createElement('canvas');
      const n=tile.width=tile.height=Math.ceil(size*256);
      const c=tile.getContext('2d');
      c.scale(n/size,n/size);
      for(const [el,x,y] of sites) {
        for(const u of [x-size,x,x+size]) for(const v of [y-size,y,y+size])
          if(u>=-.07 && v>=-.07 && u<=size+.07 && v<=size+.07) chemistry.atom(c,u,v,el,0);
      }
      return filteredImage(tile);
    }
    function paint(c,viewport,dpr,apply) {
      const res=1e-9/viewport.pixel,k=res*dpr;
      const alpha=atomOpacity(viewport.pixel);
      if(!alpha && (!heads || res<=1)) return;
      c.save();
      const matrix=c.getTransform().inverse()
        .translate(-(viewport.min.x*1e9%size)*k,-(viewport.min.y*1e9%size)*k);
      function layer(tile,opacity) {
        const pattern=c.createPattern(tile,'repeat');
        pattern.setTransform(matrix.scale(size*k/tile.width));
        c.globalAlpha=opacity;
        apply(pattern);
      }
      if(heads) layer(heads,refinement(res,1,7));
      if(alpha) layer((image??=bake())(size*k),alpha);
      c.restore();
    }
    return {paint,inspect};
  }
  // Membranes seen face on. A staggered array of polar head groups.
  function lipid() {
    const tile=document.createElement('canvas');
    tile.width=tile.height=256;
    const c=tile.getContext('2d'),sites=[];
    c.scale(80,80);
    for(let i=0;i<4;i++) for(let j=0;j<4;j++) {
      const x=.4+.8*i+.047*Math.sin(13*i+j),y=.4+.8*j+.046*Math.cos(i-5*j);
      chemistry.sphere(c,x,y,.39,'#6fb9a9','#113c50');
      for(let a=0;a<4;a++) {
        const t=a*Math.PI/2+3*i+j;
        sites.push(['O',x+.14*Math.cos(t),y+.14*Math.sin(t)]);
      }
      sites.push(['P',x,y]);
    }
    return patch(3.2,sites,tile);
  }
  const fields={};
  function field(key) {
    return fields[key]??=key==='lipid'?lipid():patch(2,atomicSites[key].map(([el,x,y])=>[el,x/1000,y/1000]));
  }
  function inspect(key,point,level,parent) {
    return level<5 ? parent : field(key).inspect(point.x*1e9,point.y*1e9,level,parent);
  }
  return {field,inspect,atomOpacity};
})();

// A pair of bilayers around a thylakoid lumen. Coordinates in nm, with
// the same 15.7 nm repeat as the stack. The chain shapes are schematic.
function thylakoidLipids(repeat,sac,membrane) {
  const size=repeat*1000,spacing=size/21,sites=[];
  for(const side of [-1,1]) for(const dir of [-1,1]) for(let i=0;i<21;i++) {
    const x=spacing*(i+.5+.09*Math.sin(i*7.7+side+dir));
    const y=side*(sac-membrane)*500+dir*(membrane*500-.39+.06*Math.cos(i*2.7+dir));
    for(const sign of [-1,1]) {
      const bend=.09*Math.cos(i*4.82+sign);
      for(let j=2;j<=12;j++) {
        const u=x+sign*.145+bend*Math.sin(j*.25)+.035*(j%2?1:-1);
        sites.push([j===2?'O':'C',u,y-dir*j*.122]);
      }
    }
    for(let j=0;j<6;j++) {
      const a=j*Math.PI/3;
      sites.push([j===0?'O':'C',x+.145*Math.cos(a),y+.145*Math.sin(a)]);
      if(j<3) sites.push(['O',x+.273*Math.cos(a),y+.273*Math.sin(a)]);
    }
  }
  let texture;
  function paint(c,stack,res,dpr,lipid) {
    const opacity=refinement(res,58000,180000);
    if(!opacity) return;
    if(!texture) {
      const tile=document.createElement('canvas');
      tile.width=tile.height=1536;
      const g=tile.getContext('2d');
      g.translate(0,tile.height/2);g.scale(tile.width/size,tile.height/size);
      for(const [el,x,y] of sites) chemistry.atom(g,x,y,el,0);
      texture=filteredImage(tile);
    }
    const tile=texture(res*dpr*repeat);
    const pat=c.createPattern(tile,'repeat');
    pat.setTransform(new DOMMatrix().translate(stack.x,stack.y-stack.n*repeat/2).scale(repeat/tile.width));
    c.save();c.globalAlpha=opacity;c.fillStyle=pat;c.fill(lipid);c.restore();
  }
  function inspect(stack,u,v,level,host) {
    if(level<5) return host;
    const x=((u-stack.x)*1000%size+size)%size;
    const d=(v-stack.y)*1000+(stack.n-1)*size/2,y=d-size*Math.round(d/size);
    for(let i=sites.length-1;i>=0;i--) {
      const [el,a,b]=sites[i];
      if((x-a)**2+(y-b)**2<=.069**2) return chemistry.identify(el,host,atomOffset(a-x,b-y));
    }
    return host;
  }
  return {paint,inspect};
}
