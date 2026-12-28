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
    bodies[topic]={topic,title,color,orbit,au,r:km*1000,x:orbit*Math.cos(angle),y:orbit*Math.sin(angle)};
  }
  const {x,y}=bodies.earth;
  for(const body of Object.values(bodies)) {body.x-=x;body.y-=y;}
  bodies.moon={topic:'moon',title:'Moon',x:0,y:-lunarDistance,r:1740000,color:'#ede7da'};
  return bodies;
})();
const solarBodies=Object.values(worlds);
// Hide markers once their separation is smaller than the hit target.
// The same visibility rule applies to labels, inspection and snapping.
function bodyVisibility(b,pixel) {
  if(b===worlds.moon) return refinement(lunarDistance/pixel,9,19);
  return b.au && b.au<2 ? refinement(astronomicalUnit/pixel,9,22) : 1;
}
function bodyMarker(b,pixel) {
  const close=b===worlds.moon || b===worlds.earth;
  return 1-refinement(b.r/pixel,close?.38:1.3,close?1.32:5);
}
const solarTopics=[
  ['solar','Solar System','sun star orbits planets astronomy space'],
  ['inner','Inner planets','rocky terrestrial solar system'],
  ['earthMoon','Earth and Moon','space distance orbit'],
  ...solarBodies.filter(b=>b!==worlds.earth).map(b=>[b.topic,b.title,b===worlds.moon?'satellite lunar craters maria':b===worlds.sun?'star fusion photosphere':'planet']),
  ['rings','Rings of Saturn','ice particles Cassini division B ring'],
  ['ringIce','Ice fragment','Saturn ring particle']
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
    'One astronomical unit (au) is about 150 million kilometres, the average distance between Earth and the Sun. Neptune is about 30 au from the Sun. Smaller bodies orbit far beyond it.',
    'Distances and disc sizes share a scale. Coloured dots mark bodies too small to see. Circles replace elliptical orbits, with radii set to their semimajor axes. The angles are chosen for clarity. Only Earth’s Moon is included.',orbits,sizes);
  add('inner','Mercury, Venus, Earth and Mars are the four rocky planets closest to the Sun.',
    'All four have solid surfaces and metal cores. The much larger planets farther out have deep envelopes of gas. The main asteroid belt lies between Mars and Jupiter.',
    'Each orbit is drawn as a circle. The angular positions are invented. Dots mark planets that would otherwise be smaller than a pixel.',orbits,sizes);
  for(const [topic,[short,more,model]] of Object.entries(spaceFacts)) {
    const b=worlds[topic];
    const diameter=(2*Math.round(b.r/1000)).toLocaleString('en');
    const scale='Diameter about '+diameter+' km.'+(b.au?' Orbital radius in this model, '+b.au+' au.':'');
    add(topic,short,more,scale+' '+model,
      [b.title+' facts · NASA','https://science.nasa.gov/'+topic+'/facts/'],...(b.au?[sizes]:[]));
  }
  const rings=['Saturn’s rings · NASA','https://science.nasa.gov/saturn/facts/'];
  add('rings','Saturn’s rings consist of separate objects in orbit. Most of the visible material is water ice.',
    'Particles closer to Saturn complete an orbit more quickly. The Cassini Division, about 4,700 km wide, separates the bright B ring from the A ring. Even this dark region contains some material.',
    'We use measured radial boundaries for the A, B and C rings. The finer bands and the distribution of fragments are illustrative. The drawing omits the fainter outer rings.',rings,
    ['Ring boundaries · USGS','https://planetarynames.wr.usgs.gov/Page/Rings?rings=saturn']);
  add('ringIce','Individual pieces of ice orbit Saturn. From far away their reflected light blends into a continuous band.',
    'Ring material ranges from fine dust to blocks many metres across. Even in the broad main rings, the layer of particles is typically only about ten metres thick.',
    'This sample represents a few sizes of ice in a single layer. It omits dust, collisions and orbital motion. The shapes and spacing are invented.',rings);
}
