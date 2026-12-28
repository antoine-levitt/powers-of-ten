// Mean radii (km) and orbital semimajor axes (au), rounded from JPL.
// The angles are chosen for legibility. Earth stays at exactly (0,0)
// so old Earth–Moon addresses and the local globe projection still work.
const astronomicalUnit=149597870700;
const lunarDistance=384400000;
const worlds=(()=>{
  const bodies={};
  const rows=[
    ['sun',695700,0,0,'#ffb945'],
    ['mercury',2439.4,.3871,68,'#b7b0ac'],
    ['venus',6051.8,.7233,-140,'#ffda8b'],
    ['earth',6371,1,-44,'#72c6ff'],
    ['mars',3389.5,1.5237,139,'#ff9065'],
    ['jupiter',69911,5.2029,39,'#ffd3ab'],
    ['saturn',58232,9.5367,-123,'#efca89'],
    ['uranus',25362,19.1892,137,'#91e6ea'],
    ['neptune',24622,30.0699,-48,'#629fff']
  ];
  for(const [topic,km,au,degrees,color] of rows) {
    const title=topic[0].toUpperCase()+topic.slice(1);
    const angle=degrees*Math.PI/180,orbit=au*astronomicalUnit;
    bodies[topic]={topic,title,color,orbit,au,host:au?bodies.sun:null,r:km*1000,x:orbit*Math.cos(angle),y:orbit*Math.sin(angle)};
  }
  const {x,y}=bodies.earth;
  for(const body of Object.values(bodies)) {body.x-=x;body.y-=y;}
  // The host and the satellite are in the same frame. Keep the Moon's
  // original vertical alignment exact for existing camera links.
  const satellites=[
    ['moon',bodies.earth,1740,lunarDistance/1000,-90,'#ede7da'],
    ['io',bodies.jupiter,1821.5,421800,48,'#ffd966'],
    ['europa',bodies.jupiter,1560.8,671100,-36,'#ffeac9'],
    ['ganymede',bodies.jupiter,2631.2,1070400,-131,'#c9b9ae'],
    ['callisto',bodies.jupiter,2410.3,1882700,122,'#b4b1b8']
  ];
  for(const [topic,host,km,distance,degrees,color] of satellites) {
    const title=topic[0].toUpperCase()+topic.slice(1);
    const angle=degrees*Math.PI/180,orbit=distance*1000;
    const x=host.x+(degrees===-90?0:orbit*Math.cos(angle)),y=host.y+orbit*Math.sin(angle);
    bodies[topic]={topic,title,color,host,orbit,r:km*1000,x,y};
  }
  return bodies;
})();
const solarBodies=Object.values(worlds);
// Hide markers once their separation is smaller than the hit target.
// The same visibility rule applies to labels, inspection and snapping.
function bodyVisibility(b,pixel) {
  if(b.host && b.host!==worlds.sun) return refinement(b.orbit/pixel,9,19);
  return b.au && b.au<2 ? refinement(astronomicalUnit/pixel,9,22) : 1;
}
function bodyMarker(b,pixel) {
  const close=b===worlds.moon || b===worlds.earth;
  return 1-refinement(b.r/pixel,close ? .38 : 1.3,close ? 1.32 : 5);
}
const solarTopics=[
  ['solar','Solar System','sun star orbits planets astronomy space'],
  ['inner','Inner planets','rocky terrestrial solar system'],
  ['earthMoon','Earth and Moon','space distance orbit'],
  ['jovian','Jupiter and its moons','galilean satellites system'],
  ...solarBodies.filter(b=>b!==worlds.earth).map(b=>[b.topic,b.title,
    b===worlds.moon?'satellite lunar craters maria':b===worlds.sun?'star fusion photosphere':
    b.host===worlds.jupiter?'galilean moon satellite jupiter':'planet']),
  ['rings','Rings of Saturn','ice particles Cassini division B ring'],
  ['ringIce','Ice fragment','Saturn ring particle'],
  ['iceCrystal','Ice crystal','water frozen hexagonal ice snow H2O'],
  ['iceStep','Growth step','ice terrace layer crystal surface']
];
const spaceFacts={
  sun:['The Sun is a star. Its gravity keeps the planets in orbit.',
    'In its core, hydrogen nuclei combine to form helium. Some of their mass becomes energy. Once light leaves the visible surface, it takes about eight minutes to reach Earth.',
    'The warm colours emphasise differences in brightness. Sunspots are cooler patches on the visible surface. Their pattern is invented.'],
  mercury:['Mercury is the smallest planet and the closest to the Sun.',
    'With almost no atmosphere to carry heat from day to night, Mercury has extreme temperature changes. Ice can survive in deep polar craters that sunlight never reaches.',
    'The craters illustrate impacts. Their positions and sizes are invented.'],
  venus:['A thick atmosphere of carbon dioxide traps enough heat to make Venus hotter than Mercury.',
    'The bright clouds that hide the surface contain droplets of sulfuric acid. At the surface, air pressure is about 90 times what it is at sea level on Earth.',
    'The drawing shows the cloud tops. Their contrast is increased to suggest the circulation of the atmosphere.'],
  mars:['Mars is a rocky planet. Iron minerals in the dust have reacted with oxygen, giving much of the surface its red colour.',
    'Dry river valleys preserve evidence of flowing water. Today the air is so thin that liquid water is unstable on most of the surface.',
    'The dark terrain, dust and pale polar caps illustrate contrasts on Mars. Their outlines are invented.'],
  jupiter:['Jupiter is the largest planet. Winds blowing in opposite directions produce alternating cloud bands.',
    'The Great Red Spot is a long-lived storm. Under the cloud tops, pressure increases until the hydrogen behaves like a liquid. There is no sharp boundary like the surface of an ocean.',
    'The bands and storm are illustrated. Their shapes and positions change over time.'],
  saturn:['Saturn is a giant planet made mostly of hydrogen and helium. Pieces of ice orbit it in broad, thin rings.',
    'Saturn spins so fast that it bulges around the equator. Its average density is lower than that of liquid water.',
    'The oblique view separates the near and far sides of the rings. We show the main rings and use a rounded outline for the planet.'],
  uranus:['Uranus turns almost on its side. For part of its orbit, one pole faces the Sun while the other stays in darkness.',
    'A year on Uranus lasts about 84 Earth years. Methane in the atmosphere absorbs red light, contributing to the planet’s blue-green colour.',
    'The angle of the cloud bands suggests the tilt of the spin axis. The faint rings are omitted.'],
  neptune:['Neptune is the outermost of the eight planets. It takes about 165 Earth years to orbit the Sun.',
    'Even with very little sunlight, Neptune has powerful winds. Large dark storms can appear and disappear within a few years.',
    'Clouds and a dark storm are drawn with increased contrast. Uranus and Neptune are closer in colour than many published images suggest.']
};
function solarGuide(add) {
  const orbits=['Orbital elements · JPL','https://ssd.jpl.nasa.gov/planets/approx_pos.html'];
  const sizes=['Planetary sizes · JPL','https://ssd.jpl.nasa.gov/planets/phys_par.html'];
  add('solar','The Sun and the objects that orbit it form the Solar System. The eight planets occupy only a tiny fraction of the space between them.',
    'One astronomical unit (au) is about 150 million kilometres, roughly the average distance between Earth and the Sun. Neptune is about 30 au from the Sun. Smaller bodies orbit far beyond it.',
    'Distances and disc sizes share a scale. Coloured dots mark bodies too small to see. Circles replace elliptical orbits, with radii set to their semimajor axes. The angles are chosen for clarity. The moons shown are Earth’s Moon and Jupiter’s four largest satellites.',orbits,sizes);
  add('inner','Mercury, Venus, Earth and Mars are the four rocky planets closest to the Sun.',
    'All four have solid surfaces and metal cores. The much larger planets farther out have deep envelopes of gas. The main asteroid belt lies between Mars and Jupiter.',
    'Each orbit is drawn as a circle. The angular positions are invented. Dots mark planets that would otherwise be smaller than a pixel.',orbits,sizes);
  for(const [topic,[short,more,model]] of Object.entries(spaceFacts)) {
    const b=worlds[topic];
    const diameter=Math.round(2*b.r/1000).toLocaleString('en');
    const scale='Mean diameter about '+diameter+' km.'+(b.au?' Orbital radius in this model, '+b.au+' au.':'');
    add(topic,short,more,scale+' '+model+' '+interiors.caveat,
      [b.title+' facts · NASA','https://science.nasa.gov/'+topic+'/facts/'],...(b.au?[sizes]:[]));
  }
  const satellites=['Satellite orbits · JPL','https://ssd.jpl.nasa.gov/sats/elem/'];
  const radii=['Moon sizes · JPL','https://ssd.jpl.nasa.gov/sats/phys_par/'];
  add('jovian','Jupiter has many moons. Its four largest are Io, Europa, Ganymede and Callisto, in order of increasing distance.',
    'In the time Ganymede takes to go around Jupiter once, Europa goes around twice and Io four times. These repeated alignments let small gravitational forces build up over many orbits.',
    'We use circular orbits viewed from above. Their radii are based on JPL orbital elements. The angles, illumination and cloud patterns are illustrative.',satellites,radii);
  const moons={
    io:['Hundreds of volcanoes reshape the surface of Io.',
      'Gravity from the other moons keeps Io’s orbit slightly elliptical. As its distance from Jupiter varies, Io flexes under the changing tidal force. Some of the energy of this flexing becomes heat.',
      'Dark volcanic centres and bright deposits are exaggerated.'],
    europa:['Europa has a shell of water ice. Measurements suggest a salty ocean lies underneath.',
      'Jupiter’s magnetic field changes as Europa moves through it. The response measured near Europa is consistent with electric currents flowing in a conducting layer beneath the ice.',
      'The lines represent fractures and ridges in the ice. The ocean is hidden.'],
    ganymede:['Ganymede is the largest moon in the Solar System. Its diameter exceeds that of Mercury.',
      'Ganymede generates its own magnetic field. Charged particles travel along the field and produce auroras near the poles.',
      'Dark, older regions contrast with brighter grooved terrain.'],
    callisto:['Impact craters cover the icy and rocky surface of Callisto.',
      'Many ancient craters have survived. On Io, fresh volcanic deposits bury evidence of past impacts. The difference helps us compare how often the two surfaces change.',
      'The bright scars represent impacts of different sizes.']
  };
  for(const [key,[short,more,model]] of Object.entries(moons)) {
    const b=worlds[key];
    add(key,short,more,model+' The pattern is invented. The orbital radius is '+(b.orbit/1000).toLocaleString('en')+' km.',
      [b.title+' · NASA','https://science.nasa.gov/jupiter/moons/'+key+'/'],satellites);
  }
  const rings=['Saturn’s rings · NASA','https://science.nasa.gov/saturn/facts/'];
  add('rings','Saturn’s rings consist of separate objects in orbit. Most of the visible material is water ice.',
    'Particles closer to Saturn complete an orbit more quickly. The Cassini Division, about 4,700 km wide, separates the bright B ring from the A ring. Even this dark region contains some material.',
    'We use measured radial boundaries for the A, B and C rings. The finer bands and groups of particles are illustrative. The brightest marks at kilometre scale represent many fragments together. The drawing omits the fainter outer rings.',rings,
    ['Ring boundaries · USGS','https://planetarynames.wr.usgs.gov/Page/Rings?rings=saturn']);
  add('ringIce','Individual pieces of ice orbit Saturn. From far away their reflected light blends into a continuous band.',
    'Ring material ranges from fine dust to blocks many metres across. Even in the broad main rings, the layer of particles is typically only about ten metres thick.',
    'We show a single layer of fragments and omit dust, collisions and orbital motion. The close-up uses a rough surface made of many small ice crystals. The shapes, spacing and crystal sizes are illustrative.',rings);
  add('iceStep','A crystal can grow one layer at a time. The edge of a partly formed layer is called a growth step.',
    'Water molecules can attach to a step and extend the layer sideways. On a flat face of hexagonal ice, a single step can be just 0.37 nanometres high.',
    'The shapes show how layers can spread over a growing crystal in a laboratory. We exaggerate the contrast at each edge. The same example is used for snow and ring ice. It does not imply these features have been observed on Saturn’s ring particles.',
    ['Microscopy of ice growth · Sazaki et al.','https://pmc.ncbi.nlm.nih.gov/articles/PMC2993344/']);
  add('iceCrystal','In the most common form of ice on Earth, water molecules form a repeating network of six-sided rings.',
    'Each oxygen has four neighbouring oxygens arranged around it like the corners of a tetrahedron. This open structure helps explain why ordinary ice is less dense than liquid water.',
    'We show one layer from above. Each pair of neighbouring oxygens in the layer shares a single hydrogen bond. On alternate sites, a second hydrogen lies behind its oxygen and points into another layer. We repeat one possible arrangement. Ordinary ice has many different hydrogen arrangements.',
    ['The structure of ice · Caltech','https://www.its.caltech.edu/~atomic/snowcrystals/ice/ice.htm']);
}
