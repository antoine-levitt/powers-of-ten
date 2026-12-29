// Named sections on the anatomy plate. x,y in mm, specimen offset and
// field radii in µm. Offsets in a microscopic drawing do not shrink on
// smaller people. Each smaller field is a cut through the central feature.
const anatomySections=(()=>{
  const routes=[],topics=new Map();
  function route(parent,x,y,material,steps,dx=0,dy=0) {
    const root=parent;
    const levels=steps.map(([radius,key,title,art,short,more],i)=>{
      if(!topics.has(key)) topics.set(key,{key,title,art,short,more,parent,x:x+dx/1000,y:y+dy/1000,radius,material});
      parent=key;
      // Show a small window while there is still enough of the parent
      // visible to locate it. The scene title changes closer in.
      const show=Math.min(16*radius,i?steps[i-1][0]*2.1:38000);
      return {radius,key,art,show:Math.max(show,radius*4)};
    });
    routes.push({root,x,y,dx,dy,material,levels});
  }
  const collagen=[.32,'collagenFibril','Collagen fibril','collagen',
    'Collagen molecules form long ropes called fibrils. The molecules lie alongside one another, staggered like bricks in a wall.',
    'The bands repeat about every 67 nanometres. Zoom in to see part of a collagen-like triple helix. The same model illustrates several types of collagen.'];
  const fibres=[16,'collagenBundle','Collagen bundle','tendon',
    'Bundles of collagen help tissue resist a pull. The wavy fibres can straighten before the tissue stretches further.',
    'Each bundle contains many finer fibrils. The section follows the length of one of them.'];
  const membrane=[.021,'cellBilayer','Cell membrane lipids','bilayer',
    'Two layers of lipids form a thin sheet. The heads face water on either side. The tails meet in the middle.',
    'The last view looks down on a patch of phosphate-containing heads. It shows phosphorus and oxygen and leaves out the tails and membrane proteins.'];
  const smooth=[17,'smoothCell','Smooth muscle cell','smooth',
    'Smooth muscle cells taper at both ends. They contract without the regular stripes seen in skeletal and heart muscle.',
    'Actin and myosin pull past one another. We use a sample of actin to illustrate the scale of its atoms.'];
  const cables=[.18,'smoothActin','Smooth muscle filaments','actin',
    'Thin actin filaments transfer force to anchoring points inside the cell and at its surface.',
    'This detail shows a short bundle of actin, leaving out the myosin and the other directions of pull.'];
  const mineral=[.085,'bonePlatelet','Bone mineral platelet','plates',
    'Tiny plates of mineral stiffen bone. They lie within and between collagen fibrils.',
    'Bone mineral resembles hydroxyapatite but contains carbonate and other substitutions. The close view uses an ideal crystal.'];
  const lattice=[.006,'apatite','Apatite lattice','crystal',
    'Calcium ions sit among phosphate groups in the mineral. The repeating arrangement makes a crystal.',
    'The example shows half a repeat of ideal hydroxyapatite viewed along its long axis. Some oxygen atoms overlap. We leave out hydrogen.'];
  const lamella=[2.5,'boneLamella','Bone lamella','fibrils',
    'Each ring of an osteon is a section through a layer of mineralised collagen.',
    'The bundles run in different directions in successive layers. Here we follow one bundle lengthwise.'];
  route('osteon',125,149,'apatite',[lamella,mineral,lattice],85);
  route('osteon',125,149,'lipid',[
    [5,'osteocyte','Osteocyte','osteocyte','An osteocyte lives in a small cavity in bone. Its slender extensions run through tiny channels.',
      'These cells help sense loads on bone. The section follows the surface of an extension to its membrane.'],membrane],68,-.21);
  route('marrow',134,149,'TGL',[
    [440,'marrowFat','Marrow fat cells','fat','Many cells in yellow marrow each contain one large fat droplet. It pushes the nucleus against the edge of the cell.',
      'The yellow patches in the wider view stand for groups of cells. Zoom into any orange droplet to see fat. The fine speckles help you track motion. The dark, flattened nuclei lead to DNA. In the remaining space we show water.'],
    [22,'fatDrop','Lipid droplet','droplet','A droplet stores fat as triglycerides. Each molecule has three fatty acids attached to glycerol.',
      'We repeat a view of one triglyceride, tristearin, so you can explore the whole droplet. The rows are a drawing convention. Hydrogen atoms are omitted.']]);
  route('tibia',229,518,'apatite',[
    [4100,'tibiaWall','Shin bone wall','compact','The shaft of the tibia has a dense outer wall. Long cylinders of bone run along it.',
      'This section looks across the cylinders. The centre of the sample is on the solid wall of one of them.'],lamella,mineral,lattice]);
  route('knee',174,323,'collagen',[
    [6500,'cartilage','Articular cartilage','cartilage','A smooth layer covers the joint surface on the back of the kneecap.',
      'We cut through the kneecap to expose this layer. Water and charged molecules help it resist compression.'],
    [65,'cartilageMatrix','Cartilage matrix','matrix','The cells sit in a springy matrix of water, proteins and long sugar chains.',
      'The network here contains mostly type II collagen. A tendon contains mostly type I.'],fibres,collagen]);
  route('mitral',24,-463,'collagen',[
    [640,'valveTissue','Valve tissue','tendon','Collagen bundles give the mitral valve leaflet strength as the ventricle contracts.',
      'The leaflet also contains elastic fibres and cells. We follow one of the bundles.'],fibres,collagen]);
  const fibre=[115,'skeletalFibre','Skeletal muscle fibre','striated',
    'One skeletal muscle fibre is a long cell. Many nuclei lie near its surface. Each fibre contains parallel bundles called myofibrils.',
    'Compare the shorter cells and central nuclei in heart muscle. At higher magnification both examples use the same resting sarcomere.'];
  const fascicle=[1500,'fascicle','Muscle fascicle','fascicle','Thin sheets of connective tissue separate the muscle into bundles called fascicles.',
    'Each bundle contains many fibres. The close view straightens them to show their stripes.'];
  for(const [parent,x,y] of [['quadriceps',-131,152],['shinMuscle',-125,500],['biceps',-247,-400],['diaphragm',-119,-378],['oesophagus',-25,-639]])
    route(parent,x,y,'striated',[fascicle,fibre]);
  route('myosin',46,-429,'ATP',[
    [.005,'myosinHead','Myosin head','motor','A myosin head binds ATP in a pocket separate from the surface that binds actin.',
      'When ATP binds, the head releases actin. The close view isolates one ATP molecule in the pocket.']],.0085,.008);
  route('armArtery',-267,-307,'actin',[
    [3200,'arteryWall','Artery wall','artery','A ring of smooth muscle in the artery wall can narrow the opening for blood.',
      'The section passes through the wall. The thin inner lining faces the blood.'],smooth,cables]);
  route('arteryWall',-267,-307,'blood',[
    [1376,'armBlood','Blood in the arm','blood','The central channel of the artery carries blood. The smooth muscle around it controls the width of the channel.',
      'The close view shows an illustrative layer of red cells in plasma.']],-1792);
  route('armVein',291,-308,'collagen',[
    [3200,'veinValve','Vein valve','vein','A flap in the vein can close when blood starts to flow backwards.',
      'Many veins in the limbs have these valves. Each flap is a fold of lining supported by connective tissue.'],fibres,collagen]);
  const lymphocyte=[
    [6,'lymphocyte','Lymphocyte','white','A lymphocyte is a white blood cell with a large nucleus. This example sits in a field of blood.',
      'Unlike a mature human red blood cell, it retains its chromosomes. We single out one cell rather than showing the usual proportions.'],
    [3.7,'lymphNucleus','Lymphocyte nucleus','nucleus','Chromatin fills much of the nucleus. It consists of DNA and proteins.',
      'Follow one thread to a short segment of the DNA double helix.'],
    [.4,'chromatinThread','Chromatin thread','thread','When the cell is not dividing, its chromosomes occupy regions of the nucleus as folded chromatin.',
      'The fibres bend in three dimensions. We follow one short stretch.'],
    [.054,'lymphChromatin','Nuclear DNA','helix','DNA wraps around small groups of proteins in the nucleus.',
      'The atomic view uses a fragment of DNA from a nucleosome.']];
  route('rightAtrium',-49,-485,'dna',lymphocyte,115);
  route('spleen',105,-345,'dna',[
    [2800,'splenicPulp','Red and white pulp','spleen','The pale islands are white pulp. The red pulp between them is full of blood.',
      'Follow an island to a cluster of immune cells or zoom between islands to see the cords and sinuses of the red pulp.'],
    [270,'whitePulp','White pulp','lymphoid','Lymphocytes gather around small arteries in the spleen.',
      'The pink circle is a small artery in cross section. The purple dots are cell nuclei.'],
    [6,'splenicCell','Splenic lymphocyte','white','A thin rim of cytoplasm surrounds a large nucleus.',
      'We isolate a lymphocyte from the cluster and follow its DNA.'],...lymphocyte.slice(1)]);
  // Landmarks in a continuous field provide a title and a search
  // target. Leave painting and point inspection to the parent field.
  route('splenicPulp',105,-345,'blood',[
    [56,'redPulp','Red pulp','landmark','Blood passes from strands of tissue called cords into wide channels called sinuses.',
      'Red cells squeeze through slits in the lining of a sinus. Macrophages remove damaged cells. Zoom into a red channel for blood or into a purple nucleus in a cord for DNA. We show a cross section and omit the slits.']],640);
  route('thyroidFollicles',-11,-628,'blood',[
    [16,'thyroidCapillary','Thyroid capillary','landmark','Tiny blood vessels run between the follicles. They carry hormones away from the gland.',
      'The thin lining separates the blood from the surrounding tissue. We show a single layer of red cells and leave out dissolved hormones.']],93,48);
  route('toothSection',-40,-689,'water',[
    [15,'dentine','Dentine tubules','landmark','Fine channels run from the pulp into the dentine. Each light blue opening is a cut across one of them.',
      'The channels contain fluid. A rim rich in mineral surrounds each one. The rest of the dentine contains collagen and mineral. We show water in the channels and omit the extensions of cells from the pulp.']],0,-1433.6);
  route('thyroid',-11,-628,'T44',[
    [380,'thyroidFollicles','Thyroid follicles','follicles','A ring of cells surrounds a store of protein called colloid in each follicle.',
      'Zoom into a purple nucleus for DNA, or into the golden centre for thyroxine. The cells make thyroglobulin. Iodine attaches to parts of this protein in the colloid.'],
    [86,'colloid','Thyroid colloid','follicles','The follicle stores thyroid hormones as part of thyroglobulin.',
      'The lining cells take up the protein and break it down to release hormones into the blood.'],
    [.002,'thyroxine','Thyroxine','ligand','Each molecule of thyroxine contains four iodine atoms, shown in purple. This gives the hormone its other name, T4.',
      'We isolate a molecule in water to show its structure. The spacing does not represent a concentration in the gland.']]);
  route('gallbladder',-91,-309,'CLR',[
    [5600,'bile','Bile','bile','The gallbladder lining absorbs water, concentrating the bile inside.',
      'The folds flatten as the sac fills. Zoom into the green liquid to see a molecule of cholesterol.'],
    [.002,'cholesterol','Cholesterol','ligand','Bile carries cholesterol from the liver to the intestine.',
      'Cholesterol mixes poorly with water. Bile salts and phospholipids help carry it in small aggregates. Here we isolate one molecule and omit hydrogen on the cholesterol.']]);
  route('incisor',-40,-689,'apatite',[
    [7200,'toothSection','Incisor in section','tooth','Enamel covers the crown. The yellow dentine inside it surrounds a cavity filled with soft pulp.',
      'The tooth continues upwards into the jaw. The close view follows the enamel at the cutting edge.'],
    [34,'enamel','Enamel rods','enamelRods','Enamel consists mostly of mineral. Bundles of crystals form rods a few micrometres wide.',
      'We look across a group of rods, then along a bundle of crystals.'],
    [.18,'enamelCrystal','Enamel crystals','crystallites','Long apatite crystals run side by side in an enamel rod.',
      'We use the same ideal crystal as in the bone sample.'],lattice]);
  for(const [parent,x,y,key,title] of [
    ['clavicle',-145,-606,'clavicleWall','Collarbone wall'],
    ['humerus',202,-432,'humerusWall','Humerus wall'],
    ['ulna',296,-207,'ulnaWall','Ulna wall'],
    ['radiusBone',355,-207,'radiusWall','Radius wall'],
    ['fibula',245,518,'fibulaWall','Fibula wall'],
    ['footBones',280,720,'metatarsal','Metatarsal wall']])
    route(parent,x,y,'apatite',[
      [1900,key,title,'compact','The shaft has a layer of compact bone. Look for rings around tiny canals.',
        'Each ring is a layer of mineralised collagen.'],lamella,mineral,lattice]);
  route('leftAtrium',15,-481,'lipid',[
    [1.6,'platelet','Platelet','platelet','Platelets are small cell fragments that help stop bleeding. They have granules but no nucleus.',
      'Platelets come from large cells in bone marrow. Here we look at the surface of one resting platelet.'],membrane],84,-4);
  const airwayLining=[
    [53,'airwayLining','Airway lining','cilia','Moving hairs called cilia sweep mucus towards the throat.',
      'The drawing cuts through the wall of the airway. The cells rest on a thin basement membrane.'],
    [.46,'motileCilium','Motile cilium','ciliaCross','A section across a typical motile cilium shows nine outer pairs of microtubules and two in the centre.',
      'Molecular motors slide adjacent pairs past each other and bend the cilium.'],
    [.042,'microtubule','Microtubule','tubule','Tubulin proteins form the wall of a hollow tube about 25 nanometres across.',
      'The section follows the wall rather than the hollow centre.']];
  route('trachea',-33,-568,'tubulin',airwayLining);
  route('mainBronchus',-78,-497,'tubulin',airwayLining);
  route('alveolus',-123,-476,'lipid',[
    [2,'airBarrier','Air–blood barrier','barrier','Oxygen crosses a thin lung cell, a shared basement membrane and a capillary lining cell before reaching blood.',
      'This cut across the thin part of an air sac shows only a short stretch of the wall.'],membrane],5);
  route('glomerulus',118,-270,'lipid',[
    [1.3,'filterBarrier','Glomerular filter','filter','Fluid crosses a perforated lining, a basement membrane and gaps between the feet of podocytes.',
      'A thin diaphragm spans each gap. Blood cells stay in the capillary and very little albumin normally crosses. We follow the membrane of one foot.'],membrane],0,7);
  route('renalPyramid',108,-270,'aquaporin',[
    [380,'collectingDuct','Collecting duct','duct','Collecting ducts carry fluid through the medulla. Nephron loops run alongside them.',
      'A hormone called vasopressin helps the body save water by increasing the number of water channels at the surface of certain duct cells.'],
    [6,'ductCell','Collecting duct cell','ductCell','The surface of this cell faces fluid in the collecting duct.',
      'Water can enter through aquaporin 2. Other channels let it leave on the opposite side.'],
    [.024,'aquaporin2','Aquaporin 2','channel','Water molecules pass through a narrow pore in this membrane protein.',
      'Four copies of the protein sit together. Each has its own pore. The atomic view follows the protein around a pore.']]);
  route('renalPelvis',93,-270,'URE',[
    [590,'urine','Urine','liquid','Urine is mostly water. It carries dissolved substances including urea out of the body.',
      'The liver makes urea from nitrogen released as amino acids are broken down. The molecular view isolates one urea molecule.'],
    [.012,'urea','Urea in water','solute','A urea molecule contains a carbon atom, an oxygen atom and two nitrogen atoms, together with four hydrogen atoms.',
      'The dots indicate water around one selected molecule. We omit the other solutes and leave hydrogen out of the atomic projection.']]);
  route('ureter',76,-205,'actin',[
    [1450,'ureterWall','Ureter wall','ureter','Smooth muscle in the ureter wall squeezes urine along the tube in waves.',
      'The lining folds when the ureter is empty. The example follows the muscular layer.'],smooth,cables]);
  route('bladder',-31,-44,'lipid',[
    [760,'urothelium','Bladder lining','lining','The bladder lining unfolds as the bladder fills. The cells on its surface spread out.',
      'These large surface cells form a barrier between urine and tissue. The close view follows the surface membrane.'],membrane]);
  const wrap=[8,'nerveFibre','Myelinated nerve fibre','axon',
    'The axon carries electrical signals. A cell wraps many layers of its membrane around it, forming a sheath called myelin.',
    'The central spot marks a cut through the sheath. The section follows the wraps rather than the fluid inside the axon.'];
  const myelin=[.097,'myelin','Myelin','myelin','The repeated layers of myelin insulate the axon.',
    'The spacing differs between nerves. The drawing shows paired membranes and omits the proteins holding them together.'];
  route('spinalCord',-53,-647,'lipid',[
    [5900,'cordSection','Spinal cord section','cord','Grey matter forms a butterfly shape in the centre. The surrounding white matter contains bundles of axons.',
      'This section is turned to face you. Oligodendrocytes make myelin in the spinal cord.'],
    [65,'whiteMatter','White matter','nerves','These small circles are cross sections of nerve fibres. Many have a sheath of myelin.',
      'The drawing singles out one myelinated fibre.'],wrap,myelin,membrane]);
  route('peripheralNerve',-229,-485,'lipid',[
    [1150,'nerveBundle','Nerve fascicle','peripheral','Connective tissue divides a nerve into bundles of axons.',
      'Outside the brain and spinal cord, Schwann cells make the myelin. One Schwann cell wraps one segment of an axon.'],wrap,myelin,membrane]);
  route('brain',-67,-808,'GLU',[
    [6800,'greyMatter','Cerebral cortex','cortex','A layer of grey matter follows the folds of the brain. Underneath lie many myelinated axons.',
      'The cut follows grey matter into a patch with nerve cell bodies and their branches.'],
    [180,'neuron','Cortical neuron','neuron','A nerve cell receives signals on branches called dendrites. Its axon can carry a signal to other cells.',
      'We follow a contact on one dendrite. The drawing leaves out many neighbouring cells.'],
    [1.5,'synapse','Excitatory synapse','synapse','Small vesicles release glutamate into the gap between two cells. It binds to receptors on the receiving cell.',
      'Glutamate is one of many neurotransmitters. We isolate its heavy atoms in the gap.']]);
  for(const x of [-86,12]) route('eye',x,-734,'retinal',[
    [6700,'retina','Retina','retina','A layer at the back of the eye contains light-sensitive rods and cones. Rods help you see in dim light.',
      'The section passes through the eye to the retina and turns the layers sideways.'],
    [52,'rodLayer','Rods and cones','rods','Light reaches the long outer segments of rods and cones near the back of the retina.',
      'The flat discs in a rod contain rhodopsin. The next view follows a short part of one rod.'],
    [4,'rodDiscs','Rod outer segment','discs','The outer end of a rod contains a stack of membrane discs packed with rhodopsin.',
      'Each disc provides a large surface for catching light.'],
    [.015,'rhodopsin','Rhodopsin','opsin','Light changes the shape of retinal inside rhodopsin. This starts a signal in the rod.',
      'The molecular view isolates the carbon skeleton of bound retinal in a dark-state example from cattle.']]);
  for(const x of [46,-120]) route('ear',x,-736,'actin',[
    [5600,'cochlea','Cochlea','cochlea','The coiled tube of the inner ear contains a sensory strip. Different parts respond best to different frequencies.',
      'The section looks through the outer ear to the cochlea.'],
    [390,'organCorti','Organ of Corti','organ','The sensory strip runs along the cochlea. Its hair cells rest among supporting cells.',
      'The sheet beneath them moves in response to sound. This example cuts across one turn of the spiral.'],
    [29,'hairCell','Inner ear hair cell','hairCell','Sound bends the projections on top of a hair cell. This changes the flow of ions into the cell.',
      'The projections are called stereocilia. Unlike the moving cilia in an airway, they contain bundles of actin.'],
    [.32,'stereocilium','Stereocilium','actin','Parallel actin filaments stiffen each projection. The whole bundle can pivot at its base.',
      'We use a muscle actin sample to illustrate the size of the atoms.']]);
  route('stomach',37,-322,'protonPump',[
    [2700,'gastricPit','Gastric pits','pits','The stomach lining dips into small pits. Glands open at their bases.',
      'The surface cells supply mucus. We follow one of the deeper acid-producing cells.'],
    [22,'parietalCell','Parietal cell','parietal','A parietal cell secretes acid into a channel that opens into the gland.',
      'The folds of its membrane provide space for many proton pumps.'],
    [.024,'gastricPump','Gastric proton pump','pump','This protein uses energy from ATP to move hydrogen ions out of the cell in exchange for potassium ions.',
      'The atomic example is part of a pump from pig stomach.']]);
  route('smallIntestine',-35,-171,'actin',[
    [1500,'intestinalVillus','Intestinal villi','villi','Finger-shaped villi enlarge the surface of the small intestine. Each contains many cells.',
      'Blood vessels and a lymph vessel run through the core. Follow the layer facing the food.'],
    [21,'enterocyte','Absorptive cell','brush','An absorptive cell carries thousands of smaller projections called microvilli.',
      'Together they form the brush border. A villus is made of many cells. A microvillus is part of just one.'],
    [.21,'microvillus','Microvillus','actin','A bundle of actin filaments supports the membrane of each microvillus.',
      'The atomic example uses muscle actin to illustrate the scale.']]);
  route('colon',52,-172,'bacterialRna',[
    [680,'colonLining','Colon lining','colon','The colon has many straight glands but lacks the long villi of the small intestine.',
      'We follow the contents on the open side of the lining.'],
    [4,'gutMicrobe','Gut bacterium','microbe','Bacteria in the large intestine use substances that escape digestion further up the gut.',
      'The example is a rod-shaped cell without a membrane-bound nucleus. The small dots inside include ribosomes.'],
    [.045,'gutRibosome','Bacterial ribosome','ribosome','A bacterial ribosome joins amino acids together. It contains RNA and proteins.',
      'The atomic example shows ribosomal RNA from E. coli.']]);
  route('liver',-107,-341,'GLC',[
    [1800,'lobule','Liver lobule','liver','Blood passes between plates of liver cells towards a central vein.',
      'We draw a regular pattern to show the direction of flow. Real lobules vary in shape.'],
    [21,'hepatocyte','Liver cell','liverCell','A liver cell can store glucose in the form of glycogen. Between meals it can release glucose into the blood.',
      'The small granules in the cytoplasm indicate stores of glycogen.'],
    [.064,'glycogen','Glycogen','glycogen','Chains of glucose units branch repeatedly in a glycogen particle.',
      'For scale we isolate a free glucose molecule. In glycogen the units are linked and the atoms at each link differ.']]);
  route('pancreas',-16,-303,'insulin',[
    [340,'islet','Pancreatic islet','islet','Small groups of hormone-producing cells are scattered among much more numerous digestive glands.',
      'The close view follows a beta cell in one of these groups.'],
    [9,'betaCell','Beta cell','beta','When blood glucose rises, beta cells can release insulin into nearby blood vessels.',
      'The dark cores of the granules contain concentrated insulin.'],
    [.25,'insulinGranule','Insulin granule','granule','A membrane encloses the stored hormone. When the membrane joins the cell surface the contents can leave the cell.',
      'Insulin consists of two linked protein chains. The atomic view shows part of human insulin.']]);
  route('dermis',-287,-221,'collagen',[
    [1300,'skinSection','Skin section','skin','The epidermis lies on top of the dermis. Its outermost cells are dead. Deeper layers contain living cells.',
      'Sweat glands lie below the surface. The duct opens through the epidermis. This cut follows collagen in the dermis.'],fibres,collagen]);
  route('skinSection',-287,-221,'lipid',[
    [110,'sweatGland','Sweat gland','gland','The secretory part of a sweat gland is a coiled tube. A section can cross the same tube many times.',
      'Cells in its wall move salts into the fluid. Water follows. A duct carries the sweat to a pore at the surface.'],membrane],390,455);
  route('plasma',1,-449,'GLC',[
    [.014,'bloodGlucose','Glucose in plasma','solute','Glucose circulates dissolved in the water of plasma. Cells can take it up and use it as fuel.',
      'The spacing of the glucose molecules in water is illustrative.']],-4,84);
  route('knee',-137,312,'collagen',[
    [4500,'quadricepsTendon','Quadriceps tendon','tendon','A tendon carries the pull of the thigh muscles to the kneecap.',
      'Strong bundles run along the direction of pull. The band below the kneecap continues to the tibia.'],fibres,collagen]);
  route('hip',106,-113,'apatite',[
    [7800,'hipTrabeculae','Spongy bone in the pelvis','trabeculae','Thin struts of bone form a network between two layers of compact bone.',
      'The spaces contain marrow. Here we use the same fat cells as in the thigh bone and omit the blood-forming cells.'],lamella,mineral,lattice]);
  route('tibia',176,368,'apatite',[
    [8200,'spongyBone','Spongy bone','trabeculae','Near the knee, a network of thin sheets and struts supports the surface of the tibia. Marrow fills the spaces.',
      'Each strut is called a trabecula. The central example leads to its solid layers.'],lamella,mineral,lattice]);
  route('renalTubule',118,-270,'actin',[
    [9,'kidneyBrush','Kidney brush border','kidneyBrush','Cells in the first part of the tubule have many projections facing the fluid. Their large surface helps recover filtered substances.',
      'We take a section through one proximal tubule. Its microvilli contain bundles of actin.'],
    [.21,'kidneyMicrovillus','Renal microvillus','actin','The cell membrane follows the outline of each projection. A bundle of actin supports it from within.',
      'The drawing leaves out transport proteins. The atomic example uses muscle actin.']],186,12);
  route('skinSection',-287,-221,'lipid',[
    [140,'skinNerve','Sensory ending','ending','Fine branches of sensory nerve fibres reach into the epidermis. Some respond to temperature or potentially damaging stimuli.',
      'A free nerve ending has no myelin sheath at its tip. We follow the membrane of one terminal branch.'],membrane],-460,-690);
  route('lung',-89,-490,'lipid',[
    [8300,'bronchus','Bronchial branches','bronchus','Each main bronchus divides repeatedly inside a lung. Smaller branches eventually give way to bronchioles.',
      'The section skips several generations of branches. The terminal region contains air sacs.'],
    [760,'bronchiole','Respiratory bronchiole','airSpaces','Air sacs open off the walls of respiratory bronchioles. Oxygen can pass into blood here.',
      'We cut across a small group of air sacs and follow their moist lining.'],
    [.023,'surfactant','Lung surfactant','surfactant','A film on the liquid lining of the air sacs lowers surface tension. It helps keep the sacs open.',
      'The heads of the phospholipids face the liquid and their tails face air. The close view shows an idealised patch of head groups.']]);
  return {routes,topics};
})();
const sectionViews=Array.from(anatomySections.topics.values(),s=>
  [s.key,s.title,s.x,s.y,2.6*s.radius*1e-6,s.parent+' '+s.title+' '+s.material]);

// A specimen is a labelled circular window, not a texture stretched over
// the organ. Reveal each smaller window at its actual position and size.
function bodySections(scenes,muscle,blood,matter) {
  const {routes}=anatomySections;
  const tau=2*Math.PI;
  const roots=new Map();
  let marrow;
  // Some final windows are composites too. The surrounding membrane,
  // solvent or protein remains selectable beside the named molecule.
  const backgroundMaterial={synapse:'water',actin:'water',motor:'myosin',channel:'lipid',pump:'lipid',opsin:'lipid',
    granule:'water',tubule:'water'};
  for(const spec of routes) {
    // Shared tissues inherit the trail of the organ being visited.
    let parent=scenes[spec.root];
    const levels=spec.levels.map(level=>{
      const ancestor=anatomySections.topics.get(spec.root)?.parent;
      const from=level.art==='landmark' ? scenes[ancestor]?.title : undefined;
      const host={...scenes[level.key],trail:[from??parent.trail.at(-1),parent.title]};
      parent=host;
      return {...level,host};
    });
    const route={...spec,levels};
    if(route.root==='marrow') route.field=marrow=marrowField(levels,matter);
    const x=Math.floor(route.x/40),y=Math.floor(route.y/40);
    for(let i=x-1;i<=x+1;i++) for(let j=y-1;j<=y+1;j++) {
      const cell=i*100+j;
      if(!roots.has(cell)) roots.set(cell,[]);
      roots.get(cell).push(route);
    }
  }
  const tissue=tissueSamples(matter,muscle,blood,marrow);
  for(const list of roots.values()) list.sort((a,b)=>a.levels[0].radius-b.levels[0].radius);
  function nearby(p) {
    return roots.get(Math.floor(p.xMM/40)*100+Math.floor(p.yMM/40))??[];
  }
  function relative(p,route) {
    const x=(p.xMM-route.x)*1000*p.body.scale-route.dx;
    const y=(p.yMM-route.y)*1000*p.body.scale-route.dy;
    return {x:x*1e-6,y:y*1e-6,d:Math.hypot(x,y)};
  }
  function locate(p,span=p.site.span*1e6,context=false) {
    if(span>40000) return;
    for(const route of nearby(p)) {
      if(span>route.levels[0].show) continue;
      const first=route.levels[0];
      if(first.art==='landmark' && (!context || span<first.radius*.6)) continue;
      const q=relative(p,route);
      if(route.field) {
        if(q.d<route.field.radius(p) && (!context || span<=route.levels[0].radius*4))
          return {route,...route.field.locate(q,span,context)};
        continue;
      }
      for(let j=route.levels.length-1;j>=0;j--) {
        const level=route.levels[j];
        // The colloid view also frames the lining. Only the interior
        // belongs to the store of protein.
        if(level.key==='colloid' && q.d>=65) continue;
        if(span<=(context?level.radius*4:level.show) && q.d<level.radius) return {level,q,route};
      }
    }
  }
  // At the annotated scale keep the section intact. An unresolved
  // patch can then open into a representative sample of that tissue.
  // Keep the air sac drawing intact until its small lumens fill the view.
  const detail=(span,{art,radius})=>art==='airSpaces'
    ? 1-refinement(span,radius*.16,radius*.32)
    : 1-refinement(span,radius*.32,radius*.78);
  function inspect(p,px,context) {
    const sample=locate(p,p.site.span*1e6,context);
    if(!sample) return;
    const {level,q,route}=sample,host=level.host;
    if(level.art==='landmark') return host;
    if(route.field) return route.field.inspect(sample,px,context);
    if(route.material==='blood')
      return context ? blood.context(q,p.site.span,host) : blood.inspect(q,px,host);
    if(!context && level.art==='bile' && detail(p.site.span*1e6,level)<.5 && region(level,q)!=='CLR')
      return {...scenes.gallbladder,title:'Gallbladder wall'};
    if(level!==route.levels.at(-1)) {
      if(detail(p.site.span*1e6,level)<.5) return host;
      const material=level.art==='follicles' ? 'follicles' : region(level,q);
      return tissue.inspect(host,q,px,context,level.radius,p.site.span,material);
    }
    if(route.material==='striated')
      return p.site.span<20e-6 ? muscle.skeletal(q,p.site.span,px,context) : host;
    if(backgroundMaterial[level.art] && px<1e-9/30 && (!context || p.site.span<level.radius*1e-6)) {
      const key=region(level,q)??backgroundMaterial[level.art];
      if(key!==route.material) return tissue.inspect(host,q,px,context,level.radius,p.site.span,key);
    }
    if(context || px>9e-12) return host;
    return matter.inspect(route.material,q,host);
  }
  // Run the same seeded drawing once to record material boundaries in
  // section coordinates. Use vector paths so zoom and device resolution
  // cannot move a nucleus, lumen or granule.
  const masks=new Map(),pen=document.createElement('canvas').getContext('2d');
  pen.canvas.width=pen.canvas.height=1;
  function regions(level) {
    if(!masks.has(level.art)) {
      const paths=[];
      pen.save();illustration(pen,level.art,paths);pen.restore();
      masks.set(level.art,paths);
    }
    return masks.get(level.art);
  }
  function region(level,q) {
    const k=1e8/level.radius,x=q.x*k,y=q.y*k;
    return regions(level).findLast(p=>Math.abs(p.x-x)<=p.r && Math.abs(p.y-y)<=p.r &&
      pen.isPointInPath(p.path,x,y))?.key;
  }
  function illustration(c,art,paths) {
    function zone(key,x,y,a,b=a,angle=0,rect=false) {
      if(!paths) return;
      const m=c.getTransform().translate(x,y).rotate(angle*180/Math.PI);
      const path=new Path2D(),shape=new Path2D();
      if(rect) shape.rect(-a,-b,2*a,2*b);
      else shape.ellipse(0,0,a,b,0,0,tau);
      path.addPath(shape,m);
      paths.push({key,path,x:m.e,y:m.f,r:Math.hypot(a,b)*Math.max(Math.hypot(m.a,m.b),Math.hypot(m.c,m.d))});
    }

    const oval=(x,y,r,s,col,a=0)=>{
      c.beginPath();c.ellipse(x,y,r,s,a,0,tau);c.fillStyle=col;c.fill();
    };
    const stroke=(path,col,w)=>{
      c.strokeStyle=col;c.lineWidth=w;c.stroke(new Path2D(path));
    };
    const g={c,oval,stroke,zone,rand:sampleRandom(74),
      boundary(key,d) {
        if(!paths) return;
        const path=new Path2D();
        path.addPath(new Path2D(d),c.getTransform());
        paths.push({key,path,x:0,y:0,r:150});
      },
      segment(key,x,y,u,v,w) {
        if(!paths) return;
        const length=Math.hypot(u-x,v-y);
        const m=c.getTransform().translate((x+u)/2,(y+v)/2).rotate(Math.atan2(v-y,u-x)*180/Math.PI);
        const path=new Path2D(),shape=new Path2D();
        shape.roundRect(-(length+w)/2,-w/2,length+w,w,w/2);
        path.addPath(shape,m);
        paths.push({key,path,x:m.e,y:m.f,r:(length+w)/2});
      },
      base(col){c.fillStyle=col;c.fillRect(-101,-101,202,202);},
      disc(x,y,r,col){oval(x,y,r,r,col);},
      line(x,y,u,v,col,w){
        c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke();
      },
      shape(d,col,edge,w=1){
        const path=new Path2D(d);
        if(col) {c.fillStyle=col;c.fill(path);}
        if(edge) {c.strokeStyle=edge;c.lineWidth=w;c.stroke(path);}
      }};
    c.lineJoin=c.lineCap='round';
    if(!organArt(art,g) && !supportArt(art,g) && !neuralArt(art,g) && !visceralArt(art,g))
      throw Error('Missing tissue illustration '+art);
  }
  // Render the visible windows in decreasing order of radius. A second
  // specimen can sit off centre inside the first (e.g. the sweat gland).
  function paint(c,p,px,dpr,background) {
    const span=p.site.span*1e6;
    if(span>50000) return background();
    const {width:w,height:h}=c.canvas,k=dpr*1e-6/px,reach=.5*Math.hypot(w,h)/k;
    const windows=[];
    for(const route of nearby(p)) {
      if(route.levels[0].art==='landmark' || span>=route.levels[0].show*1.25) continue;
      const q=relative(p,route);
      if(route.field) {
        const radius=route.field.radius(p),level=route.levels[0];
        if(q.d<radius+reach) windows.push({level,route,q,radius,full:q.d+reach<radius && span<=level.show*.8});
        continue;
      }
      for(const level of route.levels) {
        const {show,radius}=level;
        if(span>=show*1.25 || q.d>radius+reach) break;
        // Colloid and its surrounding cells share one continuous drawing.
        if(level.key==='colloid') continue;
        windows.push({level,route,q,full:q.d+reach<radius && span<=show*.8});
      }
    }
    windows.sort((a,b)=>b.level.radius-a.level.radius);
    const start=windows.findLastIndex(win=>win.full);
    if(start<0) background();
    for(let i=Math.max(start,0);i<windows.length;i++) {
      const {level,route,q,full,radius=level.radius}=windows[i],{art,show}=level;
      const inner=level===route.levels.at(-1),material=route.material;
      const atomic=inner && material!=='striated' && material!=='blood';
      const alpha=route.field ? 0 : art==='ligand' ? 1 : atomic ? refinement(1e-9/px,Math.min(30,1/radius),Math.min(95,16/radius)) :
        inner ? 0 : detail(span,level);
      c.save();c.resetTransform();
      c.translate(w/2-q.x*1e6*k,h/2-q.y*1e6*k);
      c.scale(k*radius/100,k*radius/100);
      if(!full) {c.beginPath();c.arc(0,0,100,0,tau);c.clip();}
      c.globalAlpha=1-refinement(span,show*.8,show*1.25);
      if(route.field) route.field.paint(c,q,px,dpr);
      else if(art==='follicles') tissue.paint(c,level.host,q,px,dpr,c.globalAlpha,radius,art);
      else if(art==='blood') {
        c.fillStyle='#7f2138';c.fillRect(-101,-101,202,202);
        if(px<4e-6) blood.paint(c,q,px,dpr);
      } else {
        if(alpha<1) illustration(c,art);
        if(alpha) {
          const layer=key=>{
            if(atomic && key!=='water') matter.paint(c,key,q,px,dpr,alpha);
            else tissue.paint(c,level.host,q,px,dpr,alpha,radius,key);
          };
          layer(atomic ? backgroundMaterial[art]??material : undefined);
          if(!atomic || backgroundMaterial[art]) {
            // Combine adjacent masks of the same material. A whole
            // network of struts or vessels needs only one texture pass.
            const scale=100/radius;
            let name,mask;
            const flush=()=>{
              if(!mask) return;
              c.save();c.clip(mask);layer(name);c.restore();
            };
            for(const {key,path,x,y,r} of regions(level)) {
              if(Math.hypot(x-q.x*1e6*scale,y-q.y*1e6*scale)>r+reach*scale) continue;
              if(key!==name) {flush();name=key;mask=new Path2D();}
              mask.addPath(path);
            }
            flush();
          }
        }
        if(inner && material==='striated') muscle.paintSkeletal(c,q,px,dpr);
      }
      if(!full && !route.field && !alpha && radius*k<2000 && !(art==='follicles' && span<1500)) {
        c.beginPath();c.arc(0,0,100,0,tau);c.lineWidth=2;c.strokeStyle='#572d43';c.stroke();
      }
      c.restore();
    }
  }
  return {inspect,paint,locate,tissue};
}

function sectionGuide(add) {
  const structures={collagen:'1CAG',insulin:'3I40',retinal:'1F88',protonPump:'5YLV',
    tubulin:'1TUB',aquaporin:'4NEF',bacterialRna:'4YBB',dna:'9K42',actin:'3J8A',striated:'3J8A'};
  const sources=[
    ['armBlood','Blood vessels · OpenStax','https://openstax.org/books/anatomy-and-physiology/pages/20-1-structure-and-function-of-blood-vessels'],
    ['spongyBone','Bone structure · OpenStax','https://openstax.org/books/anatomy-and-physiology-2e/pages/6-3-bone-structure'],
    ['cellBilayer','Membrane structure · OpenStax','https://openstax.org/books/biology-2e/pages/5-1-components-and-structure'],
    ['redPulp','Splenic cords and sinuses · Columbia','https://histologylab.ctl.columbia.edu/HistologyLabManual.pdf#page=46'],
    ['thyroidCapillary','Thyroid histology · Duke','https://histology.oit.duke.edu/NormalBody/Endocrine/Endocrine_2024.html'],
    ['dentine','Dentine microstructure','https://pmc.ncbi.nlm.nih.gov/articles/PMC4843625/'],
    ['toothSection enamel enamelCrystal','Enamel structure','https://pmc.ncbi.nlm.nih.gov/articles/PMC2885799/'],
    ['thyroidFollicles colloid thyroxine','Thyroid follicles','https://www.ncbi.nlm.nih.gov/books/NBK551659/'],
    ['thyroidFollicles colloid','Thyroid histology · Duke','https://histology.oit.duke.edu/NormalBody/Endocrine/Endocrine_2024.html'],
    ['bile cholesterol','Bile composition','https://www.ncbi.nlm.nih.gov/books/NBK279386/'],
    ['splenicPulp whitePulp splenicCell','Spleen','https://www.ncbi.nlm.nih.gov/books/NBK537307/'],
    ['clavicleWall humerusWall ulnaWall radiusWall hipTrabeculae fibulaWall metatarsal bonePlatelet boneLamella apatite tibiaWall osteocyte','Bone mineral','https://pmc.ncbi.nlm.nih.gov/articles/PMC11469168/'],
    ['cordSection whiteMatter nerveBundle nerveFibre myelin','Myelin','https://pmc.ncbi.nlm.nih.gov/articles/PMC9989179/'],
    ['marrowFat fatDrop','Marrow fat','https://pmc.ncbi.nlm.nih.gov/articles/PMC6993042/'],
    ['filterBarrier collectingDuct aquaporin2 urine ureterWall urothelium','Kidney and glomerulus','https://www.ncbi.nlm.nih.gov/books/NBK554544/'],
    ['hairCell stereocilium cochlea','Hearing','https://pmc.ncbi.nlm.nih.gov/articles/PMC5658794/'],
    ['retina rodDiscs rhodopsin','Vision','https://www.ncbi.nlm.nih.gov/books/NBK470322/'],
    ['lymphocyte lymphNucleus lymphChromatin platelet','Blood cells','https://www.ncbi.nlm.nih.gov/books/NBK2263/'],
    ['valveTissue veinValve arteryWall','Valves and arteries','https://pmc.ncbi.nlm.nih.gov/articles/PMC6496809/'],
    ['skeletalFibre fascicle myosinHead','Skeletal muscle','https://pmc.ncbi.nlm.nih.gov/articles/PMC4520247/'],
    ['intestinalVillus enterocyte microvillus colonLining','Intestinal lining','https://www.ncbi.nlm.nih.gov/books/NBK279025/'],
    ['lobule hepatocyte glycogen','Glycogen','https://pmc.ncbi.nlm.nih.gov/articles/PMC3113368/'],
    ['airBarrier','Blood–gas barrier','https://pmc.ncbi.nlm.nih.gov/articles/PMC7366783/'],
    ['bronchus bronchiole surfactant','Airway lining','https://pmc.ncbi.nlm.nih.gov/articles/PMC9143813/'],
    ['kidneyBrush kidneyMicrovillus','Kidney microvilli','https://pmc.ncbi.nlm.nih.gov/articles/PMC2793055/'],
    ['skinSection sweatGland skinNerve','Skin','https://www.ncbi.nlm.nih.gov/books/NBK470464/']
  ];
  for(const s of anatomySections.topics.values()) {
    const links=[],id=structures[s.material];
    for(const [keys,title,url] of sources) if(keys.split(' ').includes(s.key)) links.push([title,url]);
    if(s.key==='thyroxine') links.push(['Iodine · RSC','https://periodic-table.rsc.org/element/53/Iodine']);
    if(id) links.push(['Molecular example · PDB '+id,'https://www.rcsb.org/structure/'+id]);
    if(['URE','GLU','ATP','GLC','TGL','T44','CLR'].includes(s.material))
      links.push(['Molecular example · '+s.material,'https://www.rcsb.org/ligand/'+s.material]);
    const note=s.material==='TGL'?'The cells are illustrative.':'The centre follows the named example. Elsewhere we show representative samples. Molecular views repeat small projections.';
    const model=id?' The fragment omits hydrogen.':
      s.material==='lipid'?' Lipid heads are schematic.':'';
    add(s.key,s.short,s.more,note+model,...links);
  }
}
