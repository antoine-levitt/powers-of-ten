// Millimetres in the same frontal projection as the clothed figure.
// Keep the teaching plate, label anchors and hit regions together.
const anatomyViews=[
  ['anatomy','Human anatomy',-25,-18,1.14,'person organ systems human body'],
  ['brain','Brain',-67,-808,.25,'nervous system cerebral cortex'],
  ['eye','Eye',-86,-734,.088,'visual system sight retina'],
  ['ear','Ear',46,-736,.078,'hearing inner ear'],
  ['peripheralNerve','Peripheral nerve',-229,-485,.071,'arm nerve axon'],
  ['dermis','Dermis',-287,-221,.058,'skin layers sweat glands'],
  ['pancreas','Pancreas',-16,-303,.146,'insulin digestion'],
  ['spinalCord','Spinal cord',-53,-647,.143,'nervous system spine nerves'],
  ['armArtery','Arm artery',-267,-307,.22,'brachial artery circulation'],
  ['armVein','Arm vein',291,-308,.22,'veins circulation'],
  ['oesophagus','Oesophagus',-25,-639,.13,'esophagus food pipe digestion'],
  ['diaphragm','Diaphragm',-119,-378,.32,'breathing muscle'],
  ['liver','Liver',-107,-341,.24,'bile digestion metabolism'],
  ['stomach','Stomach',37,-322,.192,'digestion acid'],
  ['kidney','Kidney',118,-270,.152,'kidneys urine filtration'],
  ['smallIntestine','Small intestine',-35,-171,.2,'digestion gut absorption'],
  ['colon','Large intestine',52,-172,.24,'colon gut digestion'],
  ['ureter','Ureter',76,-205,.104,'kidney bladder urine'],
  ['bladder','Bladder',-31,-44,.158,'urinary system urine'],
  ['quadriceps','Quadriceps',-131,152,.46,'thigh skeletal muscle leg'],
  ['femur','Femur',125,149,.48,'thigh bone skeleton leg'],
  ['knee','Knee',174,323,.22,'patella joint kneecap'],
  ['tibia','Tibia',229,518,.41,'shin bone fibula leg skeleton']
];
const bodyKeys=new Set(anatomyViews.map(row=>row[0]));
function anatomyPlate() {
  const layers=[],pen=document.createElement('canvas').getContext('2d');
  const ink='#6d3940',edge='#779894',skin='#c8dbd2',ivory='#fff4d5',bone='#8d7059';
  const add=(topic,d,fill,stroke,width=3)=>layers.push({topic,path:new Path2D(d),fill,stroke,width});
  const line=(key,d,col,w)=>add(key,d,null,col,w);
  const mark=(d,col,w)=>line(null,d,col,w);
  const tube=(key,d,col,w,rim=ink)=>{
    line(key,d,rim,w+4);line(key,d,col,w);mark(d,'#fff5ce4c',w*.45);
  };
  // Body outline, with the two hands following the poses on the blanket.
  add('anatomy',`M-97 -698 L-99 -657 Q-116 -642 -194 -614 Q-225 -606 -250 -515
    L-317 -314 Q-341 -254 -352 -101 L-375 -6 Q-388 42 -379 42 L-353 6
    L-361 51 Q-362 69 -349 60 L-334 10 L-340 47 Q-336 65 -327 45 L-314 6
    Q-311 54 -303 34 L-289 -40 Q-262 -62 -274 -75 L-294 -99 Q-239 -224 -230 -279
    L-192 -438 Q-181 -343 -200 -236 Q-217 -161 -186 -76 Q-179 -40 -199 118
    Q-229 285 -199 352 C-219 452 -164 564 -156 697 Q-180 741 -176 801
    Q-173 849 -99 824 L-78 781 L-95 688 Q-60 442 -95 358 Q-59 235 -38 52
    Q-30 20 -7 48 L122 328 Q126 447 241 678 L240 758 Q286 822 345 772
    L292 646 Q280 504 220 314 Q188 156 155 -35 Q174 -167 139 -255
    Q120 -369 139 -471 L231 -295 Q268 -216 364 -61 L378 -17 L356 66
    Q358 85 369 69 L391 23 L380 86 Q389 104 396 81 L405 28 L403 98
    Q411 115 418 97 L419 31 L429 89 Q441 104 443 80 L436 0 L472 30
    Q493 33 481 15 L425 -61 Q378 -236 322 -323 L198 -548 Q171 -613 114 -623
    L31 -655 L26 -698 Z`,skin,edge,4);
  // Long tract, shoulder girdle and the great vessels behind the viscera.
  tube('spinalCord','M-46 -779 Q-58 -650 -49 -582 L-46 -257','#f3c363',12,'#8e6344');
  for(let i=0;i<6;i++) mark('M-54 '+(-670+i*13)+' q-16 0 -29 11 m39 -11 q16 0 25 11','#b28b4d',3);
  const red='#bb3440',blue='#356c98';
  tube('anatomy','M9 -536 Q28 -492 -5 -384 L-12 -144 M-12 -144 Q21 -61 91 -12 M-12 -144 L-111 -10',red,12);
  tube('anatomy','M-52 -494 Q-44 -423 -39 -140 L-109 -37 M-39 -140 L83 -24',blue,10);
  for(const s of [-1,1]) {
    const x=s<0?-267:275,tip=s<0?-331:398;
    const vessel=(a)=>`M${a?8:-51} -544 Q${s*69} ${a?-659:-633} ${s*174} -574
      Q${s*212} -463 ${x+(a?0:16)} -308`;
    for(const a of [false,true]) {
      const col=a?red:blue,key=a?'armArtery':'armVein';
      tube(key,vessel(a),col,9,a?'#802e3b':'#304c6a');
      for(const sign of [-1,1]) {
        const d=`M${x+(a?0:16)} -308 Q${x+sign*18+15+s*30} -224 ${tip+sign*16+(a?0:10)} -55 L${tip+sign*18} 0`;
        line(key,d,col,6);
        for(const offset of [-9,7]) line(key,`M${tip+sign*18} 0 l${offset+s*5} ${36+s*18}`,col,3);
      }
    }
  }
  mark('M-58 -594 Q-121 -625 -184 -592 M-12 -594 Q57 -626 134 -596','#9b9479',12);
  mark('M-58 -594 Q-121 -625 -184 -592 M-12 -594 Q57 -626 134 -596',ivory,8);
  // Head, two cerebral hemispheres and suggested surface folds.
  add('anatomy','M-117 -745 Q-138 -861 -47 -871 Q61 -881 48 -741 Q39 -704 0 -675 Q-41 -646 -93 -700Z','#ebdfc8',edge);
  mark('M-99 -736 q12 9 27 1 M-3 -735 q11 6 25 -2 M-40 -736 l-7 24 10 2 M-56 -692 q17 5 31 -2','#876c5d',3);
  for(const s of [-1,1]) {
    const d='M-38 -764 C-55 -753 -89 -761 -104 -776 Q-121 -786 -110 -808 Q-112 -839 -84 -843 Q-70 -866 -49 -857 C-29 -856 -43 -796 -38 -764Z';
    const base=layers.length;
    add('brain',d,'#d58c86',ink,3.8);
    mark('M-96 -802 q-10 -25 16 -28 q25 1 11 18 q-14 17 6 23 q17 5 11 19 M-92 -819 q-6 15 10 23 q10 6 -1 19 M-80 -839 q17 4 25 -5 M-54 -829 q9 15 -2 23 M-103 -789 l10 5','#944d57',4);
    mark('M-105 -808 Q-104 -839 -81 -837 M-71 -845 Q-59 -855 -51 -850 M-62 -810 Q-72 -798 -56 -796 M-99 -796 Q-83 -792 -89 -780','#f7bd9e',4);
    if(s>0) for(const layer of layers.slice(base)) {
      const p=new Path2D();p.addPath(layer.path,new DOMMatrix([-1,0,0,1,-74,0]));layer.path=p;
    }
  }
  // Two small windows beneath the exposed hemispheres.
  add('eye','M-101 -734 Q-87 -748 -71 -734 Q-86 -721 -101 -734Z','#fff2cb',ink,1.3);
  mark('M-86 -734 h.01','#407572',11);mark('M-86 -734 h.01','#442a36',5);
  add('ear','M40 -750 C66 -766 66 -717 43 -719 Q38 -721 40 -750Z','#edb992',ink,2);
  mark('M47 -726 Q58 -740 48 -743 Q44 -744 45 -738','#9f5552',2);
  tube('peripheralNerve','M-186 -574 Q-213 -555 -229 -485 L-288 -303','#ffdd75',3,'#8e6242');
  add('dermis','M-298 -231 Q-290 -236 -276 -226 L-279 -211 Q-289 -208 -301 -217Z','#e7ab81','#9e5e49',1);
  mark('M-296 -225 q7 -3 15 3','#ffe4aa',2);
  // The kidneys sit behind the gut. The ureters meet the bladder.
  for(const k of kidneys) {
    const {x,y,s}=k;
    add('kidney',`M${x} ${y-50} c${46*s} -4 ${39*s} 111 0 101 c${-35*s} -9 ${-25*s} -30 ${-13*s} -45 c${8*s} -23 ${-30*s} -45 ${13*s} -56Z`,'#9b4252',ink);
    const organ=layers.at(-1);
    mark(`M${x+8*s} ${y-37} q${20*s} 25 ${2*s} 71`,'#dc7770',7);
    layers.at(-1).section={k,outline:organ.path};
    tube('ureter',`M${x-6*s} ${y} q${-21*s} -2 ${-21*s} 9 q0 14 ${10*s} 56 Q${x-6*s} -143 ${-31+20*s} -49`,'#ffda91',5,'#933d41');
  }
  add('bladder','M-39 -4 L-39 -15 C-101 -42 -53 -88 -29 -77 C10 -82 25 -34 -24 -15 L-24 -4Z','#e7ac5d','#8a543e');
  mark('M-56 -47 q5 -21 29 -21','#ffdf9a',5);
  tube('colon','M-32 -81 C-33 -109 49 -65 52 -146 L51 -231 Q50 -264 13 -245 Q-53 -218 -105 -239 Q-135 -247 -128 -198 L-123 -121','#bb6357',30);
  tube('smallIntestine','M-24 -282 C-82 -252 40 -248 19 -204 Q14 -195 -73 -199 C-114 -202 -112 -158 -79 -161 L0 -171 C35 -175 33 -134 5 -134 Q-67 -136 -83 -127 Q-114 -110 -123 -132','#ea9472',20);
  for(let i=0;i<6;i++) mark(`M-141 ${-222+i*18} q14 5 28 0 M39 ${-226+i*18} q11 6 24 1`,'#893e43',3);
  for(let i=0;i<7;i++) mark(`M${-104+i*20} ${-251+9*Math.sin(i/2)} q-6 11 0 23`,'#8f434b',3);
  tube('oesophagus','M-27 -648 Q-26 -409 11 -349','#d79971',15);
  add('stomach','M2 -361 Q17 -347 32 -362 C89 -389 98 -267 25 -267 Q-28 -254 -46 -278 L-35 -297 Q25 -272 2 -361Z','#df8074',ink,4);
  mark('M41 -349 C70 -363 77 -287 27 -281','#ffc197',7);
  add('liver','M-172 -353 Q-126 -416 38 -368 Q22 -329 -39 -322 Q-86 -317 -147 -283 Q-177 -276 -172 -353Z','#913c43','#622c36',4);
  mark('M-152 -346 Q-130 -379 -75 -373','#c76356',9);
  mark('M-44 -373 Q-57 -353 -41 -322','#682b33',3);
  tube('diaphragm','M-173 -359 Q-114 -397 -36 -380 Q53 -395 105 -361','#cf6253',10);
  add('pancreas','M-53 -279 C-67 -305 -44 -316 -31 -309 Q-22 -317 -6 -310 Q6 -314 23 -311 L54 -322 Q61 -311 42 -305 Q35 -299 19 -300 Q8 -293 -9 -295 Q-27 -282 -33 -284 Q-43 -269 -53 -279Z','#efb955',ink,2);
  mark('M-47 -286 Q-32 -304 -10 -302 L41 -310','#fff0ad',2);
  // The facing legs expose complementary layers, as in a wall chart.
  const bundles=[
    ['M-153 -55 Q-240 74 -149 329 Q-123 214 -153 -55Z','#9e3443'],
    ['M-66 -35 Q-21 167 -121 328 Q-147 264 -66 -35Z','#ac4046'],
    ['M-112 -47 Q-198 89 -134 312 Q-57 96 -112 -47Z','#cb5048'],
    ['M-176 386 Q-204 486 -125 680 Q-117 451 -176 386Z','#a73c43'],
    ['M-134 372 Q-61 415 -123 686 Q-163 451 -134 372Z','#c65348']
  ];
  for(const [i,[path,col]] of bundles.entries()) {
    add(i<3?'quadriceps':'anatomy',path,col,ink);
    const x=[-159,-66,-112,-176,-134][i],y=i<3?-12:407;
    for(let j=-1;j<2;j++) mark(`M${x+4*j} ${y} Q${[-195,-61,-144,-178,-107][i]+12*j} ${y+106} ${(i<3?-135:-126)+4*j} ${i<3?293:616}`,'#ffb38088',3);
  }
  tube('knee','M-135 301 L-139 383',ivory,19,bone);
  add('knee','M-161 332 Q-139 312 -115 332 L-138 365Z',ivory,bone);
  mark('M-125 629 L-123 724',ivory,17);
  for(let i=0;i<5;i++) {
    const x=-166+16*i,y=787+12*Math.sin(.71*i);
    tube('anatomy',`M${-139+i*7} 718 L${x} ${y}`,'#f3d09f',6,'#a08762');
    tube('anatomy',`M${x} ${y+12} l1 9`,ivory,7,bone);
  }
  add('femur','M50 -32 C18 -31 26 -91 65 -72 L84 -52 Q110 -77 116 -41 C111 31 172 247 197 285 Q214 319 177 303 Q124 333 141 289 Q143 246 76 -8Z',ivory,bone,4);
  mark('M97 -24 Q112 106 174 276','#e1b987',6);
  tube('tibia','M203 353 L281 657',ivory,12,bone);
  add('tibia','M141 340 Q174 328 204 341 Q189 393 256 602 L274 657 Q257 676 240 661 Q211 460 141 340Z',ivory,bone,4);
  mark('M173 368 L247 634','#e4bc88',6);
  add('knee','M141 315 Q164 295 199 309 Q206 343 176 351 Q150 351 141 315Z',ivory,bone,4);
  for(let j=0;j<5;j++) {
    const x=269+j*14;
    tube('anatomy',`M${250+j*6} 681 L${x} ${752+6*Math.sin(j)}`,ivory,7,bone);
    tube('anatomy',`M${x+3} ${768+6*Math.sin(j)} l3 9`,ivory,7,bone);
  }
  pen.lineCap=pen.lineJoin='round';
  function at(x,y) {
    for(let i=layers.length-1;i>=0;i--) {
      const {topic,path,fill,width}=layers[i];
      if(!topic) continue;
      pen.lineWidth=Math.max(width,11);
      if(fill?pen.isPointInPath(path,x,y):pen.isPointInStroke(path,x,y)) return topic;
    }
  }
  function paint(c,section) {
    for(const {path,fill,stroke,width,section:cut} of layers) {
      if(fill) {c.fillStyle=fill;c.fill(path);}
      if(stroke) {c.strokeStyle=stroke;c.lineWidth=width;c.stroke(path);}
      if(cut && section) section(cut.k,cut.outline);
    }
  }
  return {at,paint};
}

function anatomyGuide(add) {
  const anatomy=['Organ systems · OpenStax','https://openstax.org/books/anatomy-and-physiology-2e/pages/1-2-structural-organization-of-the-human-body'];
  const gut=['Digestion · NIDDK','https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works'];
  const nerves=['Central nervous system · OpenStax','https://openstax.org/books/anatomy-and-physiology-2e/pages/13-2-the-central-nervous-system'];
  const leg=['Bones of the lower limb · OpenStax','https://openstax.org/books/anatomy-and-physiology-2e/pages/8-4-bones-of-the-lower-limb'];
  const knee=['Knee anatomy · AAOS','https://orthoinfo.aaos.org/en/diseases--conditions/common-knee-injuries/'];
  const urine=['Urinary tract · NIDDK','https://www.niddk.nih.gov/health-information/urologic-diseases/urinary-tract-how-it-works'];
  const vessels=['Blood vessels · OpenStax','https://openstax.org/books/anatomy-and-physiology/pages/20-1-structure-and-function-of-blood-vessels'];
  const sides='Both legs contain bones, muscles, blood vessels and nerves. We expose muscle on one side and bone on the other.';
  const arms='We enlarge a few vessels and omit most branches. Blue indicates blood with less oxygen. All human blood is red.';
  add('anatomy','The heart pumps blood through the lungs and the rest of the body. Blood carries oxygen from the lungs and nutrients from the gut to cells in every organ.',
    'Several organs share the work of removing waste. The lungs release carbon dioxide, the liver converts toxic ammonia to urea and the kidneys remove urea from the blood.',
    'The person faces you, so their left is on your right. We combine structures at different depths and leave out the ribs and most connective tissue. '+sides,anatomy,urine);
  add('eye','Light passes through the front of the eye and falls on a layer of cells at the back, the retina.',
    'A lens helps focus the image. Rods and cones convert light into electrical signals.',
    'We open a section through one eye to expose the retina.',nerves);
  add('ear','The outer ear collects sound. The middle ear transmits vibrations to the fluid of the inner ear.',
    'In the cochlea these vibrations move tiny projections on sensory cells.',
    'Zoom through the outer ear to the cochlea. We omit the intervening bones.',nerves);
  add('peripheralNerve','A nerve carries signals between the spinal cord and other parts of the body.',
    'Bundles of long cell extensions carry signals to muscles and from sensory receptors.',
    'We show one example in the arm and omit most branches.',nerves);
  add('dermis','The dermis supports the outer layer of skin. It contains collagen, small blood vessels and sensory nerve endings.',
    'Sweat glands lie deep in the skin. Their ducts carry sweat to the surface.',
    'This patch of skin is left on the arm to show a section through its layers.',['Skin · NCBI','https://www.ncbi.nlm.nih.gov/books/NBK470464/']);
  add('pancreas','The pancreas produces digestive juices and hormones, including insulin.',
    'Digestive juices flow through a duct into the small intestine. Hormones enter the blood.',
    'The pancreas normally lies behind the stomach. We draw it in front to expose it.',gut);
  add('brain','The brain combines information from the senses, coordinates movement and supports memory, thought and emotion.',
    'The two halves of the cerebrum exchange signals through a broad band of nerve fibres. Folds allow a large area of the outer layer, the cerebral cortex, to fit inside the skull.',
    'The diagram exposes the front of the cerebrum. The folds are illustrative. Deeper structures and the skull are omitted.',nerves);
  add('spinalCord','The spinal cord carries signals between the brain and the body. It also coordinates some reflexes.',
    'A reflex can start in the spinal cord before you become aware of the stimulus. For example, a painful stimulus can trigger muscles that pull a hand away.',
    'The spinal cord runs inside the spine, behind the windpipe. The diagram shifts it to one side to separate them and shows only a few nerves.',nerves);
  add('armArtery','Arteries carry blood away from the heart. Blood reaching the arm supplies oxygen to muscles, skin and other tissues.',
    'Near the elbow the main artery divides into two branches. Smaller branches lead to capillaries where oxygen and nutrients move from blood into surrounding tissue.',arms,vessels);
  add('armVein','Veins carry blood back towards the heart. In the arm they collect blood that has given up some of its oxygen.',
    'As nearby muscles contract, they squeeze the veins. Valves in many veins limit backward flow, helping move blood towards the heart.',arms,vessels);
  add('diaphragm','The diaphragm is a sheet of muscle between the chest and abdomen. It contracts and moves down as you breathe in.',
    'The movement increases the volume of the chest. The lungs expand, the pressure inside them falls and air flows in. Relaxation helps air flow back out.',
    'The curved band represents the edge of a broad dome seen from the front. We omit the openings for the oesophagus and large vessels.',
    ['Breathing · NHLBI','https://www.nhlbi.nih.gov/health/lungs/respiratory-system']);
  add('oesophagus','The oesophagus carries swallowed food and liquids from the throat to the stomach.',
    'Waves of muscle contraction move food along the tube. A ring of muscle at its lower end normally limits the movement of stomach contents back towards the throat.',
    'It passes behind the windpipe and heart. We separate the tubes in the neck to show both.',gut);
  add('liver','The liver processes nutrients from the gut, stores sugar as glycogen and makes bile, which helps digest fats.',
    'Much of the blood leaving the intestines passes through the liver before returning to the heart. Liver cells can store some nutrients and release them later as demand changes.',
    'The broad right lobe partly covers the stomach. We omit the gallbladder and the network of bile ducts.',gut);
  add('stomach','The stomach stores a meal and mixes it with acid and enzymes that begin breaking down proteins.',
    'A layer of mucus protects the stomach lining. Muscular contractions move small portions of the mixture into the first part of the small intestine.',
    'The shape and size of the stomach change as it fills and empties. Its outlet and the start of the intestine are simplified.',gut);
  add('smallIntestine','Most digestion and nutrient absorption take place in the small intestine.',
    'Tiny projections called villi increase the surface available for absorption. Sugars and amino acids enter blood vessels. Many fats first enter vessels of the lymphatic system.',
    'Several metres of intestine normally fold into the abdomen. We shorten the tube to a few loops and expose the pancreas over part of the stomach.',gut);
  add('colon','The large intestine absorbs water from what remains after digestion. The remaining material forms stool.',
    'Bacteria in the colon break down some of the fibre that human digestive enzymes cannot digest. Cells lining the colon use some of the resulting molecules for energy.',
    'The colon forms most of the large intestine. Its bends are simplified. We omit the appendix and the end of the rectum.',gut);
  add('kidney','The kidneys filter blood and adjust how much water and salt leave the body in urine.',
    'Each kidney contains about a million filtering units called nephrons. Small molecules pass into a fluid that flows along a tubule. Most water and useful substances return to the blood.',
    'Zoom in on the outer edge to see the filters. We move the kidneys apart and cut them open to show how urine drains into the ureters.',urine,
    ['How the kidneys work · NIDDK','https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work']);
  const filter=['Kidney function · NIDDK','https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work'];
  const renal=['Kidney anatomy · OpenStax','https://openstax.org/books/anatomy-and-physiology-2e/pages/25-3-gross-anatomy-of-the-kidney'];
  const corpuscle=['Human glomeruli · Human Reference Atlas','https://pmc.ncbi.nlm.nih.gov/articles/PMC10356924/'];
  add('renalCortex','The outer layer of the kidney is called the cortex. Zoom in to see where blood is filtered.',
    'Each nephron starts here with a small ball of capillaries. The fluid that passes out of the blood flows into a winding tube.',
    'The section cuts across the same tube many times. We draw the tubes and filters more regularly than they occur in tissue.',filter,corpuscle);
  add('renalPyramid','The striped wedges are renal pyramids. Together they form the inner part of the kidney, the medulla.',
    'Loops of the nephrons run down into the medulla and back. They help maintain a high salt concentration there, which allows the kidney to recover water from the fluid in the collecting ducts.',
    'The stripes suggest the direction of the tubes. Urine drains from the tip of each pyramid into a small cup.',renal,filter);
  add('renalPelvis','The renal pelvis is a funnel that collects urine and drains it into the ureter, the tube leading to the bladder.',
    'Small cups called calyces catch urine at the tips of the pyramids. They join to form larger branches that empty into the pelvis.',
    'The drawing combines several branches in one plane.',renal);
  add('glomerulus','A glomerulus is a tuft of tiny blood vessels. Blood pressure pushes water and small dissolved molecules through the vessel walls.',
    'Blood cells and most proteins stay in the vessels. The filtered fluid still contains useful substances such as glucose. The tubule recovers much of what passes through the filter.',
    'The red loops show the path of blood schematically. Zoom into the central vessel to follow a red cell. We omit most branches and the cells that form the filtration barrier.',filter,corpuscle);
  add('bowmanCapsule','Bowman’s capsule surrounds the glomerulus. The pale space between them collects fluid filtered from the blood.',
    'The capsule opens into the first part of the tubule. Blood leaves by a different route, through a small artery next to the one that brought it in.',
    'Zoom into the pale space to see water molecules. We leave out the dissolved substances.',filter,corpuscle);
  add('renalTubule','The renal tubule carries fluid away from the filter. Its lining returns water and useful substances to the blood.',
    'Different parts of the tube do different jobs. The first part normally recovers nearly all the glucose. Further along, the kidney adjusts how much salt and water to keep.',
    'The light centre of each cross section is the channel for fluid. Dark dots represent nuclei of the cells lining it. The close view of the fluid shows only water. We omit the blood vessels between the tubes.',filter);
  add('ureter','A ureter carries urine from a kidney to the bladder.',
    'Waves of muscle contraction squeeze the urine along. This works even when you are lying down.',
    'The ureters pass behind the intestines. We widen them to make them easier to follow.',urine);
  add('bladder','The bladder is a hollow muscular organ that stores urine arriving from the kidneys through two tubes called ureters.',
    'The bladder wall stretches as urine collects. When the bladder empties, its muscular wall contracts and urine leaves through the urethra.',
    'The diagram shows a partly filled bladder and shortens the urethra. Other pelvic organs are omitted.',urine);
  add('quadriceps','Four muscles at the front of the thigh form the quadriceps. They straighten the knee.',
    'Their pull reaches the shin bone through a tendon, the kneecap and a ligament. These muscles also control how quickly the knee bends when you walk down stairs.',
    'One of the four muscles lies beneath the others. '+sides,leg,knee);
  add('femur','The femur is the thigh bone. It carries loads between the hip and knee.',
    'The rounded head fits into a socket in the pelvis. The broad lower end spreads forces across the knee joint.',
    'Zoom in halfway down the shaft to see a slice cut across it. We omit the hip socket and the surrounding muscles. '+sides,leg,knee);
  const structure=['Bone structure · OpenStax','https://openstax.org/books/anatomy-and-physiology-2e/pages/6-3-bone-structure'];
  const osteons=['Human cortical bone · Figure 1','https://pmc.ncbi.nlm.nih.gov/articles/PMC4562496/'];
  add('compactBone','A thick wall of compact bone surrounds the marrow. Zoom in on the wall to see the tiny tubes that run along the bone.',
    'When you bend a rod, one side stretches and the other shortens. The material near the middle changes length much less. Putting most of the bone near the outside makes the shaft stiff for its weight.',
    'We turn a slice of the shaft to face you. The rings in the close view are sections through cylinders called osteons.',structure,osteons);
  add('marrow','Bone marrow fills the cavity inside the shaft. In adults much of this marrow is yellow because it contains fat.',
    'Red marrow makes blood cells. In adults it is found mainly in bones such as the pelvis, ribs and vertebrae, and near the upper ends of the thigh and arm bones.',
    'The yellow patches suggest groups of fat cells. We use the same adult example for everyone.',structure);
  add('osteon','An osteon is a cylinder of bone built up in layers around a narrow canal. Here you see it end on.',
    'As old bone is replaced, cells dig a tunnel through it. Other cells line the tunnel with new bone, one layer at a time. The rings are these layers, called lamellae. The dark spots mark tiny spaces that house bone cells.',
    'Osteons are roughly a fifth of a millimetre across. We draw regular rings and leave out the fine channels connecting the cells.',osteons,structure);
  add('centralCanal','A blood vessel runs along the centre of the osteon. It brings oxygen and nutrients to living cells in the bone.',
    'Tiny channels link the spaces that house these cells. The cells extend slender processes through the channels to reach their neighbours.',
    'The central canal is also called a Haversian canal. Zoom into the red vessel to see the iron in a red blood cell. We omit nerves and side branches.',structure,osteons);
  add('knee','The knee joins the thigh bone to the shin bone. The kneecap helps the thigh muscles straighten the leg.',
    'Smooth cartilage covers the ends of the bones. Two pads of cartilage called menisci help distribute the load. Ligaments limit unwanted movement.',
    'We show the joint from the front and omit most of the ligaments and cartilage. '+sides,leg,knee);
  add('tibia','The tibia is the larger of the two lower leg bones. It carries most of the load from the knee to the ankle.',
    'The thinner bone, the fibula, provides attachment points for muscles. Its lower end forms the bump on the outside of the ankle.',
    'The two bones are shown together. The ankle and foot bones are simplified. '+sides,leg,knee);
}
