// Cached illustrations in light-years. Only build a field when it becomes
// visible. World-anchored particles carry motion between adjacent scales.
function deepSky(invalidate) {
  const tau=Math.PI*2,ly=lightYear,au=astronomicalUnit;
  const {objects,edge}=cosmos;
  const cache=new Map();
  const jobs=new Map();
  function texture(name,size,paint,defer) {
    if(cache.has(name)) return cache.get(name);
    if(!jobs.has(name)) {
      let seed=8147;
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=size;
      const g=canvas.getContext('2d');
      g.globalCompositeOperation='lighter';
      const steps=paint(g,rand,size);
      if(!steps) {cache.set(name,canvas);return canvas;}
      jobs.set(name,()=>{
        if(cache.has(name)) return true;
        if(!steps.next().done) return false;
        jobs.delete(name);cache.set(name,canvas);
        if(defer) invalidate?.();
        return true;
      });
    }
    const step=jobs.get(name);
    if(defer) {defer(step);return;}
    while(!step()) { /* synchronous export */ }
    return cache.get(name);
  }
  function glow(g,x,y,r,color) {
    const p=g.createRadialGradient(x,y,0,x,y,r);
    p.addColorStop(0,color+'ff');p.addColorStop(.14,color+'79');
    p.addColorStop(.38,color+'26');p.addColorStop(1,color+'00');
    g.fillStyle=p;g.fillRect(x-r,y-r,2*r,2*r);
  }
  // An ink mark on the map. A dark keyline keeps it legible against
  // spiral arms without adding any light to the object at its centre.
  function locator(g,x,y,dpr,alpha) {
    if(!alpha) return;
    g.save();
    g.globalCompositeOperation='source-over';
    g.globalAlpha=alpha;
    const r=8*dpr;
    g.beginPath();
    g.arc(x,y,r,0,tau);
    g.setLineDash([tau*r/12,tau*r/24]);
    g.lineWidth=3.5*dpr;g.strokeStyle='#071426de';g.stroke();
    g.lineWidth=1.6*dpr;g.strokeStyle='#77e8e4';g.stroke();
    g.restore();
  }
  const blueLight=()=>texture('blue',72,c=>glow(c,36,36,36,'#4d86c7'));
  const goldLight=()=>texture('gold',72,c=>glow(c,36,36,36,'#ffc5aa'));
  // Separate diffuse light from unresolved stars. The glow can be
  // magnified, while fine points only emerge near their native scale.
  function* spiral(g,rand,n) {
    const points=document.createElement('canvas');
    points.width=points.height=n;
    const dots=points.getContext('2d');
    dots.translate(n/2,n/2);
    const blue=blueLight();
    const gold=goldLight();
    g.translate(n/2,n/2);
    const scatter=()=>rand()+rand()+rand()-1.5;
    for(let i=0;i<2700;i++) {
      if(i%18===0) yield;
      const t=rand(),arm=i%4;
      const a=arm*Math.PI/2+Math.log(.15+t)*4.3+.33+
        .21*Math.sin(t*7+arm*2)+scatter()*(i%6?.24:.92);
      const d=(.065+.36*t)*n;
      const x=d*Math.cos(a),y=d*Math.sin(a);
      g.globalAlpha=(1-t**4)*.095*(arm%2?.69:1.35);
      const width=15+rand()*74;
      g.drawImage(i%8 && t>.27?blue:gold,x-width,y-width,2*width,2*width);
      for(let j=0;j<20;j++) {
        const w=.34+rand()**5*2.7;
        dots.globalAlpha=(1-t**5)*(.19+.76*rand());
        dots.fillStyle=j%11===0?'#ff8b89':j%4?'#a1c9fa':'#ffdfae';
        dots.fillRect(x+scatter()*36,y+scatter()*36,w,w);
      }
    }
    g.globalAlpha=.6;glow(g,0,0,n*.34,'#f99355');
    g.rotate(.48);g.scale(1,.54);g.globalAlpha=1;
    glow(g,0,0,n*.19,'#ffb363');glow(g,0,0,n*.091,'#fff2c3');
    dots.rotate(.48);dots.scale(1,.54);dots.globalAlpha=1;
    for(let i=0;i<9200;i++) {
      if(i%400===0) yield;
      const d=rand()**2*.18*n,a=rand()*tau;
      dots.fillStyle=i%2?'#ffdfb884':'#ffe6b686';
      dots.fillRect(Math.cos(a)*d,Math.sin(a)*d,1.3,1.3);
    }
    cache.set('dust',points);
  }
  // Random knots joined to their neighbours, with density falling
  // across each filament. Repeat across the seams of the field.
  const webWidth=1.32e9;
  const neighbours=[];
  function* network(g,rand,n) {
    const nodes=Array.from({length:225},()=>[rand()*n,rand()*n]);
    // Tie the first two knots to the same positions as their resolved
    // galaxies. Retain the nearby part of the filaments as individual
    // objects for the flight between the Local Group and Virgo.
    const unit=webWidth/n;
    nodes[0]=[0,0];
    nodes[1]=[(objects.virgo.x-worlds.sun.x)/(ly*unit),(objects.virgo.y-worlds.sun.y)/(ly*unit)];
    const wrap=x=>x-Math.round(x/n)*n;
    for(const [x,y] of nodes) {
      yield;
      const links=nodes.map(([u,v])=>[wrap(u-x),wrap(v-y)])
        .sort(([a,b],[c,d])=>a*a+b*b-c*c-d*d);
      for(const [dx,dy] of links.slice(1,5)) {
        const bend=(rand()-.5)*.51;
        for(let i=0;i<205;i++) {
          const t=rand(),j=rand()**3*16+1;
          const s=bend*t*(1-t)*4;
          const u=(x+t*dx+s*dy+j*(rand()-.5)+n)%n,v=(y+t*dy-s*dx+j*(rand()-.5)+n)%n;
          const w=.44+rand()**3*1.52;
          const a=wrap(u)*unit,b=wrap(v)*unit,d=a*a+b*b;
          if(i%3===0 && d>5e6**2 && d<255e6**2) neighbours.push([a,b,w]);
          g.fillStyle=i%5?'#6280cc67':'#edb68d80';
          g.fillRect(u,v,w,w);
        }
      }
      glow(g,x,y,10+rand()*36,'#5276c2');
      glow(g,x,y,3+rand()*6,'#ffe0ab');
    }
  }
  const pictures=new Map();
  function photograph(body,url) {
    if(!pictures.has(body)) {
      pictures.set(body,null);
      loadImage(url).then(image=>{
        const c=document.createElement('canvas'),g=c.getContext('2d');
        c.width=image.width;c.height=image.height;
        g.drawImage(image,0,0);g.globalCompositeOperation='destination-in';
        g.scale(c.width/2,c.height/2);
        const p=g.createRadialGradient(1,1,.46,1,1,1);
        p.addColorStop(0,'black');p.addColorStop(1,'transparent');
        g.fillStyle=p;g.fillRect(0,0,2,2);
        pictures.set(body,c);
        invalidate?.();
      }).catch(()=>{});
    }
    return pictures.get(body);
  }
  // Sample a sparse plane of stars in fixed physical cells. Each star
  // has its own visibility range. A pan and a zoom retain its position.
  function neighbourhood(g,x,y,w,h,step,dpr,span) {
    const fade=1-refinement(span,11000,74000);
    if(!fade) return;
    const colours=['#ffbb7a','#abc9ff','#fff2c3','#8eb2e6','#d2dfee'];
    const spark=texture('spark',36,c=>glow(c,18,18,18,'#8dc1ff'));
    for(let pitch=4;pitch<=16384;pitch*=2) {
      const density=span/pitch;
      if(density<.8 || density>39) continue;
      const k=pitch*ly/step;
      for(let j=Math.floor(-y/k);j<=(h-y)/k;j++)
        for(let i=Math.floor(-x/k);i<=(w-x)/k;i++) {
          const code=terrain.hash(i+pitch*73,j),lum=terrain.hash(code,pitch);
          const u=(i+(code&65535)/65536)*pitch,t=(j+(code>>>16)/65536)*pitch;
          if(u*u+t*t<49) continue;
          const mag=(lum&255)/255;
          const alpha=fade*refinement(density,.8+mag*2,5+mag*6)*(1-refinement(density,9+mag*9,21+mag*18));
          if(!alpha) continue;
          const sx=x+u*ly/step,sy=y+t*ly/step;
          const r=dpr*(.55+1.25*mag**6)*Math.min(1.35,22/density);
          g.globalAlpha=alpha*(.24+.61*mag);
          if(mag>.939) g.drawImage(spark,sx-4*r,sy-4*r,8*r,8*r);
          g.fillStyle=colours[(lum>>>8)%5];g.fillRect(sx-r/2,sy-r/2,r,r);
        }
    }
    g.globalAlpha=1;
  }
  return (g,v,dpr,step,span)=>{
    const w=g.canvas.width,h=g.canvas.height,s=span/ly;
    const px=q=>(q.x-v.min.x)/step,py=q=>(q.y-v.min.y)/step;
    const x=px(worlds.sun),y=py(worlds.sun);
    const fade=(a,b)=>refinement(s,a,b);
    const visible=(u,v,r)=>u+r>0 && v+r>0 && u-r<w && v-r<h;
    g.save();
    g.globalCompositeOperation='lighter';
    // Begin preparing the next large field well before it fills the
    // display. Cancelled gestures resume the generator on the next frame.
    if(s>80 && s<28e6) texture('disc',1240,spiral,v.defer);
    const net=s>4e5 && texture('web',1152,network,v.defer);
    if(s>95e6) {
      const radius=edge/step;
      g.save();
      if(radius<2*Math.hypot(w,h)) {
        g.beginPath();g.arc(x,y,radius,0,tau);g.clip();
      }
      for(const [size,alpha,angle] of [
        [webWidth,fade(95e6,490e6)*(1-fade(3e9,22e9)),0],
        [7e9,fade(1e9,9e9)*.86,.98],
        [12e9,fade(9e9,62e9)*.56,-.39],
        [29e9,fade(11e9,88e9)*.59,-.71]]) {
        if(!net || alpha<=0) continue;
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
    if(s>3e6 && s<850e6 && net) {
      const field=fade(3e6,13e6)*(1-fade(190e6,850e6));
      const blue=blueLight();
      const gold=goldLight();
      for(const [a,b,size] of neighbours) {
        const u=x+a*ly/step,t=y+b*ly/step;
        if(!visible(u,t,dpr*12)) continue;
        const r=size*Math.max(1.7*dpr,140000*ly/step);
        g.globalAlpha=field*(1-refinement(a*a+b*b,165e6**2,255e6**2));
        g.drawImage(size>1.3?gold:blue,u-r,t-r,2*r,2*r);
        g.fillStyle=size>1?'#fff5cf':'#acd7fc';
        g.fillRect(u,t,dpr*size,dpr*size);
      }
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
          const a=Math.max(1.1*dpr,(n===26?4500+(h>>>18):12000+(h>>>17))*k);
          if(!visible(u,t,a*2)) continue;
          g.save();g.translate(u,t);g.rotate(h%25);g.scale(1,.36+.6*(h%10)/10);
          glow(g,0,0,a*2.5,h%3?'#9bbee6':'#ffd192');g.restore();
        }
      }
    }
    for(const b of [objects.milkyWay,objects.andromeda]) {
      const u=px(b),t=py(b),other=b===objects.andromeda;
      const a=(other?180000:59000)*ly/step;
      const alpha=fade(750,23000)*(1-fade(7e6,28e6));
      if(!alpha || !visible(u,t,a)) continue;
      const image=other && a>12*dpr && photograph(b,'assets/space/andromeda.webp?v=bea049eb7e89');
      g.globalAlpha=alpha;
      if(a>3*dpr) {
        const disc=image || cache.get('disc');
        if(!disc) {glow(g,u,t,Math.min(a,60*dpr),'#e2af7e');continue;}
        g.save();g.translate(u,t);
        if(other && !image) {g.rotate(.43);g.scale(.6,.21);}
        g.drawImage(disc,-a,-a,2*a,2*a);
        if(!image) {
          g.globalAlpha*=fade(15000,56000);
          g.drawImage(cache.get('dust'),-a,-a,2*a,2*a);
        }
        g.restore();
      }
      if(a<62*dpr) {
        g.globalAlpha*=1-refinement(a/dpr,25,62);
        glow(g,u,t,dpr*11,other?'#93ddff':'#ffe29e');
      }
    }
    neighbourhood(g,x,y,w,h,step,dpr,s);
    for(const b of cosmos.clouds) {
      const u=px(b),t=py(b),orion=b===objects.orion;
      const a=(orion?50:11.5)*ly/step;
      if(a<.23*dpr || !visible(u,t,a+8*dpr)) continue;
      const photo=a>4*dpr && photograph(b,orion?'assets/space/PIA16684.webp?v=9113790e8758':'assets/space/PIA13121.webp?v=ddc1b2580745');
      g.globalAlpha=refinement(a/dpr,.23,1.5);
      if(photo) {
        const h=a*photo.height/photo.width;
        g.drawImage(photo,u-a,t-h,2*a,2*h);
      }
      if(!photo || a<19*dpr) {
        g.globalAlpha*=photo?1-refinement(a/dpr,6,19):1;
        glow(g,u,t,Math.max(a,9*dpr),orion?'#f88890':'#b0e2ff');
        g.fillStyle='#ffeed5';g.fillRect(u-dpr,t-dpr,2*dpr,2*dpr);
      }
    }
    if(s<12) {
      const a=span/au;
      if(a>108 && a<4500) {
        const r=120*au/step;
        g.globalAlpha=refinement(a,108,240)*(1-refinement(a,850,4500));
        const glow=g.createRadialGradient(x,y,0,x,y,r*1.1);
        glow.addColorStop(0,'#4685bd12');glow.addColorStop(.8,'#2c638b30');
        glow.addColorStop(.89,'#629cb859');glow.addColorStop(1,'#17486800');
        g.fillStyle=glow;g.fillRect(x-1.1*r,y-1.1*r,r*2.2,r*2.2);
      }
      const beltOpacity=refinement(a,28,108)*(1-refinement(a,380,3600))*.78;
      const cloudOpacity=refinement(a,800,9800)*(1-fade(1,9))*.79;
      for(let i=0;i<2900;i++) {
        const k=terrain.hash(i,73),belt=i<660;
        const r=belt?31+19*(k&65535)/65536:2100+95000*((k&65535)/65536)**1.39;
        const z=2*(k>>>16)/65536-1;
        const d=r*au/step*(belt?1:Math.sqrt(1-z*z)),t=k*.00007;
        const u=x+d*Math.cos(t),v=y+d*Math.sin(t);
        if(!visible(u,v,2)) continue;
        const size=dpr*(.58+(k%17)*.055);
        // Avoid piling hundreds of unresolved comets onto the Sun.
        g.globalAlpha=belt?beltOpacity:cloudOpacity*Math.min(1,d/(8*dpr));
        g.fillStyle=belt?'#b4d7fc':'#acbddc';g.fillRect(u,v,size,size);
      }
    }
    // Let the Sun become an ordinary point of light and then disappear
    // into the stellar background. The locator survives independently.
    const local=1-fade(.008,5);
    const sunlight=refinement(span,78*au,cosmos.start)*(1-fade(28,220));
    if(sunlight && visible(x,y,21*dpr)) {
      g.globalAlpha=sunlight;
      glow(g,x,y,dpr*(5+16*local),'#ffbb65');
      g.fillStyle='#ffe3a2';g.beginPath();g.arc(x,y,dpr*(1.1+2.2*local),0,tau);g.fill();
    }
    if(span<cosmos.start) {g.restore();return;}
    for(const mark of cosmos.markers(span)) {
      if(mark===objects.milkyWay || mark===objects.andromeda || cosmos.clouds.includes(mark)) continue;
      const u=px(mark),t=py(mark);
      if(!visible(u,t,18*dpr)) continue;
      if(mark===objects.proxima || mark===objects.barnard) {
        g.globalAlpha=1-fade(29,68);
        glow(g,u,t,5*dpr,'#ff6832');
        g.beginPath();g.arc(u,t,dpr,0,tau);
        g.fillStyle='#ffb67e';g.fill();
      } else {
        locator(g,u,t,dpr,mark.topic==='solar'?fade(.25,3)*(1-fade(320000,500000)):1);
      }
    }
    g.restore();
  };
}
