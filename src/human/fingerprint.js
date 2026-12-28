// Millimetres in the plane of the finger pad. Trace ridges once and
// distribute pores by arc length. The central ridge passes through (0,0).
function fingerPad(seed) {
  const pitch=.47,core=5*pitch,segments=[],pores=[];
  const warp=(x,y)=>({
    x:x+(.12+.065*seed)*y+.21*Math.sin(y*.48)+.062*Math.sin(x*1.2+y*.87)+.037*Math.sin(x*4+y*4.2),
    y:y-.08*x+.095*Math.sin(x*1.3-y*.74)+.022*Math.sin(x*4+y*3)+.014*Math.sin(x*9-y*4)
  });
  const within=(x,y)=>Math.abs(x)<8.7 && y<13 && y>-13;
  for(let n=1;n<36;n++) for(const side of [-1,1]) {
    const radius=n*pitch;
    const steps=4*n+3;
    let last,travel=0,next=n===5?0:.31*(terrain.hash(n,side+seed)%100)/100;
    for(let i=0;i<steps+95;i++) {
      const t=Math.min(1,i/steps)*Math.PI/2;
      const x=side*radius*Math.sin(t),y=radius*Math.cos(t)-core-.13*Math.max(0,i-steps);
      // Two ridge endings open the otherwise continuous loop.
      const gap=(n===10 && side===1 && i>34 && i<47) || (n===15 && side===-1 && i>79 && i<90);
      if(gap) {last=null;continue;}
      const q=warp(x,y);
      if(last) {
        segments.push([last,q]);
        travel+=Math.hypot(q.x-last.x,q.y-last.y);
      }
      if(travel>=next) {
        const h=terrain.hash(n,side*i);
        if((i || side>0) && within(q.x,q.y) && Math.abs(q.x)<7 && Math.abs(q.y)<11) pores.push({...q,r:.044+.022*(h%100)/100});
        next=travel+.28+.29*((h>>>8)%100)/100;
      }
      last=q;
    }
  }
  function pore(x,y) {
    return pores.find(p=>(p.x-x)**2+(p.y-y)**2<p.r*p.r);
  }
  function paint(c,k,x,y,w,h,angle,tone) {
    // Bound the viewport in finger coordinates. Clipping a long stroke
    // still makes Canvas tessellate every ridge, even at pore scale.
    const cs=Math.cos(angle),sn=Math.sin(angle),u=x*cs-y*sn,v=y*cs+x*sn;
    const rx=(w*Math.abs(cs)+h*Math.abs(sn))/(2*k),ry=(w*Math.abs(sn)+h*Math.abs(cs))/(2*k);
    const left=Math.max(-8.8,u-rx)-.32,right=Math.min(8.8,u+rx)+.32;
    const top=Math.max(-15,v-ry)-.32,bottom=Math.min(14,v+ry)+.32;
    if(left>right || top>bottom) return;
    const lines=new Path2D();
    let last;
    for(const [a,b] of segments) {
      if(a.x<left && b.x<left || a.x>right && b.x>right ||
         a.y<top && b.y<top || a.y>bottom && b.y>bottom) continue;
      if(a!==last) lines.moveTo(a.x,a.y);
      lines.lineTo(b.x,b.y);
      last=b;
    }
    c.save();
    c.setTransform(k,0,0,k,w/2-x*k,h/2-y*k);
    c.rotate(-angle);
    c.beginPath();c.rect(-8.8,-15,17.6,29);c.clip();
    function tint(color) {
      const t=c.createLinearGradient(0,-15,0,-8);
      t.addColorStop(0,color+'00');t.addColorStop(1,color);
      return t;
    }
    const alpha=refinement(k,3,12);
    c.globalAlpha=alpha;
    c.fillStyle=tint(tone.skin);c.fillRect(-9,-15,18,29);
    c.lineJoin=c.lineCap='round';
    for(const [width,colour,dy] of [[.39,tone.shade,.053],[.361,tone.palm,0],[.12,tone.ridge,-.067]]) {
      c.save();c.translate(0,dy);c.strokeStyle=tint(colour);c.lineWidth=width;c.stroke(lines);c.restore();
    }
    if(k>160) paintCorneocytes(c,k);
    c.globalAlpha=refinement(k,12,35);
    if(k>12) {
      const openings=new Path2D();
      for(const p of pores) {
        if(p.x<left || p.x>right || p.y<top || p.y>bottom) continue;
        openings.moveTo(p.x+p.r,p.y);
        openings.arc(p.x,p.y,p.r,0,Math.PI*2);
      }
      c.fillStyle='#754437';c.fill(openings);
      c.lineWidth=.014;c.strokeStyle='#ffcb9c';c.stroke(openings);
    }
    if(k>54) {
      for(const q of pores) {
        if(q.x<left || q.x>right || q.y<top || q.y>bottom) continue;
        const {x:a,y:b,r}=q;
        const light=c.createRadialGradient(a,b,0,a,b,r);
        light.addColorStop(0,'#426977');light.addColorStop(.5,'#426977');
        light.addColorStop(.85,'#72959a');light.addColorStop(1,'#774335');
        c.globalAlpha=refinement(k,54,430);
        c.beginPath();c.arc(a,b,r,0,Math.PI*2);c.fillStyle=light;c.fill();
        c.beginPath();c.arc(a,b,.8*r,-2.8,-1.7);c.strokeStyle='#e2f0e6';c.lineWidth=.11*r;c.stroke();
      }
    }
    c.restore();
  }
  return {within,pore,paint};
}

// A thin surface mosaic lets the relief of each ridge show through.
let skinSample;
function paintCorneocytes(c,k,periodic=false) {
  const size=768,period=.56;
  if(!skinSample) {
    const tile=document.createElement('canvas');
    tile.width=tile.height=size;
    const g=tile.getContext('2d');
    periodicCells(size,16,912,({path,t})=>{
      const cell=path(.97);
      g.fillStyle=t>.4?'#ffe5bd48':'#9b462528';g.fill(cell);
      g.lineWidth=2;g.strokeStyle='#863f3159';g.stroke(cell);
      g.lineWidth=1.6;g.strokeStyle='#fff0c480';g.stroke(path(.89));
    });
    skinSample=filteredImage(tile);
  }
  c.save();
  const tile=skinSample(k*period);
  const pattern=c.createPattern(tile,'repeat');
  pattern.setTransform(new DOMMatrix().rotate(18).scale(period/tile.width));
  c.globalAlpha=refinement(k,160,970);
  c.fillStyle=pattern;
  if(periodic) c.fillRect(-2000,-2000,4000,4000);
  else c.fillRect(-9,-16,18,31);
  c.restore();
}

// Relief between the scale of a hand and individual surface cells.
// A nail has shallow longitudinal grooves, skin has intersecting folds.
const reliefSamples=new Map();
function surfaceRelief(c,k,key) {
  const nail=key==='fingernail';
  if(!reliefSamples.has(nail)) {
    const n=768,tile=document.createElement('canvas'),g=tile.getContext('2d');
    tile.width=tile.height=n;
    if(nail) {
      const rand=sampleRandom(129);
      for(let i=0;i<32;i++) {
        const y=(i+rand()*.65)*24;
        g.lineWidth=1+rand()*5;
        g.strokeStyle=i%2?'#8f402521':'#fff2d842';
        g.beginPath();g.moveTo(0,y);
        g.bezierCurveTo(256,y-9,512,y+9,n,y);g.stroke();
      }
    } else periodicCells(n,9,147,({path,t})=>{
      g.strokeStyle='#6b2b2233';g.lineWidth=1+4*t;g.stroke(path(.98));
      g.strokeStyle='#ffefd949';g.lineWidth=3;g.stroke(path(.91));
    });
    reliefSamples.set(nail,filteredImage(tile));
  }
  c.save();
  c.rotate(nail?-.2:.29);
  const tile=reliefSamples.get(nail)(4*k),pat=c.createPattern(tile,'repeat');
  pat.setTransform(new DOMMatrix().scale(4/tile.width));
  c.globalAlpha=refinement(k,16,85);c.fillStyle=pat;c.fillRect(-2000,-2000,4000,4000);
  if(k>160) paintCorneocytes(c,k,true);
  c.restore();
}
