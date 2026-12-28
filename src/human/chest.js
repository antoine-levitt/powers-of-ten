// Anterior view. The person's left is on the reader's right.
// The thorax stays in the garment's millimetre frame. At the two
// specimens we subtract the anchor in metres before changing units.
function chestSample() {
  const shape=d=>new Path2D(d);
  const lungs=shape('M-54 -528 Q-44 -599 -79 -599 C-146 -597 -170 -482 -172 -396 Q-172 -361 -150 -374 Q-106 -397 -68 -390 C-48 -388 -74 -466 -54 -528Z M-15 -527 Q-24 -603 13 -600 C81 -591 104 -481 102 -396 Q103 -358 84 -374 Q49 -397 18 -390 Q-5 -385 17 -438 Q28 -492 -15 -527Z');
  const heart=shape('M-38 -505 C-69 -510 -76 -477 -56 -453 C-43 -434 -21 -412 28 -395 Q60 -382 54 -413 C52 -451 30 -492 9 -503 Q-8 -514 -38 -505Z');
  const artery=shape('M-7 -503 C-29 -480 1 -463 1 -449 C1 -426 27 -422 33 -402 M-10 -477 Q-43 -474 -55 -456 M1 -449 Q-22 -446 -26 -438 M5 -436 Q14 -444 31 -441 M-11 -497 Q8 -479 31 -477');
  const airway=shape('M-33 -610 L-33 -534 Q-33 -524 -44 -519 L-89 -490 M-33 -530 Q-28 -522 -15 -517 L27 -500');
  const pen=document.createElement('canvas').getContext('2d');
  const scenes={};
  for(const [key,name] of chestViews) scenes[key]=terrain.scene(key,name,'Person','Chest');
  scenes.coronary.trail=['Person','Heart'];
  const blood=bloodSample();
  let tissue;
  const lung=()=>tissue??=lungSample(blood);
  const rel=(p,anchor)=>({x:p.x-anchor.x,y:p.y-anchor.y});
  const mm=p=>({x:(p.x-picnic.x)*1000,y:(p.y-picnic.y)*1000});
  function region(p) {
    const {x,y}=mm(p);
    if(x< -175 || x>105 || y< -615 || y> -360) return;
    if(pen.isPointInPath(heart,x,y)) {
      pen.lineCap=pen.lineJoin='round';pen.lineWidth=2.8;
      return pen.isPointInStroke(artery,x,y)?'coronary':'heart';
    }
    pen.lineWidth=15;
    if(pen.isPointInStroke(airway,x,y)) return 'trachea';
    if(pen.isPointInPath(lungs,x,y)) return 'lung';
  }
  function inspect(p,px,context=false) {
    const span=p.site.span;
    if(span>1.18) return;
    const key=region(p);
    if(!key) return;
    if(key==='coronary') {
      if(span>(context ? .056 : .34)) return scenes.heart;
      const q=rel(p,coronaryPoint);
      return context ? blood.context(q,span,scenes.coronary) : blood.inspect(q,px,scenes.coronary);
    }
    if(key==='lung' && span<(context ? .0024 : .007)) {
      const q=rel(p,lungPoint);
      return context ? lung().context(q,span) : lung().inspect(q,px);
    }
    return scenes[key];
  }
  function minSpan(p) {
    const key=region(p);
    if(!key) return 0;
    if(key==='trachea') return .046;
    if(key==='heart') return .019;
    const q=rel(p,key==='lung'?lungPoint:coronaryPoint);
    if(key==='lung') return !lung().capillary(q) || lung().inside(q)?0:6e-6;
    return blood.inside(q)?0:6e-6;
  }

  // Fine branches are illustrative. The two main bronchi and the
  // exposed coronary vessel use their actual paths for inspection.
  const branches=[];
  function branch(x,y,angle,length,r,n) {
    const u=x+Math.cos(angle)*length,v=y+Math.sin(angle)*length;
    const path=new Path2D();
    path.moveTo(x,y);path.quadraticCurveTo(x+.34*(u-x),y+.65*(v-y),u,v);
    branches.push({path,r});
    if(n>0) for(const side of [-1,1]) branch(u,v,angle+side*(.42+.19*Math.sin(u*v)),length*.72,r*.64,n-1);
  }
  for(const [x,y,a] of [[-89,-490,2],[-89,-490,-2],[27,-500,1.1],[27,-500,-1.1]])
    branch(x,y,a,39,7,5);
  function illustration(c,front=false) {
    const fill=(path,col)=>{c.fillStyle=col;c.fill(path);};
    const line=(path,col,width)=>{c.lineWidth=width;c.strokeStyle=col;c.stroke(path);};
    const gradient=(x,y,r,a,b,d)=>{
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,a);g.addColorStop(.75,b);g.addColorStop(1,d);return g;
    };
    c.lineJoin=c.lineCap='round';
    if(!front) {
      fill(lungs,'#f3bf97');line(lungs,'#633139',6);
      c.save();c.clip(lungs);
      for(const x of [-111,38]) {
        c.fillStyle=gradient(x,-496,131,'#ffd7a3','#e38778','#a34754');
        c.fillRect(x<0?-180:-33,-610,147,250);
      }
      line(shape('M-161 -490 Q-116 -475 -78 -480 M-85 -489 Q-131 -442 -164 -415 M31 -492 Q32 -457 101 -417'),'#994356',2.2);
      for(const {path,r} of branches) {
        line(path,'#983c5180',r+1.6);line(path,'#f8cb9f',r);
      }
      c.restore();
    }
    line(airway,'#6e3d3f',19);line(airway,'#e2af83',15);line(airway,'#f8d7b6',8);
    for(let i=0;i<11;i++) line(shape('M-40 '+(-606+i*7)+' q7 3 14 0'),'#926456',1.8);
    // Vessels behind the heart. Blue distinguishes the returning blood.
    const arch=shape('M-23 -487 C-30 -554 30 -556 13 -491 M-11 -526 L-15 -552 M0 -531 L3 -555 M10 -526 L19 -546');
    line(arch,'#832936',17);line(arch,'#c44942',12);
    const vein=shape('M-48 -539 L-49 -492 M-22 -491 Q-21 -524 29 -511');
    line(vein,'#403652',18);line(vein,'#597397',13);
    fill(heart,gradient(-20,-469,94,'#e66758','#a6233c','#5b1934'));
    line(heart,'#642139',3.3);
    line(shape('M-39 -494 Q-59 -492 -55 -470 M42 -423 Q37 -453 14 -469'),'#ffb78d88',4);
    c.save();c.clip(heart);
    for(let i=0;i<13;i++) {
      const y=-480+5.9*i;
      line(shape('M-56 '+y+'q42 -25 110 0'),'#6a153534',1.4);
    }
    line(artery,'#681b32',5.1);line(artery,'#f6ba83',4.2);line(artery,'#cd4740',2.8);
    c.restore();
  }
  // Fade a single composited illustration through the shirt. At close
  // range preserve the lung and vessel masks as their contents resolve.
  let stamp;
  function paint(c,p,px,dpr) {
    const span=p.site?.span;
    if(!span || span>=1.72) return;
    const {width:w,height:h}=c.canvas;
    const k=.001*dpr/px,a=mm(p),r=Math.hypot(w,h)/(2*k);
    if(a.x+r< -180 || a.x-r>109 || a.y+r< -621 || a.y-r> -355) return;
    const key=region(p);
    const q=rel(p,key==='lung'?lungPoint:coronaryPoint);
    if(r<.5 && key==='coronary') return blood.paint(c,q,px,dpr);
    if(r<.5 && key==='lung') return lung().paint(c,q,px,dpr);
    c.save();c.setTransform(k,0,0,k,w/2-a.x*k,h/2-a.y*k);
    if(span>.77) {
      if(!stamp) {
        stamp=document.createElement('canvas');stamp.width=900;stamp.height=840;
        const g=stamp.getContext('2d');g.scale(3,3);g.translate(185,630);illustration(g);
      }
      c.globalAlpha=1-refinement(span,.77,1.72);c.drawImage(stamp,-185,-630,300,280);
    } else {
      illustration(c);
      if(px<50e-6) {
        c.save();c.clip(lungs);
        lung().paint(c,rel(p,lungPoint),px,dpr);
        c.restore();
        // The large vessels and airways also lie over the lung.
        if(a.x+r> -105 || a.y-r< -480) illustration(c,true);
      }
      if(px<31e-6) {
        c.save();c.clip(heart);
        // Composite the same stroked path as the artery in the overview.
        const g=scratch(w,h);
        g.clearRect(0,0,w,h);blood.paint(g,rel(p,coronaryPoint),px,dpr);
        g.save();g.setTransform(c.getTransform());g.globalCompositeOperation='destination-in';
        g.lineWidth=2.8;g.lineCap=g.lineJoin='round';g.stroke(artery);g.restore();
        c.resetTransform();c.drawImage(g.canvas,0,0);c.restore();
      }
    }
    c.restore();
  }
  let layer;
  function scratch(w,h) {
    layer??=document.createElement('canvas');
    if(layer.width!==w || layer.height!==h) {layer.width=w;layer.height=h;}
    return layer.getContext('2d');
  }
  return {inspect,paint,minSpan,region};
}

function chestGuide(add) {
  const anatomy=['Heart anatomy · NHLBI','https://www.nhlbi.nih.gov/health/heart/anatomy'];
  const circulation=['Blood flow through the heart · NHLBI','https://www.nhlbi.nih.gov/health/heart/blood-flow'];
  const breathing=['The respiratory system · NHLBI','https://www.nhlbi.nih.gov/health/lungs/respiratory-system'];
  const exchange=['Gas exchange · OpenStax','https://openstax.org/books/anatomy-and-physiology-2e/pages/22-4-gas-exchange'];
  const cells=['Red blood cells · OpenStax','https://openstax.org/books/anatomy-and-physiology-2e/pages/18-3-erythrocytes'];
  const crystal=['Human oxyhaemoglobin · PDB 2DN1','https://www.rcsb.org/structure/2DN1'];
  add('lung','The lungs bring air close to the blood. Oxygen moves into the blood and carbon dioxide moves out.',
    'When the diaphragm contracts, the space inside the chest expands. Pressure inside the lungs falls and air flows in. As the diaphragm relaxes, the lungs recoil and air flows out.',
    'The chest is seen from the front. We omit the ribs and most of the branches between the main airways and the air sacs. The close view shows an example of lung tissue.',breathing,exchange);
  add('trachea','The trachea, or windpipe, carries air between the throat and the two main airways of the lungs.',
    'Rings of cartilage help hold the trachea open. Mucus traps dust and other particles. Tiny moving hairs called cilia sweep this mucus towards the throat.',
    'The trachea and the two main branches are drawn together. Only a few generations of smaller airways are shown.',breathing);
  add('heart','The right side of the heart pumps blood to the lungs. The left side pumps oxygen-rich blood to the rest of the body.',
    'Each side has two chambers. An atrium receives blood and a ventricle pumps it out. Valves open and close as pressures change, keeping the blood moving in one direction.',
    'The view shows the outside of the heart from the front. The person’s left is on your right. Some large vessels are shortened. Blue marks blood with less oxygen, which is actually dark red.',circulation,anatomy);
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
    'The pale background between blood cells represents plasma. We omit its dissolved molecules, white blood cells and platelets.',
    ['Blood composition · OpenStax','https://openstax.org/books/anatomy-and-physiology-2e/pages/18-1-an-overview-of-blood']);
  add('redCell','Red blood cells carry oxygen from the lungs to tissues throughout the body. Each cell is about 7–8 micrometres across.',
    'A mature human red blood cell has no nucleus or mitochondria. Much of its interior is occupied by haemoglobin. A hollow on each face gives the cell a thin centre and a thick rim.',
    'The pale centre represents a thinner part of the cell. The close view passes through the membrane and shows a sample of the proteins inside. We omit cell motion and deformation.',cells);
  add('haemoglobin','Haemoglobin is the protein that carries oxygen inside red blood cells. Each molecule can bind up to four oxygen molecules.',
    'Binding one oxygen molecule changes the shape of the protein and makes it easier for the other sites to bind oxygen. This helps haemoglobin take up oxygen in the lungs and release it in tissues.',
    'We project the four protein chains of oxygenated human haemoglobin onto a plane. The atomic positions come from a crystal structure. The spacing between neighbouring proteins is illustrative.',cells,crystal);
  add('haem','Each of the four chains of haemoglobin holds a haem group. An iron atom at its centre binds one oxygen molecule reversibly.',
    'Four nitrogen atoms in the ring hold the iron in place. A fifth nitrogen belongs to the protein. Oxygen can bind on the other side of the ring and later detach without breaking up the protein.',
    'The projection brings the haem groups and their oxygen molecules to the foreground. We omit hydrogen atoms and chemical bonds. The deeper shell diagram shows an isolated neutral atom for comparison.',crystal,cells);
}
