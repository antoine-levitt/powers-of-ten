// Each picker returns a topic, independent of the displayed title and any
// instance number. Keep measurements of the selected point on the hit itself.
const fieldGuide=(()=>{
  const topics=new Map();
  function add(id,short,more,model,activity) {
    if(topics.has(id)) throw new Error('Duplicate guide topic '+id);
    topics.set(id,{short,more,model,activity});
  }
  // Optional activities give the reader a different view of the same object.
  const stomata=['Compare guard cells in microscope photos','https://propg.ifas.ufl.edu/01-biology/02-cell-types/10-celltypes-stomate.html'];
  const spinach=['Rotate the spinach structure in 3D','https://www.rcsb.org/3d-view/1RWT/0'];
  const plantRibosome=['Explore a plant ribosome in 3D','https://www.rcsb.org/3d-view/9H3G'];
  const particles=['Heat and cool molecules in a simulation','https://phet.colorado.edu/en/simulations/states-of-matter'];

  // Leaf surface
  add('blade',
    'The blade is the broad, flat part of a leaf. It catches sunlight, which the plant uses to make sugar.',
    'Where does the sugar come from? The leaf takes in carbon dioxide from the air and water from the roots. With energy from sunlight, it uses these ingredients to make sugars and releases oxygen. This process is called photosynthesis.',
    'The backlit image was made with AI. Zooming in switches to a drawing of the underside. We make the skin transparent so you can see inside the cells.');
  add('midrib',
    'The thick vein down the middle supports the leaf and carries water to its smaller veins.',
    'Follow a side vein towards the middle. It joins the midrib, which continues into the leaf stalk. Inside each vein, one set of tubes brings in water and another carries away sugars made in the leaf.',
    'We traced the main vein approximately. Zooming here reveals the skin above it. Its inner tubes are hidden.');
  add('petiole',
    'This stalk joins the flat part of the leaf to the stem. Water and sugar travel through it.',
    'A leaf stalk can bend, letting the blade move in the wind. Inside, bundles of narrow tubes connect the veins in the blade to the rest of the plant.',
    'The outline follows the image. Close up, we reuse the skin of the blade here. The stalk would have its own tissues inside.');
  add('vein',
    'A vein carries water into the leaf and sugars away. The branching pattern brings these routes close to many cells.',
    'Look between two of the large veins. Finer branches cross the space between them. The veins also act as ribs that help the thin blade hold its shape.',
    'We use bright lines in the image to guess where veins lie. Zooming reveals the skin above a vein. The tubes inside stay hidden.');
  add('lower',
    'This layer of cells protects the underside of the leaf. Look for tiny openings that let gases pass through.',
    'Most of the skin fits together tightly. At each opening, two guard cells can change shape to let carbon dioxide in or slow the loss of water vapour.',
    'The same patch of skin repeats across the blade.',stomata);
  add('pavement',
    'These cells fit together like pieces of a jigsaw puzzle. Together they form much of the leaf’s protective skin.',
    'Follow one wavy edge. Each bulge fits a hollow in the next cell. The two cells share a boundary but each builds its own wall. A large space filled with liquid takes up most of the inside.',
    'We draw both neighbours from the same curve so they fit. The pattern repeats, and the surface fades away to reveal the inside.');
  add('guard',
    'Two guard cells control a tiny opening in the leaf. When they take up water, they swell and bend apart.',
    'Opening the gap lets carbon dioxide in, but water vapour escapes at the same time. When the plant is short of water, the cells can lose water and move closer together, narrowing the gap.',
    'We show one moment with the gap open. The two cells are mirror images here. Real pairs vary in shape and size.',stomata);
  add('pore',
    'This opening lets carbon dioxide into the leaf. Water vapour can escape through it too.',
    'The opening and its two guard cells form a stoma. Just inside, air can spread through gaps between the cells. Closing the stoma saves water but also slows the supply of carbon dioxide needed to make sugar.',
    'We keep the pore open. At high magnification we draw only nitrogen, oxygen and argon. The carbon dioxide and water vapour in this story are missing.',stomata);
  add('poreWall',
    'This is the thick edge of a guard cell that faces the opening. It helps the cell bend as it fills with water.',
    'The wall stretches more easily in some places and directions than in others. As pressure builds inside both cells, their curved sides pull apart and the gap widens.',
    'The dark rim represents the two inner edges. Its thickness is approximate and the cells stay still.',stomata);
  add('guardWall',
    'This strong, flexible wall helps a guard cell keep its shape as water moves in and out.',
    'Follow the wall around the cell to the edge of the opening. Changes in thickness and the way fibres run through the wall help turn swelling into bending.',
    'We show the wall as coloured bands. The network of fibres that guides the bending is left out.');

  add('tornSkin',
    'The protective skin ends here. The tear lets you see the green cells and air spaces underneath.',
    'Find the pore to the left of the tear. In an intact leaf, air enters through pores like this and spreads through the gaps between the cells you can now see.',
    'The amber line marks where the skin tore. It fades as you zoom closer. Switch to Intact to put the skin back over these cells.');
  add('mesophyll',
    'The tear exposes cells that normally sit under the skin. Their green chloroplasts catch sunlight to help make sugar.',
    'These cells belong to the spongy mesophyll. Air can move through gaps between the cells. This brings carbon dioxide close to the places where the leaf uses it to make sugar.',
    'We pulled back a patch of skin in the drawing and opened the cells to show their contents. A real tear would also crush some of the cells. Their positions and shapes here are invented.');
  add('airSpace',
    'Air fills this gap between cells under the leaf’s skin. It brings carbon dioxide close to the cells that need it.',
    'In an intact leaf, air can reach these gaps through small pores. Water evaporates from damp cell walls into the gaps and water vapour can then move out through the pores.',
    'The gaps continue in three dimensions. We show a flat view and draw just the main gases in dry air, leaving out water vapour and carbon dioxide.');

  // Walls and cell contents
  add('adjoining',
    'Where two plant cells meet, each has its own wall. A sticky layer holds the walls together.',
    'Zoom in on the line between the cells. From one cell to the other you cross a wall, a thin middle layer and a second wall. The two cells can stay joined even as they grow.',
    'Each wall is about 150 nanometres thick here. We use one average thickness throughout the drawing. The gold stripe marks the middle layer.');
  add('primaryWall',
    'A plant cell builds this wall around itself. It is strong enough to support the cell and flexible enough to grow with it.',
    'Water inside the cell pushes outwards. Long molecules of cellulose form fibres that help the wall resist that push. Paper and cotton also get much of their strength from cellulose.',
    'The fine lines suggest fibres. You can’t follow an individual cellulose molecule along them. The wall thickness comes from an average for leaf skin cells.');
  add('middle',
    'This thin layer helps neighbouring cells stick together. It contains pectin, the same material that helps jam set.',
    'When a plant cell divides, a partition forms between the two new cells. Each cell builds a wall on its own side. The layer between them is called the middle lamella.',
    'We use a gold line so you can follow the join. Its width is an estimate, and we leave out the tangled molecules of pectin.');
  add('membrane',
    'Just inside the wall, a thin skin controls what enters and leaves the cell.',
    'The membrane is made mostly of two layers of fatty molecules called lipids. Some substances can pass straight through. Others need a path through a protein in the membrane.',
    'We draw a continuous narrow band. The molecules that form it and the proteins that move substances across it are missing.');
  add('vacuole',
    'This large compartment stores water and dissolved substances. When full, it helps keep the leaf firm.',
    'Water entering the vacuole makes the cell press against its wall. Millions of cells pushing against their walls help support a leaf. When they lose too much water, the leaf wilts.',
    'The pale area marks the whole compartment. Zoom in and you’ll see water alone. A real vacuole can also hold salts, sugars and coloured substances.');
  add('cytoplasm',
    'The cytoplasm fills the cell around the nucleus. It includes a watery fluid and many tiny working parts.',
    'In a plant cell, a large water-filled compartment can occupy much of the middle. That leaves a narrow layer of cytoplasm along the wall. Look here for the small structures that build proteins.',
    'The cutaway reveals only a few kinds of structure. A real cell is much more crowded and its contents move.');
  add('cytosol',
    'This is the watery part of the cytoplasm. Many chemical reactions take place in it.',
    'Sugar molecules, salts and proteins move through the fluid. Some proteins act as enzymes, speeding up reactions such as the first steps in breaking down sugar.',
    'The green background marks the fluid around the blue strands and the ribosomes. At the smallest scale we draw only the water in it.');
  add('actin',
    'This slender thread helps the cell move things around. Tiny motor proteins can carry cargo along it.',
    'The thread is built from many copies of a protein called actin. A cell can add or remove pieces to change where the threads reach. In plant cells, motors moving along them help stir the cell contents.',
    'Each blue bead stands for one actin protein. We draw a twisted strand about 7 nanometres wide. We chose the paths and left out the motors.');
  add('ribosome',
    'A ribosome builds proteins. It reads a message from the cell and joins small pieces together in the right order.',
    'The message is a strand called messenger RNA. Every three letters in the message tell the ribosome which building block to add or when to stop. The building blocks are called amino acids. The chain folds into a protein.',
    'The two coloured shapes stand for parts made of RNA and many proteins. Their outlines and positions are invented. The 3D example shows a ribosome from a plant called thale cress.',plantRibosome);
  add('smallSubunit',
    'The smaller part of a ribosome reads the instructions for making a protein.',
    'A strand of messenger RNA passes through this part. The ribosome checks three letters at a time as a carrier brings in the matching building block. The larger part then adds it to the chain.',
    'Purple marks the smaller part. The message and the carriers are missing. The name 40S comes from how fast this part settles when spun in a liquid.',plantRibosome);
  add('largeSubunit',
    'The larger part of a ribosome joins building blocks called amino acids to make a protein.',
    'Each time the smaller part reads the next instruction, the large part can add another amino acid. The growing chain passes out through a tiny tunnel in the large part.',
    'Gold marks the larger part. We leave out the tunnel and growing chain. The name 60S comes from how fast this part settles when spun in a liquid.',plantRibosome);
  add('nucleus',
    'The nucleus holds most of the cell’s DNA. DNA stores instructions the cell uses to grow and work.',
    'When a cell needs to make a protein, it copies a stretch of DNA into a message called RNA. The message leaves through a tiny opening in the surface of the nucleus. A ribosome can then read it.',
    'We draw the outline and the darker body inside. The DNA, its packaging and the openings in the surface are missing.');
  add('nucleolus',
    'This spot inside the nucleus is where the cell puts together the parts of ribosomes, which make proteins.',
    'Here the cell makes strands of RNA and combines them with proteins. The two parts of a ribosome leave the nucleus separately. Later they can come together around a message to build a new protein.',
    'The dark spot marks a dense region. Its sharp outline is a drawing choice. There is no membrane around it.');
  add('mitochondrion',
    'Even a leaf needs energy after dark. Mitochondria help turn energy from food into a form the cell can use.',
    'Cells break down sugars in several steps. Inside a mitochondrion, some of these steps use oxygen and help make a molecule called ATP. The cell spends ATP on jobs such as moving materials and building proteins.',
    'We draw an oval with a folded inner lining. The shape and number of folds are illustrative. In a living cell, mitochondria can move and change shape.');
  add('crista',
    'This fold gives a mitochondrion more room for the tiny machines that help supply energy to the cell.',
    'A folded sheet can fit more surface into a small space than a flat sheet. Proteins in this surface build up a difference in the number of charged particles on its two sides. As particles move back through other proteins, the cell makes ATP.',
    'We show a fold as one solid coloured band. A real fold has two sides with a narrow space between them.');
  add('mitoEnvelope',
    'Two thin membranes surround the mitochondrion. The inner one folds inwards.',
    'The outer membrane lets many small molecules through. The inner membrane is more selective. Keeping the two sides different helps the mitochondrion make ATP, a molecule that supplies energy for work in the cell.',
    'One rim stands for both membranes and the narrow space between them. The folds are drawn separately.');
  add('matrix',
    'This fluid fills the space inside the folded membrane of a mitochondrion. It contains proteins that help break down fuel.',
    'Some of those proteins speed up a cycle of reactions that releases carbon dioxide. Other molecules carry energy from these reactions to the folded membrane. The matrix also holds a small amount of the mitochondrion’s own DNA.',
    'The folds show the boundary of the fluid. At molecular scale we draw the water and leave out DNA and dissolved substances.');

  // From a chloroplast to a pigment
  add('chloroplast',
    'A chloroplast is a green part of a plant cell. It uses energy from sunlight to help make sugar.',
    'Look for dark green bands. Each is a stack of tiny sacs that catch light. The fluid around them is where the chloroplast uses the energy it collected to build the ingredients of sugar from carbon dioxide.',
    'We open the chloroplast so you can see its stacks. Their positions are invented. The spacing within a stack is based on measurements from spinach.');
  add('plastidEnvelope',
    'Two thin membranes wrap around the chloroplast. They help control which substances pass in and out.',
    'The chloroplast needs supplies from the rest of the cell and sends out some of the products of photosynthesis. Proteins in its boundary help carry molecules across. The stacks inside have their own membranes.',
    'The rim stands for the two outer layers and the gap between them. We don’t show the proteins that carry molecules across.');
  add('granum',
    'A granum is a stack of flat sacs inside a chloroplast. Their surfaces hold the molecules that catch sunlight.',
    'Imagine a pile of flattened bags. Each bag is called a thylakoid. Zoom in to find the thin surface of one bag and the narrow space inside it. Several stacks together are called grana.',
    'The spacing comes from measurements in spinach. We chose how many sacs go into each stack and how wide they are.');
  add('stromalGap',
    'You’re between two flat sacs in a chloroplast. This narrow gap is outside both sacs.',
    'Follow the gap towards the end of the stack. It opens into the fluid around the stack, called the stroma. To get from this gap into a sac, you would have to cross a membrane.',
    'The gaps have an even width here. We leave out proteins that stick out from the surfaces of the sacs.');
  add('lumen',
    'This is the space inside a flat sac that catches light. Tiny charged particles collect here in sunlight.',
    'These particles are hydrogen ions. As they flow back out through a special protein, the protein uses their movement to make ATP. This molecule supplies energy for steps in making sugar.',
    'Gold marks the inside of a sac. Up close we show water, leaving out the hydrogen ions and their movement.');
  add('thylakoid',
    'This thin surface surrounds a flat sac inside a chloroplast. It holds the green molecules that capture light.',
    'Two layers of fatty molecules form the membrane. Groups of proteins sit in it. Some collect light, while others use that energy to help move charged particles into the sac. Look for an amber cluster holding green pigments.',
    'We sketch the two layers and repeat one kind of light collector. A real membrane contains many other proteins in different arrangements.');
  add('bridge',
    'This thin bridge connects stacks of sacs inside a chloroplast.',
    'The dark stacks look separate at first. Follow a bridge between them and you can see how the sacs are part of a larger connected network. Light-driven reactions also take place along the bridges.',
    'A narrow strip represents a flattened sheet. In three dimensions the sheet can bend, branch and connect to several layers of a stack.');
  add('stroma',
    'This fluid surrounds the stacks in a chloroplast. Here the plant uses carbon dioxide to make the building blocks of sugar.',
    'Carbon dioxide enters the leaf through tiny openings. In the chloroplast, a protein called Rubisco joins it to another molecule. A series of reactions uses energy collected in the stacks to build small sugar molecules.',
    'We show the fluid as a green background. We leave out Rubisco and the many other molecules dissolved in it.');
  add('antenna',
    'This protein holds several coloured molecules close together. They collect light and pass its energy along.',
    'The green molecules are chlorophylls. Energy can pass from one to the next until it reaches a place where it starts a chemical reaction. A group of proteins and pigments that gathers light this way is called an antenna.',
    'Each amber bead stands for one building block of the protein. We use the shape measured in spinach and bring four of the fourteen chlorophylls in this unit to the front.',spinach);
  const pigmentNote='We use atom positions measured in spinach. The number in the title identifies this molecule in the structure. We flatten it onto the screen and leave out hydrogen atoms.';
  add('chlorophylla',
    'This green molecule absorbs light. It takes in red and blue light more readily than green, which helps explain why leaves look green.',
    'Look for the gold atom in the middle of a ring. The ring helps the molecule absorb light. Here chlorophyll a passes the energy it catches towards other molecules that start a chemical reaction.',
    pigmentNote,spinach);
  add('chlorophyllb',
    'Chlorophyll b catches some colours of light that chlorophyll a absorbs less well. Together they collect more of the available light.',
    'A small change to one group of atoms changes which colours the molecule absorbs best. Chlorophyll b helps gather light and can pass that energy to chlorophyll a nearby.',
    pigmentNote,spinach);
  const atomNote='The positions come from a measured spinach structure. The colours identify elements. We chose the sizes of the spheres and left out hydrogen atoms.';
  add('pigmentMg',
    'This magnesium atom sits at the centre of chlorophyll, the green molecule that catches sunlight.',
    'Look for four blue nitrogen atoms around the centre. They help hold the magnesium in place. The magnesium has an electric charge, so scientists call it an ion. The whole ring around it helps absorb light.',
    'We colour magnesium gold to make it easy to find. Its position comes from a 3D structure measured in spinach. We draw it in front so nearby atoms can’t hide it.',spinach);
  add('pigmentN',
    'This nitrogen atom is one of four that help hold magnesium in the middle of chlorophyll.',
    'Find the other three blue atoms around the gold centre. They are part of a ring that absorbs light. In air, nitrogen usually travels in pairs. Here each nitrogen belongs to a much larger molecule.',
    atomNote,spinach);
  add('pigmentC',
    'This carbon atom helps form the framework of chlorophyll, the molecule that makes leaves green.',
    'Follow the bonds between dark atoms. Some form rings around the magnesium at the centre. Others form a long tail that helps anchor chlorophyll in a membrane.',
    atomNote,spinach);
  add('pigmentO',
    'This red sphere is an oxygen atom. Here it belongs to a green molecule called chlorophyll.',
    'In the air, oxygen usually comes in pairs. Here the red atoms belong to small groups attached to the carbon framework of chlorophyll. The oxygen gas released during photosynthesis comes from water.',
    atomNote,spinach);
  // Water and air
  const waterNote='We use the angle and bond lengths measured for an isolated molecule. We turn every molecule to face you and freeze it in place. Real water molecules move and turn.';
  add('water',
    'One water molecule has two hydrogen atoms joined to one oxygen atom. Together they make a bent shape.',
    'The oxygen pulls a little harder on the electrons they share. This leaves the oxygen end slightly negative and the hydrogen ends slightly positive. Opposite ends of nearby molecules attract each other, helping water hold together in drops.',
    waterNote,particles);
  add('waterH',
    'This hydrogen is one of the two small atoms in a water molecule. It shares electrons with the oxygen.',
    'Find the other white sphere joined to the same red one. The two hydrogens make an angle of about 105 degrees at the oxygen, a little wider than the corner of a square.',
    waterNote,particles);
  add('waterO',
    'The red atom is oxygen. Two hydrogen atoms join it to make one water molecule.',
    'The little 2 in H₂O counts the two hydrogen atoms. There is only one oxygen atom. In a leaf, light can power the splitting of water. Oxygen atoms from water can then join in pairs and leave as oxygen gas.',
    waterNote,particles);
  const airNote='We freeze a thin layer of dry air and draw its particles against a dark background. Only nitrogen, oxygen and argon appear. The colours and sizes of the spheres are drawing choices.';
  add('outside',
    'Air surrounds the leaf. The leaf takes in carbon dioxide from this air to make sugar.',
    'Most of the air is nitrogen and oxygen. Only a small fraction is carbon dioxide. Gases can move between the leaf and the air through tiny openings in its skin.',
    airNote);
  add('betweenGas',
    'This point falls between particles of air. In a gas, the particles are usually far apart compared with their size.',
    'In a real gas, molecules race in all directions. A place that is empty one moment can have a molecule passing through it the next. Try finding a nearby particle and compare its size with the gap to its neighbour.',
    airNote,particles);
  add('gasN',
    'Two nitrogen atoms make this molecule. About four out of every five molecules in dry air are nitrogen.',
    'The two atoms are held together very tightly. Plants need nitrogen to build proteins, but most plants get it from compounds in the soil rather than taking these pairs straight from the air.',
    'We use blue for nitrogen. If the two atoms line up behind each other, the pair can look like a single sphere.');
  add('gasO',
    'Two oxygen atoms make this molecule. It’s the form of oxygen your cells use to release energy from food.',
    'Plants use oxygen too, both day and night. In sunlight, photosynthesis can produce more oxygen than a plant uses. The extra oxygen can escape through openings in the leaf.',
    'We colour the two atoms red. A pair seen end on can look like one sphere.',particles);
  add('gasAr',
    'This single atom is argon. About one in every hundred particles in dry air is argon.',
    'Unlike the nearby pairs of oxygen and nitrogen atoms, argon usually travels alone. Its outer group of electrons is full, so it rarely forms bonds with other atoms.',
    'We colour argon violet to make single atoms easier to spot. Real argon gas is colourless.',particles);

  // Cloth and the molecules in its fibres
  const weave='We use a regular pattern of straight threads. The colours and the amount of twist are invented. The threads stay in place as you follow them.';
  add('clothEdge',
    'You’ve passed the edge of the piece of cloth. Move back towards the stripes to find a thread.',
    'Look along the edge where it cuts across a line of threads. The threads running the other way lie along that edge. Both sets are needed to hold this weave together.',
    'We stop the drawing at a clean rectangle. Real cut cloth often has loose fibres at the edge.');
  add('warp',
    'This thread runs up and down the screen. Weavers call the set of lengthwise threads the warp.',
    'A loom holds the warp threads under tension. Other threads pass across them. Trace this thread to see where it goes underneath a neighbour, then comes back into view.',
    weave);
  add('weft',
    'This thread runs across the screen. Weavers call the crosswise threads the weft.',
    'As a weaver makes cloth, each new weft thread passes through a gap between raised and lowered warp threads. Changing which threads are raised changes the pattern.',
    weave);
  add('crossing',
    'One thread passes over another here. At the next crossing along the same thread, it goes underneath.',
    'This pattern is called plain weave. The lengthwise threads are the warp and the crosswise threads are the weft. Trace a thread to see how it stays in one piece even where you lose sight of it.',
    weave);
  add('weaveGap',
    'There’s a small opening between the threads. Air can pass through it.',
    'Hold a piece of loosely woven cloth up to a light and you may see bright points where these gaps are. Here you can zoom into the air in a gap until individual molecules appear.',
    'Each opening is about 44 micrometres wide here. Real threads flatten at crossings, and stray fibres may reach across the gap.');
  add('polyFibre',
    'This fine strand is one of many twisted together to make a thread. It’s made from a plastic called polyethylene.',
    'Twisting brings the strands together. Follow one along the yarn and it winds around the surface, then slips out of sight. Inside the fibre, very long molecules line up along its length.',
    'Each thread has 48 fibres on its surface here. We fade the dye colour as we reveal the smaller strands inside.');
  add('bundle',
    'This band groups much finer strands that run along the fibre. Zoom in to separate them.',
    'Pulling a fibre as it is made helps line up the long molecules inside it. Many aligned molecules together help the fibre resist a pull along its length.',
    'We group 24 strands into a bundle about 356 nanometres wide. We chose the grouping and colours to help you follow the pattern.');
  add('microfibril',
    'This tiny strand contains long molecules lined up side by side. Many strands together make a fibre.',
    'A microfibril is only a few tens of nanometres wide. Zoom in and look for the repeated ridges. Each one follows a single long molecule called a polymer chain.',
    'We give every strand a width of 14.8 nanometres and show one row of 30 chains. Real fibres also have less orderly regions.');
  const chainNote='We draw one ordered row of molecules from an angle. The atom positions come from measurements on a crystal made with a heavier form of hydrogen. The colours and sphere sizes are symbolic.';
  add('chain',
    'This long molecule is made of repeating groups of carbon and hydrogen atoms. It is called a polymer.',
    'Follow the zigzag of carbon atoms. Each one along the chain has two hydrogen atoms attached. After two carbon atoms the pattern points the same way again. Highlight a repeat to see where the next one starts.',
    chainNote);
  add('chainC',
    'This carbon atom joins two other carbons in the chain. It also holds two hydrogen atoms.',
    'Count the four bonds leading away from a dark sphere. The bonds point in different directions in space. That is why the chain bends back and forth in a zigzag.',
    chainNote);
  add('chainH',
    'This hydrogen atom is joined to a carbon atom. The pale spheres along both sides of the chain are hydrogen.',
    'A hydrogen atom forms one bond here. Find the other hydrogen attached to the same carbon. This group of one carbon and two hydrogens is written CH₂.',
    chainNote);
  const bondNote='The stick marks a bond. Its length on the screen depends on the viewing angle. A picometre is a trillionth of a metre.';
  add('bondCC',
    'These two carbon atoms share a pair of electrons. That holds them together in the long chain.',
    'Follow the dark atoms in either direction. The same kind of bond joins each carbon to the next. These strong bonds are one reason a stretched fibre can carry a load.',
    bondNote);
  add('bondCH',
    'This bond holds a hydrogen atom to a carbon atom. The two atoms share a pair of electrons.',
    'Follow the bond to the dark carbon. Three other bonds lead away from it. Follow it to the pale hydrogen instead and the path ends there.',
    bondNote);
  add('betweenAtoms',
    'This point lies between the spheres we use to draw atoms. Real atoms have no sharp outer edge.',
    'Electrons do not stay inside little balls. They can be found at different distances from the centre of an atom. When atoms share electrons, some of those electrons spend time between the two centres.',
    'We use balls and sticks to show the pattern of atoms and bonds. The background doesn’t tell you where electrons are likely to be.');

  // Ink and paper
  const printNote='We draw four patterns of dots at different angles. Dot size depends on the picture. The colours are approximate, and we leave out how wet ink spreads into paper.';
  add('overlap',
    'Two or more ink dots overlap here. Each ink absorbs some of the light, so mixing inks usually makes a darker colour.',
    'Look at the colours listed for this point. Where cyan and yellow overlap, for example, the cyan takes away much of the red light and the yellow takes away much of the blue. Mostly green light comes back to your eyes.',
    printNote);
  add('inkCyan',
    'This blue-green ink is called cyan. It absorbs much of the red light that falls on it.',
    'Where cyan overlaps yellow ink you can see green. Where it overlaps magenta you can see blue. Try following the edge of the dot to see what changes as you cross it.',
    printNote);
  add('inkMagenta',
    'This pinkish ink is called magenta. It absorbs much of the green light that falls on it.',
    'Magenta lets red and blue light return from the paper. Yellow ink absorbs much of the blue, so where those inks overlap the result looks red.',
    printNote);
  add('inkYellow',
    'Yellow ink absorbs much of the blue light. It lets red and green light come back from the paper.',
    'Your eyes see that mix of red and green as yellow. From a distance, small yellow dots on white paper look pale. Bigger dots make the colour stronger by covering more paper.',
    printNote);
  add('inkBlack',
    'Black ink absorbs most colours of light. Printers use it for shadows and sharp dark edges.',
    'A printer can use dots of black ink to make many shades of grey. Small dots leave more of the light paper exposed. Large dots cover more of it, so less light comes back to your eyes.',
    printNote);
  add('paperFibre',
    'This thin strand is a paper fibre. Many fibres overlap and stick together to make a sheet.',
    'Most paper starts as plant fibres mixed with water. As water drains away, the fibres settle across one another. Pressing and drying bring them into close contact so they can bond.',
    'The strands here form a repeating flat pattern. Real paper has many layers, with gaps of different shapes and sizes.');
  add('paper',
    'This patch of paper has no ink dot on it. Light bouncing off the paper helps make the bright parts of the picture.',
    'Zoom out and watch the spaces between the dots disappear from view. Your eyes combine the light from the dots with light from the bare paper. That is how a few ink colours can create many different shades.',
    'The background fills the gaps between the fibres we draw. It represents the rest of the sheet underneath.');
  return topics;
})();
