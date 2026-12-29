// A longitudinal specimen from the ventricular wall. Use the same
// 2.2 µm repeat for the bands, the Z discs and the filament ends.
function cardiacMuscle(scenes,blood,matter) {
  for(const key of microKeys) scenes[key].trail=['Heart','Heart muscle'];
  scenes.cardiomyocyte.trail=['Heart','Heart muscle'];
  scenes.myofibril.trail=['Heart muscle','Cardiac muscle cell'];
  scenes.sarcomere.trail=['Cardiac muscle cell','Myofibril'];
  for(const key of ['thinFilament','myosin']) scenes[key].trail=['Myofibril','Sarcomere'];
  const cells=sampledDrawing(1152,(c,n)=>{
    const random=sampleRandom(74);
    c.scale(n/396,n/396);
    c.fillStyle='#ffcf99';c.fillRect(0,0,396,396);
    for(let i=0;i<396/row;i++) {
      const y=i*row,offset=random()*99;
      const ends=Array.from({length:5},(_,j)=>offset+j*99+(j%4?(random()-.5)*18:0));
      const edge=x=>y+2.6*Math.sin(x*Math.PI/99+i);
      for(let j=0;j<4;j++) {
        const x=ends[j],length=ends[j+1]-x,top=edge(x),bottom=edge(x+length);
        const nx=length*(.38+.24*random()),ny=4*random()-2,tilt=(random()-.5)*.24;
        const bulge=2+2*random();
        const colour=['#be4346','#cc5550','#dc6960','#cf5149'][Math.floor(random()*4)];
        for(const a of [x,x-396]) for(const b of [0,396]) {
          if(a< -length-2 || b && i>0) continue;
          c.save();c.translate(a,b+top);c.transform(1,(bottom-top)/length,0,1,0,0);
          c.beginPath();c.moveTo(0,-10);
          c.bezierCurveTo(length*.27,-10-bulge,length*.72,-9,length,-10);
          c.lineTo(length-2,-2);
          c.lineTo(length+2,2);c.lineTo(length,10);
          c.bezierCurveTo(length*.68,10+bulge,length*.3,9,0,10);c.lineTo(2,2);
          c.lineTo(-2,-2);c.closePath();c.fillStyle=colour;c.fill();
          c.strokeStyle='#71293e';c.lineWidth=.9;c.stroke();
          c.fillStyle='#ffe0b864';
          for(let t=-8;t<10;t+=2) c.fillRect(1,t,length-3,.31);
          c.fillStyle='#693048';c.beginPath();c.ellipse(nx,ny,8.5,3.8,tilt,0,2*Math.PI);c.fill();
          c.fillStyle='#b87385';c.beginPath();c.ellipse(nx-1,ny-1,6,1.3,tilt,0,2*Math.PI);c.fill();
          c.restore();
        }
      }
    }
  });
  // The bands curve gently across the bundle. Keep each pair of
  // filaments together, with the boundary 4 nm above the thin filament.
  // Both the overview and the close-up repeat after 500 rows (22 µm).
  const offsets=Array.from({length:500},(_,j)=>{
    const t=j*2*Math.PI/500;
    return 156*Math.sin(2*t)+68*Math.sin(5*t)+34*Math.sin(9*t)+13*Math.sin(16*t);
  });
  const phase=j=>offsets[repeatOffset(j,500)];
  const striations=sampledDrawing(1024,(c,n)=>{
    const rand=sampleRandom(504);
    c.scale(n/22,n/22);
    c.fillStyle='#f7c09a';c.fillRect(0,0,22,22);
    // Each strip contains 25 pairs. Change the tint and the highlights
    // between bundles without changing the filament spacing.
    for(let j=0;j<20;j++) {
      const y=j*1.1;
      for(let i=0;i<=10;i++) {
        const x=i*2.2+.55;
        function band(offset,width,colour) {
          c.beginPath();
          for(const sign of [-1,1]) for(let m=0;m<=25;m++) {
            const l=sign<0?m:25-m;
            c.lineTo(x+offset+sign*width/2+phase(25*j+l)*.001,y+.044*l);
          }
          c.fillStyle=colour;c.fill();
        }
        band(0,1.6,['#b9444c','#c64d48','#ca5648','#b83e49'][Math.floor(rand()*4)]);
        band(0,.2,'#e4846c');
        band(0,.046,'#8c3444');
        band(-1.1,.08,'#642842');
        c.fillStyle='#ffe2aa3a';
        for(let l=0;l<25;l+=2) c.fillRect(x-.8+phase(25*j+l)*.001,y+.044*l,1.6,.024);
      }
    }
  });
  // Longitudinal section, in µm. A capillary fits between adjacent
  // muscle fibres. Shorter paths across the section feed and drain it.
  const row=33,half=row/2,step=320;
  const trunk=(i,y)=>step*(i-.5)+13*Math.sin(y/103+i*3.1)+5*Math.sin(y/53);
  const mid=(j,x)=>j*row+half+2.3*Math.sin(x/49+j*1.9)+.8*Math.sin(x/16-j*3.1);
  const radius=i=>i%2?34:25;
  const kind=i=>i%2?'venule':'arteriole';
  const capPoint=q=>({x:q.x,y:q.y-half*1e-6});
  // Both trunk anchors differ by whole repeats of the 80 µm cell
  // sample. Give their central red cells the same protein origin too.
  const trunkPoint=(q,i=Math.floor(q.x*1e6/step)+1)=>({x:q.x-step*(i-.5)*1e-6,y:q.y});
  function vessel(q,margin=0) {
    const x=q.x*1e6,y=q.y*1e6,i=Math.floor(x/step)+1;
    if(Math.abs(x-trunk(i,y))+margin<radius(i)) return kind(i);
    if(Math.abs(y-mid(Math.floor(y/row),x))+margin<4) return 'cardiacCapillary';
  }
  // The blood renderer accepts a local iterator. Use a single file of
  // cells in the capillaries and the usual packed sample in larger tubes.
  function file(q,r,visit) {
    const d=r+6;
    for(let j=Math.ceil((q.y-d)/row);j<=(q.y+d)/row;j++) {
      const offset=3*Math.sin(j*23);
      for(let i=Math.ceil((q.x-offset-d)/11);i<=(q.x-offset+d)/11;i++) {
        const x=i*11+offset+1.17*Math.sin(i*17+j*31);
        const t=Math.sin(i*37+j*45);
        visit({x,y:mid(j,x)-half,a:.22*t,r:3.85,b:3.4+.31*t});
      }
    }
  }
  function vessels(c,q,px,dpr) {
    const k=1e-6*dpr/px,scale=1e-6/px;
    if(scale<=.14) return;
    const {width:w,height:h}=c.canvas;
    const x=q.x*1e6,y=q.y*1e6,rx=w/(2*k),ry=h/(2*k);
    const left=x-rx,right=x+rx,top=y-ry,bottom=y+ry;
    // Build both sides of each visible ribbon from the same functions
    // as the picker. Subtract the origin before scaling at high zoom.
    function ribbon(path,f,start,end,r,vertical) {
      const n=Math.max(1,Math.ceil((end-start)/16));
      for(const sign of [-1,1]) for(let i=0;i<=n;i++) {
        const t=start+(end-start)*(sign<0?i:n-i)/n;
        const u=f(t)+sign*r;
        path.lineTo(vertical?u-x:t-x,vertical?t-y:u-y);
      }
      path.closePath();
    }
    function draw(path,edge,colour,bloodPoint,visit) {
      c.save();c.setTransform(k,0,0,k,w/2,h/2);
      c.globalAlpha=visit?refinement(scale,.2,.44):refinement(scale,.14,.37);
      c.strokeStyle=edge;c.lineWidth=visit?2.5:8;c.stroke(path);
      c.fillStyle=colour;c.fill(path);
      if(scale>.84) {
        c.clip(path);c.globalAlpha=refinement(scale,.84,3.8);
        blood.paint(c,bloodPoint,px,dpr,visit);
      }
      c.restore();
    }
    if(scale>.2) {
      const path=new Path2D();
      for(let j=Math.ceil((top-half-6)/row);j<=(bottom-half+6)/row;j++) {
        const sub=new Path2D();
        ribbon(sub,u=>mid(j,u),left-3,right+3,4,false);path.addPath(sub);
      }
      draw(path,'#70334a','#a34759',capPoint(q),file);
    }
    for(let i=Math.ceil((left-57)/step+.5);i<=(right+57)/step+.5;i++) {
      const path=new Path2D();
      ribbon(path,u=>trunk(i,u),top-6,bottom+6,radius(i),true);
      draw(path,i%2?'#4f3658':'#7a2039',i%2?'#675381':'#b51c30',trunkPoint(q,i));
    }
  }
  const wrap=(t,period)=>t-period*Math.round(t/period);
  const actinPoint=q=>({x:q.x+.082e-9,y:q.y+.928e-9});
  const liquid=terrain.scene('water','Water between filaments','Myofibril','Sarcomere');
  function filament(q,px,context) {
    const x=wrap(q.x*1e9-550-phase(Math.floor((q.y*1e9+4)/44)),2200),y=wrap(q.y*1e9,44);
    if(Math.abs(y)<3.6 && Math.abs(x)>=100 && Math.abs(x)<=1080)
      return context || px>9e-12 ? scenes.thinFilament :
        materials.inspect('actin',actinPoint(q),5,scenes.thinFilament);
    const i=Math.round(x/14.5),u=x-i*14.5,v=y+(y<0?44:0);
    const dx=Math.sign(i)*5,dy=i%2?-8:8,b=v-(i%2?16:28);
    const t=Math.max(0,Math.min(1,(u*dx+b*dy)/89));
    const head=Math.abs(i)>=7 && Math.abs(i)<=54 && Math.hypot(u-t*dx,b-t*dy)<=2.8;
    if(head || Math.abs(y)>=15 && Math.abs(x)<=800)
      return context || px>9e-12 ? scenes.myosin : matter.inspect('myosin',q,scenes.myosin);
    if(px>=1e-9/30) return scenes.sarcomere;
    return context ? liquid : water.inspect(q,px<water.pickPixel?5:4,liquid);
  }
  function inspect(q,span,px,context) {
    if(span>.0025 || px>4e-6) return scenes.myocardium;
    const key=vessel(q);
    if(key) {
      const narrow=key==='cardiacCapillary',point=narrow?capPoint(q):trunkPoint(q),visit=narrow?file:undefined;
      if(context && span>(narrow?.00024:.0011)) return scenes.myocardium;
      if(px>1e-6) return scenes[key];
      return context ? blood.context(point,span,scenes[key],visit) : blood.inspect(point,px,scenes[key],visit);
    }
    if(span>(context ? .00031 : .0019)) return scenes.myocardium;
    if(span>(context?24e-6:63e-6)) return scenes.cardiomyocyte;
    if(span>(context?4e-6:12e-6)) return scenes.myofibril;
    if(span>(context?200e-9:1.55e-6)) return scenes.sarcomere;
    return filament(q,px,context);
  }
  // At low magnification tens of thousands of heads share a single
  // 2200 × 44 nm repeat. Use the same geometry for the close-up mask.
  function motorRow(motors,x,y,reach) {
    for(let u=Math.max(-54,Math.ceil((-reach-x-10)/14.5));u<=Math.min(54,(reach-x+10)/14.5);u++) {
      if(Math.abs(u)<7) continue;
      const a=x+14.5*u,b=y+(u%2?16:28),t=b+(u%2?-8:8);
      const dx=Math.sign(u)*5,dy=t-b,n=-2.8/Math.hypot(dx,dy);
      // Fill and clip close these subpaths implicitly. Explicit closePath
      // can make Chrome rescan the growing path for every head.
      motors.moveTo(a-dy*n,b+dx*n);motors.lineTo(a+dx-dy*n,t+dx*n);
      motors.lineTo(a+dx+dy*n,t-dx*n);motors.lineTo(a+dy*n,b-dx*n);
      for(const [x,y] of [[a,b],[a+dx,t]]) {
        motors.moveTo(x+2.8,y);motors.arc(x,y,2.8,0,2*Math.PI);
      }
    }
  }
  const motorTile=sampledDrawing(4400,(g,n)=>{
    g.scale(n/2200,n/2200);
    const path=new Path2D();
    motorRow(path,1100,0,2200);
    g.fillStyle='#cf4951';g.fill(path);
  },1100,44/2200);
  // Draw only the rows intersecting the camera. The two halves of
  // a thick filament have opposite polarity about the central bare zone.
  function filaments(c,q,px,dpr) {
    const k=1e-9*dpr/px,w=c.canvas.width,h=c.canvas.height;
    const sy=wrap(q.y*1e9,22000);
    const reach=w/(2*k),vertical=h/(2*k);
    c.fillStyle='#f7c09a';c.fillRect(0,0,w,h);
    const sticks=new Path2D(),motors=new Path2D(),thin=new Path2D();
    const beads=refinement(1e-9/px,.86,2.4);
    c.save();c.translate(w/2,h/2);c.scale(k,k);
    const bands=[],discs=new Path2D(),centres=new Path2D();
    for(let j=Math.ceil((sy-vertical-40)/44);j<=(sy+vertical+4)/44;j++) {
      const sx=wrap(q.x*1e9-550-phase(j),2200),y=44*j-sy;
      if(k>.25 && k<=1) bands.push({sx,top:y-4});
      for(let i=Math.ceil((sx-reach-1140)/2200);i<=(sx+reach+1140)/2200;i++) {
        const x=2200*i-sx;
        discs.rect(x-1130,y-4,60,44);
        centres.rect(x-12,y-4,24,44);
        sticks.rect(x-800,y+15,1600,14);
        for(const sign of [-1,1]) {
          const left=x+(sign<0?-1080:100),right=left+980;
          thin.rect(left,y-3.6,980,7.2);
          if(beads) {
            for(let u=left+Math.max(0,Math.ceil((-reach-left-3)/2.75))*2.75;u<Math.min(right,reach+3);u+=2.75) {
              c.beginPath();c.arc(u,y+1.1*Math.cos((u-left)*1.06),2.55,0,2*Math.PI);
              c.fillStyle='#25747c';c.fill();
              c.beginPath();c.arc(u-.48,y-.58+1.1*Math.cos((u-left)*1.06),1.41,0,2*Math.PI);
              c.fillStyle='#77cdc0';c.fill();
            }
          }
        }
        if(k>1) motorRow(motors,x,y,reach);
      }
    }
    c.fillStyle='#863452';c.fill(discs);
    c.fillStyle='#b2575b';c.fill(centres);
    c.fillStyle='#a62f49';c.fill(sticks);
    if(k>1) {c.fillStyle='#cf4951';c.fill(motors);}
    if(bands.length) {
      const tile=motorTile(2200*k),pattern=c.createPattern(tile,'repeat'),scale=2200/tile.width;
      for(const {sx,top} of bands) {
        pattern.setTransform(new DOMMatrix([scale,0,0,scale,-sx-1100,-sy]));
        c.fillStyle=pattern;c.fillRect(-reach,top,2*reach,44);
      }
    }
    c.globalAlpha*=1-beads;c.fillStyle='#26646c';c.fill(thin);
    c.restore();
    if(px<1e-9/30) {
      // The three masks share their origins with filament(). Water is
      // the sample in the spaces and at the unresolved cross-links.
      drawWater(c,{min:{x:q.x-reach*1e-9,y:q.y-vertical*1e-9},pixel:px},dpr);
      sticks.addPath(motors);
      c.save();c.setTransform(k,0,0,k,w/2,h/2);c.clip(sticks);
      matter.paint(c,'myosin',q,px,dpr);c.restore();
      c.save();c.setTransform(k,0,0,k,w/2,h/2);c.clip(thin);c.resetTransform();
      c.fillStyle='#193c49';c.fillRect(0,0,w,h);c.restore();
    }
    if(materials.atomOpacity(px)) {
      const a=actinPoint(q);
      c.save();c.setTransform(k,0,0,k,w/2,h/2);c.clip(thin);c.resetTransform();
      materials.field('actin').paint(c,{min:{x:a.x-reach*1e-9,y:a.y-vertical*1e-9},pixel:px},dpr,
        pat=>{c.fillStyle=pat;c.fillRect(0,0,w,h);});
      c.restore();
    }
  }
  function paint(c,q,px,dpr) {
    const k=1e-6/px,point={x:q.x*1e6,y:q.y*1e6};
    // When the whole frame fits inside one lumen, skip the muscle,
    // filament texture and clipping paths underneath it.
    const margin=.6*Math.hypot(c.canvas.width,c.canvas.height)/(k*dpr);
    if(margin<34) {
      const key=vessel(q,margin);
      if(key==='cardiacCapillary') return blood.paint(c,capPoint(q),px,dpr,file);
      if(key) return blood.paint(c,trunkPoint(q),px,dpr);
    }
    c.save();c.resetTransform();
    if(k<14) {
      c.globalAlpha=refinement(k,.038,.39);
      tissuePattern(c,cells,396,k*dpr,point);
    }
    if(k>2 && k<240) {
      c.globalAlpha=refinement(k,2,14);
      tissuePattern(c,striations,22,k*dpr,point);
    }
    if(k>82) {
      c.globalAlpha=refinement(k,82,240);
      filaments(c,q,px,dpr);
    }
    vessels(c,q,px,dpr);
    c.restore();
  }
  // Share the contractile apparatus, not the cardiac nuclei, branching
  // or vascular pattern, with a longitudinal view of a skeletal fibre.
  function skeletal(q,span,px,context) {
    if(span>(context?4e-6:12e-6))
      return {...scenes.myofibril,trail:['Muscle fascicle','Skeletal muscle fibre']};
    if(span>(context?200e-9:1.55e-6))
      return {...scenes.sarcomere,trail:['Skeletal muscle fibre','Myofibril']};
    return filament(q,px,context);
  }
  function paintSkeletal(c,q,px,dpr) {
    const k=1e-6/px;
    if(k<=5) return;
    c.save();c.resetTransform();
    if(k<240) {
      c.globalAlpha=refinement(k,5,21);
      tissuePattern(c,striations,22,k*dpr,{x:q.x*1e6,y:q.y*1e6});
    }
    if(k>82) {
      c.globalAlpha=refinement(k,82,240);
      filaments(c,q,px,dpr);
    }
    c.restore();
  }
  return {paint,inspect,skeletal,paintSkeletal};
}
