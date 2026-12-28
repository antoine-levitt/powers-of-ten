// Cached illustrations in light-years. Only build a field when it becomes
// visible. World-anchored particles carry motion between adjacent scales.
function deepSky(invalidate) {
  const tau=Math.PI*2,ly=lightYear,au=astronomicalUnit;
  const {objects,edge}=cosmos;
  const cache=new Map();
  function texture(name,size,paint) {
    if(!cache.has(name)) {
      let seed=8147;
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=size;
      const g=canvas.getContext('2d');
      g.globalCompositeOperation='lighter';
      paint(g,rand,size);
      cache.set(name,canvas);
    }
    return cache.get(name);
  }
  function glow(g,x,y,r,color) {
    const p=g.createRadialGradient(x,y,0,x,y,r);
    p.addColorStop(0,color+'ff');p.addColorStop(.14,color+'79');
    p.addColorStop(.38,color+'26');p.addColorStop(1,color+'00');
    g.fillStyle=p;g.fillRect(x-r,y-r,2*r,2*r);
  }
  function spiral(g,rand,n) {
    g.translate(n/2,n/2);
    const scatter=()=>rand()+rand()+rand()-1.5;
    for(let i=0;i<2700;i++) {
      const t=rand(),arm=i%4;
      const a=arm*Math.PI/2+Math.log(.15+t)*4.3+.33+
        .21*Math.sin(t*7+arm*2)+scatter()*(i%6?.24:.92);
      const d=(.065+.36*t)*n;
      const x=d*Math.cos(a),y=d*Math.sin(a);
      g.globalAlpha=(1-t**4)*.095*(arm%2?.69:1.35);
      glow(g,x,y,15+rand()*74,i%8 && t>.27?'#4d86c7':'#ffc5aa');
      for(let j=0;j<20;j++) {
        const w=.34+rand()**5*2.7;
        g.globalAlpha=(1-t**5)*(.19+.76*rand());
        g.fillStyle=j%11===0?'#ff8b89':j%4?'#a1c9fa':'#ffdfae';
        g.fillRect(x+scatter()*36,y+scatter()*36,w,w);
      }
    }
    g.globalAlpha=.6;glow(g,0,0,n*.34,'#f99355');
    g.rotate(.48);g.scale(1,.54);g.globalAlpha=1;
    glow(g,0,0,n*.19,'#ffb363');glow(g,0,0,n*.091,'#fff2c3');
    for(let i=0;i<9200;i++) {
      const d=rand()**2*.18*n,a=rand()*tau;
      g.fillStyle=i%2?'#ffdfb884':'#ffe6b686';
      g.fillRect(Math.cos(a)*d,Math.sin(a)*d,1.3,1.3);
    }
  }
  // Random knots joined to their neighbours, with density falling
  // across each filament. Repeat across the seams of the field.
  function network(g,rand,n) {
    const nodes=Array.from({length:225},()=>[rand()*n,rand()*n]);
    const wrap=x=>x-Math.round(x/n)*n;
    for(const [x,y] of nodes) {
      const links=nodes.map(([u,v])=>[wrap(u-x),wrap(v-y)])
        .sort(([a,b],[c,d])=>a*a+b*b-c*c-d*d);
      for(const [dx,dy] of links.slice(1,5)) {
        const bend=(rand()-.5)*.51;
        for(let i=0;i<205;i++) {
          const t=rand(),j=rand()**3*16+1;
          const s=bend*t*(1-t)*4;
          const u=(x+t*dx+s*dy+j*(rand()-.5)+n)%n,v=(y+t*dy-s*dx+j*(rand()-.5)+n)%n;
          const w=.44+rand()**3*1.52;
          g.fillStyle=i%5?'#6280cc67':'#edb68d80';
          g.fillRect(u,v,w,w);
        }
      }
      glow(g,x,y,10+rand()*36,'#5276c2');
      glow(g,x,y,3+rand()*6,'#ffe0ab');
    }
  }
  let m31;
  function andromeda() {
    if(m31===undefined) {
      m31=null;
      loadImage('assets/space/andromeda.webp?v=bea049eb7e89').then(image=>{
        m31=texture('m31',image.width,(g,_,size)=>{
          g.drawImage(image,0,0);
          g.globalCompositeOperation='destination-in';
          const r=size/2,p=g.createRadialGradient(r,r,r*.44,r,r,r);
          p.addColorStop(0,'black');p.addColorStop(1,'transparent');
          g.fillStyle=p;g.fillRect(0,0,size,size);
        });
        invalidate?.();
      }).catch(()=>{m31=null;});
    }
    return m31;
  }
  return (g,v,dpr,step,span)=>{
    const w=g.canvas.width,h=g.canvas.height,s=span/ly;
    const px=q=>(q.x-v.min.x)/step,py=q=>(q.y-v.min.y)/step;
    const x=px(worlds.sun),y=py(worlds.sun);
    const fade=(a,b)=>refinement(s,a,b);
    const visible=(u,v,r)=>u+r>0 && v+r>0 && u-r<w && v-r<h;
    g.save();
    g.globalCompositeOperation='lighter';
    if(s>32e6) {
      const radius=edge/step;
      g.save();
      if(radius<2*Math.hypot(w,h)) {
        g.beginPath();g.arc(x,y,radius,0,tau);g.clip();
      }
      const net=texture('web',1152,network);
      for(const [size,alpha,angle] of [
        [1.32e9,fade(32e6,330e6)*(1-fade(3e9,22e9)),0],
        [7e9,fade(1e9,9e9)*.86,.98],
        [12e9,fade(9e9,62e9)*.56,-.39],
        [29e9,fade(11e9,88e9)*.59,-.71]]) {
        if(alpha<=0) continue;
        const k=size*ly/(step*net.width);
        const pattern=g.createPattern(net,'repeat');
        pattern.setTransform(new DOMMatrix().translate(x,y).rotate(angle*57.296).scale(k));
        g.globalAlpha=alpha;g.fillStyle=pattern;g.fillRect(0,0,w,h);
      }
      if(radius<2*Math.hypot(w,h)) {
        g.globalAlpha=1;
        const rim=g.createRadialGradient(x,y,radius*.7,x,y,radius);
        rim.addColorStop(0,'#1d224100');rim.addColorStop(.89,'#a94e4638');
        rim.addColorStop(1,'#ffb461aa');
        g.fillStyle=rim;g.fillRect(0,0,w,h);
        g.lineWidth=dpr*2;g.strokeStyle='#ffdea4';g.stroke();
      }
      g.restore();
    }
    // A group of small, differently inclined galaxies. At cluster
    // distance the pale cores remain visible after the arms disappear.
    if(s>1.8e5 && s<1.6e9) {
      for(const [centre,n,r] of [[objects.localGroup,26,3.8e6],[objects.virgo,620,9e6]]) {
        if(!visible(px(centre),py(centre),r*ly/step)) continue;
        const k=ly/step;
        g.globalAlpha=fade(1.8e5,1.4e6)*(1-fade(145e6,1.6e9));
        for(let i=0;i<n;i++) {
          const h=terrain.hash(i,n),d=r*(.025+.96*((h&65535)/65536)**2)*k;
          const u=px(centre)+Math.cos(h)*d,t=py(centre)+Math.sin(h)*d;
          const a=Math.max(1.1*dpr,(15000+(h>>>16))*k);
          if(!visible(u,t,a*2)) continue;
          g.save();g.translate(u,t);g.rotate(h%25);g.scale(1,.36+.6*(h%10)/10);
          glow(g,0,0,a*2.5,h%3?'#9bbee6':'#ffd192');g.restore();
        }
      }
    }
    for(const b of [objects.milkyWay,objects.andromeda]) {
      const u=px(b),t=py(b),other=b===objects.andromeda;
      const a=(other?180000:59000)*ly/step;
      const alpha=fade(2300,37000)*(1-fade(7e6,28e6));
      if(!alpha || !visible(u,t,a)) continue;
      const image=other && a>12*dpr && andromeda();
      g.globalAlpha=alpha;
      if(a>3*dpr) {
        const disc=image || texture('disc',1240,spiral);
        g.save();g.translate(u,t);
        if(other && !image) {g.rotate(.43);g.scale(.6,.21);}
        g.drawImage(disc,-a,-a,2*a,2*a);g.restore();
      }
      if(a<62*dpr) glow(g,u,t,dpr*11,other?'#93ddff':'#ffe29e');
    }
    if(s<48000) {
      // Sparse dots between the individual named stars and the disc.
      for(const scale of [22,230,2600,26000]) {
        const alpha=fade(.23*scale,scale)*(1-fade(1.1*scale,6*scale));
        if(!alpha) continue;
        const cell=scale*ly/step;
        g.globalAlpha=alpha;
        const field=texture('stars',944,(c,r,n)=>{
          for(let i=0;i<1400;i++) {
            const a=r()*n,b=r()*n,l=.6+2.6*r()**5;
            if(l>2.65) glow(c,a,b,l*4,i%3?'#5290c9':'#ff9b61');
            c.fillStyle=i%4?'#adc8faad':'#ffe4b2b6';c.fillRect(a,b,l,l);
          }
        });
        const pattern=g.createPattern(field,'repeat');
        pattern.setTransform(new DOMMatrix().translate(x,y).rotate(15*scale).scale(cell/field.width));
        g.fillStyle=pattern;g.fillRect(0,0,w,h);
      }
    }
    if(s<12) {
      const a=span/au;
      for(let i=0;i<2900;i++) {
        const k=terrain.hash(i,73),belt=i<660;
        const r=belt?31+19*(k&65535)/65536:2100+95000*((k&65535)/65536)**1.39;
        const z=2*(k>>>16)/65536-1;
        const d=r*au/step*(belt?1:Math.sqrt(1-z*z)),t=k*.00007;
        const u=x+d*Math.cos(t),v=y+d*Math.sin(t);
        if(!visible(u,v,2)) continue;
        const size=dpr*(.58+(k%17)*.055);
        g.globalAlpha=belt?refinement(a,28,108)*(1-refinement(a,215,1400))*.78:
          refinement(a,800,9800)*(1-fade(3,12))*.79;
        g.fillStyle=belt?'#b4d7fc':'#acbddc';g.fillRect(u,v,size,size);
      }
    }
    if(span<cosmos.start) {g.restore();return;}
    for(const mark of cosmos.markers(span)) {
      if(mark===objects.milkyWay || mark===objects.andromeda) continue;
      const u=px(mark),t=py(mark);
      if(!visible(u,t,18*dpr)) continue;
      g.globalAlpha=1;
      const star=mark===objects.proxima || mark===objects.barnard;
      glow(g,u,t,21*dpr,star?'#ff6832':'#ffbb65');
      g.beginPath();g.arc(u,t,(star?2.45:3.3)*dpr,0,tau);
      g.fillStyle=star?'#ffb67e':'#ffe3a2';g.fill();
    }
    g.restore();
  };
}
