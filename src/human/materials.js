// Coordinates in millimetres, shared with the outline of the figure.
// Tile in specimen space so the threads and hairs stay put during zoom.
// A periodic bundle in millimetres. Neighbouring shafts bend together.
// The surface tile, the cortex mask and the air picker use this profile.
const hairPeriod=1.56,hairCount=21,hairPitch=hairPeriod/hairCount;
function hairShaft(i) {
  const n=repeatOffset(i,hairCount),seed=terrain.hash(n,7);
  const r=.028+(seed%7)*.001;
  const x=y=>{
    const t=2*Math.PI*y/hairPeriod;
    return (i+.5)*hairPitch+.045*Math.sin(t+1.2)+.004*Math.sin(2*t+n*8);
  };
  return {n,seed,r,x};
}
function hairClearance(x,y) {
  const i=Math.floor(x/hairPitch);
  let d=Infinity;
  for(let j=i-1;j<=i+1;j++) {
    const shaft=hairShaft(j);
    d=Math.min(d,Math.abs(shaft.x(y)-x)-shaft.r);
  }
  return d;
}
function picnicMaterials() {
  const tiles=new Map();
  // Filter whole repeats before shrinking the weave, veins or hair.
  // Keep the period in millimetres identical at every sampling level.
  function pattern(c,key,mm,pixels,draw,k) {
    if(!tiles.has(key)) {
      const tile=document.createElement('canvas');
      tile.width=tile.height=pixels;
      const g=tile.getContext('2d');
      g.scale(pixels/mm,pixels/mm);
      draw(g,mm,pixels/mm);
      tiles.set(key,filteredImage(tile));
    }
    const image=tiles.get(key)(mm*k);
    const paint=c.createPattern(image,'repeat');
    paint.setTransform(new DOMMatrix().scale(mm/image.width));
    return paint;
  }

  // Transparent shadows and highlights retain the colour of the garment.
  function weave(g,size,twill,count) {
    const pitch=size/count,spacing=pitch>.5?.028:.056;
    g.scale(pitch,pitch);
    function thread(vertical,top,i,j) {
      g.save();
      g.translate(i+.5,j+.5);
      if(vertical) g.rotate(Math.PI/2);
      const light=g.createLinearGradient(0,-.46,0,.46);
      light.addColorStop(0,'#1c0c0780');
      light.addColorStop(.24,'#fffada58');
      light.addColorStop(.56,'#fff5b811');
      light.addColorStop(1,'#19090199');
      g.beginPath();g.rect(-.5,-.46,1,.92);g.clip();
      g.fillStyle=light;g.fillRect(-.5,-.5,1,1);
      if(twill && !vertical) {
        g.fillStyle='#ffefd399';g.fillRect(-.5,-.5,1,1);
      }
      // A crossing advances exactly 8 (blanket 16) stripe spacings.
      // Continue the highlight sequence down the yarn through twill floats.
      const phase=(vertical?j:i)*Math.round(.448/spacing);
      for(let f=-25;f<=25;f++) {
        const y=f*spacing;
        g.beginPath();g.moveTo(-.5,y-.224);g.lineTo(.5,y+.224);
        g.lineWidth=.3*spacing;
        g.strokeStyle=(f-phase)%3?'#3f210f4a':'#ffffed99';g.stroke();
      }
      if(!top) {g.fillStyle='#29160785';g.fillRect(-.5,-.5,1,1);}
      g.restore();
    }
    for(let i=0;i<count;i++) for(let j=0;j<count;j++) {
      const above=warpAbove(i,j,twill);
      // The centre of each crossing belongs to one continuous yarn.
      g.fillStyle='#190d06cc';g.fillRect(i,j,1,1);
      thread(!above,false,i,j);
      g.clearRect(i+(above?.04:0),j+(above?0:.04),above?.92:1,above?1:.92);
      thread(above,true,i,j);
    }
  }
  function strands(g,size) {
    g.fillStyle='#211619';g.fillRect(0,0,size,size);
    for(let i=-2;i<hairCount+2;i++) {
      const {n,seed,r,x}=hairShaft(i);
      for(const [w,shift,colour] of [[r,0,'#1c1216'],[r*.92,0,n%3?'#59372e':'#422628'],[r*.62,-r*.15,'#85533b'],[r*.24,-r*.33,'#bb8761']]) {
        g.beginPath();
        for(let i=-1;i<=101;i++) g.lineTo(x(i*size/100)+shift,i*size/100);
        g.strokeStyle=colour;g.lineWidth=2*w;g.stroke();
      }
      // The free edges of the cuticle cells overlap across the shaft.
      const cells=158+seed%39;
      for(let i=-1;i<=cells;i++) {
        const j=terrain.hash(n,(i+cells)%cells);
        const y=(i+.48*(j%11)/11)*size/cells,a=x(y),z=j%10*.0011;
        g.beginPath();g.moveTo(a-r,y);
        g.bezierCurveTo(a-r/2,y+z,a+.014,y-.007,a+r,y+.002);
        g.lineWidth=.00135;g.strokeStyle='#200e1288';g.stroke();
      }
    }
  }
  function lawn(g,s,k,view) {
    g.fillStyle='#426032';g.fillRect(0,0,s,s);
    for(let i=0;i<760;i++) {
      const h=terrain.hash(i,22),x=s*(h&65535)/65536,y=s*(h>>>16)/65536;
      const length=19+h%38,width=1.3+(h%17)*.085,curve=8*Math.sin(i*12);
      const angle=i*2.39+Math.cos(i*.38);
      const dx=curve*Math.cos(angle)+length*Math.sin(angle);
      const dy=curve*Math.sin(angle)-length*Math.cos(angle);
      for(const u of [x,x>s/2?x-s:x+s]) for(const v of [y,y>s/2?y-s:y+s]) {
        if(u< -60 || u>s+60 || v< -60 || v>s+60) continue;
        // Reject blades whose entire chord misses the visible portion
        // of this tile. The padding includes curvature, width and shadow.
        if(view && (Math.abs(u+dx/2-view.x)>view.rx+Math.abs(dx)/2+6 ||
                    Math.abs(v+dy/2-view.y)>view.ry+Math.abs(dy)/2+6)) continue;
        g.save();g.translate(u,v);g.rotate(angle);
        const blade=new Path2D();
        blade.moveTo(-width,0);
        blade.bezierCurveTo(curve*.25-width,-length*.32,curve-width,-length*.83,curve,-length);
        blade.bezierCurveTo(curve+width,-length*.84,curve*.25+width,-length*.32,width,0);
        blade.closePath();
        g.fillStyle='#28381980';g.translate(.7,1.3);g.fill(blade);g.translate(-.7,-1.3);
        g.globalAlpha=.48+.52*i/760;
        g.fillStyle=['#7fa045','#638240','#8fa840','#91b252','#618331','#b3c95c'][h%6];g.fill(blade);
        // Keep the midrib in the stamp. Finer veins only resolve in
        // the close-up, which visits just the blades in the viewport.
        const veins=refinement(k,5,14),alpha=g.globalAlpha;
        // The vein control points interpolate the two blade edges.
        // They converge at the tip without a separate clip per blade.
        const count=veins?3:0;
        for(let j=-count;j<=count;j++) {
          const a=j*width/4;
          g.globalAlpha=j?alpha*veins:alpha;
          g.beginPath();g.moveTo(a,0);g.bezierCurveTo(curve*.25+a,-length*.32,curve+a,-length*.835,curve,-length);
          g.lineWidth=j?.067:.21;g.strokeStyle=j<0?'#36491d66':'#f3fc9299';g.stroke();
        }
        g.restore();
      }
    }
  }
  function paint(c,layer,k,a,r) {
    const {topic,path}=layer;
    // At high magnification, avoid generating or painting a textile
    // behind a fingertip or an entire lawn underneath the blanket.
    if(k>24000) return;
    if(layer.body) {
      a={x:(a.x-layer.body.x)/layer.body.scale,y:(a.y-layer.body.y)/layer.body.scale};
      r/=layer.body.scale;
    }
    if(topic==='hair' && (a.y-r> -558 || Math.abs(a.x)>255+r)) return;
    if(topic==='denim' && (a.y+r< -155 || a.y-r>760 || a.x+r< -395 || a.x-r>410)) return;
    if(topic==='fabric' && (a.y+r< -695 || a.y-r>115 && a.y+r<580)) return;

    if(topic==='grass') {
      if(k<.23) return;
      c.globalAlpha=refinement(k,.23,1.2);
      const s=193;
      if(k>5 && r<s) {
        // Use the very same paths as the overview tile once the veins
        // are wide enough to see. Clip each repeat at the tile boundary.
        c.save();c.clip(path);
        const rx=c.canvas.width/(2*k),ry=c.canvas.height/(2*k);
        for(let x=Math.floor((a.x-rx)/s)*s;x<a.x+rx;x+=s)
          for(let y=Math.floor((a.y-ry)/s)*s;y<a.y+ry;y+=s) {
            c.save();c.translate(x,y);
            c.beginPath();c.rect(0,0,s,s);c.clip();
            lawn(c,s,k,{x:a.x-x,y:a.y-y,rx,ry});
            c.restore();
          }
        c.restore();return;
      }
      c.fillStyle=pattern(c,'grass',s,768,lawn,k);
    } else if(topic==='hair') {
      if(k<8) return;
      c.globalAlpha=refinement(k,8,65);
      c.fillStyle=pattern(c,'hair',hairPeriod,1344,strands,k);
    } else if(topic==='blanket' || topic==='fabric' || topic==='denim') {
      if(k<1.6) return;
      paint.fabric(c,k,topic);
    } else return;
    if(layer.fill) c.fill(path);
    if(layer.stroke) {
      c.lineWidth=layer.width;
      c.strokeStyle=c.fillStyle;
      c.stroke(path);
    }
    c.globalAlpha=1;
  }
  paint.fabric=(c,k,topic='fabric')=>{
    const twill=topic==='denim',count=twill?4:2;
    c.globalAlpha=refinement(k,1.6,13);
    c.fillStyle=pattern(c,topic,count*1000*cottonPitch(topic),count*144,(g,s)=>weave(g,s,twill,count),k);
  };
  return paint;
}
