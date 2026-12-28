// A radial model in the disc's existing coordinates. The boundaries below
// are fractions of radius, never percentages of the planet's mass.
const interiors=(()=>{
  const zones={};
  function shell(edge,title,short,inner,outer,soft=0) {
    return {edge,title,short,inner,outer,soft};
  }
  const rock=shell(1,'Rocky mantle','A mantle of hot rock surrounds the core. The solid crust is thin compared with the mantle.','#ea8040','#76382f');
  function metal(edge,short) {
    return shell(edge,'Iron-rich core',short,'#fff2a1','#ffb438');
  }
  zones.mercury=[metal(.85,'Mercury has an unusually large metal core. It extends about 85% of the way from the centre to the surface.'),rock];
  zones.venus=[metal(.53,'Venus probably has an iron core similar in size to Earth’s. We know little about its physical state.'),rock];
  zones.mars=[metal(.50,'Iron dominates the core of Mars. It also contains lighter elements such as sulfur.'),rock];
  zones.sun=[
    shell(.21,'Hydrogen fusion','In the hottest part of the Sun, hydrogen nuclei combine to make helium and release energy.','#fffdea','#fff394',.04),
    shell(.71,'Radiative zone','Light carries energy through this dense mixture of hydrogen and helium. Photons are scattered or absorbed and re-emitted many times.','#ffcd48','#f1741e',.04),
    shell(1,'Hydrogen and helium','Hot plasma rises, cools and sinks. These currents carry energy towards the visible surface. Most of the plasma is hydrogen and helium.','#cb461b','#ffac30')
  ];
  const hydrogen=shell(1,'Hydrogen and helium','This layer is mostly hydrogen with some helium. The gas becomes a dense fluid as pressure increases.','#89513f','#e6bd84');
  function metallic(edge) {
    return shell(edge,'Metallic hydrogen','Extreme pressure allows electrons to move freely through liquid hydrogen. The fluid conducts electricity like a metal.','#37526e','#91c8d2',.045);
  }
  zones.jupiter=[
    shell(.39,'Diffuse core','Gravity measurements suggest that heavier elements mix with hydrogen over a large part of Jupiter’s interior. There is no clear edge to the core.','#ffc572','#ad7562',.14),
    metallic(.83),hydrogen
  ];
  zones.saturn=[
    shell(.32,'Heavy elements','Rock and metal are concentrated towards the centre of Saturn. How far these materials mix into the surrounding hydrogen is uncertain.','#ffdf8d','#bb7152',.09),
    metallic(.62),hydrogen
  ];
  const fluid=shell(.8,'Water-rich fluid','One model puts much of the water, ammonia and methane in a hot, dense mixture deep inside the planet. The proportions of rock and water are uncertain.','#195485','#49c3c4',.07);
  const air=shell(1,'Hydrogen and helium','Hydrogen and helium make up most of the atmosphere. A smaller amount of methane absorbs red light.','#256595','#a0e8ed');
  const core=shell(.23,'Rocky core','In this model, dense rocky material collects at the centre. Other models mix more of the rock into the layers above it.','#ffdfa0','#d38056',.04);
  zones.uranus=[core,fluid,air];
  zones.neptune=[core,fluid,air];
  const caveat='The interior is a simplified model. Colours distinguish materials or regions. Layer thicknesses are approximate, especially in the giant planets.';
  // A chord uncovers a cross-section at the existing physical radius.
  // Leave part of the surface visible, even at the last zoom stop.
  function reveal(body,span) {
    return zones[body.topic] && span ? 1-refinement(span/body.r,1.32,2.55) : 0;
  }
  const boundary=t=>1-1.48*t;
  function at(body,p) {
    const t=reveal(body,p.site.span);
    if(!t || p.x-body.x<body.r*boundary(t)) return;
    const d=distanceFrom(p,body)/body.r;
    const layer=zones[body.topic].find(q=>d<=q.edge);
    if(!layer) return;
    const article=fieldGuide.get(body.topic);
    return {...terrain.scene(body.topic,layer.title,'Solar System',body.title),
      article:{...article,short:layer.short,model:caveat},interior:true};
  }
  function* labels(body,site) {
    if(!reveal(body,site.span)) return;
    let start=0;
    for(const layer of zones[body.topic]) {
      const r=start?(start+layer.edge)/2:0;
      for(const angle of [-1.34,1.8,.18,3.32]) {
        yield {site,x:body.x+body.r*r*Math.cos(angle),y:body.y+body.r*r*Math.sin(angle),title:layer.title};
        if(!r) break;
      }
      start=layer.edge;
    }
  }
  // One cached painting, shared by all magnifications. Keep soft
  // boundaries for pressure changes and mixtures in the giant planets.
  let last,image;
  function paint(body) {
    if(body===last) return image;
    const canvas=document.createElement('canvas'),s=640;
    canvas.width=canvas.height=2*s;
    const c=canvas.getContext('2d');
    c.translate(s,s);c.scale(s,s);
    const layers=zones[body.topic];
    const g=c.createRadialGradient(0,0,0,0,0,1);
    let start=0;
    for(const layer of layers) {
      g.addColorStop(start,layer.inner);
      g.addColorStop(layer.edge-layer.soft,layer.outer);
      start=layer.edge+layer.soft;
    }
    c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.fill();c.clip();
    // Fine, broken strokes follow the curvature of the shells.
    for(let i=0;i<1900;i++) {
      const h=terrain.hash(i,118),a=(h&65535)*Math.PI/32768;
      const r=Math.sqrt((h>>>16)/65536);
      c.strokeStyle=i%2?'#fffad51a':'#60182f11';
      c.lineWidth=.001+(h%11)*.00057;
      c.beginPath();c.arc(0,0,r,a,a+.015+.18*(i%13)/13);c.stroke();
    }
    if(body===worlds.sun) {
      c.strokeStyle='#ffec8966';c.lineWidth=.004;
      for(let i=0;i<54;i++) {
        c.rotate(Math.PI/27);
        const t=.75+.024*Math.sin(i*28),s=.96+.02*Math.cos(i*13);
        c.beginPath();c.moveTo(.01,t);
        c.bezierCurveTo(.058,t,.065,s,.012,s);
        c.bezierCurveTo(-.06,s,-.048,t+.01,-.003,t+.014);
        c.stroke();
      }
    }
    image=canvas;last=body;
    return image;
  }
  function draw(g,b,span,x,y,r) {
    const t=reveal(b,span);
    if(!t) return;
    const cut=boundary(t)*r,h=Math.sqrt(Math.max(0,r*r-cut*cut));
    g.save();g.translate(x,y);
    g.beginPath();g.rect(cut,-r,r-cut,2*r);g.clip();
    g.drawImage(paint(b),-r,-r,2*r,2*r);
    g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.clip();
    const shade=g.createLinearGradient(cut,0,cut+.07*r,0);
    shade.addColorStop(0,'#1b16376b');shade.addColorStop(1,'#1b163700');
    g.fillStyle=shade;g.fillRect(cut,-h,.07*r,2*h);
    g.fillStyle='#ffeecaaf';g.fillRect(cut,-h,Math.max(1,r*.005),2*h);
    g.restore();
  }
  return {at,labels,draw,reveal,caveat,has:b=>Object.hasOwn(zones,b.topic)};
})();
