// Anterior view. The person's left is on the reader's right.
// The thorax stays in the garment's millimetre frame. At the
// specimens we subtract the anchor in metres before changing units.
function chestSample() {
  const shape=d=>new Path2D(d);
  const lungs=shape('M-54 -528 Q-44 -599 -79 -599 C-146 -597 -170 -482 -172 -396 Q-172 -361 -150 -374 Q-106 -397 -68 -390 C-48 -388 -74 -466 -54 -528Z M-15 -527 Q-24 -603 13 -600 C81 -591 104 -481 102 -396 Q103 -358 84 -374 Q49 -397 18 -390 Q-5 -385 17 -438 Q28 -492 -15 -527Z');
  const heart=heartPlate(),body=anatomyPlate();
  const bloodKeys=new Set([...chamberKeys,...vesselKeys,'coronary']);
  const valves=new Set(valveKeys);
  const airway=shape('M-33 -610 L-33 -534 Q-33 -524 -44 -519 L-89 -490 M-33 -530 Q-28 -522 -15 -517 L27 -500');
  const pen=document.createElement('canvas').getContext('2d');
  const scenes={};
  for(const [key,name] of chestViews) scenes[key]=terrain.scene(key,name,'Person','Chest');
  for(const key of [...bloodKeys,...valves,'myocardium']) scenes[key].trail=['Person','Heart'];
  for(const key of bodyKeys) scenes[key].trail=['Person','Human anatomy'];
  const kidney=kidneySection(scenes,pen);
  for(const key of renalKeys) scenes[key].trail=['Human anatomy','Kidney'];
  for(const key of ['glomerulus','bowmanCapsule','renalTubule']) scenes[key].trail=['Kidney','Renal cortex'];
  scenes.anatomy.trail=['Garden','Person'];
  scenes.chest.trail=['Person','Human anatomy'];
  const blood=bloodSample(),matter=anatomyMatter(),muscle=cardiacMuscle(scenes,blood,matter);
  const tissue=tissueSamples(matter,muscle,blood),cells=bloodCells(scenes,matter,tissue);
  const origins=new Map();
  for(const [key,,x,y] of [...anatomyViews,...renalViews]) origins.set(key,{x,y});
  for(const [key,,point] of chestViews) if(valves.has(key))
    origins.set(key,{x:(point.x-picnic.x)*1000,y:(point.y-picnic.y)*1000});
  let sacs;
  const lung=()=>sacs??=lungSample(blood);
  // Scale anatomy with its owner but keep cells and molecules in metres.
  function rel(p,anchor) {
    const centre=p.body.point(anchor);
    return {x:p.x-centre.x,y:p.y-centre.y};
  }
  const fluid=(key,p)=>key==='kidney'?kidney.fluid(p):undefined;
  const oxygen=water.molecules[0];
  const molecule=f=>({x:f.x+oxygen.x*1e-9,y:f.y+oxygen.y*1e-9});
  const mm=p=>({x:p.xMM,y:p.yMM});
  function region(p,span=p.site.span/p.body.scale) {
    const {x,y}=mm(p);
    if(Math.abs(x)>500 || Math.abs(y)>880) return;
    if(x< -175 || x>105 || y< -621 || y> -360) return body.at(x,y);
    const key=heart.at(x,y,span);
    if(key) return key;
    if(inAirway(p,19)) return y< -530?'trachea':'mainBronchus';
    if(pen.isPointInPath(lungs,x,y)) return 'lung';
    return body.at(x,y)??'chest';
  }
  const visible=p=>(p.site.anatomy??anatomyOpacity(p.site.span))>=.5;
  const drawAir=airRenderer();
  const airwayWidth=8;
  function inAirway(p,width) {
    pen.lineWidth=width;pen.lineCap='round';
    return pen.isPointInStroke(airway,p.xMM,p.yMM);
  }
  const airOxygen=air.molecules.find(m=>m.gas.symbol==='O').atoms[0];
  function sample(p,key) {
    if(!key || p.site.span>.002 || bloodKeys.has(key) || key==='myocardium' || key==='lung') return;
    let host=scenes[key],limit=.001;
    if(key==='trachea' || key==='mainBronchus') {
      const q=rel(p,tracheaPoint);
      return {host,q:{x:q.x+airOxygen.x*1e-9,y:q.y+airOxygen.y*1e-9},alpha:1-refinement(p.site.span,3e-6,9e-6),material:'air'};
    }
    if(key==='kidney') {
      host=kidney.inspect(p,false);
      if(host.topic!=='renalPelvis' && host.topic!=='renalPyramid') limit=12e-6;
    }
    const material=tissue.kind(host);
    if(!material) return;
    const alpha=1-refinement(p.site.span,limit*.5,limit*1.5);
    if(!alpha) return;
    const origin=origins.get(host.topic)??origins.get(key);
    const q={x:(p.xMM-origin.x)*p.body.scale*.001,y:(p.yMM-origin.y)*p.body.scale*.001};
    const lumen=body.lumen(key,p.xMM,p.yMM);
    return {host,q,alpha,material:lumen?'blood':material};
  }
  function inspect(p,px,context=false) {
    const span=p.site.span/p.body.scale;
    if(p.site.span>3.7 || onSurface(p)) return;
    if(!visible(p)) {
      if(!context && span>.69 && Math.hypot(p.xMM+35,p.yMM+485)<115)
        return scenes.chest;
      return;
    }
    const specimen=cells.inspect(p,px,context);
    if(specimen) return specimen;
    const key=region(p);
    if(!key) return;
    if(context && span>.78) return scenes.anatomy;
    if(!context && span>.78 && key==='coronary') return scenes.heart;
    const f=p.site.span<65e-6 && fluid(key,p);
    if(f && !f.water) return context ? blood.context(f,p.site.span,f.host,f.visit) : blood.inspect(f,px,f.host,f.visit);
    if(f && px<1e-9) {
      const liquid=terrain.scene('water','Water · H₂O','Kidney',f.host.title);
      return context ? liquid : water.inspect(molecule(f),px<water.pickPixel?5:4,liquid);
    }
    const patch=!f && sample(p,key);
    if(patch?.material==='air') return !context && px<air.pickPixel && inAirway(p,airwayWidth) ? air.inspect(patch.q,4,patch.host.title,key) : patch.host;
    if(patch && patch.alpha>=.5) return tissue.inspect(patch.host,patch.q,px,context,p.site.span,patch.material);
    if(key==='kidney') return kidney.inspect(p,context);
    if(bodyKeys.has(key)) return scenes[key];
    if(context && span>.38) return scenes.chest;
    if(context && span>.105 && span<=.38 && (bloodKeys.has(key) || valves.has(key) || key==='myocardium'))
      return scenes.heart;
    if(key==='myocardium') return muscle.inspect(rel(p,cardiacPoint),p.site.span,px,context);
    if(bloodKeys.has(key)) {
      if(key==='coronary' && span>(context ? .056 : .36)) return scenes.heart;
      const q=rel(p,coronaryPoint);
      return context ? blood.context(q,span,scenes[key]) : blood.inspect(q,px,scenes[key]);
    }
    if(key==='lung' && span<(context ? .0024 : .007)) {
      const q=rel(p,lungPoint);
      return context ? lung().context(q,span) : lung().inspect(q,px);
    }
    return scenes[key];
  }
  function illustration(c,span,centre,section,detail,view,fields) {
    const fill=(path,col)=>{c.fillStyle=col;c.fill(path);};
    const line=(path,col,width)=>{c.lineWidth=width;c.strokeStyle=col;c.stroke(path);};
    const gradient=(x,y,r,a,b,d)=>{
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,a);g.addColorStop(.75,b);g.addColorStop(1,d);return g;
    };
    c.lineJoin=c.lineCap='round';
    if(fields || span>.015 || bodyKeys.has(centre)) body.paint(c,section,fields);
    fill(lungs,'#f3bf97');line(lungs,'#633139',6);
    c.save();c.clip(lungs);
    for(const x of [-111,38]) {
      c.fillStyle=gradient(x,-496,131,'#ffd7a3','#e38778','#a34754');
      c.fillRect(x<0?-180:-33,-610,147,250);
    }
    line(shape('M-161 -490 Q-116 -475 -78 -480 M-85 -489 Q-131 -442 -164 -415 M31 -492 Q32 -457 101 -417'),'#994356',2.2);
    if(detail) detail('lung');
    c.restore();
    line(airway,'#6e3d3f',19);line(airway,'#e2af83',15);line(airway,'#f8d7b6',airwayWidth);
    for(let i=0;i<11;i++) line(shape('M-40 '+(-606+i*7)+' q7 3 14 0'),'#926456',1.8);
    heart.paint(c,span,detail,view);
  }
  // At an organ edge the centre alone cannot determine what fills
  // the frame. Resolve neighbouring fields at the same camera origin,
  // then apply them to their original paths in plate order.
  function edgeFields(c,p,px,dpr,key) {
    const {width:w,height:h}=c.canvas,k=.001*p.body.scale*dpr/px;
    const hosts=new Set([key]);
    const lumen=body.lumen(key,p.xMM,p.yMM);
    let edge=false;
    for(const i of [-1,1]) for(const j of [-1,1]) {
      const xMM=p.xMM+i*w/(2*k),yMM=p.yMM+j*h/(2*k);
      hosts.add(region({...p,xMM,yMM}));
      if(body.lumen(key,xMM,yMM)!==lumen) edge=true;
    }
    if(hosts.size===1 && !edge) return;
    const fields=new Map();
    function texture(patch,material) {
      const g=scratch(w,h);
      g.clearRect(0,0,w,h);
      tissue.paint(g,patch.host,patch.q,px,dpr,patch.alpha,material);
      return c.createPattern(g.canvas,'no-repeat');
    }
    for(const name of hosts) {
      if(!bodyKeys.has(name) || name==='kidney') continue;
      const patch=sample(p,name);
      if(!patch) continue;
      fields.set(name,{
        surface:texture(patch,tissue.kind(patch.host)),
        blood:body.hasLumen(name) && texture(patch,'blood')
      });
    }
    return fields.size ? fields : undefined;
  }
  function paint(c,p,px,dpr) {
    cells.paint(c,p,px,dpr,()=>{
      const key=region(p);
      const patch=p.site.span<.002 && !fluid(key,p) && sample(p,key);
      if(patch?.material==='air' && patch.alpha) {
        const {width:w,height:h}=c.canvas,z=.001*p.body.scale*dpr/px;
        const diameter=Math.hypot(w,h)/z;
        const full=inAirway(p,airwayWidth-diameter);
        if(!full || patch.alpha<1) plate(c,p,px,dpr);
        if(!full && !inAirway(p,airwayWidth+diameter)) return;
        // Only at an edge do we need a second canvas. Mask the gas
        // with exactly the stroke that defines the pale lumen above.
        const g=full?c:scratch(w,h);
        g.save();g.resetTransform();
        g.globalAlpha=full?patch.alpha:1;
        g.fillStyle='#29304c';g.fillRect(0,0,w,h);
        drawAir(g,{pixel:px,min:{x:patch.q.x-w*px/(2*dpr),y:patch.q.y-h*px/(2*dpr)}},dpr);
        if(!full) {
          g.globalCompositeOperation='destination-in';
          g.setTransform(z,0,0,z,w/2-p.xMM*z,h/2-p.yMM*z);
          g.lineCap='round';g.lineWidth=airwayWidth;g.stroke(airway);
          c.save();c.resetTransform();c.globalAlpha=patch.alpha;c.drawImage(g.canvas,0,0);c.restore();
        }
        g.restore();return;
      }
      if(p.site.span<.0015 && key!=='kidney' && bodyKeys.has(key)) {
        const fields=edgeFields(c,p,px,dpr,key);
        if(fields) return plate(c,p,px,dpr,fields);
      }
      if(!patch || patch.alpha<1) plate(c,p,px,dpr);
      if(patch?.alpha) tissue.paint(c,patch.host,patch.q,px,dpr,patch.alpha,patch.material);
    });
  }
  function plate(c,p,px,dpr,fields) {
    const span=p.site.span/p.body.scale,{width:w,height:h}=c.canvas;
    const k=.001*p.body.scale*dpr/px,a=mm(p),r=Math.hypot(w,h)/(2*k);
    const key=region(p);
    const f=r<.03 && fluid(key,p);
    if(f && f.marginX>w*px/(2*dpr) && f.marginY>h*px/(2*dpr))
      return blood.paint(c,f,px,dpr,f.visit);
    if(f && px<1e-9) {
      if(!f.water) return blood.paint(c,f,px,dpr,f.visit);
      const q=molecule(f);
      c.save();c.resetTransform();c.fillStyle='#ffe8b6';c.fillRect(0,0,w,h);c.restore();
      return drawWater(c,{pixel:px,min:{x:q.x-w*px/(2*dpr),y:q.y-h*px/(2*dpr)}},dpr);
    }
    const fillBlood=(q,target=c)=>blood.paint(target,q,px,dpr,q.visit);
    if(key==='kidney' && kidney.closeup(c,p,r,px,dpr,fillBlood)) return;
    if(r<.5 && bloodKeys.has(key)) return blood.paint(c,rel(p,coronaryPoint),px,dpr);
    if(r<.5 && key==='myocardium') return muscle.paint(c,rel(p,cardiacPoint),px,dpr);
    if(r<.5 && key==='lung') return lung().paint(c,rel(p,lungPoint),px,dpr);
    c.save();c.resetTransform();
    c.setTransform(k,0,0,k,w/2-a.x*k,h/2-a.y*k);
    let sample;
    // The cavities clip a single blood layer. Use it for the surface
    // artery last, when its stroke can safely mask the scratch image.
    function detail(name,path) {
      if(name==='lung') return lung().paint(c,rel(p,lungPoint),px,dpr);
      if(px>=31e-6) return;
      if(name==='myocardium') return muscle.paint(c,rel(p,cardiacPoint),px,dpr);
      if(!sample) {
        sample=scratch(w,h);
        sample.clearRect(0,0,w,h);
        blood.paint(sample,rel(p,coronaryPoint),px,dpr);
      }
      if(path) {
        sample.save();sample.setTransform(c.getTransform());sample.globalCompositeOperation='destination-in';
        sample.lineWidth=2.8;sample.lineCap=sample.lineJoin='round';sample.stroke(path);sample.restore();
      }
      c.save();c.resetTransform();c.drawImage(sample.canvas,0,0);c.restore();
    }
    const section=(k,path)=>kidney.paint(c,p,k,path,r,fillBlood);
    if(a.y-r> -360 || a.y+r< -621 || a.x+r< -175 || a.x-r>105) body.paint(c,section,fields);
    else if(px<50e-6) {
      const view={...a,r:r+.1};
      view.inside=heart.covers(view);
      if(view.inside) heart.paint(c,span,detail,view);
      else illustration(c,span,key,section,detail,view,fields);
    } else illustration(c,span,key,section);
    c.restore();
  }
  let layer;
  function scratch(w,h) {
    layer??=document.createElement('canvas');
    if(layer.width!==w || layer.height!==h) {layer.width=w;layer.height=h;}
    return layer.getContext('2d');
  }
  // Stop on unresolved surfaces before the last visible feature leaves
  // the viewport. This limit only applies while zooming in.
  function minSpan(p) {
    if(onSurface(p)) return 0;
    const key=region(p);
    if(key==='eye' || key==='ear') return .025;
    if(key==='anatomy' || key==='chest') return .032;
    if(key==='trachea' || key==='mainBronchus') return inAirway(p,airwayWidth)?0:.006;
    if(key==='kidney' && !kidney.fluid(p)) {
      const host=kidney.inspect({...p,site:{...p.site,span:1e-6}},false);
      if(!tissue.kind(host)) return 22e-6;
    }
    return 0;
  }
  return {inspect,paint,minSpan,section:p=>cells.locate(p) || p.site.span<.002 && region(p)};
}

function chestGuide(add) {
  const anatomy=['Heart anatomy · NHLBI','https://www.nhlbi.nih.gov/health/heart/anatomy'];
  const circulation=['Blood flow through the heart · NHLBI','https://www.nhlbi.nih.gov/health/heart/blood-flow'];
  const breathing=['The respiratory system · NHLBI','https://www.nhlbi.nih.gov/health/lungs/respiratory-system'];
  const exchange=['Gas exchange · OpenStax','https://openstax.org/books/anatomy-and-physiology-2e/pages/22-4-gas-exchange'];
  const cells=['Red blood cells · OpenStax','https://openstax.org/books/anatomy-and-physiology-2e/pages/18-3-erythrocytes'];
  const crystal=['Human oxyhaemoglobin · PDB 2DN1','https://www.rcsb.org/structure/2DN1'];
  const colour='Blue marks blood carrying less oxygen. This blood is dark red in the body.';
  const chambers='The heart is seen from the front, so the person’s left is on your right. '+colour;
  const pipes='The large vessels are shortened and some branches are grouped together. '+colour;
  const valveModel='Only the edges of two flaps are shown. Arrows trace a full heartbeat. The four valves do not all open at once.';
  add('chest','The chest contains the heart and lungs. The heart lies between the lungs, with its tip pointing towards the left side of the body.',
    'The rib cage protects these organs. A sheet of muscle called the diaphragm forms the floor of the chest and helps draw air into the lungs.',
    'The drawing shows the chest from the front. We leave out the ribs and show the same arrangement of organs for each person.',anatomy,breathing);
  add('lung','The lungs bring air close to the blood. Oxygen moves into the blood and carbon dioxide moves out.',
    'When the diaphragm contracts, the space inside the chest expands. Pressure inside the lungs falls and air flows in. As the diaphragm relaxes, the lungs recoil and air flows out.',
    'The chest is seen from the front. We omit the ribs and the branches between the main airways and the air sacs. The close view shows an example of lung tissue.',breathing,exchange);
  add('mainBronchus','The trachea divides into two main bronchi. Each carries air to one lung.',
    'Inside the lung, each bronchus divides into smaller airways. The smallest branches lead to clusters of air sacs.',
    'The drawing ends at the two main bronchi. The pale centre shows the air passage. Smaller branches are omitted.',breathing);
  add('trachea','The trachea, or windpipe, carries air between the throat and the two main airways of the lungs.',
    'Rings of cartilage help hold the trachea open. Mucus traps dust and other particles. Tiny moving hairs called cilia sweep this mucus towards the throat.',
    'The trachea and the two main branches are drawn together. The pale centre shows the air passage. We omit the smaller branches and the microscopic structure of the wall.',breathing);
  add('heart','The right side of the heart pumps blood to the lungs. The left side pumps oxygen-rich blood to the rest of the body.',
    'Each side has two chambers. An atrium receives blood and a ventricle pumps it out. Valves open and close as pressures change, keeping the blood moving in one direction.',
    'The cutaway leaves one coronary artery on the surface. The arrows show the direction of flow over a complete heartbeat. '+chambers,circulation,anatomy);
  add('rightAtrium','The right atrium receives blood returning from the body through two large veins, the venae cavae.',
    'Most of this blood flows into the right ventricle as the ventricle relaxes. The atrium then contracts to finish filling it.',chambers,circulation);
  add('rightVentricle','The right ventricle pumps blood through the pulmonary valve towards the lungs.',
    'Blood passes through tiny vessels around the air sacs of the lungs. There it picks up oxygen and releases carbon dioxide before returning to the left side of the heart.',chambers,circulation,exchange);
  add('leftAtrium','The left atrium receives oxygen-rich blood from the lungs through the pulmonary veins.',
    'When pressure in the left ventricle falls below the pressure in the atrium, the mitral valve opens and blood flows into the ventricle.',chambers,circulation);
  add('leftVentricle','The left ventricle pumps oxygen-rich blood into the aorta for distribution throughout the body.',
    'The left ventricle has a thicker wall than the right. It must generate more pressure to drive blood through the body, even though the two ventricles pump the same volume on average.',chambers,anatomy,circulation);
  add('venaCava','The two venae cavae are large veins that return blood from the body to the right atrium.',
    'The superior vena cava drains the head, neck, arms and upper chest. The inferior vena cava brings back blood from below the chest.',pipes,circulation);
  add('aorta','The aorta is the largest artery in the body. It carries blood from the left ventricle.',
    'The coronary arteries branch off close to the aortic valve. Farther along, branches from the arch supply the head and arms. The aorta then curves down towards the abdomen.',pipes,anatomy,circulation);
  add('pulmonaryArtery','The pulmonary trunk divides into two arteries that carry blood from the right ventricle to the lungs.',
    'An artery carries blood away from the heart. Unlike most arteries in an adult, the pulmonary arteries carry blood that has already delivered much of its oxygen to tissues.',pipes,circulation);
  add('pulmonaryVein','The pulmonary veins bring oxygen-rich blood from the lungs to the left atrium.',
    'A vein carries blood towards the heart. The pulmonary veins usually carry more oxygen than the pulmonary arteries because their blood has just passed the air sacs.',pipes,circulation,exchange);
  add('tricuspid','The tricuspid valve lets blood pass from the right atrium to the right ventricle.',
    'It has three flaps. As the ventricle contracts, pressure pushes the flaps together and stops blood flowing back into the atrium.',valveModel,circulation);
  add('mitral','The mitral valve lets blood pass from the left atrium to the left ventricle.',
    'Two flaps meet as pressure in the ventricle rises. Fibrous cords keep them from turning inside out towards the atrium.',valveModel,circulation);
  add('pulmonaryValve','The pulmonary valve opens as the right ventricle pumps blood towards the lungs.',
    'When the ventricle relaxes, pressure in the pulmonary trunk is higher than in the ventricle. Blood fills the pocket-shaped flaps and closes the valve.',valveModel,circulation);
  add('aorticValve','The aortic valve opens when pressure in the left ventricle exceeds pressure in the aorta.',
    'As the ventricle relaxes, pressure in it drops. The valve closes and keeps blood in the aorta while the ventricle fills again.',valveModel,circulation);
  const tissue=['Cardiac muscle · OpenStax','https://openstax.org/books/anatomy-and-physiology-2e/pages/10-7-cardiac-muscle-tissue'];
  const mechanics=['Cardiac sarcomere mechanics','https://pmc.ncbi.nlm.nih.gov/articles/PMC8553709/'];
  add('myocardium','The myocardium is the layer of muscle that contracts to pump blood out of the heart.',
    'An electrical signal spreads from one heart muscle cell to the next. This coordinates the contraction of the cells in each chamber.',
    'The left ventricle has the thickest wall. The drawing simplifies the direction of the muscle fibres.',anatomy,tissue);
  const smallVessels=['Blood vessels · OpenStax','https://openstax.org/books/anatomy-and-physiology/pages/20-1-structure-and-function-of-blood-vessels'];
  const microcirculation=['Coronary microvasculature','https://pmc.ncbi.nlm.nih.gov/articles/PMC7960576/'];
  const network='The drawing straightens the vessels and repeats the same arrangement. The real network branches in three dimensions. '+colour;
  add('arteriole','An arteriole is a small branch of an artery. In the heart wall, arterioles deliver blood to capillaries between muscle cells.',
    'Muscle in the vessel wall can change its diameter. When the heart works harder, widening these vessels increases the supply of oxygen to heart muscle.',
    network,smallVessels,microcirculation);
  add('cardiacCapillary','A heart capillary is a tiny vessel where oxygen leaves the blood and enters the surrounding heart muscle.',
    'The heart pumps blood through its chambers, but most of its muscle is too far from that blood to obtain oxygen directly. Coronary arteries supply a separate network of capillaries in the wall.',
    'We show red cells passing in single file. A capillary is drawn between each pair of muscle fibres. We omit the cells lining its wall.',smallVessels,circulation);
  add('venule','A venule is a small vein that collects blood from capillaries. Blood leaving heart muscle has given up some of its oxygen.',
    'Venules join to form larger veins. Most blood draining from the heart wall passes through a vessel called the coronary sinus into the right atrium.',
    network,smallVessels,anatomy);
  add('cardiomyocyte','A cardiac muscle cell shortens when it receives an electrical signal. Many cells shortening together squeeze blood out of a heart chamber.',
    'These cells meet at junctions called intercalated discs. Some parts of the junction hold cells together as they pull. Others let electrical signals pass from cell to cell.',
    'The sample shows cells about 100 micrometres long in parallel rows. Real cells branch. The close view concentrates on the machinery of contraction and leaves out the nucleus and mitochondria.',tissue);
  add('myofibril','A myofibril is a bundle of protein filaments inside a muscle cell. It contains a chain of repeating units called sarcomeres.',
    'Thick and thin filaments overlap in parts of each unit. This gives muscle a pattern of light and dark bands under a microscope.',
    'Adjacent bundles are slightly out of step. Each has the same spacing between successive Z discs.',tissue,mechanics);
  add('sarcomere','A sarcomere is the part of a myofibril between two boundaries called Z discs. When the muscle contracts, the discs move closer together.',
    'Thin filaments anchored to the discs slide past thick filaments in the middle. Neither filament needs to get shorter. A small change in each sarcomere adds up along the length of the cell.',
    'The discs are 2.2 micrometres apart in this resting example. We draw a few rows of the three-dimensional lattice and omit the elastic proteins that help restore its length.',mechanics);
  add('myosin','A thick filament contains many molecules of myosin. Each has heads that can attach to actin and pull it towards the centre of the sarcomere.',
    'When ATP binds to a myosin head, the head releases actin. Splitting ATP prepares it for another pull. The heads at opposite ends of a thick filament pull in opposite directions.',
    'The projecting heads are enlarged. We repeat a small fragment from a myosin head to illustrate the atoms throughout the thick filament.',mechanics,
    ['Myosin · PDB 2MYS','https://www.rcsb.org/structure/2MYS']);
  add('thinFilament','A thin filament consists mainly of a chain of actin molecules. It connects a Z disc to the region where myosin can pull on it.',
    'When calcium levels rise inside the cell, calcium binds to a protein called troponin. Another protein, tropomyosin, changes position and exposes sites on actin where myosin can attach.',
    'We leave out the regulatory proteins and repeat a small sample of atomic positions from rabbit muscle actin to illustrate the scale of the atoms.',mechanics,
    ['Actin coordinates · PDB 3J8A','https://www.rcsb.org/structure/3J8A']);
  add('coronary','The heart muscle needs its own supply of oxygen. The coronary arteries carry blood to it from the aorta.',
    'Very little oxygen reaches the thick muscle wall directly from blood inside the chambers. The coronary arteries branch into smaller vessels that bring blood close to individual muscle cells.',
    'We follow an example artery on the surface of the heart. As the vessel fills the screen, its wall becomes transparent to expose a single layer of blood cells.',anatomy,circulation);
  add('alveolus','An alveolus is a tiny air sac in the lung. Its thin wall separates the air from blood in nearby capillaries.',
    'Oxygen diffuses into the blood because its partial pressure is higher in the air sac. Carbon dioxide moves in the opposite direction. Air left in the lungs mixes with each new breath, so the composition differs from that of the air outside.',
    'The air sacs are about 0.2 mm across. We flatten their curved walls into a network and omit the fluid lining. The gas sample represents a 20 nm layer at body temperature. Positions are illustrative.',exchange,
    ['Bioengineering the blood–gas barrier','https://pmc.ncbi.nlm.nih.gov/articles/PMC7366783/']);
  add('capillary','A capillary is a small blood vessel with a thin wall. In the lungs, capillaries form a dense network around the air sacs.',
    'A red blood cell can be wider than a capillary. Its flexible membrane allows it to change shape as it passes through. Oxygen crosses the air sac wall, enters the blood and binds to haemoglobin inside red cells.',
    'We draw one capillary along each shared edge to keep the air spaces visible. Real capillaries also cover the curved faces of the sacs. The red cells are shown face-on.',exchange,cells);
  add('plasma','Plasma is the liquid part of blood. It carries blood cells, dissolved salts, nutrients and proteins.',
    'Most of the carbon dioxide released by cells travels in the blood as bicarbonate ions. In the lungs the reaction reverses and carbon dioxide passes into the air sacs.',
    'Zoom between the red cells to see the water in plasma. We omit dissolved substances. Individual white blood cells and platelets are shown in the atria.',
    ['Blood composition · OpenStax','https://openstax.org/books/anatomy-and-physiology-2e/pages/18-1-an-overview-of-blood']);
  add('redCell','Red blood cells carry oxygen from the lungs to tissues throughout the body. Each cell is about 7–8 micrometres across.',
    'A mature human red blood cell has no nucleus or mitochondria. Much of its interior is occupied by haemoglobin. A hollow on each face gives the cell a thin centre and a thick rim.',
    'The pale centre represents a thinner part of the cell. The close view passes through the membrane and shows a sample of the proteins inside. We omit cell motion and deformation.',cells);
  add('haemoglobin','Haemoglobin is the protein that carries oxygen inside red blood cells. Each molecule can bind up to four oxygen molecules.',
    'Binding one oxygen molecule changes the shape of the protein and makes it easier for the other sites to bind oxygen. This helps haemoglobin take up oxygen in the lungs and release it in tissues.',
    'We project the four protein chains of oxygenated human haemoglobin onto a plane. The atomic positions come from a crystal structure. We use this same example throughout the circulation. At high magnification we show water between the proteins. In the body, the number of occupied oxygen sites varies.',cells,crystal);
  add('haem','Each of the four chains of haemoglobin holds a haem group. An iron atom at its centre binds one oxygen molecule reversibly.',
    'Four nitrogen atoms in the ring hold the iron in place. A fifth nitrogen belongs to the protein. Oxygen can bind on the other side of the ring and later detach without breaking up the protein.',
    'The projection brings the haem groups and their oxygen molecules to the foreground. We omit hydrogen atoms and chemical bonds. The deeper shell diagram shows an isolated neutral atom for comparison.',crystal,cells);
}
