// A longitudinal specimen from the ventricular wall. Use the same
// 2.2 µm repeat for the bands, the Z discs and the filament ends.
function cardiacMuscle(scenes) {
  scenes.cardiomyocyte.trail=['Heart','Heart muscle'];
  scenes.myofibril.trail=['Heart muscle','Cardiac muscle cell'];
  scenes.sarcomere.trail=['Cardiac muscle cell','Myofibril'];
  for(const key of ['thinFilament','myosin']) scenes[key].trail=['Myofibril','Sarcomere'];
  const cells=sampledDrawing(1152,(c,n)=>{
    const random=sampleRandom(74);
    c.scale(n/396,n/396);
    c.fillStyle='#ffcf99';c.fillRect(0,0,396,396);
    for(let i=0;i<18;i++) {
      const y=i*22,offset=random()*99;
      const edge=x=>y+2.6*Math.sin(x*Math.PI/99+i);
      for(let j=0;j<4;j++) {
        const x=offset+j*99,top=edge(x),bottom=edge(x+99);
        const colour=['#be4346','#cc5550','#dc6960','#cf5149'][Math.floor(random()*4)];
        for(const a of [x,x-396]) for(const b of [0,396]) {
          if(a< -100 || b && i>0) continue;
          c.save();c.translate(a,b+top);c.transform(1,(bottom-top)/99,0,1,0,0);
          c.beginPath();c.moveTo(0,-10);c.lineTo(99,-10);c.lineTo(97,-2);
          c.lineTo(101,2);c.lineTo(99,10);c.lineTo(0,10);c.lineTo(2,2);
          c.lineTo(-2,-2);c.closePath();c.fillStyle=colour;c.fill();
          c.strokeStyle='#71293e';c.lineWidth=.9;c.stroke();
          c.fillStyle='#ffe0b864';
          for(let t=-8;t<10;t+=2) c.fillRect(1,t,96,.31);
          c.fillStyle='#693048';c.beginPath();c.ellipse(47,0,8.5,3.8,0,0,2*Math.PI);c.fill();
          c.fillStyle='#b87385';c.beginPath();c.ellipse(46,-1,6,1.3,0,0,2*Math.PI);c.fill();
          c.restore();
        }
      }
    }
  });
  const striations=sampledDrawing(768,(c,n)=>{
    c.scale(n/22,n/22);
    c.fillStyle='#f7c09a';c.fillRect(0,0,22,22);
    for(let j=0;j<=20;j++) {
      const y=j*1.1-.528;
      for(let i=0;i<=10;i++) {
        const x=i*2.2+.55;
        c.fillStyle=(j%20)%3?'#bf4745':'#cf6152';c.fillRect(x-.8,y,1.6,1.03);
        c.fillStyle='#e4846c';c.fillRect(x-.1,y,.2,1.03);
        c.fillStyle='#8c3444';c.fillRect(x-.023,y,.046,1.03);
        c.fillStyle='#642842';c.fillRect(x-1.14,y,.08,1.03);
        c.fillStyle='#ffe2aa3a';
        for(let l=0;l<12;l++) c.fillRect(x-.8,y+.088*l,1.6,.024);
      }
    }
  });
  const wrap=(t,period)=>t-period*Math.round(t/period);
  const actinPoint=q=>({x:q.x+.082e-9,y:q.y+.928e-9});
  function filament(q) {
    const x=Math.abs(wrap(q.x*1e9-550,2200)),y=Math.abs(wrap(q.y*1e9,44));
    if(y<3.6 && x>=100 && x<=1080) return 'thinFilament';
    if(y>14 && x<=800) return 'myosin';
    return 'sarcomere';
  }
  function inspect(q,span,px,context) {
    if(span>(context ? .00031 : .0019)) return scenes.myocardium;
    if(span>(context?24e-6:63e-6)) return scenes.cardiomyocyte;
    if(span>(context?4e-6:12e-6)) return scenes.myofibril;
    if(span>(context?200e-9:1.55e-6)) return scenes.sarcomere;
    const topic=filament(q),host=scenes[topic];
    return context || topic!=='thinFilament' || px>9e-12 ? host :
      materials.inspect('actin',actinPoint(q),5,host);
  }
  // Draw only the rows intersecting the camera. The two halves of
  // a thick filament have opposite polarity about the central bare zone.
  function filaments(c,q,px,dpr) {
    const k=1e-9*dpr/px,w=c.canvas.width,h=c.canvas.height;
    const sx=wrap(q.x*1e9-550,2200),sy=wrap(q.y*1e9,44);
    const reach=w/(2*k),vertical=h/(2*k);
    c.fillStyle='#f7c09a';c.fillRect(0,0,w,h);
    const sticks=new Path2D(),motors=new Path2D(),thin=new Path2D();
    const beads=refinement(1e-9/px,.86,2.4);
    c.save();c.translate(w/2,h/2);c.scale(k,k);
    for(let i=Math.ceil((sx-reach-1140)/2200);i<=(sx+reach+1140)/2200;i++) {
      const x=2200*i-sx;
      c.fillStyle='#863452';c.fillRect(x-1130,-vertical,60,2*vertical);
      c.fillStyle='#b2575b';c.fillRect(x-12,-vertical,24,2*vertical);
      for(let j=Math.ceil((sy-vertical-42)/44);j<=(sy+vertical+4)/44;j++) {
        const y=44*j-sy;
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
        if(k>.25) for(let u=Math.max(-54,Math.ceil((-reach-x-10)/14.5));u<=Math.min(54,(reach-x+10)/14.5);u++) {
          if(Math.abs(u)<7) continue;
          const a=x+14.5*u,b=y+(u%2?16:28),t=b+(u%2?-8:8);
          motors.moveTo(a,b);motors.lineTo(a+Math.sign(u)*5,t);
        }
      }
    }
    c.fillStyle='#a62f49';c.fill(sticks);
    c.strokeStyle='#cf4951';c.lineJoin=c.lineCap='round';c.lineWidth=5.6;c.stroke(motors);
    c.globalAlpha*=1-beads;c.fillStyle='#26646c';c.fill(thin);
    c.restore();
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
    c.restore();
  }
  return {paint,inspect,minSpan:q=>filament(q)==='thinFilament'?0:5e-8};
}
