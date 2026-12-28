// The same plane and metre scale as the planets. Radii from the Sun
// are rounded physical distances. Bearings are chosen for readability.
const lightYear=9460730472580800;
const cosmos=(()=>{
  const extent=114e9*lightYear;
  const edge=46.5e9*lightYear;
  const start=124*astronomicalUnit;
  const origin=worlds.sun;
  const objects={},topics=[];
  function add(topic,title,parent,offset,span,terms) {
    const [x,y]=offset;
    objects[topic]={...terrain.scene(topic,title,...(parent?[parent]:[])),x:origin.x+x*lightYear,
      y:origin.y+y*lightYear,span:span*lightYear};
    topics.push([topic,title,terms]);
  }
  const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
  add('universe','Observable universe',null,[0,0],114e9,'cosmos big bang particle horizon expansion');
  add('web','Cosmic web','Observable universe',[0,0],1.6e9,'filaments voids galaxy clusters');
  add('virgo','Virgo Cluster','Cosmic web',polar(54e6,-1.23),23e6,'galaxies M87');
  add('localGroup','Local Group','Cosmic web',[0,0],6.9e6,'galaxies group');
  add('andromeda','Andromeda','Local Group',polar(2.5e6,-1.08),265000,'M31 spiral galaxy WISE infrared');
  add('milkyWay','Milky Way','Local Group',[-22000,13856],143000,'galaxy spiral arms galactic disk');
  add('orion','Orion Nebula','Milky Way',polar(1340,1.12),104,'M42 star formation gas dust');
  add('pleiades','Pleiades','Milky Way',polar(436,-1.23),27,'M45 seven sisters open star cluster');
  add('nearby','Nearby stars','Milky Way',[0,0],21,'stellar neighbourhood neighboring stars');
  add('proxima','Proxima Centauri','Nearby stars',polar(4.24,-1.05),4,'red dwarf nearest alpha centauri');
  add('barnard','Barnard’s star','Nearby stars',polar(5.96,2.1),5,'red dwarf barnard');
  add('oort','Oort cloud','Solar System',[0,0],3.8,'comets outer solar system');
  add('heliosphere','Heliosphere','Solar System',[0,0],410*astronomicalUnit/lightYear,'solar wind heliopause voyager');
  add('kuiper','Kuiper belt','Solar System',[0,0],137*astronomicalUnit/lightYear,'pluto neptune ice');
  const sun={...terrain.scene('solar','Solar System','Milky Way'),x:origin.x,y:origin.y,span:70*astronomicalUnit};
  const clouds=[objects.orion,objects.pleiades];
  const nearby=[objects.proxima,objects.barnard];
  const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
  function context(p,span) {
    if(span>19e9*lightYear) return objects.universe;
    if(span>170e6*lightYear) return objects.web;
    if(distance(p,objects.virgo)<Math.max(span*.29,8e6*lightYear)) return objects.virgo;
    if(span>14e6*lightYear) return objects.web;
    if(span<640000*lightYear && distance(p,objects.andromeda)<Math.max(span*.39,105000*lightYear)) return objects.andromeda;
    if(span>510000*lightYear || distance(p,origin)>120000*lightYear) return objects.localGroup;
    for(const q of clouds) if(span<3.6*q.span && distance(p,q)<span*.48) return q;
    if(span>480*lightYear || distance(p,origin)>180*lightYear) return objects.milkyWay;
    for(const star of nearby) if(span<9*lightYear && distance(p,star)<span*.31) return star;
    if(span>4.8*lightYear || distance(p,origin)>2*lightYear) return objects.nearby;
    if(span>3000*astronomicalUnit) return objects.oort;
    return span>235*astronomicalUnit?objects.heliosphere:objects.kuiper;
  }
  // Choose landmarks by their separation on the map. A distant group
  // occupies one marker until its members can be resolved.
  function markers(span) {
    const s=span/lightYear;
    if(s>14e9) return [objects.web];
    if(s>270e6) return [objects.localGroup];
    if(s>13e6) return [objects.localGroup,objects.virgo];
    if(s>500000) return [objects.milkyWay,objects.andromeda];
    const marks=[sun];
    if(s<68) marks.push(...nearby);
    if(s<4800) marks.push(objects.pleiades);
    if(s<13500) marks.push(objects.orion);
    return marks;
  }
  function closest(p,range) {
    let found;
    for(const q of markers(p.site.span)) {
      const d=distance(p,q);
      if(d<range) {range=d;found=q;}
    }
    return found;
  }
  function minSpan(p) {
    // Limit a flight into an unmodelled direction. At each scale the
    // next anchor remains in sight, even on a narrow phone.
    let stop=distance(p,origin)*1.45;
    for(const q of [objects.andromeda,objects.virgo,...nearby,...clouds])
      stop=Math.min(stop,Math.max(q.span*.55,distance(p,q)*1.45));
    return stop;
  }
  function* labels(site) {
    for(const q of markers(site.span)) yield {x:q.x,y:q.y,site,title:q.title};
    const au=site.span/astronomicalUnit;
    if(au>start/astronomicalUnit && au<640)
      yield {x:origin.x+38*astronomicalUnit,y:origin.y-12*astronomicalUnit,site,title:objects.kuiper.title};
    if(au>4000 && au<6e5) {
      const d=Math.min(au*.36,64000)*astronomicalUnit;
      yield {x:origin.x-.6*d,y:origin.y+.8*d,site,title:objects.oort.title};
    }
  }
  function labelAt(p,a) {
    const q=[...markers(p.site.span),objects.oort,objects.kuiper].find(o=>o.title===a.landmark);
    if(!q || q.title===a.context) return;
    a.detail=q;a.clearance=9;
    return q.title;
  }
  return {clouds,extent,edge,start,topics,objects,context,markers,closest,minSpan,labels,labelAt};
})();

function cosmosGuide(add) {
  const scale=['Size of the observable universe · Open University','https://www.open.edu/openlearn/mod/oucontent/view.php?id=72547&section=2.1&tip=linktip'];
  const web=['Large-scale structures · NASA','https://science.nasa.gov/universe/galaxies/large-scale-structures/'];
  const galaxy=['The Milky Way · NASA','https://starchild.gsfc.nasa.gov/docs/StarChild/universe_level2/milky_way.html'];
  const stars=['Proxima Centauri · NASA','https://science.nasa.gov/image-article/apod-2016-january-18-proxima-centauri-the-closest-star/'];
  const cloud=['Oort cloud · NASA','https://science.nasa.gov/solar-system/oort-cloud/facts/'];
  const model='The distances from the Sun are rounded. Directions are chosen to separate the labels. Points of light are enlarged.';
  add('universe','Light has had a finite time to reach us. The region we can observe today spans roughly 93 billion light-years.',
    'The universe is about 13.8 billion years old. Space expanded while the light travelled, so the matter that emitted the earliest light is now much farther away than 13.8 billion light-years. An observer elsewhere would have a different observable region.',
    'The circle marks the limit of our observable region at present-day distances. It does not mark a physical wall or tell us how far the whole universe extends. The pattern inside is illustrative.',scale,web);
  add('web','Gravity gathers galaxies into groups and clusters along filaments, leaving large, sparsely populated voids between them.',
    'Small differences in the density of matter grew over billions of years. Gravity drew more material into dense regions. Much of the mass in these structures is dark matter.',
    'The network is generated. The bright knots stand for concentrations of galaxies. Their positions and brightness do not represent a survey.',web);
  add('virgo','The Virgo Cluster is a large gathering of galaxies about 54 million light-years away.',
    'Galaxies move through the cluster in the gravitational field of stars, hot gas and dark matter. The thin gas between the galaxies is hot enough to emit X-rays.',
    model+' The individual galaxies in the cluster are examples.',web,['The Virgo Cluster · NASA','https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-60/']);
  add('localGroup','The Milky Way and Andromeda are the two largest galaxies in the Local Group.',
    'Gravity holds this group of galaxies together. Many smaller galaxies orbit the two large spirals. Light from Andromeda takes about 2.5 million years to reach us.',
    model+' The smaller galaxies are illustrative.',web);
  add('andromeda','Andromeda is a large spiral galaxy about 2.5 million light-years away. It is also called M31.',
    'Infrared light reveals dust heated by stars. Some of that dust lies in rings where new stars are forming. The galaxy appears narrow because we see its disc at an angle.',
    'The close view uses an infrared mosaic from NASA’s WISE mission. The colours represent infrared wavelengths invisible to our eyes. We fade the background around the galaxy. Credit NASA/JPL-Caltech/UCLA.',
    ['Our Neighbor Andromeda · NASA WISE','https://science.nasa.gov/photojournal/our-neighbor-andromeda/']);
  add('milkyWay','Our Solar System lies in the disc of the Milky Way, about 26,000 light-years from its centre.',
    'The bright band across a dark night sky is our view along the disc, where many faint stars blend together. The central bar and spiral arms are easier to understand from above.',
    'This overhead illustration spans a stellar disc roughly 100,000 light-years across. The dashed ring marks the Solar System’s location. The Sun is too small to see individually at this scale. The arms and clusters are generated.',galaxy);
  add('pleiades','The Pleiades are a cluster of young stars about 440 light-years from the Sun.',
    'These stars formed together. They now pass through a cloud of dust. The dust scatters blue starlight and also emits infrared light.',
    'The WISE infrared image covers about 23 light-years. Its colours represent different wavelengths. The position on the map preserves distance from the Sun but the direction is illustrative. Credit NASA/JPL-Caltech/UCLA.',
    ['Seven Sisters Get WISE · NASA','https://science.nasa.gov/photojournal/seven-sisters-get-wise/']);
  add('orion','The Orion Nebula is a cloud of gas and dust about 1,340 light-years away. New stars are forming inside it.',
    'Gravity pulls dense pockets of gas together. As a pocket contracts, its centre gets hotter. Radiation from the hottest young stars lights up the surrounding gas.',
    'The WISE infrared image spans roughly 100 light-years. The colours represent different wavelengths. The image is viewed from Earth and placed at an illustrative bearing. Credit NASA/JPL-Caltech/UCLA.',
    ['The Cosmic Hearth · NASA','https://science.nasa.gov/photojournal/the-cosmic-hearth/']);
  add('heliosphere','The solar wind is a stream of charged particles flowing out from the Sun. It forms a bubble in the gas between stars.',
    'The two Voyager spacecraft crossed its outer boundary, the heliopause, at roughly 120 times Earth’s distance from the Sun. Even beyond that boundary, many icy bodies orbit the Sun.',
    'The blue glow marks the reach of the solar wind. We round off the boundary, which changes shape and is invisible to the eye.',
    ['Voyager fact sheet · NASA','https://science.nasa.gov/mission/voyager/fact-sheet/']);
  add('nearby','The Sun’s nearest stellar neighbour is about 4.24 light-years away. Stars in a binary system can be much closer together. A light-year is the distance light travels in a year, about 9.46 trillion kilometres.',
    'A spacecraft that could cross the distance from Earth to the Sun in a day would still need more than seven centuries to reach Proxima Centauri.',
    model+' The dashed ring marks the Solar System. Star brightness is illustrative. Only selected nearby stars are placed individually. The faint background is generated.',stars);
  add('proxima','Proxima Centauri is the closest star to the Sun, about 4.24 light-years away.',
    'It is a red dwarf, smaller and cooler than the Sun. It belongs to the Alpha Centauri system and has planets of its own.',model,stars);
  add('barnard','Barnard’s star is a faint red dwarf about six light-years away.',
    'It moves rapidly across the sky compared with more distant stars. Astronomers measure this slow shift by comparing observations made years apart.',model,
    ['Barnard’s star · NASA','https://science.nasa.gov/universe/exoplanets/discovery-alert-four-little-planets-one-big-step/']);
  add('oort','The Oort cloud is a proposed swarm of icy bodies surrounding the Solar System, possibly extending more than a light-year from the Sun.',
    'Some comets arrive from well above or below the plane of the planets. A distant, roughly spherical reservoir could explain those orbits. Passing stars can disturb them.',
    'The cloud’s existence is inferred from comet orbits. We project a sparse sample onto the map. The inner and outer distances are uncertain and the dots are greatly enlarged.',cloud);
  add('kuiper','The Kuiper belt contains icy bodies orbiting beyond Neptune, including Pluto.',
    'Much of the belt lies between 30 and 50 astronomical units from the Sun. One astronomical unit is about 150 million kilometres, close to the average Earth–Sun distance.',
    'The dots illustrate a flattened belt of small bodies. They are enlarged, and their locations are invented.',
    ['Kuiper belt · NASA','https://science.nasa.gov/solar-system/kuiper-belt/facts/']);
}
