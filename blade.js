// The same curves define the drawing, inspection and microscopic masks.
// One drawing unit is 40 µm, independent of screen resolution.
function bladeModel() {
  const w=1024,h=1536,unit=40e-6,width=.04096,height=.06144;
  const source=document.createElement('canvas');
  source.width=w;source.height=h;
  const g=source.getContext('2d');
  // Sample the central vein by height. The stalk ends at the attachment
  // point shared by the tree and crop drawings.
  const axis=new Float64Array(h);
  for(const [a,b,c,d] of [[[494,9],[525,127],[399,504],[360,807]],
      [[360,807],[321,1110],[382,1360],[398,1526]]]) {
    for(let i=0;i<=2048;i++) {
      const t=i/2048,u=1-t;
      const [x,y]=a.map((v,k)=>u**3*v+3*u*u*t*b[k]+3*u*t*t*c[k]+t**3*d[k]);
      axis[Math.round(y)]=x;
    }
  }
  const west=[],east=[],left=[],right=[];
  const rib=y=>axis[Math.max(9,Math.min(1526,Math.round(y)))];
  function edge(y,side) {
    if(y>=1454) return rib(y)+side*(13+.07*(y-1454));
    const t=(y-9)/1445;
    const spread=Math.sin(Math.PI*t)**.77*(.67+.64*t);
    const tooth=1-.011*Math.abs(Math.sin(.096*y+.8*side+2*Math.sin(.014*y)));
    const half=side<0 ? 324+34*Math.cos(8*t) : 525-69*Math.cos(6*t);
    return rib(y)+side*(2+.000006*y*y+half*spread*tooth);
  }
  for(let y=9;y<=1526;y++) {
    west.push([edge(y,-1),y]);east.push([edge(y,1),y]);
    const r=2+9*(y/h)**1.5+12*refinement(y,1435,1454);
    left.push([rib(y)-r,y]);right.push([rib(y)+r,y]);
  }
  function polygon(a,b) {
    const path=new Path2D();
    for(const [x,y] of a.concat(b.slice().reverse())) path.lineTo(x,y);
    path.closePath();
    return path;
  }
  const boundary=polygon(west,east),ridge=polygon(left,right);
  const veins=new Path2D(),network=new Path2D(),anchors=[];
  // Secondary veins approach the edge obliquely. Smaller cross veins
  // join neighbouring branches to form closed loops.
  for(const side of [-1,1]) {
    let previous;
    for(let j=0;j<10;j++) {
      const base=218+128*j+side*22+11*Math.sin(5*j+side);
      const rise=base*.25+43*Math.sin(Math.PI*base/1454);
      const at=t=>{
        const y=base-rise*t*(.69+.31*t);
        return [rib(y)+t*(edge(y,side)-rib(y)),y];
      };
      veins.moveTo(...at(0));
      for(let i=1;i<=32;i++) veins.lineTo(...at(i/32));
      anchors.push(at(.625));
      if(previous) for(let i=1;i<=7;i++) {
        const t=i/8+.016*Math.sin(i+3*j),a=at(t),b=previous(t+.058);
        network.moveTo(...a);
        network.quadraticCurveTo((a[0]+b[0])/2+side*19,(a[1]+b[1])/2,...b);
      }
      previous=at;
    }
  }
  g.save();
  g.clip(boundary);
  const wash=g.createLinearGradient(0,0,320,h);
  wash.addColorStop(0,'#a4c859');wash.addColorStop(.52,'#63a047');wash.addColorStop(1,'#337a48');
  g.fillStyle=wash;g.fillRect(0,0,w,h);
  g.fillStyle='#174f4750';g.fill(polygon(west,left));
  g.lineJoin=g.lineCap='round';
  function stroke(path,tint,size) {
    g.strokeStyle=tint;g.lineWidth=size;g.stroke(path);
  }
  stroke(network,'#def09a73',2.4);
  stroke(veins,'#285b3440',10);
  stroke(veins,'#d6e989',6);
  g.fillStyle='#e3ed97';g.fill(ridge);
  stroke(ridge,'#ffeeb688',2);
  stroke(boundary,'#235b3b99',5);
  g.restore();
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
  // The scanline bounds usually settle a point query. Reserve the full
  // silhouette test for the sliver between two consecutive rows.
  function contains(point) {
    const where=relation(point,0,0);
    return where===1 || (where===0 && g.isPointInPath(boundary,point.x/unit,point.y/unit));
  }
  const onRidge=p=>g.isPointInPath(ridge,p.x/unit,p.y/unit);
  function ridgeRelation(min,w,h) {
    const centre={x:min.x+w/2,y:min.y+h/2};
    const radius=Math.hypot(w,h)/2;
    if(Math.abs(centre.x/unit-420)>150+radius/unit) return -1;
    g.lineWidth=2*radius/unit+.0001;
    if(g.isPointInStroke(ridge,centre.x/unit,centre.y/unit)) return 0;
    return onRidge(centre)?1:-1;
  }
  function feature(p) {
    const x=p.x/unit,y=p.y/unit;
    if(y>1454) return 'Petiole';
    if(onRidge(p)) return 'Midrib';
    g.lineWidth=7;
    if(g.isPointInStroke(veins,x,y)) return 'Vein';
    return 'Leaf blade';
  }
  const veinPoints=anchors.map(([x,y])=>({x:x*unit,y:y*unit}));
  return {source,unit,width,height,relation,boundary,contains,feature,ridge,onRidge,ridgeRelation,veins,veinPoints};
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
