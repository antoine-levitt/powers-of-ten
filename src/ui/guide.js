// Each picker returns a topic, independent of the displayed title and any
// instance number. Keep measurements of the selected point on the hit itself.
const fieldGuide=(()=>{
  const topics=new Map();
  spaceGuide(add);
  earthGuide(add);
  atomGuide(add);
  chestGuide(add);
  anatomyGuide(add);
  sectionGuide(add);
  const ridges=['Fingerprint ridges and grip · PNAS','https://pmc.ncbi.nlm.nih.gov/articles/PMC7749313/'];
  add('person','A person 1.75 metres tall measures 1,750 millimetres from head to heel. An adult hand is about a tenth of that length.',
    'Melanin gives skin much of its colour and absorbs ultraviolet radiation. Over many generations, populations living under intense ultraviolet light, often near the equator, generally evolved darker skin. People move, and skin tones vary widely within a city.',
    'The people on each blanket form an invented household. Adults and children share one anatomical diagram, scaled to fit. Their cells and molecules keep the same scale. The figures do not represent local populations.',
    ['Human skin color variation · Smithsonian','https://humanorigins.si.edu/evidence/genetics/human-skin-color-variation']);
  const weaving=['Basic woven fabrics · CottonWorks','https://cottonworks.com/learning-hub/weaving/basic-woven-fabric-designs/'];
  add('blanket','A blanket separates the body from damp grass and slows heat loss to the ground.',
    'Air trapped between fibres conducts heat slowly. Compressing a blanket squeezes out some of this air and reduces the insulation.',
    'The blanket is flat. At close range we show a plain weave, with a larger spacing between threads than in the shirt.',weaving);
  add('fabric','Woven fabric consists of two sets of threads that cross each other. Each thread is a bundle of fibres.',
    'The loom holds one set of threads, the warp, under tension. The weft passes across the warp. In a plain weave, a weft thread passes alternately over and under successive warp threads.',
    'The blanket, shirt, canvas shoes and furnishings share a plain weave. We show the twist of the fibres, with regular spacing and no loose ends.',weaving);
  add('cotton','A cotton fibre is a single elongated cell that grows from the surface of a cotton seed. Most of the mature fibre is cellulose.',
    'As the cell grows, it deposits layers of cellulose in its wall. The hollow fibre flattens and twists as it dries. Spinning many fibres together makes a stronger yarn.',
    'We use cotton for the blanket, shirt, denim and upholstery. The close view follows the uppermost thread into one sample of its wall. The bundles are schematic. At molecular scale we show an ordered sheet of cellulose and omit dyes and less ordered regions.',
    ['Cotton fibre development · CottonWorks','https://cottonworks.com/wp-content/uploads/2017/11/3-Secondary_Wall_Development.pdf'],
    ['Cellulose Iβ · Nishiyama et al.','https://doi.org/10.1021/ja0257319']);
  add('denim','The diagonal lines in denim come from the way the threads cross in a twill weave.',
    'In many blue jeans the warp threads are dyed with indigo and the weft threads are left pale. More of the blue threads show on the outside than on the inside.',
    'In this example each blue thread passes over three pale threads and under one. The next blue thread repeats this pattern one crossing further along.',weaving);
  add('grass','A blade of grass is a long, narrow leaf. Its veins run alongside one another for most of its length.',
    'A lawn can grow back after mowing because grass leaves grow from near their base. Cutting off the tips leaves much of the growing tissue in place.',
    'The veins follow each blade. At higher magnification we use the same example of green tissue for every blade in the lawn and meadow. The cells have a fixed orientation.',
    ['Grass leaves · Oregon State University','https://forages.oregonstate.edu/regrowth/grass-structures/function']);
  const leafTissue=['Leaf structure · OpenStax','https://openstax.org/books/biology-2e/pages/30-4-leaves'];
  add('grassCell','Inside a grass blade, cells full of chloroplasts use light to make sugars. This green tissue is called the mesophyll.',
    'Veins carry water into the leaf and take sugars away. Carbon dioxide reaches the cells through small air spaces connected to pores in the surface.',
    'The view passes through the surface to a single layer of green cells. It leaves out the air spaces and the specialised cells that surround each vein. The organelles use the same examples as the broad leaf.',leafTissue);
  add('hair','A hair is a flexible shaft made mostly of keratin, a protein also found in nails.',
    'Flat, overlapping cells form the outer layer of a hair, called the cuticle. They protect the thicker inner cortex, where pigment gives the hair its colour.',
    'These hairs are roughly 70 micrometres wide. We show a small group of strands running in the same direction. The edges of the cuticle cells are emphasised.',
    ['The structure of people’s hair','https://pmc.ncbi.nlm.nih.gov/articles/PMC4201279/']);
  add('handBack','The tendons on the back of the hand connect muscles in the forearm to the fingers.',
    'When those muscles contract, the tendons pull the fingers straight. Other tendons on the palm side bend the fingers.',
    'This hand rests palm down. We show the surface of the skin and the nails. The tendons are under the skin.',['Extensor tendons of the hand','https://pubmed.ncbi.nlm.nih.gov/14707639/']);
  add('fingernail','The hard plate of a fingernail protects the fingertip and supports it when you pick up a small object.',
    'New cells form under the skin at the base of the nail. As they fill with keratin and harden, older cells move towards the tip. The pink colour comes from blood vessels in the tissue beneath the plate.',
    'The light crescent at the base varies in size and can be hard to see on some fingers. We emphasise it here.',['Structure of the nail plate','https://pmc.ncbi.nlm.nih.gov/articles/PMC5383514/']);
  add('hand','The human thumb can turn to face the fingertips. This lets us hold small objects between two soft pads.',
    'Touch receptors in the skin respond to pressure and movement. When an object starts to slip, signals from the fingers help adjust the force of the grip.',
    'The open hand is shown palm upwards. Each fingertip uses a variation of the same ridge pattern.',ridges);
  add('fingerprint','Raised ridges on the skin of a finger leave a fingerprint when they transfer moisture or oil to a surface.',
    'Moisture changes how the ridges deform. A little sweat can soften the skin and increase the area in contact with a smooth object. The channels between ridges help excess moisture escape.',
    'This drawn loop uses a ridge spacing of about 0.47 mm. Real patterns have many branches and endings. The sweat pores lie along the ridges.',ridges);
  add('skin','The surface of your skin is a layer of flattened cells. Together with the fats between them, they slow down water loss.',
    'Living cells form deeper in the epidermis. They change shape as they move outwards, eventually replacing the cells shed from the surface.',
    'We follow the outer surface. The face and both hands share the same cell model. Only the fingertips show individual sweat pores.',['Skin hydration and structure','https://pmc.ncbi.nlm.nih.gov/articles/PMC5691061/']);
  add('nailCell','The nail plate consists of many layers of flattened cells held tightly together.',
    'These cells have lost their nuclei. Tough protein fibres and strong connections between cells let the nail bend a little without splitting.',
    'We show one layer of cells and simplify their outlines. The molecular example uses skin keratins. The nail contains several kinds of keratin.',
    ['Structure of the nail plate','https://pmc.ncbi.nlm.nih.gov/articles/PMC5383514/']);
  add('cortex','Most of a hair shaft is cortex. Its long cells contain bundles of keratin filaments that run along the hair.',
    'Pigment granules in the cortex give hair much of its colour. The outer layer of overlapping scales, the cuticle, protects the cortex from wear.',
    'The cuticle fades to reveal the bundles underneath. We omit the pigment granules and use a pair of skin keratins as an example of the protein structure.',
    ['Hair structure','https://pmc.ncbi.nlm.nih.gov/articles/PMC4201279/']);
  add('filament','A keratin filament is a flexible cable of proteins roughly 10 nanometres wide.',
    'Pairs of keratin proteins assemble into larger groups that overlap along the filament. Networks of these filaments help cells resist stretching.',
    'We draw the filaments side by side to show their width. Their packing and direction vary between tissues.',
    ['Electron microscopy of keratin filaments','https://pmc.ncbi.nlm.nih.gov/articles/PMC8360650/']);
  add('keratin','Keratins are a family of proteins. Two different keratin chains wind around each other to form a coiled coil.',
    'Each chain contains sections shaped like a helix. A pair of these helices twists together, forming part of a longer rod.',
    'The atom positions come from a fragment of human skin keratins 1 and 10. We repeat the pair to illustrate a filament, omit hydrogen and project the atoms onto a plane. Hair and nails use the same example even though their keratins differ.',
    ['Human keratins 1 and 10 · PDB 4ZRY','https://www.rcsb.org/structure/4ZRY']);
  add('corneocyte','The outer surface of the skin consists of flat, dead cells called corneocytes. They help keep water inside the body.',
    'A skin cell changes as it moves towards the surface. It loses its nucleus and fills with tough keratin filaments. Lipids between neighbouring cells help seal the gaps.',
    'We draw one layer of flat cells about 35 micrometres wide. The skin has several overlapping layers, which are thicker on the fingertips than on much of the body.',
    ['Skin hydration and structure · Scientific Reports','https://pmc.ncbi.nlm.nih.gov/articles/PMC5691061/']);
  add('sweatPore','A sweat pore is the opening of a narrow duct that carries sweat from a gland to the skin surface.',
    'Most sweat is water. Dissolved salts remain on the skin when the water evaporates. On the fingertips, moisture also affects grip.',
    'The opening is about a tenth of a millimetre across. We show a wet pore and use a sample of pure water for the molecular view. The gland and duct are hidden beneath the surface.',ridges);
  add('house','The roof, walls and floor separate the inside of a house from the weather outside.',
    'The walls carry the weight of the roof down to the foundations. A beam above a doorway transfers the load to the wall on either side.',
    'The roof fades to reveal a furnished room. Taller buildings cast longer shadows. The model omits the other floors, including any shop below the flat.');
  add('room','A doorway connects this room to the garden path and the street.',
    'The windows admit daylight. A plant near a window uses light energy to make sugars from water and carbon dioxide.',
    'The floorboards and furniture frames use the same wood sample as the table. The rug and upholstery use a plain cotton weave. The walls, windows, books and plant pot have no microscopic model.');
  add('table','The grain of a wooden tabletop follows the long cells that once ran along a tree trunk.',
    'In a living conifer, many of these cells carry water upwards. Their thick walls also help the trunk resist bending.',
    'The tabletop is about 2.2 metres long. We use a longitudinal view of softwood and leave out varnish and glue.');
  add('pot','A potted plant has a limited volume of soil from which to draw water and minerals.',
    'Roots need oxygen as well as water. Air enters through gaps between the soil particles when excess water drains away.',
    'The rosette uses the same leaf model as the field crops. Roots and the bottom of the pot are hidden.');
  function add(id,short,more,model,...sources) {
    if(topics.has(id)) throw new Error('Duplicate guide topic '+id);
    topics.set(id,{short,more,model,sources});
  }
  const eukaryotes=['Eukaryotic cells · OpenStax','https://openstax.org/books/biology-2e/pages/4-3-eukaryotic-cells'];
  const osmosis=['Osmosis · OpenStax','https://openstax.org/books/biology-2e/pages/5-2-passive-transport'];
  const leafAtlas=['Cell measurements in Arabidopsis leaves','https://pmc.ncbi.nlm.nih.gov/articles/PMC10988163/'];
  const stomata=['Microscope images of stomata','https://propg.ifas.ufl.edu/01-biology/02-cell-types/10-celltypes-stomate.html'];
  const spinach=['Thylakoid structure in spinach','https://pmc.ncbi.nlm.nih.gov/articles/PMC2879734/'];
  const lhcii=['Spinach light-harvesting complex · PDB 1RWT','https://www.rcsb.org/structure/1RWT'];
  const assembly=['Ribosome assembly in plants','https://pmc.ncbi.nlm.nih.gov/articles/PMC6751116/'];
  const ribosome=['Plant ribosome structure · PDB 9H3G','https://www.rcsb.org/structure/9H3G'];

  // Enclosing scenes have their own articles. A pin inside one of
  // these scenes can still point to a different topic.
  add('forest',
    'The forest floor is covered with leaves, seeds and fragments of wood in different stages of decay.',
    'Fungi and bacteria break down much of this material. Some of the nutrients they release dissolve in water in the soil and become available to roots again.',
    'The 25 cm patch around the fallen leaf groups several examples together. The spacing is invented. The enlarged views repeat small samples of tissue and mineral structure within each outline.');
  add('surface',
    'The underside of this leaf has a waxy surface interrupted by thousands of small pores.',
    'The wax slows the loss of water. The pores allow gases to move between the air and the spaces inside the leaf.',
    'The model repeats one small patch of cells across most of the blade. The cells over the main vein are longer.',leafTissue);
  add('stoma',
    'A stoma is a pore in the surface of a leaf. Two guard cells regulate its opening.',
    'Opening the pore lets carbon dioxide enter the leaf for photosynthesis. It also lets water vapour escape. The guard cells adjust the opening as light and water availability change.',
    'The pore stays open. The drawing shows the surface of the leaf and omits the air spaces in the tissue below.',stomata);
  // Forest floor
  const ground='The outline and size are approximate.';
  add('cone',
    'A pine cone carries seeds on overlapping woody scales.',
    'In many pines the scales spread apart in dry weather and curl back together when damp. Two layers of tissue in a scale swell by different amounts as they take up water. The scale can keep moving after its cells die.',
    'The model arranges scales along a spiral and omits the seeds. The length is measured along the central axis of the illustrated cone.',['How pine cones open and close','https://pmc.ncbi.nlm.nih.gov/articles/PMC2838359/']);
  add('acorn',
    'An acorn is the fruit of an oak. Its hard shell usually encloses one seed.',
    'Two thick seed leaves hold food reserves. As the seed germinates, these reserves support the young root and shoot until the first green leaves can supply enough sugar.',
    ground+' The shell becomes transparent to show the seed.');
  add('moss',
    'Mosses are small plants that absorb water over much of their surface. Their shoots often grow close together in cushions.',
    'Narrow spaces between shoots hold water by capillary action. Some mosses can survive long periods of drying and resume photosynthesis when water returns.',
    ground+' Each patch represents many shoots.');
  add('lichen',
    'A lichen consists of a fungus living together with algae or photosynthetic bacteria.',
    'The fungus forms most of the body and helps retain water. Its photosynthetic partners use light to make sugars and supply some of the carbon the fungus needs.',
    ground+' The photosynthetic partners here are green algae. Several lobes share one outline.');
  add('twig',
    'A twig is a small woody branch. Bark covers the wood and protects the living tissues of a growing twig.',
    'After a branch falls, fungi can break down the cellulose and lignin in its wood. The rate depends on moisture, temperature and the kinds of fungi present.',
    'The model shows patches of exposed wood. The shape and size are illustrative, and the tree species is unspecified.');
  add('needle',
    'A pine needle is a narrow leaf. Its waxy outer coating helps reduce water loss.',
    'Many pines keep each set of needles for several years. As older needles fall, they build up a layer of litter that gradually decomposes.',
    'The model groups the needles in pairs. Green needles on a branch and dry ones in the litter share the same example of a waxy surface.');
  add('pebble',
    'A pebble is a small piece of rock. It may contain grains of several minerals.',
    'As rock fragments travel in moving water, they collide and scrape against each other. Sharp corners wear away relatively quickly, leaving a rounder shape.',
    ground+' The model assumes sandstone made of quartz grains and hematite. The image alone cannot identify the rock.');
  add('soil',
    'Soil contains mineral grains and the remains of living things. Water and air fill the spaces between them.',
    'Fungi, bacteria and small animals break down dead leaves and wood. Some of the carbon returns to the air as carbon dioxide. Some stays in the soil as organic matter.',
    'The model represents a patch of moist soil with sand, fragments of plant material and a few types of organisms.');
  forestGuide(add);
  // Leaf surface
  add('blade',
    'The blade is the broad part of a leaf. Its large surface lets it absorb sunlight and exchange gases with the air.',
    'Most photosynthesis in a broad leaf takes place in a tissue called the mesophyll. Carbon dioxide enters through pores and diffuses through air spaces to these cells. Their chloroplasts use light energy to make sugars from carbon dioxide and water.',
    'This leaf is about 6 cm long, with its underside facing up. Two circular windows near the midrib reveal a vein and the spongy mesophyll. Elsewhere we follow the lower epidermis.',
    ['Leaf structure · OpenStax','https://openstax.org/books/biology-2e/pages/30-4-leaves']);
  const veins=['Anatomy of a leaf · UC Davis','https://labs.plb.ucdavis.edu/courses/bis/1c/text/Chapter6nf.pdf#page=9'];
  const transport=['Phloem · University of Florida','https://propg.ifas.ufl.edu/01-biology/02-cell-types/08-celltypes-phloem.html'];
  add('vascularBundle','A vein contains two sets of tubes. The blue openings carry water and the gold ones carry sugary sap.',
    'We have cut across the midrib. Xylem lies towards the upper face of the leaf and phloem towards the lower face. A sheath of cells surrounds the bundle.',
    'We turned this section so the upper face is towards the top of the screen. The numbers and sizes of tubes are illustrative.',veins);
  add('xylem','Water rises from the roots through hollow vessels. Each blue circle is a cut across one of them.',
    'As water evaporates from cell walls inside the leaf, it pulls on the water in the vessels. Their thick walls contain cellulose and lignin and resist collapse.',
    'The blue interior contains water. Keep zooming to see individual water molecules. The brown rim shows the vessel wall. We omit dissolved minerals.',veins);
  add('phloem','A sieve tube carries sugars from a leaf to places where the plant uses or stores them.',
    'Living cells join end to end to make the tube. Sap passes through pores in the plates between them. The cells lose their nuclei as they mature.',
    'We cut across the tubes between the plates. Zoom into the gold sap for sucrose in water. The smaller green cells alongside have nuclei. Fine speckles in the sap help you follow a point as you zoom.',transport,veins);
  add('companionCell','A companion cell helps a sieve tube stay alive. Look for its blue nucleus beside a gold tube.',
    'In a mature leaf, companion cells can help load sugar into the phloem. Tiny channels connect each companion cell to its neighbour.',
    'We reuse the leaf cell model for the nucleus and cytoplasm and leave out the connecting channels.',transport);
  add('sucrose','Table sugar is sucrose. Many plants transport it dissolved in the water of the phloem.',
    'One glucose unit and one fructose unit join to form sucrose. You can see a ring of six atoms and a ring of five.',
    'We project one possible shape onto the page. We omit hydrogen in the sugar and include it in the surrounding water. The spacing is illustrative.',
    ['Sucrose · PubChem CID 5988','https://pubchem.ncbi.nlm.nih.gov/compound/5988'],transport);
  add('mesophyll','The green cells just inside the leaf contain chloroplasts. The dark spaces between the cells contain air.',
    'Carbon dioxide diffuses from the stomata through these spaces. It dissolves in the moisture on the cell walls and enters the cells. Inside the chloroplasts it supplies carbon for sugars.',
    'Here we have peeled back the lower epidermis. We show a single layer of rounded cells and omit the palisade tissue further inside.',leafTissue);
  add('leafAir','These air spaces connect the pores of the leaf to the moist surfaces of its cells.',
    'Carbon dioxide diffuses in and water vapour diffuses out. A gas molecule can cross many of the gaps you see here.',
    'We use the same gas sample as in the stomatal pore. The mixture inside a real leaf varies with light and humidity. The bookmark follows the carbon in carbon dioxide.',leafTissue);
  add('midrib',
    'The midrib is the main vein of a leaf. It supports the blade and connects the smaller veins to the stalk.',
    'A vein contains two transport systems. The xylem supplies water and minerals from the roots. The phloem carries sugars from mature leaves to parts of the plant that use or store them.',
    'Zoom into the circular section for the vessels. The surrounding surface shows the elongated cells over the midrib.',veins);
  add('petiole',
    'The petiole is the stalk connecting the leaf blade to the stem. Water and sugars pass through it.',
    'The length and angle of the stalk help determine how much light reaches each leaf. In some species, growth on one side of the stalk changes the angle of the blade in response to shade.',
    'Elongated cells cover the surface of the stalk. The model omits the tissues inside it.',leafTissue);
  add('vein',
    'Leaf veins distribute water across the blade and carry sugars away from cells that produce them.',
    'As water evaporates inside a leaf, it draws more water from nearby veins. This pull can extend through a continuous column of water all the way down the stem to the roots.',
    'The branching pattern is simplified and the finest veins are omitted. The microscopic model covers the epidermis above them.',veins);
  add('lower',
    'The lower epidermis is the outer layer of cells on the underside of a leaf. Pores in this layer regulate gas exchange.',
    'A waxy coating called the cuticle slows evaporation through the surface. Most water lost by a typical land plant escapes as vapour through open pores.',
    'A patch measuring 624 × 528 µm repeats across the leaf. Guard cell dimensions and wall thickness draw on measurements in Arabidopsis. Individual cell shapes and positions are invented.',leafAtlas);
  add('elongated',
    'Long, narrow cells cover the stalk and the main vein of the leaf. Like other epidermal cells they form a protective outer layer.',
    'These cells develop as the stalk and vein lengthen. The water and sugars that pass through the leaf travel in separate tissues beneath the epidermis.',
    'The model uses parallel rows of cells about 66 µm long. Their shape, size and distribution are illustrative.',['Epidermal cells along veins · Duke','https://sites.duke.edu/pryerlab/files/2019/07/Kao_2009_manuscript.pdf#page=60']);
  add('cuticle',
    'The cuticle is a thin coating of waxes and a material called cutin. It slows the loss of water through the leaf surface.',
    'Epidermal cells make the cuticle. Some waxes are embedded in it and others collect on its surface. Their arrangement affects how readily water spreads into a film or forms droplets.',
    'A translucent sheen represents the coating. It fades to reveal the cells beneath. The model omits individual wax crystals.',['Plant cuticle structure','https://pmc.ncbi.nlm.nih.gov/articles/PMC2948993/']);
  add('pavement',
    'Pavement cells form most of the protective surface of a leaf. In many species, neighbouring cells have interlocking edges.',
    'As the leaf grows, some parts of a cell wall expand faster than others. An outward curve on one cell develops alongside an inward curve on its neighbour.',
    'Adjacent cells share a boundary curve. The shapes are generated mathematically and repeat across the surface.',['Cell biology of the leaf epidermis','https://pmc.ncbi.nlm.nih.gov/articles/PMC8774078/']);
  add('guard',
    'Two guard cells control the opening of a pore in the leaf surface. Changes in water pressure inside the cells alter their shape.',
    'When guard cells accumulate dissolved salts, water enters by osmosis. The pressure rises and the cells curve apart. During drought, a chemical signal can reverse this process and limit water loss.',
    'The two cells are mirror images with a fixed opening. Their dimensions are based on measurements in Arabidopsis.',leafAtlas,osmosis);
  add('pore',
    'A stomatal pore connects the air inside a leaf to the atmosphere. Carbon dioxide enters through it during photosynthesis, while water vapour escapes.',
    'Each gas moves according to its own concentration difference. Photosynthesis lowers the carbon dioxide concentration inside the leaf. Evaporation from moist cell walls keeps the water vapour concentration high.',
    'The pore stays open. The same mixture of gases occurs inside and outside the opening, so there is no net flow.',stomata);
  add('poreWall',
    'The sides of a stomatal pore are formed by the walls of two guard cells. The distance between these walls sets the width of the opening.',
    'In many plants the wall facing the pore is thicker than the outer wall. Differences in stiffness help direct how the cells bend as their internal pressure changes.',
    'The pore boundary has a fixed shape and an estimated thickness. The model omits changes in pressure.',stomata);
  add('guardWall',
    'The guard cell wall resists the pressure of water inside the cell. Its structure allows the cell to bend as the pore opens.',
    'Cellulose fibres reinforce the wall in particular directions. In a kidney-shaped guard cell, this arrangement limits expansion across the cell while allowing it to lengthen.',
    'The shape represents an open stoma. The model uses the same fibre arrangement as in pavement cells, so it omits the reinforcement specific to guard cells.',stomata);

  // Cell boundaries and contents
  add('adjoining',
    'Each of two neighbouring cells has its own wall. A layer rich in pectin, called the middle lamella, holds the walls together.',
    'When a plant cell divides, a partition forms between the two new cells. Material in this partition becomes the middle lamella. Each cell deposits wall material on its own side.',
    'We use 150 nm on each side, based on the mean thickness measured in Arabidopsis pavement cells. Wall thickness varies with the cell and its stage of growth.',leafAtlas);
  add('primaryWall',
    'The primary wall is a layer of cellulose fibres and other materials outside the cell membrane. It supports the cell while allowing it to grow.',
    'Water entering a cell increases the pressure against its wall. During growth, proteins loosen connections in the wall so that it can expand under this pressure. The cell adds new material as it grows.',
    'The wall is 150 nm thick. It contains two layers of cellulose fibres in a mixture of pectin and water. Other wall components are omitted.',leafAtlas);
  add('middle',
    'The middle lamella binds neighbouring plant cells together. It contains pectins, long molecules made of linked sugars.',
    'Calcium ions can join adjacent pectin molecules. Changes in these connections affect how firmly cells adhere to each other. The softening of ripening fruit partly reflects changes in pectin.',
    'We use a 34 nm layer here. The positions of the pectin chains are illustrative. Calcium ions are omitted.',['Cell adhesion and the middle lamella','https://pmc.ncbi.nlm.nih.gov/articles/PMC10095952/']);
  const celluloseData=['Cellulose Iβ crystal data · Nishiyama et al.','https://doi.org/10.1021/ja0257319.s001'];
  add('cellulose',
    'A cellulose microfibril is a bundle of long molecules that reinforce a plant cell wall. It resists stretching along its length.',
    'The direction of these fibres affects how a cell grows. When most fibres run across a cell, the wall can expand more easily along its length. Successive layers can reinforce the wall in different directions.',
    'Each bundle is about 3 nm wide. The model includes one row of four chains from a larger bundle. The paths of the fibres are illustrative.',['Cellulose microfibrils in plant walls','https://pmc.ncbi.nlm.nih.gov/articles/PMC11480985/']);
  add('glucan',
    'A cellulose chain consists of glucose units joined end to end. Each successive unit is turned through half a turn relative to its neighbour.',
    'Glucose units in cellulose have β links. In starch the same glucose units are joined by α links, with a different orientation at the first carbon atom. Our digestive enzymes can cut the links in starch, while cellulose passes through the small intestine largely intact.',
    'The structure repeats every 1.038 nm along a straight chain. The model bends the chains together along an illustrative fibre path and omits hydrogen atoms.',celluloseData,
    ['Starch and cellulose · OpenStax','https://openstax.org/books/biology-2e/pages/3-2-carbohydrates']);
  const celluloseSites='The positions of carbon and oxygen come from a crystal of cellulose Iβ isolated from tunicates, marine animals that also produce cellulose. The model projects one sheet of the crystal onto a plane and omits hydrogen atoms.';
  add('celluloseC',
    'Each glucose unit in cellulose contains six carbon atoms. Five form a ring with one oxygen atom, and the sixth lies outside the ring.',
    'Much of the carbon in wood, cotton and paper is part of cellulose. Plants obtain this carbon from carbon dioxide in the air and use energy from sunlight to incorporate it into sugars.',
    celluloseSites,celluloseData);
  add('celluloseO',
    'Oxygen atoms form part of the glucose rings in cellulose and connect adjacent rings. Others carry hydrogen atoms in groups called hydroxyl groups.',
    'Hydroxyl groups can form hydrogen bonds with groups on neighbouring chains. Many of these interactions together help hold cellulose chains in a microfibril.',
    celluloseSites,celluloseData);
  add('pectin',
    'Pectins are long molecules made of linked sugars. They retain water in cell walls and help bind neighbouring plant cells together.',
    'One common type of pectin contains a chain of galacturonic acid, a sugar with an acidic group. These groups can carry a negative charge. Positively charged calcium ions can link two chains together.',
    'The sugar units use a simplified projection of galacturonic acid. Chains are more closely spaced in the middle lamella. Their paths, spacing and lengths are illustrative. Branches and calcium ions are omitted.',['Pectin in plant cell walls','https://pmc.ncbi.nlm.nih.gov/articles/PMC8185244/'],
    ['Galacturonic acid · PDB component ADA','https://www.rcsb.org/ligand/ADA']);
  add('membrane',
    'The plasma membrane separates the contents of the cell from its surroundings and controls which substances cross the boundary.',
    'The membrane consists mainly of two layers of fat-like molecules called lipids. Charged particles cross this barrier through proteins. Some of these proteins use energy to maintain different concentrations on either side.',
    'The membrane is a continuous layer of uniform thickness. The model uses one schematic type of phosphate head group for the lipids and omits transport proteins.',['Membrane structure · OpenStax','https://openstax.org/books/biology-2e/pages/5-1-components-and-structure']);
  add('tonoplast',
    'The membrane enclosing the vacuole is called the tonoplast. Proteins in the membrane control which substances enter and leave the vacuole.',
    'Pumps move hydrogen ions into the vacuole. As these ions move back out, other proteins can use the energy released to move sugars and salts in the opposite direction.',
    'The model represents the membrane as a 6 nm layer along the edge of the vacuole. It omits the transport proteins and the movement of ions.',['Transport of sugars across membranes','https://pmc.ncbi.nlm.nih.gov/articles/PMC3698459/']);
  add('vacuole',
    'The vacuole is a fluid-filled compartment that can occupy most of a mature plant cell. It stores dissolved substances and helps maintain pressure inside the cell.',
    'As the vacuole takes up water, the cell contents press against the wall. This pressure gives soft plant tissues much of their stiffness. When water loss exceeds uptake, the pressure falls and leaves wilt.',
    'The fluid includes water, glucose, potassium and chloride ions. Their concentrations are illustrative. The model omits acids and pigments.',eukaryotes);
  add('cytoplasm',
    'The cytoplasm includes the fluid and structures inside the cell membrane, apart from the nucleus. Many of the cell’s chemical reactions take place here.',
    'In mature plant cells, the central vacuole often confines most of the cytoplasm to a thin layer along the wall. Movement within this layer distributes materials around the cell.',
    'The model includes a selection of organelles, ribosomes and actin filaments. It omits much of the internal membrane network and all motion.',eukaryotes);
  add('cytosol',
    'The cytosol is the water-based fluid surrounding the organelles. It contains proteins, salts, sugars and many other dissolved substances.',
    'In a series of reactions called glycolysis, the cell splits one glucose molecule into two molecules of pyruvate and gains a little ATP. Pyruvate can then enter a mitochondrion.',
    'The fluid is represented by pure water. The model omits dissolved substances and their effects on water movement.',
    ['Glycolysis · OpenStax','https://openstax.org/books/biology-2e/pages/7-2-glycolysis']);
  const golgi=['Plant Golgi and endoplasmic reticulum','https://pmc.ncbi.nlm.nih.gov/articles/PMC3622843/'];
  add('er',
    'The endoplasmic reticulum is a network of membranes inside the cell. It makes lipids and helps process proteins.',
    'Some ribosomes attach to this network. As they build a protein, the growing chain can enter the network or become part of its membrane. Many of these proteins then travel to the Golgi apparatus.',
    'The model shows a repeating network of tubes. It omits the broad sheets of membrane and the connections to the nuclear envelope.',golgi);
  add('golgi',
    'The Golgi apparatus modifies and sorts proteins and other molecules. A plant cell contains many separate stacks of flattened membrane sacs.',
    'Plant cells make much of the pectin in their walls inside these stacks. Small packages called vesicles carry the pectin to the cell surface and release it into the wall.',
    'Each stack has five sacs. Their shapes and positions are illustrative. In living plant cells, the stacks can move along actin filaments.',golgi);
  add('vesicle',
    'A transport vesicle is a small sac enclosed by a membrane. It carries material between compartments of a cell.',
    'A vesicle forms when part of a membrane bulges out and pinches off. Proteins on its surface help it attach to the right destination, where the two membranes fuse.',
    'The vesicles have a fixed size and stay near a Golgi stack. The model omits their cargo and surface proteins.',golgi);
  add('nuclearPore',
    'A nuclear pore is a passage through both membranes of the nuclear envelope. A ring of proteins controls what can cross.',
    'Small molecules can diffuse through a pore. Larger molecules, including many proteins, need transport proteins that recognise specific signals on their cargo.',
    'Eight repeating groups of proteins surround a central channel. The arrangement is schematic. The atomic texture samples a different protein and the model omits the flexible barrier in the channel.',['Nuclear pore structure','https://pmc.ncbi.nlm.nih.gov/articles/PMC9732903/']);
  add('actin',
    'Actin proteins assemble into filaments that form part of the cell’s internal framework. These filaments guide the movement of organelles.',
    'Motor proteins called myosins use energy from ATP to move along actin. As they transport material, they can set the surrounding fluid in motion. This circulation is called cytoplasmic streaming.',
    'The filaments are about 7 nm wide. Their paths are illustrative. The atomic pattern repeats a small sample from a muscle protein complex containing rabbit actin. It illustrates the scale of the atoms in a plant filament.',
    ['Structure of actin filaments','https://pmc.ncbi.nlm.nih.gov/articles/PMC4968159/'],
    ['Actin coordinates · PDB 3J8A','https://www.rcsb.org/structure/3J8A']);
  add('ribosome',
    'A ribosome builds proteins by joining amino acids in the order specified by a molecule of messenger RNA.',
    'In the nucleus the cell copies a gene into RNA. After processing, the messenger RNA leaves through a nuclear pore. Several ribosomes can read it at once, each making a copy of the protein.',
    'The two subunits, 40S and 60S, form an 80S ribosome in the plant cytoplasm. The numbers measure settling rates in a centrifuge, so they do not add like masses. The atomic detail repeats a small sample of its ribosomal RNA. The messenger RNA and growing protein are omitted.',ribosome,assembly,
    ['Protein synthesis · OpenStax','https://openstax.org/books/biology-2e/pages/15-5-ribosomes-and-protein-synthesis']);
  add('smallSubunit',
    'The small subunit of a ribosome reads the sequence of messenger RNA in groups of three bases, called codons.',
    'A molecule of transfer RNA carries an amino acid and has three bases that can pair with a codon. The small subunit helps check this pairing before the amino acid joins the protein.',
    'The model omits the RNA molecules carrying the instructions and amino acids. The name 40S refers to how fast the subunit settles in a centrifuge.',ribosome);
  add('largeSubunit',
    'The large subunit of a ribosome joins each new amino acid to the growing protein by forming a peptide bond.',
    'The part of the ribosome that catalyses this reaction is made of RNA. The growing chain passes through a narrow tunnel in the large subunit and can begin to fold as it emerges.',
    'The tunnel and protein chain are omitted. The name 60S refers to how fast the subunit settles in a centrifuge.',ribosome);
  add('nucleus',
    'The nucleus contains most of the cell’s DNA. The cell controls which genes it uses by regulating which parts of the DNA it copies into RNA.',
    'Nearly all the cells in a leaf carry the same genes. A guard cell and a pavement cell develop different shapes and functions because they use different sets of genes.',
    'The model includes the nucleolus and short stretches of DNA wrapped around proteins. Their arrangement is illustrative. Whole chromosomes are omitted.',eukaryotes);
  add('nucleolus',
    'The nucleolus is a region of the nucleus where the cell makes much of its ribosomal RNA and starts assembling ribosomes.',
    'Proteins made in the cytoplasm enter the nucleus and combine with this RNA. The two ribosome subunits leave the nucleus separately and complete their development in the cytoplasm.',
    'The nucleolus has a distinct outline for clarity. It has no surrounding membrane.',eukaryotes);

  const nucleosomeData=['Arabidopsis nucleosome · PDB 9K42','https://www.rcsb.org/structure/9K42'];
  add('nuclearEnvelope',
    'The nuclear envelope consists of two membranes that separate the nucleus from the cytoplasm.',
    'Pores through both membranes regulate the passage of large molecules. Proteins that help copy DNA enter through these pores, while copies of genetic instructions leave in the form of RNA.',
    'The boundary represents both membranes and the space between them. Pore positions along the perimeter are illustrative.',eukaryotes);
  add('nucleoplasm',
    'The nucleoplasm is the fluid inside the nucleus. It surrounds the DNA and the proteins associated with it.',
    'Before a cell divides, it copies its DNA. The nucleus needs a supply of nucleotides, the molecular units that make up DNA. These can enter from the cytoplasm through pores in the nuclear envelope.',
    'The molecular view includes water. It omits dissolved salts, free nucleotides and most proteins.',eukaryotes);
  add('chromatin',
    'Chromatin consists of DNA and the proteins that organise it within the nucleus. Before replication each chromosome has one double-stranded DNA molecule. After replication it has two copies, one in each sister chromatid.',
    'How tightly a region of DNA is packed affects which proteins can reach it. Cells can change the packing around a gene, making it easier or harder to copy its instructions into RNA.',
    'Short stretches of chromatin repeat across the nucleus. Their positions and spacing are invented. The individual nucleosomes use a measured plant structure.',nucleosomeData,
    ['Chromosome replication and division · OpenStax','https://openstax.org/books/biology-2e/pages/10-2-the-cell-cycle']);
  add('nucleosome',
    'A nucleosome is a length of DNA wrapped around eight proteins called histones. A single chromosome contains many nucleosomes.',
    'About 147 pairs of DNA bases make nearly two turns around the histones. To read a gene, the cell may have to shift nucleosomes along the DNA or temporarily remove some of the histones.',
    'Each copy uses the same structure measured by electron microscopy. The experiment combined histones from Arabidopsis with a DNA sequence chosen for laboratory studies.',nucleosomeData);
  add('histone',
    'Histones are proteins that bind DNA. Two copies of each of four types of histone form the core of a nucleosome.',
    'DNA carries a negative electric charge along its backbone. Many of the amino acids in histones carry a positive charge, which helps keep the DNA bound to the proteins.',
    'The model uses the measured atomic positions in the protein, with hydrogen atoms omitted. The four types of histone are H2A, H2B, H3 and H4.',nucleosomeData);
  add('linker',
    'Linker DNA connects neighbouring nucleosomes. It is part of the same continuous DNA molecule as the stretches wrapped around histones.',
    'The length of these exposed stretches varies. Proteins can bind to them and influence the angle between neighbouring nucleosomes, changing how tightly a region of DNA folds.',
    'The connecting double helices are generated between copies of the measured nucleosome. Their lengths and paths are illustrative.',['Geometry of linker DNA','https://pmc.ncbi.nlm.nih.gov/articles/PMC3000514/']);
  add('dna',
    'Each strand of DNA has a backbone of alternating sugar and phosphate groups. A chemical base attaches to each sugar.',
    'The order of the four bases along a strand carries genetic information. The two strands run in opposite directions and twist around each other to form a double helix.',
    'One carbon atom in each sugar defines the course of the strand. At higher magnification the model includes the other measured atoms in the wrapped DNA. The exposed links are schematic.',nucleosomeData);
  add('pair',
    'A base pair joins the two strands of DNA. Adenine usually pairs with thymine, and guanine with cytosine.',
    'The sequence of bases on one strand determines the sequence on the other. When the strands separate during DNA replication, each serves as a template for a new partner.',
    'A connection between two sugars represents a pair of bases. The atomic positions come from the measured structure. Hydrogen bonds are omitted.',nucleosomeData);

  // Energy and photosynthesis
  add('mitochondrion',
    'Mitochondria use energy from the breakdown of sugars to produce ATP, a molecule that powers many cellular processes.',
    'Plant cells carry out respiration both day and night. During the day, a leaf can store some of the sugars it makes as starch. At night, it breaks down this starch to supply fuel for respiration.',
    'The outline and folds of the inner membrane are simplified. In living cells, mitochondria move, change shape and sometimes divide or fuse.',eukaryotes);
  add('synthase',
    'ATP synthase is an enzyme that makes ATP. A flow of hydrogen ions through the enzyme powers the reaction.',
    'The ions turn a ring inside the membrane. A shaft attached to this ring rotates inside the head of the enzyme. As the shaft turns, three sites in the head change shape in sequence, joining ADP and phosphate and releasing ATP.',
    'Pairs of heads form rows along the folds. Their shapes and positions are illustrative. The atomic texture repeats a small sample of the enzyme from cattle.',['Mitochondrial ATP synthase head · PDB 1BMF','https://www.rcsb.org/structure/1BMF']);
  add('crista',
    'A crista is a fold in the inner membrane of a mitochondrion. These folds increase the surface available for producing ATP.',
    'As electrons pass along a chain of proteins, some of the proteins pump hydrogen ions out of the matrix. At the end of the chain, oxygen combines with electrons and hydrogen ions to form water. The flow of ions back into the matrix through ATP synthase powers ATP production.',
    'Each fold is represented as a single band. The model includes rows of ATP synthase heads and omits the narrow space inside the fold.',['Rows of ATP synthase in mitochondria','https://pubmed.ncbi.nlm.nih.gov/30760595/'],
    ['Respiratory chain · OpenStax','https://openstax.org/books/biology-2e/pages/7-4-oxidative-phosphorylation']);
  add('mitoEnvelope',
    'Two membranes surround a mitochondrion. The outer membrane lets many small molecules through. The inner membrane is much more selective.',
    'The inner membrane limits the passage of hydrogen ions. This allows the mitochondrion to maintain a difference in ion concentration across the membrane and use it to produce ATP.',
    'The outer boundary combines both membranes and the space between them. The folds of the inner membrane are modelled separately.',eukaryotes);
  add('matrix',
    'The matrix is the fluid inside the inner membrane of a mitochondrion. It contains enzymes that break down products of sugar metabolism.',
    'Enzymes in the matrix convert pyruvate into acetyl-CoA, which delivers two carbon atoms to the citric acid cycle. The cycle releases carbon dioxide and transfers electrons to carriers that supply the inner membrane.',
    'The matrix contains water, ATP and selected ions. The model omits mitochondrial DNA and many enzymes.',
    ['The citric acid cycle · OpenStax','https://openstax.org/books/biology-2e/pages/7-3-oxidation-of-pyruvate-and-the-citric-acid-cycle']);
  add('chloroplast',
    'Chloroplasts carry out photosynthesis. They absorb light and use its energy to make sugars from carbon dioxide and water.',
    'Most photosynthesis in a leaf takes place below the epidermis. Guard cells are unusual among the surface cells because they also contain chloroplasts. These contribute to the energy supply for opening and closing pores.',
    'The number of chloroplasts per guard cell is based on Arabidopsis. The internal membrane spacing comes from spinach.',leafAtlas,spinach);
  add('plastidEnvelope',
    'Two membranes form the envelope of a chloroplast. They regulate the exchange of substances with the surrounding cell.',
    'Some of the carbon captured during photosynthesis leaves the chloroplast as small, three-carbon sugar phosphates. The cell uses them to make sucrose, a sugar that can travel through the veins to other parts of the plant.',
    'One boundary represents the two membranes and the space between them. The proteins that transport molecules are omitted.',eukaryotes,['Carbon transport in plants','https://pmc.ncbi.nlm.nih.gov/articles/PMC3698459/']);
  add('granum',
    'A granum is a stack of flattened membrane sacs called thylakoids. Their membranes contain chlorophyll and proteins that capture light energy.',
    'Different stages of photosynthesis take place in different parts of the membrane network. The protein complex that splits water is concentrated in the stacks. Much of the machinery that makes ATP lies in the unstacked regions.',
    'The spacing between thylakoids comes from measurements in spinach. The width and number of sacs in each stack are illustrative.',spinach);
  add('stromalGap',
    'The gap between adjacent thylakoids contains stroma, the fluid surrounding the stacks inside a chloroplast.',
    'The membranes are so close together that proteins with large protruding parts cannot easily fit between them. This helps explain why ATP synthase, which extends well into the stroma, is concentrated outside these gaps.',
    'The gap has a fixed width of 3.2 nm. The model omits proteins that extend into it.',spinach);
  add('lumen',
    'The lumen is the fluid-filled interior of a thylakoid. Hydrogen ions accumulate there during photosynthesis.',
    'Splitting water releases hydrogen ions into the lumen. Other membrane proteins transfer more ions into it. As the ions flow back out through ATP synthase, the chloroplast produces ATP to help make sugars.',
    'The lumen is 4.5 nm wide in the stacks. The molecular model includes water and omits the dissolved ions.',spinach);
  add('thylakoid',
    'The thylakoid membrane contains the proteins and pigments that convert light energy into chemical energy.',
    'In photosystem II, light drives the splitting of water, releasing oxygen. Electrons from water pass along a chain to photosystem I, where light gives them enough energy to help make NADPH. Hydrogen ions build up inside the thylakoid and power ATP production as they flow out.',
    'The membrane is 4 nm thick in the model. We show a light-harvesting protein and simplified lipids. The reaction centres that transfer electrons and the machinery that splits water are omitted.',spinach,
    ['Light reactions · OpenStax','https://openstax.org/books/biology-2e/pages/8-2-the-light-dependent-reactions-of-photosynthesis']);
  add('bridge',
    'A stroma lamella is a sheet of thylakoid membrane connecting different stacks in a chloroplast.',
    'These connections make the thylakoids a continuous network. Hydrogen ions released inside one part of the network can move through its interior and reach enzymes in another part.',
    'The connections are flattened strips. Their branching and three-dimensional arrangement are simplified.',spinach);
  add('stroma',
    'The stroma is the fluid surrounding the thylakoids. It contains enzymes that incorporate carbon dioxide into organic molecules.',
    'Rubisco attaches carbon dioxide to a five-carbon sugar called RuBP. The product splits in two. In the Calvin cycle, energy from ATP and electrons from NADPH help turn these products into three-carbon sugars. Most regenerate RuBP. The rest can supply the plant with larger sugars.',
    'The model includes water, ATP and a simplified form of Rubisco. The distances between the proteins are illustrative.',
    ['Calvin cycle · OpenStax','https://openstax.org/books/biology-2e/pages/8-3-using-light-energy-to-make-organic-molecules']);
  add('antenna',
    'This light-harvesting protein holds chlorophyll molecules in positions that allow them to transfer energy to one another.',
    'Several pigments can supply energy to a single reaction centre, where it drives the transfer of an electron. This arrangement increases the amount of light a reaction centre can use.',
    'The coordinates come from one subunit of the spinach protein complex LHCII. The model includes four of its fourteen chlorophylls and the measured positions of atoms in the protein.',lhcii);
  const pigment='The number identifies the pigment’s site in a spinach protein structure. The model projects measured three-dimensional positions onto a plane and omits hydrogen atoms.';
  add('chlorophylla',
    'Chlorophyll a is the main photosynthetic pigment in plants. It absorbs red and blue light more strongly than green light.',
    'Most chlorophyll molecules transfer absorbed energy to other pigments. A few chlorophyll a molecules occupy special positions in reaction centres, where the energy initiates electron transfer. The protein surrounding each molecule helps determine its role.',
    pigment,lhcii);
  add('chlorophyllb',
    'Chlorophyll b absorbs a different range of wavelengths from chlorophyll a. Together the two pigments allow plants to use more of the sunlight that reaches a leaf.',
    'The two molecules differ in one chemical group. Replacing a methyl group (–CH₃) with a formyl group (–CHO) changes the energies of light the molecule can absorb. Chlorophyll b can transfer this energy to chlorophyll a.',
    pigment,lhcii);
  const atom='The atomic positions come from chlorophyll bound to a protein in spinach. Projecting the structure onto a plane can shorten apparent distances. Atom sizes are symbolic.';
  add('pigmentMg',
    'A magnesium ion sits at the centre of the chlorophyll molecule. Four nitrogen atoms hold it in place.',
    'Magnesium is one of the minerals plants absorb through their roots. A shortage can reduce the amount of chlorophyll in a leaf. Older leaves often turn yellow first as the plant redistributes magnesium to younger tissues.',
    atom+' The shell diagram represents Mg²⁺ with 12 protons and 10 electrons. It omits bonding to the pigment.',lhcii);
  add('pigmentN',
    'Four nitrogen atoms in the ring structure of chlorophyll bind the central magnesium ion.',
    'Plants need nitrogen to make both chlorophyll and the proteins that carry out photosynthesis. Roots usually absorb nitrogen in the form of nitrate or ammonium ions. The plant incorporates it into organic molecules before making these pigments and proteins.',
    atom,lhcii);
  add('pigmentC',
    'Carbon atoms form the rings and the long tail of a chlorophyll molecule. These two parts serve different functions.',
    'In the rings, some electrons are shared across many atoms. They can absorb energy from visible light. The tail mixes readily with the lipids in the membrane and helps anchor the pigment there.',
    atom,lhcii);
  add('pigmentO',
    'This oxygen atom is part of chlorophyll. Oxygen occurs in several chemical groups attached to the molecule’s carbon framework.',
    'The oxygen gas released by a leaf comes from water. Scientists established this by supplying plants with water containing a heavier form of oxygen and detecting that same form in the gas released during photosynthesis.',
    atom,lhcii);

  // Molecules and ions in the cell
  const solution='The number and distribution of ions are illustrative. Each ion is represented as a charged particle. We omit the effect on nearby water. K⁺ and Cl⁻ each have 18 electrons, but their nuclei contain 19 and 17 protons respectively.';
  add('potassium',
    'A potassium ion is a potassium atom that has lost one electron. Its positive charge affects how it moves across cell membranes.',
    'Guard cells take up potassium ions as a pore opens. Other dissolved particles balance the electrical charge. Water enters by osmosis, and the pressure inside the cells rises.',
    solution,osmosis);
  add('chloride',
    'A chloride ion forms when a chlorine atom gains an electron. In plant cells it helps balance the positive charge of ions such as potassium.',
    'An increase in the concentration of dissolved salts in a vacuole draws water into it. By moving ions across membranes, the cell can change the pressure it exerts on its wall.',
    solution,osmosis);
  add('glucose',
    'Glucose is a sugar with six carbon atoms. Cells can break it down to release energy or join many glucose units together to make larger molecules.',
    'Plants store some glucose as starch. They also use glucose to make cellulose, which strengthens cell walls. The way the glucose units are connected determines the properties of each material.',
    'The model uses one ring form of glucose. The coordinates are idealised and hydrogen atoms are omitted.',['Glucose · PDB chemical component GLC','https://www.rcsb.org/ligand/GLC']);
  add('atp',
    'Adenosine triphosphate (ATP) transfers energy between reactions in a cell. It contains three linked phosphate groups.',
    'Removing the terminal phosphate in a reaction with water releases energy overall. Proteins can couple this reaction to processes such as pumping ions across a membrane. Cells continually remake ATP from ADP and phosphate.',
    'The model uses idealised atomic positions. It omits hydrogen atoms and the magnesium ion that often binds to ATP.',['ATP · PDB chemical component','https://www.rcsb.org/ligand/ATP']);
  add('rubisco',
    'Rubisco is an enzyme that attaches carbon dioxide to an existing sugar molecule. This step brings carbon from the air into the Calvin cycle.',
    'Rubisco can also react with oxygen. The plant must then spend energy recovering some of the carbon, in a process called photorespiration. This becomes more common when carbon dioxide is scarce inside the leaf.',
    'The shape represents a complex of large and small protein subunits. The atomic detail repeats a small sample of spinach Rubisco.',['Rubisco from spinach · PDB 8RUC','https://www.rcsb.org/structure/8RUC']);
  add('precursor',
    'A ribosome precursor is an assembly of RNA and proteins that will become one of the two subunits of a ribosome.',
    'Assembly begins in the nucleolus. Other molecules help fold and trim the RNA, then separate from it. The developing subunit leaves the nucleus through a pore and matures in the cytoplasm.',
    'The shapes, sizes and clusters are illustrative. They do not identify specific stages of assembly.',assembly);
  add('rRNA',
    'Ribosomal RNA forms much of the structure of a ribosome. Part of this RNA also catalyses the reaction that joins amino acids.',
    'In the nucleolus the cell copies specific genes into a long RNA molecule. Enzymes cut it into several of the RNA components of a ribosome. These pieces fold and combine with proteins and other RNA.',
    'The folded chains represent regions of ribosomal RNA. The atomic sample comes from a mature plant ribosome. The model omits the processing steps and the full sequence.',ribosome,eukaryotes);
  const projection='The atomic positions are projected onto a plane. Hydrogen atoms are omitted. Membrane lipids are schematic. Actin, Rubisco and ribosomal RNA use repeating samples, as do the proteins around nuclear pores.';
  add('atomCa','A calcium ion in the mineral carries two positive charges. Its nucleus contains 20 protons.',
    'A neutral calcium atom has 20 electrons. A calcium ion in apatite has lost two. The phosphate and hydroxide ions in the crystal balance the positive charges.',
    'We use calcium-40 and show the 18 remaining electrons grouped into shells.',
    ['Calcium · RSC','https://periodic-table.rsc.org/element/20/calcium'],['Chemistry of enamel mineral','https://pmc.ncbi.nlm.nih.gov/articles/PMC13298224/']);
  add('atomI','One of four iodine atoms in thyroxine. Its nucleus contains 53 protons.',
    'The thyroid takes up iodide from the blood. It uses the iodine to make hormones. Removing one iodine from thyroxine can produce a hormone called T3.',
    'The shell diagram shows an isolated iodine-127 atom and leaves out its bond to carbon.',
    ['Iodine · RSC','https://periodic-table.rsc.org/element/53/iodine'],['Thyroxine · RCSB','https://www.rcsb.org/ligand/T44'],['Thyroid physiology','https://www.ncbi.nlm.nih.gov/books/NBK519566/']);
  add('atomC',
    'Carbon can form four chemical bonds. This allows carbon atoms to form chains, rings and branches in biological molecules.',
    'Sugars, fats, proteins and DNA all contain carbon. Their different properties depend in part on the groups of atoms attached to the carbon framework.',
    projection,nucleosomeData);
  add('atomN',
    'Nitrogen is part of every amino acid and of each of the bases in DNA and RNA.',
    'A plant absorbs nitrogen compounds through its roots. To use nitrogen from nitrate, it first converts the nitrate to ammonium and then incorporates the nitrogen into amino acids.',
    projection,nucleosomeData);
  add('atomO',
    'Oxygen attracts electrons strongly in a chemical bond. This often gives part of a molecule a slight negative charge.',
    'The oxygen in one molecule can attract a hydrogen bound to oxygen or nitrogen in another. These hydrogen bonds help determine the shapes of proteins and the pairing of DNA strands.',
    projection,nucleosomeData);
  add('atomP',
    'Phosphorus is the central atom of a phosphate group, surrounded by four oxygen atoms. Phosphate groups are part of DNA, RNA and ATP.',
    'In DNA and RNA, phosphate groups connect successive sugars. Their negative charges help explain why DNA binds to positively charged regions of histones.',
    projection,nucleosomeData);
  add('atomS',
    'Sulfur is present in two common amino acids, cysteine and methionine. Their sulfur atoms are part of the side chains that extend from a protein’s backbone.',
    'Under suitable conditions, two cysteines can form a bond between their sulfur atoms. These bonds can stabilise the folded shape of a protein.',
    projection,nucleosomeData);

  // Water and air
  const waterData=['Water molecule geometry · NIST','https://cccbdb.nist.gov/exp2x.asp?casno=7732185'];
  const waterModel='Liquid water uses the bond length and angle of an isolated molecule, drawn in the plane of the screen. The ice diagram projects a three-dimensional arrangement onto that plane, hiding some hydrogen atoms. Both drawings omit motion.';
  add('water',
    'A water molecule consists of one oxygen atom bonded to two hydrogen atoms. Its bent shape gives it a positive end and a negative end.',
    'Opposite charges attract, so water molecules form weak links called hydrogen bonds with their neighbours. These links continually break and reform in liquid water. Together they account for much of its surface tension.',
    waterModel,waterData);
  add('waterH',
    'Each hydrogen atom in water shares a pair of electrons with oxygen. Oxygen attracts these electrons more strongly, leaving the hydrogen slightly positive.',
    'The positive charge attracts the hydrogen to oxygen atoms in nearby water molecules. The resulting hydrogen bond is much weaker than the bond holding hydrogen and oxygen together within a molecule.',
    waterModel,waterData);
  add('waterO',
    'Oxygen attracts the shared electrons in both bonds of a water molecule. This gives the oxygen end a slight negative charge.',
    'When salt dissolves, the oxygen ends of nearby water molecules tend to face the positive ions. The hydrogen ends face the negative ions. These attractions help keep the ions separated in solution.',
    waterModel,waterData);
  const airData=['Atmospheric composition · NOAA','https://www.noaa.gov/jetstream/atmosphere'];
  const airModel='The model projects a 20 nm layer of air onto a plane. It includes nitrogen, oxygen, argon, carbon dioxide and about 1% water vapour at 20 °C and normal atmospheric pressure. The gases have the same proportions inside a pore and outside the leaf. The drawing omits motion and uses symbolic particle sizes.';
  add('outside',
    'Air surrounding a leaf supplies carbon dioxide for photosynthesis and receives water vapour from the leaf.',
    'In still air, a humid layer can build up next to the leaf and slow evaporation. Wind removes some of this layer, which can increase the rate of water loss.',
    airModel,airData);
  add('betweenGas',
    'At ordinary atmospheric pressure, the distance between gas molecules is much larger than the molecules themselves.',
    'Gas molecules move in all directions. Their collisions with a surface exert pressure on it. Compressing a gas at constant temperature makes collisions with the walls of its container more frequent, increasing the pressure.',
    airModel,airData);
  add('gasN',
    'Nitrogen molecules (N₂) account for about 78% of dry air. Each molecule contains two nitrogen atoms joined by a strong triple bond.',
    'Plants need nitrogen to make proteins and DNA. Most cannot use N₂ directly. Certain bacteria can break the triple bond and convert nitrogen into ammonia, making it available to other organisms.',
    'The distance between the atoms comes from measurements of N₂. The orientation of each molecule is random.',['Nitrogen molecule geometry · NIST','https://cccbdb.nist.gov/exp2x.asp?casno=7727379&charge=0']);
  add('gasO',
    'Oxygen molecules (O₂) make up about 21% of dry air. Each consists of two oxygen atoms joined by a double bond.',
    'In cellular respiration, oxygen accepts electrons at the end of a series of reactions in mitochondria. It combines with hydrogen ions to form water. Plants consume oxygen this way even while photosynthesis produces it.',
    'The distance between the atoms comes from measurements of O₂. The orientation of each molecule is random.',['Oxygen molecule geometry · NIST','https://cccbdb.nist.gov/exp2x.asp?casno=7782447&charge=0']);
  add('gasCO2',
    'A carbon dioxide molecule contains one carbon atom between two oxygen atoms. This gas supplies most of the carbon in a plant.',
    'Inside a chloroplast, the enzyme Rubisco attaches carbon dioxide to a sugar. The carbon can eventually become part of a new leaf, a root or a seed. Respiration returns some of it to the air.',
    'The model includes two carbon dioxide molecules per repeating sample of air. The molecules lie in the viewing plane.',airData);
  add('gasH2O',
    'Water vapour consists of individual water molecules moving through the air. In a leaf, water evaporates from moist cell walls into internal air spaces.',
    'Water vapour usually diffuses out of the leaf through its pores. This loss of water, called transpiration, helps draw liquid water up from the roots.',
    'About one particle in a hundred represents water vapour. The humidity is constant throughout the model.',waterData);
  add('gasAr',
    'Argon is a noble gas that makes up just under 1% of dry air. It occurs as individual atoms.',
    'Argon has eight outer electrons, filling its 3s and 3p subshells. It rarely forms chemical bonds. Its low reactivity makes it useful for keeping hot metals away from oxygen during welding.',
    'The proportion of argon is rounded to 1%. Its size and colour are symbolic.',['Argon · NIST','https://physics.nist.gov/PhysRefData/Handbook/Tables/argontable1.htm']);

  return topics;
})();

// Identical elements can occupy different environments in one view.
// Keep the search topic for the element, but describe the selected site.
function fieldArticle(hit) {
  if(hit.article) return hit.article;
  if(hit.topic==='atomCa' || hit.topic==='atomI') return fieldGuide.get(hit.topic);
  if(anatomySections.topics.has(hit.hostTopic))
    return {...fieldGuide.get(hit.hostTopic),short:hit.title.split(' · ')[0]+' in the '+hit.host.toLowerCase()+' sample.'};
  const entry=fieldGuide.get(hit.topic);
  if(hit.title==='Gallbladder wall')
    return {...entry,short:'The folded lining absorbs water from the bile. Muscle in the outer wall squeezes bile into a duct.'};
  if(hit.topic==='sea' && hit.title==='Seawater')
    return {...entry,short:'Seawater contains dissolved salts. Zoom in to see the water molecules. This drawing leaves out the salt ions.'};
  if(hit.topic==='atomicNucleus' && hit.hydrogen)
    return {...entry,short:'The nucleus of hydrogen-1 consists of a single proton. It has no neutrons.'};
  if(hit.hostTopic==='thinFilament') return {...fieldGuide.get('thinFilament'),short:hit.title.split(' · ')[0]+' is one of the elements in the actin sample.'};
  if(hit.hostTopic==='haem' || hit.hostTopic==='haemoglobin') {
    const parent=fieldGuide.get(hit.hostTopic);
    const short=hit.topic==='atomFe' ? 'This iron atom sits in a haem group. It can bind one molecule of oxygen.' :
      hit.title.split(' · ')[0]+' is one of the elements in this projection of oxygenated haemoglobin.';
    return {...parent,short};
  }
  if(hit.gasTopic==='alveolus') {
    const sac=fieldGuide.get('alveolus');
    const short=hit.topic==='gasO'?'Oxygen molecules (O₂) pass from the air in this sac into the blood across its thin wall.':entry.short;
    return {...entry,short,more:sac.more,model:sac.model,sources:sac.sources};
  }
  if(hit.topic==='atomO' && hit.hostTopic==='ironOxide') return {
    ...fieldGuide.get('ironOxide'),
    short:'In hematite, oxygen and iron form a crystal. There are three oxygen atoms for every two iron atoms.'
  };
  if(hit.hostTopic!=='silica') return entry;
  let article=entry;
  if(hit.topic==='atomO') article={
    ...fieldGuide.get('silica'),
    short:'Each oxygen atom inside a quartz crystal joins two silicon atoms. These links extend through the crystal in three dimensions.'
  };
  if(!hit.measure) return article;
  return {...article,model:article.model+' The line joins matching positions in neighbouring repeats of the crystal. Several bonds fit within this distance.'};
}
