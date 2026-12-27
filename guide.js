// Each picker returns a topic, independent of the displayed title and any
// instance number. Keep measurements of the selected point on the hit itself.
const fieldGuide=(()=>{
  const topics=new Map();
  earthGuide(add);
  function add(id,short,more,model,activity) {
    if(topics.has(id)) throw new Error('Duplicate guide topic '+id);
    topics.set(id,{short,more,model,activity});
  }
  const leafAtlas=['Cell measurements in Arabidopsis leaves','https://pmc.ncbi.nlm.nih.gov/articles/PMC10988163/'];
  const stomata=['Microscope images of stomata','https://propg.ifas.ufl.edu/01-biology/02-cell-types/10-celltypes-stomate.html'];
  const spinach=['Thylakoid structure in spinach','https://pmc.ncbi.nlm.nih.gov/articles/PMC2879734/'];
  const lhcii=['Spinach light-harvesting complex · PDB 1RWT','https://www.rcsb.org/structure/1RWT'];
  const ribosome=['Plant ribosome structure · PDB 9H3G','https://www.rcsb.org/structure/9H3G'];

  // Enclosing scenes have their own articles. A pin inside one of
  // these scenes can still point to a different topic.
  add('forest',
    'The forest floor is covered with leaves, seeds and fragments of wood in different stages of decay.',
    'Fungi and bacteria break down much of this material. Some of the nutrients they release dissolve in water in the soil and become available to roots again.',
    'The patch is about 25 cm wide. The objects were arranged for this illustration. The microscopic samples repeat within their outlines.');
  add('surface',
    'The underside of this leaf has a waxy surface interrupted by thousands of small pores.',
    'The wax slows the loss of water. The pores allow gases to move between the air and the spaces inside the leaf.',
    'The model repeats one small patch of cells across most of the blade. The cells over the main vein are longer.');
  add('stoma',
    'A stoma consists of a pore and the two guard cells that regulate its opening.',
    'Opening the pore lets carbon dioxide enter the leaf for photosynthesis. It also lets water vapour escape. The guard cells adjust the opening as light and water availability change.',
    'The pore stays open. The drawing shows the surface of the leaf and omits the air spaces in the tissue below.',stomata);
  add('cloth',
    'Two sets of threads cross at right angles to form this fabric.',
    'In a plain weave, each thread passes over one thread and under the next. Adjacent threads follow opposite paths, which holds the fabric together.',
    'The same pattern repeats across the swatch. All the threads have the same thickness.');
  add('yarn',
    'A yarn is a thread made of many fibres. The fibres in this yarn twist around its axis.',
    'Twisting presses neighbouring fibres together. Friction between them helps transfer a pulling force along the yarn.',
    'The model shows 48 fibres at the surface and omits the interior.');
  add('halftone',
    'A halftone print uses dots of ink to reproduce a range of colours on paper.',
    'The dots cover different fractions of the paper. From a distance the eye combines the light reflected from many dots and the gaps between them.',
    'The model uses four regular dot patterns. It omits variations in how the ink spreads through the paper.');

  // Forest floor
  const ground='The outline follows an illustration of the forest floor. The size is approximate.';
  add('cone',
    'A pine cone carries seeds on overlapping woody scales.',
    'In many pines the scales spread apart in dry weather and curl back together when damp. Two layers of tissue in a scale swell by different amounts as they take up water. The scale can keep moving after its cells die.',
    ground+' The cone stays open in the model.',['How pine cones open and close','https://pmc.ncbi.nlm.nih.gov/articles/PMC2838359/']);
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
    ground+' Several lobes share one outline. The species is unspecified.');
  add('twig',
    'A twig is a small woody branch. Bark covers the wood and protects the living tissues of a growing twig.',
    'After a branch falls, fungi can break down the cellulose and lignin in its wood. The rate depends on moisture, temperature and the kinds of fungi present.',
    ground+' The tree species is unspecified.');
  add('needle',
    'A pine needle is a narrow leaf. Its waxy outer coating helps reduce water loss.',
    'Many pines keep each set of needles for several years. As older needles fall, they build up a layer of litter that gradually decomposes.',
    ground+' Only a few needles have individual outlines.');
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
    'Most photosynthesis takes place in cells just below the surface. They use energy from sunlight to make sugars from carbon dioxide and water. The plant can store these sugars or transport them to growing tissues.',
    'The outline comes from an AI-generated image. The length of about 6 cm is an estimate. The microscopic model covers the lower surface only.');
  add('midrib',
    'The midrib is the main vein of a leaf. It supports the blade and connects the smaller veins to the stalk.',
    'A vein contains two transport systems. The xylem supplies water and minerals from the roots. The phloem carries sugars from mature leaves to parts of the plant that use or store them.',
    'The position of the midrib is approximate. The model includes the surface above it and omits the vessels inside.');
  add('petiole',
    'The petiole is the stalk connecting the leaf blade to the stem. Water and sugars pass through it.',
    'The length and angle of the stalk help determine how much light reaches each leaf. In some species, growth on one side of the stalk changes the angle of the blade in response to shade.',
    'The stalk follows the outline of the image. Elongated cells cover the surface of the stalk.');
  add('vein',
    'Leaf veins distribute water across the blade and carry sugars away from cells that produce them.',
    'As water evaporates inside a leaf, it draws more water from nearby veins. This pull can extend through a continuous column of water all the way down the stem to the roots.',
    'Vein positions are estimated from brightness in the original image. The microscopic model covers the epidermis above them.');
  add('lower',
    'The lower epidermis is the outer layer of cells on the underside of a leaf. Pores in this layer regulate gas exchange.',
    'A waxy coating called the cuticle slows evaporation through the surface. Most water lost by a typical land plant escapes as vapour through open pores.',
    'A patch of epidermis measuring 624 × 528 µm repeats across the leaf.',leafAtlas);
  add('elongated',
    'Long, narrow cells cover the stalk and the main vein of the leaf. Like other epidermal cells they form a protective outer layer.',
    'These cells develop as the stalk and vein lengthen. The water and sugars that pass through the leaf travel in separate tissues beneath the epidermis.',
    'The model uses parallel rows of cells about 66 µm long. Their shape, size and distribution are illustrative.');
  add('cuticle',
    'The cuticle is a thin coating of waxes and a material called cutin. It slows the loss of water through the leaf surface.',
    'Epidermal cells make the cuticle. Some waxes are embedded in it and others collect on its surface. Their arrangement affects how readily water spreads into a film or forms droplets.',
    'A translucent sheen represents the coating. It fades to reveal the cells beneath. The model omits individual wax crystals.',['Plant cuticle structure','https://pmc.ncbi.nlm.nih.gov/articles/PMC2948993/']);
  add('pavement',
    'Pavement cells form most of the protective surface of a leaf. In many species, neighbouring cells have interlocking edges.',
    'As the leaf grows, some parts of a cell wall expand faster than others. An outward curve on one cell develops alongside an inward curve on its neighbour.',
    'Adjacent cells share a boundary curve. The shapes are generated mathematically and repeat across the surface.');
  add('guard',
    'Two guard cells control the opening of a pore in the leaf surface. Changes in water pressure inside the cells alter their shape.',
    'When guard cells accumulate dissolved salts, water enters by osmosis. The pressure rises and the cells curve apart. During drought, a chemical signal can reverse this process and limit water loss.',
    'The two cells are mirror images with a fixed opening. Their dimensions are based on measurements in Arabidopsis.',leafAtlas);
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
    'Each primary wall is 150 nm thick, based on an average for leaf epidermal cells.',leafAtlas);
  add('primaryWall',
    'The primary wall is a layer of cellulose fibres and other materials outside the cell membrane. It supports the cell while allowing it to grow.',
    'Water entering a cell increases the pressure against its wall. During growth, proteins loosen connections in the wall so that it can expand under this pressure. The cell adds new material as it grows.',
    'The wall is 150 nm thick. It contains two layers of cellulose fibres in a mixture of pectin and water. Other wall components are omitted.',leafAtlas);
  add('middle',
    'The middle lamella binds neighbouring plant cells together. It contains pectins, long molecules made of linked sugars.',
    'Calcium ions can join adjacent pectin molecules. Changes in these connections affect how firmly cells adhere to each other. The softening of ripening fruit partly reflects changes in pectin.',
    'The layer is 34 nm thick. The positions of the pectin chains are illustrative. Calcium ions are omitted.',['Cell adhesion and the middle lamella','https://pmc.ncbi.nlm.nih.gov/articles/PMC10095952/']);
  const celluloseData=['Cellulose Iβ crystal data · Nishiyama et al.','https://doi.org/10.1021/ja0257319.s001'];
  add('cellulose',
    'A cellulose microfibril is a bundle of long molecules that reinforce a plant cell wall. It resists stretching along its length.',
    'The direction of these fibres affects how a cell grows. When most fibres run across a cell, the wall can expand more easily along its length. Successive layers can reinforce the wall in different directions.',
    'Each bundle is about 3 nm wide. The model includes one row of four chains from a larger bundle. The paths of the fibres are illustrative.',['Cellulose microfibrils in plant walls','https://pmc.ncbi.nlm.nih.gov/articles/PMC11480985/']);
  add('glucan',
    'A cellulose chain consists of glucose units joined end to end. Each successive unit is turned through half a turn relative to its neighbour.',
    'Starch also consists of glucose, but the bonds join the units at a different angle. Human digestive enzymes can break the bonds in starch. Cellulose passes through the small intestine largely intact and contributes to dietary fibre.',
    'The structure repeats every 1.038 nm along a straight chain. The model bends the chains together along an illustrative fibre path and omits hydrogen atoms.',celluloseData);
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
    'The sugar units use a simplified projection of galacturonic acid. Chains are more closely spaced in the middle lamella. Their paths, spacing and lengths are illustrative. Branches and calcium ions are omitted.',['Pectin in plant cell walls','https://pmc.ncbi.nlm.nih.gov/articles/PMC8185244/']);
  add('membrane',
    'The plasma membrane separates the contents of the cell from its surroundings and controls which substances cross the boundary.',
    'The membrane consists mainly of two layers of fat-like molecules called lipids. Charged particles cross this barrier through proteins. Some of these proteins use energy to maintain different concentrations on either side.',
    'The membrane is a continuous layer of uniform thickness. The model uses one schematic type of phosphate head group for the lipids and omits transport proteins.');
  add('tonoplast',
    'The membrane enclosing the vacuole is called the tonoplast. Proteins in the membrane control which substances enter and leave the vacuole.',
    'Pumps move hydrogen ions into the vacuole. As these ions move back out, other proteins can use the energy released to move sugars and salts in the opposite direction.',
    'The model represents the membrane as a 6 nm layer along the edge of the vacuole. It omits the transport proteins and the movement of ions.');
  add('vacuole',
    'The vacuole is a fluid-filled compartment that can occupy most of a mature plant cell. It stores dissolved substances and helps maintain pressure inside the cell.',
    'As the vacuole takes up water, the cell contents press against the wall. This pressure gives soft plant tissues much of their stiffness. When water loss exceeds uptake, the pressure falls and leaves wilt.',
    'The fluid includes water, glucose, potassium and chloride ions. Their concentrations are illustrative. The model omits acids and pigments.');
  add('cytoplasm',
    'The cytoplasm includes the fluid and structures inside the cell membrane, apart from the nucleus. Many of the cell’s chemical reactions take place here.',
    'In mature plant cells, the central vacuole often confines most of the cytoplasm to a thin layer along the wall. Movement within this layer distributes materials around the cell.',
    'The model includes a selection of organelles, ribosomes and actin filaments. It omits much of the internal membrane network and all motion.');
  add('cytosol',
    'The cytosol is the water-based fluid surrounding the organelles. It contains proteins, salts, sugars and many other dissolved substances.',
    'The first stage of glucose breakdown takes place in the cytosol. A six-carbon glucose molecule splits into two three-carbon molecules, releasing some energy. Mitochondria can use these products to release more.',
    'The fluid is represented by pure water. The model omits dissolved substances and their effects on water movement.');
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
    'The filaments are about 7 nm wide. Their paths are illustrative. A small sample of actin repeats at atomic scale.',['Structure of actin filaments','https://pmc.ncbi.nlm.nih.gov/articles/PMC4968159/']);
  add('ribosome',
    'A ribosome builds proteins by joining amino acids in the order specified by a molecule of messenger RNA.',
    'The messenger RNA carries a copy of the instructions in a gene. Several ribosomes can read the same molecule at once, each producing a separate copy of the protein.',
    'Each cytoplasmic ribosome has two subunits. Their shapes and positions are approximate. A small sample of ribosomal RNA repeats at atomic scale. The RNA message and growing protein are omitted.',ribosome);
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
    'The model includes the nucleolus and short stretches of DNA wrapped around proteins. Their arrangement is illustrative. Whole chromosomes are omitted.');
  add('nucleolus',
    'The nucleolus is a region of the nucleus where the cell makes much of its ribosomal RNA and starts assembling ribosomes.',
    'Proteins made in the cytoplasm enter the nucleus and combine with this RNA. The two ribosome subunits leave the nucleus separately and complete their development in the cytoplasm.',
    'The nucleolus has a distinct outline for clarity. It has no surrounding membrane.');

  const nucleosomeData=['Arabidopsis nucleosome · PDB 9K42','https://www.rcsb.org/structure/9K42'];
  add('nuclearEnvelope',
    'The nuclear envelope consists of two membranes that separate the nucleus from the cytoplasm.',
    'Pores through both membranes regulate the passage of large molecules. Proteins that help copy DNA enter through these pores, while copies of genetic instructions leave in the form of RNA.',
    'The boundary represents both membranes and the space between them. The pores are evenly spaced along the perimeter.');
  add('nucleoplasm',
    'The nucleoplasm is the fluid inside the nucleus. It surrounds the DNA and the proteins associated with it.',
    'Before a cell divides, it copies its DNA. The nucleus needs a supply of nucleotides, the molecular units that make up DNA. These can enter from the cytoplasm through pores in the nuclear envelope.',
    'The molecular view includes water. It omits dissolved salts, free nucleotides and most proteins.');
  add('chromatin',
    'Chromatin consists of DNA and the proteins that organise it within the nucleus. Each chromosome contains a continuous length of DNA.',
    'How tightly a region of DNA is packed affects which proteins can reach it. Cells can change the packing around a gene, making it easier or harder to copy its instructions into RNA.',
    'Short stretches of chromatin repeat across the nucleus. Their positions and spacing are invented. The individual nucleosomes use a measured plant structure.',nucleosomeData);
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
    'The connecting double helices are generated between copies of the measured nucleosome. Their lengths and paths are illustrative.');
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
    'The outline and folds of the inner membrane are simplified. In living cells, mitochondria move, change shape and sometimes divide or fuse.');
  add('synthase',
    'ATP synthase is an enzyme that makes ATP. A flow of hydrogen ions through the enzyme powers the reaction.',
    'The ions turn a ring inside the membrane. A shaft attached to this ring rotates inside the head of the enzyme. As the shaft turns, three sites in the head change shape in sequence, joining ADP and phosphate and releasing ATP.',
    'Pairs of heads form rows along the folds. Their shapes and positions are illustrative. The atomic texture repeats a small sample of the enzyme from cattle.',['Mitochondrial ATP synthase head · PDB 1BMF','https://www.rcsb.org/structure/1BMF']);
  add('crista',
    'A crista is a fold in the inner membrane of a mitochondrion. These folds increase the surface available for producing ATP.',
    'Proteins in the membrane use energy from electrons to pump hydrogen ions out of the central compartment. As the ions flow back through an enzyme called ATP synthase, the enzyme makes ATP.',
    'Each fold is represented as a single band. The model includes rows of ATP synthase heads and omits the narrow space inside the fold.',['Rows of ATP synthase in mitochondria','https://pubmed.ncbi.nlm.nih.gov/30760595/']);
  add('mitoEnvelope',
    'Two membranes surround a mitochondrion. The outer membrane lets many small molecules through. The inner membrane is much more selective.',
    'The inner membrane limits the passage of hydrogen ions. This allows the mitochondrion to maintain a difference in ion concentration across the membrane and use it to produce ATP.',
    'The outer boundary combines both membranes and the space between them. The folds of the inner membrane are modelled separately.');
  add('matrix',
    'The matrix is the fluid inside the inner membrane of a mitochondrion. It contains enzymes that break down products of sugar metabolism.',
    'A series of reactions called the citric acid cycle releases carbon dioxide in the matrix. It also transfers electrons to molecules that carry them to the inner membrane, where their energy contributes to ATP production.',
    'The matrix contains water, ATP and selected ions. The model omits mitochondrial DNA and many enzymes.');
  add('chloroplast',
    'Chloroplasts carry out photosynthesis. They absorb light and use its energy to make sugars from carbon dioxide and water.',
    'Most photosynthesis in a leaf takes place below the epidermis. Guard cells are unusual among the surface cells because they also contain chloroplasts. These contribute to the energy supply for opening and closing pores.',
    'The number of chloroplasts per guard cell is based on Arabidopsis. The internal membrane spacing comes from spinach.',leafAtlas);
  add('plastidEnvelope',
    'Two membranes form the envelope of a chloroplast. They regulate the exchange of substances with the surrounding cell.',
    'Some of the carbon captured during photosynthesis leaves the chloroplast as small, three-carbon sugar phosphates. The cell uses them to make sucrose, a sugar that can travel through the veins to other parts of the plant.',
    'One boundary represents the two membranes and the space between them. The proteins that transport molecules are omitted.');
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
    'When chlorophyll absorbs light, the energy can drive a transfer of electrons. Water supplies replacement electrons and releases oxygen in the process. This reaction is the source of the oxygen produced by plants.',
    'The membrane is 4 nm thick. The lipid shapes are schematic and only one type of light-harvesting protein is included.',spinach);
  add('bridge',
    'A stroma lamella is a sheet of thylakoid membrane connecting different stacks in a chloroplast.',
    'These connections make the thylakoids a continuous network. Hydrogen ions released inside one part of the network can move through its interior and reach enzymes in another part.',
    'The connections are flattened strips. Their branching and three-dimensional arrangement are simplified.',spinach);
  add('stroma',
    'The stroma is the fluid surrounding the thylakoids. It contains enzymes that incorporate carbon dioxide into organic molecules.',
    'An enzyme called Rubisco attaches carbon dioxide to a five-carbon sugar. The product quickly splits into two three-carbon molecules. Further reactions use energy captured from light to produce sugars and regenerate the starting material.',
    'The model includes water, ATP and a simplified form of Rubisco. The distances between the proteins are illustrative.');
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
    atom,lhcii);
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
  const solution='The number and distribution of ions are illustrative. Each ion is represented as a charged particle. The model omits the changes in nearby water molecules caused by its charge.';
  add('potassium',
    'A potassium ion is a potassium atom that has lost one electron. Its positive charge affects how it moves across cell membranes.',
    'Guard cells take up potassium ions as a pore opens. Other dissolved particles balance the electrical charge. Water enters by osmosis, and the pressure inside the cells rises.',
    solution);
  add('chloride',
    'A chloride ion forms when a chlorine atom gains an electron. In plant cells it helps balance the positive charge of ions such as potassium.',
    'An increase in the concentration of dissolved salts in a vacuole draws water into it. By moving ions across membranes, the cell can change the pressure it exerts on its wall.',
    solution);
  add('glucose',
    'Glucose is a sugar with six carbon atoms. Cells can break it down to release energy or join many glucose units together to make larger molecules.',
    'Plants store some glucose as starch. They also use glucose to make cellulose, which strengthens cell walls. The way the glucose units are connected determines the properties of each material.',
    'The model uses one ring form of glucose. The coordinates are idealised and hydrogen atoms are omitted.',['Glucose · PDB chemical component GLC','https://www.rcsb.org/ligand/GLC']);
  add('atp',
    'Adenosine triphosphate (ATP) transfers energy between reactions in a cell. It contains three linked phosphate groups.',
    'Removing the terminal phosphate in a reaction with water releases energy overall. Proteins can couple this reaction to processes such as pumping ions across a membrane. Cells continually remake ATP from ADP and phosphate.',
    'The model uses idealised atomic positions. It omits hydrogen atoms and the magnesium ion that often binds to ATP.',['ATP · PDB chemical component','https://www.rcsb.org/ligand/ATP']);
  add('rubisco',
    'Rubisco is the enzyme that incorporates carbon dioxide into a sugar during photosynthesis. It is one of the most abundant proteins in leaves.',
    'Rubisco can also react with oxygen. The plant must then spend energy recovering some of the carbon, in a process called photorespiration. This becomes more common when carbon dioxide is scarce inside the leaf.',
    'The shape represents a complex of large and small protein subunits. The atomic detail repeats a small sample of spinach Rubisco.',['Rubisco from spinach · PDB 8RUC','https://www.rcsb.org/structure/8RUC']);
  add('precursor',
    'A ribosome precursor is an assembly of RNA and proteins that will become one of the two subunits of a ribosome.',
    'Assembly begins in the nucleolus. Other molecules help fold and trim the RNA, then separate from it. The developing subunit leaves the nucleus through a pore and matures in the cytoplasm.',
    'The particles represent different stages of assembly with one common shape. Their number and arrangement are illustrative.');
  add('rRNA',
    'Ribosomal RNA forms much of the structure of a ribosome. Part of this RNA also catalyses the reaction that joins amino acids.',
    'The cell copies long stretches of DNA into RNA in the nucleolus. Enzymes cut this RNA into smaller pieces that fold and combine with proteins to form the two ribosomal subunits.',
    'The folded chains represent regions of ribosomal RNA. The model omits the processing steps and the full sequence.');
  const projection='The atomic positions are projected onto a plane. Hydrogen atoms are omitted. Membrane lipids are schematic. Actin, Rubisco and ribosomal RNA use repeating samples, as do the proteins around nuclear pores.';
  add('atomC',
    'Carbon can form four chemical bonds. This allows carbon atoms to form chains, rings and branches in biological molecules.',
    'Sugars, fats, proteins and DNA all contain carbon. Their different properties depend in part on the groups of atoms attached to the carbon framework.',
    projection);
  add('atomN',
    'Nitrogen is part of every amino acid and of each of the bases in DNA and RNA.',
    'A plant absorbs nitrogen compounds through its roots. To use nitrogen from nitrate, it first converts the nitrate to ammonium and then incorporates the nitrogen into amino acids.',
    projection);
  add('atomO',
    'Oxygen attracts electrons strongly in a chemical bond. This often gives part of a molecule a slight negative charge.',
    'The oxygen in one molecule can attract a hydrogen bound to oxygen or nitrogen in another. These hydrogen bonds help determine the shapes of proteins and the pairing of DNA strands.',
    projection);
  add('atomP',
    'Phosphorus is the central atom of a phosphate group, surrounded by four oxygen atoms. Phosphate groups are part of DNA, RNA and ATP.',
    'In DNA and RNA, phosphate groups connect successive sugars. Their negative charges help explain why DNA binds to positively charged regions of histones.',
    projection);
  add('atomS',
    'Sulfur is present in two common amino acids, cysteine and methionine. Their sulfur atoms are part of the side chains that extend from a protein’s backbone.',
    'Under suitable conditions, two cysteines can form a bond between their sulfur atoms. These bonds can stabilise the folded shape of a protein.',
    projection);

  // Water and air
  const waterData=['Water molecule geometry · NIST','https://cccbdb.nist.gov/exp2x.asp?casno=7732185'];
  const waterModel='The bond lengths and angle come from measurements of an isolated molecule. All molecules lie in one plane. The model omits motion and interactions between molecules.';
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
  const airModel='The model projects a 20 nm layer of air onto a plane. It includes nitrogen, oxygen, argon, carbon dioxide and water vapour at 20 °C and normal atmospheric pressure. Particle sizes are symbolic.';
  add('outside',
    'Air surrounding a leaf supplies carbon dioxide for photosynthesis and receives water vapour from the leaf.',
    'In still air, a humid layer can build up next to the leaf and slow evaporation. Wind removes some of this layer, which can increase the rate of water loss.',
    airModel);
  add('betweenGas',
    'At ordinary atmospheric pressure, the distance between gas molecules is much larger than the molecules themselves.',
    'Gas molecules move in all directions. Their collisions with a surface exert pressure on it. Compressing a gas at constant temperature makes collisions with the walls of its container more frequent, increasing the pressure.',
    airModel);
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
    'The model includes two carbon dioxide molecules per repeating sample of air. The molecules lie in the viewing plane.');
  add('gasH2O',
    'Water vapour consists of individual water molecules moving through the air. In a leaf, water evaporates from moist cell walls into internal air spaces.',
    'Water vapour usually diffuses out of the leaf through its pores. This loss of water, called transpiration, helps draw liquid water up from the roots.',
    'About one particle in a hundred represents water vapour. The humidity is constant throughout the model.',waterData);
  add('gasAr',
    'Argon is a noble gas that makes up just under 1% of dry air. It occurs as individual atoms.',
    'The outer electron shell of an argon atom is full. As a result, argon rarely forms chemical bonds. Its low reactivity makes it useful for keeping hot metals away from oxygen during welding.',
    'The proportion of argon is rounded to 1%. Its size and colour are symbolic.');

  // Cloth and polyethylene
  const weave='The cloth has a plain weave with a spacing of 400 µm between parallel threads. The colours and twist are illustrative.';
  const fibres=['Structure of drawn polyethylene fibres · Ivan’kova et al.','https://doi.org/10.3390/polym14214771'];
  const crystal=['Polyethylene crystal structure · Kurita et al., table 2','https://doi.org/10.1021/acsomega.8b00506'];
  const chainModel='The atomic positions come from a crystal of polyethylene containing deuterium, a heavier form of hydrogen. The model uses the same positions for ordinary hydrogen.';
  add('clothEdge',
    'This point lies beyond the edge of the woven sample. The threads end at the boundary of the cloth.',
    'At a cut edge, the last few threads can slip out of the weave. At the side of a traditionally woven fabric, the weft turns back on itself, forming a more stable edge called a selvedge.',
    'The rectangular boundary omits loose fibres and any edge treatment.');
  add('warp',
    'Warp threads run along the length of a woven fabric. The loom holds them under tension during weaving.',
    'The loom raises some warp threads and lowers others to open a passage for the weft. In a plain weave, the two groups exchange positions after each pass.',
    weave);
  add('weft',
    'Weft threads run across the width of the fabric. They pass over and under the lengthwise warp threads.',
    'After each pass, the loom presses the new weft thread against the previous ones. The spacing between successive passes affects how tightly the fabric is woven and how easily air passes through.',
    weave);
  add('crossing',
    'A crossing is where a warp thread passes over or under a weft thread. In a plain weave, the order reverses at every crossing.',
    'Each thread bends slightly as it passes between its neighbours. When the fabric is stretched, some of the initial change in length comes from these bends straightening.',
    weave);
  add('weaveGap',
    'The space between adjacent threads forms an opening through which air and water vapour can pass.',
    'Airflow depends on how large the openings are and how many there are per unit area. Even at the same thread count, a fabric made with thicker threads generally lets less air through.',
    'Each opening is about 44 µm wide. The model omits stray fibres and changes in thread width at crossings.');
  add('polyFibre',
    'Each fibre contains very long molecules of polyethylene. Stretching the fibre during manufacture aligns these molecules along its length.',
    'A load applied along the fibre acts mainly along the strong chemical bonds in the aligned molecules. This gives highly stretched polyethylene fibres considerable strength for their weight.',
    'The model includes 48 surface fibres per thread. The colours represent dyes, whose molecules are omitted.',fibres);
  add('bundle',
    'A fibril bundle is a group of finer strands within a fibre. Each strand contains many long molecular chains.',
    'Drawing a fibre means stretching it during manufacture. As the material stretches, its internal structure changes. More chains line up along the fibre and form narrow, highly ordered regions.',
    'Each bundle contains 24 microfibrils and is about 356 nm wide. The grouping is illustrative.',fibres);
  add('microfibril',
    'A microfibril is a narrow strand of polymer chains aligned along the fibre. In drawn polyethylene, these strands can be as little as 10 to 20 nm across.',
    'Parts of a microfibril have a regular arrangement of molecules called a crystal. A long chain can pass through several ordered regions, helping transfer force from one to the next.',
    'Each microfibril is 14.8 nm wide and contains one modelled row of 30 chains. Disordered regions are omitted.',fibres);
  add('chain',
    'Polyethylene is a polymer, a molecule built from repeating units. Each chain contains a backbone of carbon atoms with hydrogen atoms attached.',
    'Polyethylene forms when ethylene molecules join together. Each contributes two carbon atoms and four hydrogen atoms to the chain. In a fully extended chain the arrangement repeats every 0.2534 nm.',
    chainModel,crystal);
  add('chainC',
    'Carbon atoms form the backbone of polyethylene. Within a chain, each carbon bonds to two other carbon atoms and two hydrogen atoms.',
    'The four bonds around each carbon point towards the corners of a tetrahedron. Because of these angles, even a fully extended polyethylene chain follows a zigzag path.',
    chainModel,crystal);
  add('chainH',
    'Each hydrogen atom in polyethylene shares two electrons with one carbon atom. Two hydrogens attach to each carbon along the chain.',
    'A carbon–hydrogen bond has only a small separation of electric charge. Polyethylene therefore interacts weakly with water, which helps explain why the material absorbs very little moisture.',
    chainModel,crystal);
  add('bondCC',
    'A carbon–carbon bond holds two adjacent carbon atoms together through a shared pair of electrons.',
    'Rotation around single carbon–carbon bonds allows a polymer chain to adopt many shapes without breaking. In a crystal, close packing with neighbouring chains restricts this rotation.',
    'The length is calculated from three-dimensional atomic positions. Projecting the bond onto a plane can make it appear shorter.',crystal);
  add('bondCH',
    'A carbon–hydrogen bond joins a hydrogen atom to the carbon backbone of a polyethylene molecule.',
    'The two atoms vibrate around an average separation. They can absorb infrared light at particular frequencies. These absorption frequencies help identify polymers in an unknown sample.',
    'The length comes from three-dimensional positions measured with deuterium in place of hydrogen. Atomic vibrations are omitted.',crystal);
  add('betweenAtoms',
    'This point lies between the marked atomic positions in the polyethylene crystal. Atoms have no sharp outer boundary.',
    'Electrons are distributed over a region of space around each nucleus. In a chemical bond, some of that distribution extends between neighbouring nuclei.',
    'The model represents atoms and bonds with conventional symbols. It does not calculate electron density.',crystal);

  // Printing
  const printModel='The dot spacing is 400 µm for each ink. The model approximates ink absorption and paper reflectance without calibration to a particular press.';
  add('overlap',
    'Several inks overlap at this point. Each absorbs part of the light that would otherwise reflect from the paper.',
    'For example, cyan absorbs much of the red light and yellow absorbs much of the blue. Where both inks overlap, most of the reflected light is green. This process is called subtractive colour mixing.',
    printModel);
  add('inkCyan',
    'Cyan ink absorbs much of the red light that falls on it. The reflected light contains mainly blue and green.',
    'Printing uses dots of different sizes to control how much paper each ink covers. When the eye cannot distinguish individual dots, it combines the light reflected from many neighbouring points.',
    printModel);
  add('inkMagenta',
    'Magenta ink absorbs much of the green part of white light. The paper reflects a mixture of red and blue light through the ink.',
    'Magenta has no single wavelength in the visible spectrum. We perceive it when light stimulates the receptors in the eye sensitive to long and short wavelengths more than those sensitive to intermediate wavelengths.',
    printModel);
  add('inkYellow',
    'Yellow ink absorbs much of the blue light falling on the paper and reflects red and green light together.',
    'A surface reflecting a mixture of red and green light can appear the same yellow as light of a single wavelength. The eye responds to both through a similar combination of signals from its colour receptors.',
    printModel);
  add('inkBlack',
    'Black ink absorbs light across the visible spectrum. It gives a print deeper shadows and sharper dark details.',
    'Combining cyan, magenta and yellow inks often produces a dark brown or grey. A separate black ink gives a more neutral result and reduces the amount of ink needed in dark areas.',
    printModel);
  add('paperFibre',
    'Paper consists of overlapping plant fibres rich in cellulose. Bonds between the fibres give the sheet its strength.',
    'During papermaking, water drains from a suspension of fibres. Pressing and drying bring their surfaces into close contact, allowing hydrogen bonds to form between cellulose molecules on adjacent fibres.',
    'The model repeats one layer of fibres. Real paper contains many overlapping layers with irregular gaps.');
  add('paper',
    'Unprinted paper reflects light between the ink dots. Its colour and texture affect the brightness of the print.',
    'Light changes direction many times as it passes between cellulose fibres and air. This scattering makes paper appear white. Water in the gaps reduces scattering, which is why wet paper often becomes more transparent.',
    'The background represents the layers of the sheet beneath the individual surface fibres.');
  return topics;
})();

// Identical elements can occupy different environments in one view.
// Keep the search topic for the element, but describe the selected site.
function fieldArticle(hit) {
  if(hit.article) return hit.article;
  const entry=fieldGuide.get(hit.topic);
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
