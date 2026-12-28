// Explanations shared by the forest materials wherever they occur.
function forestGuide(add) {
  const moss=['Field guide to moss genera','https://herbarium.rutgers.edu/wp-content/uploads/2023/09/Field-Guide-to-the-Moss-Genera-in-New-Jersey.pdf'];
  add('mossLeaf',
    'A moss leaf can be just one cell thick over most of its surface. Water can pass directly between those cells and their surroundings.',
    'A whole moss shoot can dry out quickly. Closely packed shoots slow water loss by holding water in the small spaces between their leaves.',
    'The model represents a green moss with pointed leaves. The shoots repeat. We show air between leaves and omit droplets that could collect there.',moss);
  add('costa',
    'The thicker strip of tissue along the middle of a moss leaf is called the costa. It helps support the leaf.',
    'In some mosses the costa also conducts water. Other mosses have a short costa, a divided one or none at all.',
    'The model shows the same surface cells across the whole leaf. It omits the deeper layers of the costa.',moss);
  add('mossCell',
    'A moss leaf cell contains many chloroplasts. These capture energy from light and use it to help make sugars.',
    'In a thin moss leaf, light can reach the chloroplasts directly. In many larger plants the cells that do most of the photosynthesis lie beneath a separate protective layer.',
    'The cell dimensions, chloroplast counts and positions are illustrative. The internal structures use the same examples as the broad leaf.',moss);

  const lichen=['Australian National Botanic Gardens · Lichen structure','https://anbg.gov.au/lichen/form-structure.html'];
  const fungus=['The fungal cell wall','https://pmc.ncbi.nlm.nih.gov/articles/PMC11687499/'];
  add('lobe',
    'A lobe is a flat extension of the body of a leafy lichen. Fungal threads form most of its structure.',
    'In many leafy lichens a dense outer layer protects a layer of photosynthetic cells. Beneath these cells, more loosely packed threads leave space for gases to move.',
    'The surface fades to reveal the layer containing green algae. The model omits the lower layers.',lichen);
  add('alga',
    'A green alga is the photosynthetic partner in this lichen. It uses light to make sugars and shares some of the carbon with the fungus.',
    'The fungus can absorb water over a large area and slow its loss. When the lichen dries out, photosynthesis slows or stops until water becomes available again.',
    'The model uses a plant chloroplast as an example. The alga is partly transparent so that fungal threads behind it remain visible.',lichen);
  add('hypha',
    'A hypha is a thin thread of fungus. A branching network of hyphae is called a mycelium.',
    'Hyphae grow at their tips. Their large surface area relative to their volume helps them absorb dissolved nutrients from their surroundings.',
    'The model shows hyphae divided by cross walls. The positions of the nuclei, mitochondria and vacuoles are illustrative.',fungus);
  add('fungalWall',
    'A fungal cell wall is a strong mesh around a living cell. It helps the cell withstand the pressure of water inside it.',
    'The wall contains long chains of sugars. In many fungi, chains of chitin help reinforce a network made largely of other sugars called glucans.',
    'The model follows the chitin component. It omits most of the glucans and proteins.',fungus);
  add('chitin',
    'Chitin is a long chain of modified sugars. Several chains can pack together into fibres that strengthen a fungal wall.',
    'Chitin is also a major component of the outer skeleton of insects. Its structure resembles cellulose, but each sugar in chitin carries a group containing nitrogen.',
    'The fibres are aligned for clarity. The spacing and orientation of the sugars are schematic.',fungus);
  add('chitinSugar',
    'N-acetylglucosamine is the sugar unit in chitin. It contains carbon, hydrogen, oxygen and nitrogen.',
    'A group attached to one carbon in the sugar ring contains nitrogen and an acetyl group. This changes the way neighbouring chains interact.',
    'The model repeats an idealised sugar from the PDB chemical dictionary. It omits hydrogen atoms and simplifies the links between sugars.',['Sugar coordinates · NAG','https://www.rcsb.org/ligand/NAG']);

  const acorn=['Starch in oak kernels','https://pmc.ncbi.nlm.nih.gov/articles/PMC8947623/'];
  const starch=['The fine structure of starch','https://pmc.ncbi.nlm.nih.gov/articles/PMC11985489/'];
  add('cup',
    'The cup holds the base of the acorn. It develops from small structures that surround the female oak flower.',
    'The shape of the cup, the arrangement of its scales and how much of the nut it encloses can help identify an oak species.',
    'A single outline separates the cup from the nut. Its scales and thick-walled cells repeat.');
  add('shell',
    'The hard shell of an acorn is the wall of the fruit. It protects the seed inside.',
    'The seed has its own thin coat inside the shell. During germination the first root breaks through these protective layers.',
    'The shell becomes transparent as magnification increases. The model omits the seed coat and follows the storage tissue inside.');
  add('cotyledon',
    'A seed leaf, or cotyledon, is part of the young plant inside a seed. An acorn has two large seed leaves that store food.',
    'As the seedling develops, enzymes release sugars from the stored starch. These supply energy and material for the growing root and shoot.',
    'The model shows the tissue of one seed leaf and omits the developing root and shoot.',['Food reserves in oak seedlings','https://pmc.ncbi.nlm.nih.gov/articles/PMC3064536/']);
  add('reserveCell',
    'A storage cell holds food reserves for the developing oak. Much of the carbohydrate is stored in solid starch granules.',
    'A cell can store a large amount of glucose as starch with much less effect on water uptake than the same amount of dissolved glucose would have.',
    'The model concentrates on the starch. It omits oil bodies and the membranes around the starch-producing compartments.',acorn);
  add('starch',
    'A starch granule is a compact store of glucose chains. Its two main components are amylose and amylopectin.',
    'As a granule grows, new material accumulates around a starting point. The arrangement of the chains varies between layers.',
    'The sizes are based on a study of one species of oak. The shapes and growth rings are illustrative.',acorn);
  add('amylopectin',
    'Amylopectin is a branching chain of glucose units. It makes up much of the starch in a granule.',
    'Short sections of neighbouring branches wind around each other in pairs. These pairs can pack into ordered layers separated by less ordered regions near the branch points.',
    'The bands repeat every 9 nm. Their shapes are schematic and the model omits most branches.',starch);
  add('starchUnit',
    'Each repeating unit of starch comes from a glucose molecule. Enzymes can break the links between units to release smaller sugars.',
    'Cellulose is also made from glucose. A difference in the orientation of the links gives cellulose straighter chains and allows starch chains to coil.',
    'The model repeats the ring of an idealised glucose molecule. It omits hydrogen atoms and the detailed geometry of the links.',['Glucose coordinates · GLC','https://www.rcsb.org/ligand/GLC']);

  const cone=['How pine cone scales bend','https://pmc.ncbi.nlm.nih.gov/articles/PMC9284161/'];
  const wood=['Wood structure · Purdue University','https://www.extension.purdue.edu/extmedia/FNR/FNR_203.pdf'];
  const bark=['How cork develops','https://pmc.ncbi.nlm.nih.gov/articles/PMC9611905/'];
  add('coneScale',
    'Each woody scale of a pine cone protects developing seeds. When the scales spread apart, mature seeds can escape.',
    'Water changes the dimensions of the cell walls. The scale bends because its tissues expand by different amounts along its length.',
    'The model shows fibres and stone cells side by side in a repeating pattern. It leaves out the seeds.',cone);
  add('woodFibre',
    'Long cells with thick walls reinforce the scale. Many of these cells run in the same direction.',
    'The alignment of cellulose fibres in the walls affects how much a cell changes length as it absorbs water. This helps the whole scale respond to humidity.',
    'The model uses a common drawing of elongated woody cells for the scale and the twig. The pits are based on wood.',cone);
  add('sclereid',
    'A stone cell has a very thick wall. Groups of these cells give many shells, seed coverings and cone scales their hardness.',
    'Most stone cells are dead at maturity. Layers of material deposited inside the original wall leave a narrow cavity where the living contents once were.',
    'The model uses short polygonal cells with a small central cavity. Actual stone cells vary widely in shape.',['Examples of stone cells','https://propg.ifas.ufl.edu/01-biology/02-cell-types/09-celltypes-sclereids.html']);
  add('wood',
    'Wood is the tissue that carries water through a woody stem and helps support its weight.',
    'As a stem thickens it adds new wood just under the bark. The dimensions of the cells formed during a growing season often vary, producing visible growth rings.',
    'The twig and the wooden table share a sample of dry conifer wood. The microscopic model omits growth rings.',wood);
  add('tracheid',
    'A tracheid is a long cell that carries water in wood. At maturity the cell is hollow and its thick walls help support the stem.',
    'Water passes between neighbouring tracheids through thin regions of the walls called pits. In conifers, tracheids account for most of the wood.',
    'These cells are shortened to show their tapered ends. Their cavities contain air in this sample of dry wood.',wood);
  add('pit',
    'A bordered pit is a thin region of the cell wall where water can pass from one wood cell to another.',
    'The thick surrounding wall arches over a membrane. In many conifers the centre of this membrane can move against the opening and limit the spread of air between cells.',
    'The model represents the pit membrane with a cellulose mesh. It omits membrane movement.',wood);
  add('lumenWood',
    'The cavity inside a plant cell is called its lumen. In a mature stone cell, thick layers of wall material occupy most of the original volume.',
    'Once the cell dies, its wall can continue to support the plant. In dry tissues the remaining cavity can fill with air.',
    'The cavity contains the same air mixture as the space around the leaf.',wood);
  add('woodWall',
    'A secondary wall forms inside the original cell wall after a plant cell has largely stopped growing. It can become much thicker than the original wall.',
    'Cellulose fibres help the wall resist stretching. Lignin between the fibres makes the wall more rigid and helps it resist compression.',
    'The model combines the cellulose example from the leaf with a simplified lignin matrix. It omits hemicellulose and changes in fibre angle between layers.',wood);
  add('lignin',
    'Lignin is a complex polymer that stiffens the walls of many plant cells, particularly in wood.',
    'Its building blocks contain rings of six carbon atoms. These units can join in several ways, so lignin has a less regular structure than cellulose.',
    'The atomic illustration repeats a few oxygen-bearing carbon rings. It omits their side chains and the links between rings.',['Cell walls in wood','https://pmc.ncbi.nlm.nih.gov/articles/PMC11469293/']);
  add('cork',
    'Cork is a protective layer of bark. Its tightly packed cells reduce water loss and help protect the living tissues underneath.',
    'As a stem grows in diameter, a layer of dividing cells produces new cork towards the outside. Older protective layers may crack and peel away.',
    'The model shows one layer of cork beside areas of exposed wood. It omits the living inner bark.',bark);
  add('corkCell',
    'A mature cork cell is dead. Its walls surround a small space that often contains air.',
    'The air spaces and flexible walls help explain why a piece of cork can be compressed and recover much of its original shape.',
    'The cells share one simplified outline and the air composition is illustrative.',bark);
  add('suberin',
    'Suberin is a water-resistant material deposited in the walls of cork cells.',
    'Many of its building blocks contain long chains of carbon atoms. Plant roots also deposit suberin in layers that help control the movement of water and dissolved salts.',
    'The model shows short sections of carbon chains with oxygen. It omits most chemical groups and the connections between components.',bark);
  const wax=['Needle surfaces and stomatal wax','https://pmc.ncbi.nlm.nih.gov/articles/PMC9992939/'];
  add('needleCell',
    'Long epidermal cells cover the surface of a pine needle. A waxy coating helps these cells limit evaporation.',
    'Many pines grow in places where water can be hard to obtain, including cold soils where much of it freezes. Limiting water loss helps needles survive these conditions.',
    'We use one model of the surface coating for both green and fallen needles. We omit the tissues beneath the skin.',wax);
  add('sunken',
    'A sunken stoma is a gas exchange pore set in a depression in the surface of a leaf.',
    'In many pines the depressions occur in rows. Wax deposits around the opening can change how readily liquid water reaches the pore.',
    'We show the wax in the depression and leave out the opening and closing of the pore.',wax);
  add('wax',
    'Plant wax is a mixture of water-repelling substances on the outer surface of a plant.',
    'Many wax molecules have long chains of carbon and hydrogen. Their packing and the shapes of the deposits affect how readily droplets wet the surface.',
    'One repeating carbon chain represents the mixture. Hydrogen atoms and the ends of the molecules are omitted.',wax);

  const soil=['Soil structure and pore space','https://www.extension.umd.edu/resource/soil-basics-texture-structure-and-pore-space'];
  const bacteria=['Structure of prokaryotic cells','https://openstax.org/books/biology/pages/22-2-structure-of-prokaryotes'];
  add('aggregate',
    'A soil aggregate is a cluster of mineral grains and organic matter held together more tightly than the surrounding soil.',
    'Fungal threads can bind particles together. Substances released by roots and microbes can also make particles stick to one another.',
    'The model uses a mixture of quartz grains and small fragments of plant walls. It omits clay minerals.',soil);
  add('poreSpace',
    'A soil pore is a gap between particles. Air and water share these spaces.',
    'Gravity drains water from many large pores. Water tends to stay in narrow spaces where it adheres to the surfaces of particles.',
    'This patch of moist soil contains both air pockets and water. The model omits flow and evaporation.',soil);
  add('film',
    'Thin films of water coat many surfaces in moist soil. Dissolved nutrients can travel through these films.',
    'As soil dries, a continuous film can break into separate patches. Even microbes a small distance apart may then be separated by a gap of air.',
    'Some grains show through the water. Zooming follows the film and the organisms in it. The model omits dissolved minerals.',soil);
  add('bacterium',
    'A bacterium is a single cell. Many soil bacteria use organic matter as a source of carbon and energy.',
    'Bacteria vary in shape and size. Some are spherical, others form rods or spirals. Most are small enough that dissolved molecules can travel across the cell quickly by diffusion.',
    'The drawing represents an unspecified rod-shaped soil bacterium about 2 µm long. The envelope becomes transparent to reveal a simplified arrangement of DNA and ribosomes. The same arrangement is used in each cell.',bacteria);
  add('bacterialWall',
    'The cell envelope separates a bacterium from its surroundings. It includes a membrane and, in most bacteria, a supporting wall.',
    'The membrane controls which substances enter and leave. The wall helps prevent the cell from bursting as water moves in.',
    'The boundary combines several layers. The molecular detail follows only the membrane lipids.',bacteria);
  add('bacterialRNA',
    'Bacterial ribosomes make proteins by linking amino acids in the order specified by messenger RNA.',
    'Bacterial ribosomes differ in size and structure from the ribosomes in the cytoplasm of plant cells. The basic chemistry of protein synthesis is shared.',
    'The shapes are simplified. The finest detail uses a small sample of plant ribosomal RNA to illustrate the material.',bacteria,['Plant RNA sample · PDB 9H3G','https://www.rcsb.org/structure/9H3G']);
  add('nucleoid',
    'The nucleoid is the region of a bacterial cell that contains most of its DNA. It has no surrounding membrane.',
    'A bacterial chromosome can be hundreds of times longer than the cell. Coiling and folding help the chromosome fit inside.',
    'Curved bands represent bundles of folded DNA. The lines within a band suggest how strands run alongside one another. Their number and arrangement are illustrative. The close-up reuses a short stretch of laboratory DNA from a nucleosome experiment. The surrounding histones belong to the separate plant example.',bacteria,['DNA sample · PDB 9K42','https://www.rcsb.org/structure/9K42']);

  const stone=['Quartz and iron minerals in sandstone','https://www.nps.gov/zion/learn/nature/navajo-colors.htm'];
  const quartz=['Quartz crystal coordinates · Carnegie Mellon','https://som.web.cmu.edu/structures/S097-alpha-quartz.html'];
  const hematite=['Refinement of hematite crystal structure','https://stacks.cdc.gov/view/cdc/237276/cdc_237276_DS1.pdf'];
  const steps=['Dissolution of quartz surfaces','https://www.pnnl.gov/publications/defect-distribution-and-dissolution-morphologies-low-index-surfaces-alpha-quartz'];
  add('sand',
    'Sand can consist of grains of rock or mineral, fragments of shells or a mixture of these. This grain is quartz.',
    'Sand describes a range of particle sizes. Quartz often survives weathering and transport better than neighbouring minerals, so many sands contain large amounts of it.',
    'All the sand grains in this patch of soil use the same quartz model.',soil,['Origins of sand · NOAA','https://oceanservice.noaa.gov/facts/sand.html']);
  add('quartz',
    'Quartz is a crystalline form of silicon dioxide. Each silicon atom is surrounded by four oxygen atoms.',
    'Quartz is hard and weathers slowly. A single grain may pass through several cycles of erosion, transport and burial.',
    'The sandstone, desert, beach and concrete examples share one quartz structure. We rotate individual grains in the plane of the screen. Their boundaries are invented.',quartz);
  add('hematite',
    'Hematite is an iron oxide. Small amounts can give sandstone a red or rusty brown colour.',
    'Iron carried by water can form thin mineral coatings on sand grains. In some sandstones these coatings also help bind grains together.',
    'The model uses hematite for the dark grains and the cement between quartz grains. The mineral composition is an assumption.',stone);
  add('rockCrack',
    'A fracture is a break in a mineral or rock. It exposes fresh surfaces to air and water.',
    'Water can carry dissolved substances along a fracture. New mineral growth may gradually fill and seal the opening.',
    'These fractures have fixed widths and contain air. Their locations are illustrative.');
  add('inclusion',
    'A fluid inclusion is a pocket of liquid or gas trapped inside a crystal.',
    'A crystal can trap fluid as it grows or as a crack heals. The contents can preserve information about the temperature and chemistry of the fluid present at the time.',
    'These inclusions contain pure water. Their positions and shapes are illustrative.',['Examples of fluid inclusions','https://gsi.gov.in/RockTextureAtlas/FluidInclusionMicrostructures/']);
  add('steps',
    'A crystal surface can have flat terraces separated by steps. The steps mark the ends of layers of atoms.',
    'Atoms along a step have fewer neighbours than those inside the crystal. Growth and dissolution can both concentrate at these edges.',
    'The spacing is illustrative. The top view omits step height and uses an ideal crystal at atomic scale.',steps);
  add('etchPit',
    'An etch pit is a depression where part of a crystal has dissolved faster than the surrounding surface.',
    'A defect in the crystal can provide a starting point for dissolution. Different directions in the crystal dissolve at different rates, giving the pit a geometric shape.',
    'The triangular shapes and spacing are illustrative. The atomic model omits the defects.',steps);
  add('silica',
    'In quartz, silicon and oxygen form a continuous three-dimensional network. Each oxygen joins two silicon atoms.',
    'Each silicon has four oxygen neighbours. Since each oxygen is shared, the ratio of oxygen to silicon is two to one. This gives quartz the formula SiO₂.',
    'The model projects one repeat of an alpha-quartz crystal along its vertical axis. Bonds are chosen using three-dimensional distances. Some atoms overlap in projection.',quartz);
  add('ironOxide',
    'Hematite contains two iron atoms for every three oxygen atoms. Its chemical formula is Fe₂O₃.',
    'Each iron in the interior of a hematite crystal has six oxygen neighbours in a slightly distorted octahedral arrangement.',
    'The model projects a thin layer of the crystal. Neighbours in the adjacent layers are omitted.',hematite);
  add('atomSi',
    'Silicon is one of the most abundant elements in the crust of the Earth. It usually occurs bonded to oxygen.',
    'In quartz, the four oxygen atoms around a silicon atom lie near the corners of a tetrahedron. Many other minerals contain the same basic arrangement.',
    'The position is projected from the quartz crystal structure. The sphere size and colour are illustrative.',quartz);
  add('atomFe',
    'In hematite, iron has an oxidation state of +3. This number describes how chemists count electrons in the compound.',
    'The formula is Fe₂O₃. Counting each iron as +3 and each oxygen as −2 gives a total of zero, as expected for a neutral crystal.',
    'The positions are projected from the crystal structure of hematite. The shell diagram shows an isolated, neutral iron atom. It leaves out the bonds in the crystal.',hematite,['Oxidation state · IUPAC','https://goldbook.iupac.org/terms/view/O04365/1000']);
}
