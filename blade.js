// The photograph-like surface supplies the outline, lighting and visible
// traces of veins. It is not a measurement of the cells underneath.
function bladeModel(source) {
  const w=source.naturalWidth || source.width,h=source.naturalHeight || source.height;
  const buffer=document.createElement('canvas');
  buffer.width=w; buffer.height=h;
  const g=buffer.getContext('2d',{willReadFrequently:true});
  g.drawImage(source,0,0);
  const rgba=g.getImageData(0,0,w,h).data;
  const width=.04096,height=.06144, unit=width/w;
  // Trace both sides of this single, unlobed blade. Use the same polygon
  // to clip the cutaway and to distinguish between the leaf and open air.
  const west=[],east=[];
  for(let y=0;y<h;y++) {
    let a=0,b=w-1;
    while(a<w && rgba[(y*w+a)*4+3]<160) a++;
    while(b>=a && rgba[(y*w+b)*4+3]<160) b--;
    if(a<=b) { west.push([a,y+.5]); east.push([b+1,y+.5]); }
  }
  // The only remaining image query is a binary contrast test.
  const veins=new Uint8Array(w*h);
  for(let i=0;i<veins.length;i++) {
    veins[i]=rgba[4*i+2]>62 && rgba[4*i]>174 && rgba[4*i+1]>189;
  }
  buffer.width=buffer.height=1;
  function relation(min,spanX,spanY) {
    const x=min.x/unit, end=x+spanX/unit, y=min.y/unit, bottom=y+spanY/unit;
    let inside=y>=west[0][1] && bottom<=west.at(-1)[1],outside=true;
    const start=Math.max(0,Math.floor(y-west[0][1]));
    const stop=Math.min(west.length-1,Math.ceil(bottom-west[0][1]));
    for(let i=start;i<=stop;i++) {
      if(x<west[i][0] || end>east[i][0]) inside=false;
      if(x<=east[i][0] && end>=west[i][0]) outside=false;
    }
    return outside ? -1 : inside ? 1 : 0;
  }
  const boundary=new Path2D();
  for(const [x,y] of west.concat(east.slice().reverse())) boundary.lineTo(x,y);
  boundary.closePath();
  // The scanline bounds usually settle a point query. Reserve the full
  // silhouette test for the sliver between two consecutive rows.
  function contains(point) {
    const where=relation(point,0,0);
    return where===1 || (where===0 && g.isPointInPath(boundary,point.x/unit,point.y/unit));
  }
  // A hand trace in image pixels. Pick fine veins by local contrast.
  const rib=new Path2D('M398 1526 C382 1360 321 1110 360 807 S525 127 494 9');
  function feature(p) {
    const x=p.x/unit,y=p.y/unit;
    if(y>1454) return 'Petiole';
    g.lineWidth=4+18*(y/h)**1.5;
    if(g.isPointInStroke(rib,x,y)) return 'Midrib';
    if(veins[Math.floor(x)+w*Math.floor(y)]) return 'Vein';
    return 'Leaf blade';
  }
  return {source,unit,width,height,relation,boundary,contains,feature};
}

// A low relief map of the uncut epidermis. The exact same cell edges,
// stomatal angles and pore contours are used again in the cutaway.
function surfaceRelief(scene) {
  const {pavement,pore,guard}=scene;
  const {width:w,height:h}=pavement,k=3;
  const {cells,walls,stomata}=pavement.patch(-12,-12,w+24,h+24,true);
  const map=document.createElement('canvas');
  map.width=w*k; map.height=h*k;
  const c=map.getContext('2d');
  c.scale(k,k);
  c.fillStyle='#769e59';c.fillRect(0,0,w,h);
  for(const {x,y,seed} of cells) {
    const wash=c.createRadialGradient(x-2,y-2,0,x,y,15);
    wash.addColorStop(0,seed(22)<.48?'#a2c664':'#80bb6e');
    wash.addColorStop(.68,'#86b44040');wash.addColorStop(1,'#51964600');
    c.fillStyle=wash;c.fillRect(x-16,y-16,32,32);
  }
  c.lineJoin=c.lineCap='round';
  for(const [d,tint] of [[3,'#183c2b40'],[1.6,'#233e3290'],[.82,'#a8cd65'],[.34,'#ebef98']]) {
    c.strokeStyle=tint;c.lineWidth=d;c.stroke(walls);
  }
  for(const frame of stomata) {
    c.save();frame.apply(c);
    for(const s of [-1,1]) {
      c.save();c.scale(s,1);
      const wash=c.createLinearGradient(2,-4,9,2);
      for(const [t,col] of [[0,'#366631'],[.3,'#c7e274'],[.68,'#7eb43c'],[1,'#457731']]) wash.addColorStop(t,col);
      c.lineWidth=2;c.strokeStyle='#183d2d88';c.stroke(guard);
      c.fillStyle=wash;c.fill(guard);
      c.lineWidth=.5;c.strokeStyle='#d2e879';c.stroke(guard);
      c.restore();
    }
    c.fillStyle='#0c3327';c.fill(pore);
    c.strokeStyle='#cae664';c.lineWidth=.54;c.stroke(pore);
    c.restore();
  }
  let seed=3187;
  const rand=()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
  for(let i=0;i<130000;i++) {
    c.fillStyle=i%2?'#fbffd633':'#142d1738';
    c.fillRect(rand()*w,rand()*h,.25+rand()*.45,.45);
  }
  return map;
}
