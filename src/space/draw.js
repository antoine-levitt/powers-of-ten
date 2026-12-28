// Fixed illustrative lunar albedo. Foreshorten crater rims towards the
// limb and light the globe separately so the relief survives reductions.
function lunarDisc() {
  const size=960,mid=size/2,canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const c=canvas.getContext('2d'),img=c.createImageData(size,size);
  const {noise,clip}=terrain;
  const seas=[[-.39,-.25,.4,.32],[-.18,-.46,.32,.26],[.16,-.28,.19,.2],
    [.38,-.1,.19,.17],[.57,.14,.12,.17],[.65,-.27,.13,.1],[-.62,.12,.14,.2],[-.32,.16,.13,.11]];
  for(let j=0,k=0;j<size;j++) for(let i=0;i<size;i++,k+=4) {
    const x=(i+.5-mid)/mid,y=(j+.5-mid)/mid,d=x*x+y*y;
    if(d>1) continue;
    const z=Math.sqrt(1-d),u=x/(.5+.5*z),v=y/(.5+.5*z);
    const hills=noise(u*13,v*13),stone=noise(u*57,v*57),sand=noise(200*u,200*v);
    let basin=-1;
    for(const [a,b,r,s] of seas) basin=Math.max(basin,1-((x-a)/r)**2-((y-b)/s)**2);
    const patch=noise(6*x+4,6*y-7);
    const plain=clip(3.4*(basin+.48*patch+.46*hills+.29*stone+.14*sand-.07));
    const shade=174+29*noise(u*6,v*6)+35*hills+26*stone+30*sand-59*plain;
    const light=.48+.67*Math.sqrt(Math.max(0,.94*z-.32*x-.23*y));
    const l=light*shade;
    img.data[k]=l+9;img.data[k+1]=l+5;img.data[k+2]=l-1+plain*5;img.data[k+3]=255;
  }
  c.putImageData(img,0,0);
  c.translate(mid,mid);c.scale(mid,mid);
  c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.clip();
  let seed=812;
  const random=()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296;
  for(let i=0;i<4200;i++) {
    const t=random()*Math.PI*2,r=Math.sqrt(random());
    const x=r*Math.cos(t),y=r*Math.sin(t);
    const a=.0012+.021*random()**8;
    if(seas.some(([u,v,m,n])=>((x-u)/m)**2+((y-v)/n)**2<.77) && random()<.84) continue;
    c.save();c.translate(x,y);c.rotate(t);c.scale(a*Math.sqrt(1-r*r),a);
    c.beginPath();c.arc(0,0,1,0,Math.PI*2);
    c.fillStyle='#3130394c';c.fill();
    c.strokeStyle='#fffae57d';c.lineWidth=.28;c.beginPath();c.arc(0,0,1,-t-.97,2.1-t);c.stroke();
    c.restore();
  }
  c.translate(-.15,.62);
  for(let i=0;i<62;i++) {
    c.rotate(random()*1.7);
    c.fillStyle='#fff7e714';c.beginPath();c.moveTo(-.014,0);c.lineTo(0,.08+.68*random()**2);c.lineTo(.013,0);c.fill();
  }
  c.beginPath();c.arc(0,0,.027,0,Math.PI*2);c.fillStyle='#868580';c.fill();
  c.strokeStyle='#f9ebce';c.lineWidth=.006;c.stroke();
  return filteredImage(canvas);
}

function spaceRenderer(globe,planet) {
  let earth,face,moon,revision;
  function disc(facing) {
    if(earth && face===facing && revision===planet.revision) return earth;
    const c=document.createElement('canvas');
    c.width=c.height=896;
    const ctx=c.getContext('2d');
    planet.satellite(ctx,facing,30000,2.16*globe.R/c.width);
    // Keep only the atmospheric halo around the disc.
    ctx.globalCompositeOperation='destination-in';
    const halo=ctx.createRadialGradient(448,448,416,448,448,448);
    halo.addColorStop(0,'black');halo.addColorStop(1,'transparent');
    ctx.fillStyle=halo;ctx.fillRect(0,0,896,896);
    face=facing;revision=planet.revision;
    return earth=filteredImage(c);
  }
  return (g,v,dpr)=>{
    const {width:w,height:h}=g.canvas,step=v.pixel/dpr;
    const x=-v.min.x/step,y=-v.min.y/step,m=y-lunarDistance/step;
    g.save();g.resetTransform();
    g.fillStyle='#030812';g.fillRect(0,0,w,h);
    for(let i=0;i<Math.min(1900,w*h/1400);i++) {
      const t=terrain.hash(i,80);
      g.fillStyle=['#a3baca40','#c3dbfc59','#d7dde526','#f8e6c94a'][i%4];
      const r=dpr*(.45+(i%17===0?.85:.38));
      g.fillRect(w*(t&65535)/65536,h*(t>>>16)/65536,r,r);
    }
    const show=(cy,r)=>x+r>0 && x-r<w && cy+r>0 && cy-r<h;
    const re=globe.R/step,rm=lunarRadius/step;
    if(show(y,re*1.08)) {
      const a=re*1.08;
      g.drawImage(disc(v.site.facing)(2*a),x-a,y-a,2*a,2*a);
    }
    if(show(m,rm)) {
      moon??=lunarDisc();
      g.drawImage(moon(2*rm),x-rm,m-rm,2*rm,2*rm);
    }
    // A graduated baseline sits beside the discs. The end ticks align
    // with the centres, even when the centres fall between pixels.
    if(y-m<h*1.4 && x>w*.13 && x<w*.87) {
      const a=x+(x>w*.56?-1:1)*Math.min(82*dpr,w*.19);
      g.lineWidth=dpr;g.strokeStyle='#a2c6e182';g.beginPath();g.moveTo(a,m);g.lineTo(a,y);
      const tick=(b,d)=>{g.moveTo(a-d*dpr,b);g.lineTo(a+d*dpr,b);};
      for(let d=5e7;d<lunarDistance;d+=5e7) tick(y-d/step,d%1e8?2:4);
      tick(y,9);tick(m,9);g.stroke();
      const cy=(m+y)/2;
      if(cy>130*dpr && cy<h-90*dpr) {
        g.font='500 '+14*dpr+'px system-ui';g.textAlign='center';
        g.fillStyle='#030812';g.fillRect(a-55*dpr,cy-14*dpr,110*dpr,28*dpr);
        g.fillStyle='#c4e0ef';g.fillText('384,400 km',a,cy+5*dpr);
      }
    }
    g.restore();
  };
}
