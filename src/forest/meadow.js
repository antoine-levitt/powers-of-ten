// A small, open patch. Irregular rosettes share the reference leaf.
// The blades of grass and the insect keep their own silhouettes.
const beetlePoint={x:.0056,y:.005};
function meadowPlants(varieties,p,a,b,visit) {
  const d=.31,w=a+.22,h=b+.22;
  for(let i=Math.ceil((p.x-w)/d);i*d<=p.x+w;i++)
    for(let j=Math.ceil((p.y-h)/d);j*d<=p.y+h;j++) {
      if(!i && !j) continue;
      const hash=terrain.hash(i,j);
      if(hash%5===0) continue;
      const x=p.x-i*d+((hash&255)-128)*.00082;
      const y=p.y-j*d+((hash>>>8&255)-128)*.00082;
      if(Math.abs(x)<a+.114 && Math.abs(y)<b+.114)
        visit(varieties[1+(hash>>>16)%(varieties.length-1)],{x,y});
    }
  if(Math.abs(p.x)<a+.122 && Math.abs(p.y)<b+.122) visit(varieties[0],p);
}
function meadowGrass(list,period,rand) {
  for(let i=0;i<320;i++) {
    const x=(rand()-.5)*period,y=(rand()-.5)*period;
    const pose=placement(x,y,rand()*6.28,.001);
    const path=new Path2D(),leaves=[];
    const pale=rand()<.37;
    const length=32+rand()*53;
    for(let j=0;j<14;j++) {
      const blade=new Path2D(),mid=new Path2D();
      const l=length*(.38+.62*rand()),w=1+rand()*1.8,bend=(rand()-.5)*29;
      blade.moveTo(0,-w);
      blade.quadraticCurveTo(l*.48,bend-w,l,0);blade.quadraticCurveTo(l*.48,bend+w,0,w);
      blade.closePath();
      mid.moveTo(0,0);mid.quadraticCurveTo(l*.48,bend,l,0);
      const m=new DOMMatrix().rotate(j*137+rand()*37);
      const leaf=new Path2D(),vein=new Path2D();
      leaf.addPath(blade,m);vein.addPath(mid,m);path.addPath(leaf);
      leaves.push({leaf,vein,l,w,bend,m});
    }
    list.push({x,y,pose,path,field:'grass',radius:length*.0011,paint(c,scale) {
      const colors=pale?['#7c8935','#9da247','#afba58','#d6cf77']:['#54612f','#7d8932','#929e3c','#b3bc4e'];
      if(scale<=.2) { c.fillStyle=colors[1];c.fill(path);return; }
      for(let j=0;j<leaves.length;j++) {
        const {leaf,vein,l,w,bend,m}=leaves[j];
        c.fillStyle=colors[j%4];c.fill(leaf);
        c.strokeStyle=pale?'#fff39ba1':'#dfed8899';c.lineWidth=.25;c.stroke(vein);
        if(scale>7) {
          // Follow the same bend and taper as the blade on both sides
          // of its midrib. Construct only on the visible tufts.
          c.save();c.transform(m.a,m.b,m.c,m.d,0,0);
          c.globalAlpha*=refinement(scale,7,22);
          c.beginPath();
          for(const side of [-1,1]) for(let i=1;i<=5;i++) {
            const offset=w*side*i/6;
            c.moveTo(0,offset);c.quadraticCurveTo(l*.48,bend+offset,l,0);
          }
          c.lineWidth=.034;c.strokeStyle='#e6ed9666';c.stroke();c.restore();
        }
      }
    }});
  }
}
function ladybird() {
  const {x,y}=beetlePoint;
  const pose=placement(x,y,-.55,.001);
  const layers=[],path=new Path2D();
  const black='#242129',ivory='#fff4c9';
  function oval(u,v,w,h,fill,angle=0) {
    const shape=new Path2D();
    shape.ellipse(u,v,w,h,angle,0,Math.PI*2);
    layers.push({shape,fill});path.addPath(shape);
  }
  function line(points,width,stroke=black) {
    const shape=new Path2D();
    for(const [a,b] of points) shape.lineTo(a,b);
    layers.push({shape,width,stroke});
  }
  for(const s of [-1,1]) {
    for(const [v,a,b] of [[-1.6,-2.05,-2.68],[0,-.52,.38],[1.3,1.93,2.52]]) {
      line([[1.1*s,v],[2.65*s,a],[2.93*s,b],[3.17*s,b+.14]],.13);
      oval(2.64*s,a,.116,.14,black);
    }
    line([[s*.36,-3.15],[s*.74,-3.75],[s*1.03,-3.87]],.084);
    oval(s*1.03,-3.87,.13,.08,black);
  }
  oval(0,-2.84,.93,.74,black);oval(0,-2.08,1.65,1,black);
  for(const s of [-1,1]) {
    oval(s*.48,-3.31,.15,.13,ivory);
    oval(s*1.18,-2.3,.32,.49,ivory,-s*.55);
  }
  oval(0,.43,2.59,3.04,'#541e18');
  for(const s of [-1,1]) {
    oval(s*.09,.36,2.42,2.93,'#b92e18');
    oval(s*.16,.28,2.24,2.76,'#e6441e');
    oval(s*.23,.11,1.95,2.46,'#ff5426');
  }
  line([[0,-2.24],[0,3.32]],.082,'#60271f');
  oval(0,-1.65,.55,.49,black);
  for(const s of [-1,1]) {
    oval(s*1.63,-.95,.36,.38,black);
    oval(s*1.05,.48,.52,.56,black);
    oval(s*1.45,1.9,.37,.45,black,s*.64);
  }
  oval(-1.3,-.13,.37,1.24,'#ffeadc55',.3);
  oval(-1.52,-.65,.17,.48,'#ffffff8c',.48);
  return {x,y,pose,path,field:'ladybird',radius:.0046,paint(c) {
    c.lineJoin=c.lineCap='round';
    for(const {shape,fill,width,stroke} of layers) {
      if(fill) {c.fillStyle=fill;c.fill(shape);}
      else {c.strokeStyle=stroke;c.lineWidth=width;c.stroke(shape);}
    }
  }};
}
