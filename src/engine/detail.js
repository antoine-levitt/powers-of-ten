// A refinement is specified in CSS pixels per physical unit. A phone
// and a laptop at the same field width see the same anatomy. Only the
// choice of raster samples below depends on the backing buffer.
function refinement(resolution,start,end) {
  if(resolution<=start) return 0;
  if(resolution>=end) return 1;
  const t=Math.log(resolution/start)/Math.log(end/start);
  return t*t*(3-2*t);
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
    while(levels[level].width>width*1.5 && levels[level].width>=2*minimum) {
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
