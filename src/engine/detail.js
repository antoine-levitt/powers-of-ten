// A specimen can sit on either side of the world origin. Canvas repeats
// in both directions, so inspection must also return a positive tile offset.
function repeatOffset(x,size) {
  return x-size*Math.floor(x/size);
}

// Enumerate grid centres inside a local rectangle, in paint order.
// Expand rx and ry by the largest object radius and displacement.
// Stagger is the offset of odd rows in units of dx. Integer indices
// are stable across pans and allow each model to seed its own shapes.
function visitGrid({x,y,rx,ry,dx,dy,stagger=.5},visit) {
  for(let j=Math.ceil((y-ry)/dy);j<=(y+ry)/dy;j++) {
    const shift=(j&1)*stagger;
    for(let i=Math.ceil((x-rx)/dx-shift);i<=(x+rx)/dx-shift;i++)
      visit((i+shift)*dx,j*dy,i,j);
  }
}

// A refinement is specified in CSS pixels per physical unit. A phone
// and a laptop at the same field width see the same anatomy. Only the
// choice of raster samples below depends on the backing buffer.
function refinement(resolution,start,end) {
  if(resolution<=start) return 0;
  if(resolution>=end) return 1;
  const t=Math.log(resolution/start)/Math.log(end/start);
  return t*t*(3-2*t);
}

// Begin resolving a pattern just before its characteristic spacing
// reaches one CSS pixel. It replaces the coarser layer by two pixels.
// A low-resolution gesture preview should not change which objects exist.
function detailOpacity(spacing,pixel) {
  return refinement(spacing/pixel,.55,1.9);
}

// A scratch surface may be rotated when it is composited. Chemical
// symbols stay upright through both that rotation and local transforms.
const surfaceAngle=new WeakMap();
// A molecular pass can span several scratch canvases. Fade all its
// element names together as the shell diagrams replace the letters.
let symbolOpacity=1;
function withSymbolOpacity(opacity,draw) {
  const previous=symbolOpacity;
  symbolOpacity=opacity;
  try { draw(); } finally { symbolOpacity=previous; }
}
function elementText(c,text,x,y) {
  if(!symbolOpacity) return;
  const m=c.getTransform();
  const angle=(surfaceAngle.get(c)??0)+Math.atan2(m.b,m.a);
  if(!angle && symbolOpacity===1) return c.fillText(text,x,y);
  c.save();
  c.globalAlpha*=symbolOpacity;
  c.translate(x,y);
  c.rotate(-angle);
  c.fillText(text,0,0);
  c.restore();
}

// Build only the reductions we actually visit. Successive area averages
// keep subpixel detail in the mean colour as it falls below resolution.
// Always map the complete physical period, including for odd image sizes.
function filteredImage(image,minimum=4) {
  const levels=[image];
  return width=>{
    let level=0;
    // Never enlarge a reduced image when the next sharper level exists.
    while(Math.floor(levels[level].width/2)>=Math.max(width,minimum)) {
      if(!levels[level+1]) {
        const source=levels[level];
        const half=document.createElement('canvas');
        half.width=Math.floor(source.width/2);
        half.height=Math.max(1,Math.floor(source.height/2));
        half.getContext('2d').drawImage(source,0,0,half.width,half.height);
        levels.push(half);
      }
      level++;
    }
    return levels[level];
  };
}

// Render on first use at either overview or detail resolution, then
// filter down from there. Picking does not have to rasterise the model.
// The same width always selects the same drawing, even on a return visit.
function sampledDrawing(width,paint,overview=width/4,aspect=1) {
  const levels=[];
  return pixels=>{
    const level=pixels<=overview ? 0 : 1;
    if(!levels[level]) {
      const canvas=document.createElement('canvas');
      const n=canvas.width=level ? width : overview;
      canvas.height=Math.round(n*aspect);
      paint(canvas.getContext('2d'),n);
      levels[level]=filteredImage(canvas);
    }
    return levels[level](pixels);
  };
}

// A small, byte-limited LRU for immutable assets shared by scene visits.
// The limit covers retained pixels. A currently visible scene can also
// hold assets larger than this budget until the viewer switches away.
function pixelCache(limit) {
  const saved=new Map();
  let bytes=0;
  function get(key) {
    const item=saved.get(key);
    if(!item) return;
    saved.delete(key);
    saved.set(key,item);
    return item.image;
  }
  function put(key,image) {
    const size=4*(image.naturalWidth || image.width)*(image.naturalHeight || image.height);
    if(!size || size>limit) return;
    const previous=saved.get(key);
    if(previous) {
      bytes-=previous.size;
      saved.delete(key);
    }
    while(bytes+size>limit) {
      const first=saved.keys().next().value;
      bytes-=saved.get(first).size;
      saved.delete(first);
    }
    bytes+=size;
    saved.set(key,{image,size});
  }
  return {get,put,get bytes(){return bytes;}};
}

function samplePolygon(points) {
  const p=new Path2D();
  for(const [x,y] of points) p.lineTo(x,y);
  p.closePath();
  return p;
}
function sampleRandom(seed) {
  return ()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296;
}

// A periodic Voronoi tessellation with one jittered seed per grid box.
// Clip each grain by the perpendicular bisectors to nearby seeds.
function periodicCells(size,count,seed,fn,rows=count) {
  const rand=sampleRandom(seed);
  const seeds=Array.from({length:count*rows},()=>[rand()*.84+.08,rand()*.84+.08,rand()]);
  const at=(i,n)=>(i%n+n)%n;
  const site=(i,j)=>{
    const [x,y,t]=seeds[at(i,count)+at(j,rows)*count];
    return [(x+i)*size/count,(y+j)*size/count,t];
  };
  for(let i=-1;i<=count;i++) for(let j=-1;j<=rows;j++) {
    let [x,y,t]=site(i,j);
    const r=size/count*1.6;
    let pts=[[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r]];
    for(let u=i-2;u<=i+2;u++) for(let v=j-2;v<=j+2;v++) {
      if(i===u && j===v) continue;
      const [a,b]=site(u,v);
      const side=([p,q])=>(p-(x+a)/2)*(a-x)+(q-(y+b)/2)*(b-y);
      const next=[];
      for(let l=0;l<pts.length;l++) {
        const A=pts[l],B=pts[(l+1)%pts.length],m=side(A),n=side(B);
        if(m<=0) next.push(A);
        if((m>0)!==(n>0)) next.push(A.map((p,k)=>p+(B[k]-p)*m/(m-n)));
      }
      pts=next;
    }
    // Stretch the finished cells together so even elongated tissue
    // shares exact boundaries, including across the repeat.
    if(rows!==count) {
      y*=count/rows;
      for(const p of pts) p[1]*=count/rows;
    }
    fn({x,y,t,r,vertices:pts,path:f=>samplePolygon(pts.map(([p,q])=>[x+f*(p-x),y+f*(q-y)]))});
  }
}
