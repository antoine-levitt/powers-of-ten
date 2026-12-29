// Landmarks in continuous tissue. A bookmark sets a position and scale,
// never a boundary for drawing or picking. Coordinates are in mm.
const sectionViews=[
  ['lymphocyte','Lymphocyte',-48.885,-485,15.6e-6,'white blood cell'],
  ['lymphNucleus','Lymphocyte nucleus',-48.885,-485,9.62e-6,'white blood cell'],
  ['chromatinThread','Chromatin thread',-48.885,-485,1.04e-6,'chromosome'],
  ['lymphChromatin','Nuclear DNA',-48.885,-485,140e-9,'histones'],
  ['platelet','Platelet',15.084,-481.004,4.16e-6,'blood clotting'],
  ['thyroidFollicles','Thyroid follicles',-11,-628,520e-6,'gland colloid'],
  ['thyroidCapillary','Thyroid capillary',-10.907,-627.952,42e-6,'blood vessel'],
  ['thyroxine','Thyroxine',-11,-628,5.2e-9,'iodine T4 hormone'],
  ['redPulp','Red pulp',105,-345,145e-6,'spleen'],
  ['apatite','Apatite',-40,-689,7e-9,'tooth enamel mineral calcium']
];
const tissueTopics=new Set(sectionViews.map(([key])=>key));

// A lymphocyte and a platelet in the blood layer. The same paths
// define the membranes in the drawing and the limits of each cell.
function bloodCells(scenes,matter,tissue) {
  function oval(x,y,a,b,t=0) {
    const path=new Path2D();
    path.ellipse(x,y,a,b,t,0,Math.PI*2);
    return path;
  }
  const pen=document.createElement('canvas').getContext('2d');
  const nucleus=oval(-5,-6,72,66);
  const cells=[
    {key:'lymphocyte',x:-49,y:-485,dx:115,dy:0,r:6,path:oval(2,2,89,85)},
    {key:'platelet',x:15,y:-481,dx:84,dy:-4,r:1.6,path:oval(0,0,94,83,-.44)}
  ];
  function relative(p,cell) {
    const x=(p.xMM-cell.x)*1000*p.body.scale-cell.dx;
    const y=(p.yMM-cell.y)*1000*p.body.scale-cell.dy;
    return {x:x*1e-6,y:y*1e-6,u:x*100/cell.r,v:y*100/cell.r};
  }
  function locate(p) {
    for(const cell of cells) {
      if(p.site.span>16e-6*cell.r) continue;
      const q=relative(p,cell);
      if(pen.isPointInPath(cell.path,q.u,q.v)) return {cell,q};
    }
  }
  const cytoplasm=q=>({host:scenes.lymphocyte,q,material:'water'});
  function inspect(p,px,context) {
    const hit=locate(p);
    if(!hit) return;
    const {cell,q}=hit,span=p.site.span;
    if(cell.key==='platelet')
      return px>9e-12 || context ? scenes.platelet : matter.inspect('lipid',q,scenes.platelet);
    if(!pen.isPointInPath(nucleus,q.u,q.v))
      return span>2e-6 ? scenes.lymphocyte : tissue.inspect(cytoplasm(q),px,context,span);
    const host=span>14.8e-6 ? scenes.lymphocyte : span>1.6e-6 ? scenes.lymphNucleus :
      span>216e-9 ? scenes.chromatinThread : scenes.lymphChromatin;
    return context ? host : matter.inspect('dna',q,host,px);
  }
  function paint(c,p,px,dpr,under) {
    const {width:w,height:h}=c.canvas;
    for(const cell of cells) {
      if(p.site.span>16e-6*cell.r) continue;
      const q=relative(p,cell),z=dpr*cell.r*1e-8/px;
      const reach=Math.hypot(w,h)/(2*z),d=Math.hypot(q.u,q.v);
      if(d>reach+100) continue;
      if(d+reach>80) under();
      c.save();c.setTransform(z,0,0,z,w/2-q.u*z,h/2-q.v*z);
      c.clip(cell.path);
      const fill=(path,col)=>{c.fillStyle=col;c.fill(path);};
      const rand=sampleRandom(74);
      if(cell.key==='platelet') {
        fill(cell.path,'#71374d');fill(oval(0,0,90,79,-.44),'#be8394');
        fill(oval(0,0,82,71,-.44),'#dda8a3');fill(oval(0,0,76,65,-.44),'#bf8190');
        for(let i=0;i<48;i++) {
          const a=rand()*Math.PI*2,r=17+44*rand(),x=r*Math.cos(a),y=r*Math.sin(a);
          fill(oval(x,y,5.3,5.3),'#58335a');fill(oval(x-1,y-1,3.1,3.1),i%3?'#91619b':'#f8ce96');
        }
        if(px<1e-9) matter.paint(c,'lipid',q,px,dpr);
      } else {
        fill(cell.path,'#58335a');fill(oval(2,2,85,81),'#ada8cf');
        for(let i=0;i<60;i++) {
          const x=rand()*140-70,y=rand()*106-53,r=rand()*2;
          fill(oval(x,y,r,r),'#745688');
        }
        if(px<1e-9 && Math.hypot(q.u+5,q.v+6)+reach>66)
          tissue.paint(c,cytoplasm(q),px,dpr);
        c.clip(nucleus);
        fill(nucleus,'#55375e');fill(oval(-5,-6,67,61),'#78517f');
        for(let i=0;i<60;i++) {
          const a=rand()*Math.PI*2,r=rand()*6+2;
          fill(oval(-5+57*Math.cos(a),-6+51*Math.sin(a),r,r),'#542c56');
        }
        matter.paint(c,'dna',q,px,dpr);
      }
      c.restore();return;
    }
    under();
  }
  return {locate,inspect,paint};
}

function sectionGuide(add) {
  const blood=['Blood cells','https://www.ncbi.nlm.nih.gov/books/NBK2263/'];
  const thyroid=['Thyroid follicles','https://www.ncbi.nlm.nih.gov/books/NBK551659/'];
  const core=['Nucleosome · PDB 9K42','https://www.rcsb.org/structure/9K42'];
  add('lymphocyte','A lymphocyte is a white blood cell with a large nucleus.',
    'Unlike a mature human red blood cell, it retains its chromosomes.',
    'The relative numbers of blood cells are illustrative.',blood);
  add('lymphNucleus','Chromatin fills much of the nucleus. It consists of DNA and proteins.',
    'Follow a strand to see the proteins around which DNA winds.',
    'The positions of the nucleosomes are illustrative.',core);
  add('chromatinThread','Chromosomes occupy regions of the nucleus as folded chromatin.',
    'The fibres bend in three dimensions. We follow one short stretch.',
    'Short chains repeat across the nucleus.',core);
  add('lymphChromatin','DNA wraps around histone proteins to form nucleosomes.',
    'The blue strands are DNA. The orange and pink proteins are histones.',
    'We use a nucleosome measured with Arabidopsis histones to illustrate the shared structure in human and leaf nuclei.',core);
  add('platelet','Platelets are small cell fragments that help stop bleeding.',
    'They come from large cells in bone marrow. They contain granules but no nucleus.',
    'At molecular scale we follow the lipid heads on the surface.',blood);
  add('thyroidFollicles','A ring of cells surrounds a store of protein called colloid in each follicle.',
    'The cells make thyroglobulin. Iodine attaches to parts of this protein in the colloid.',
    'The arrangement of the follicles is illustrative.',thyroid);
  add('thyroidCapillary','Tiny blood vessels run between the follicles.',
    'They carry hormones away from the gland.','We show a single layer of red cells in plasma.',thyroid);
  add('thyroxine','Each molecule of thyroxine contains four iodine atoms, shown in purple.',
    'The hormone also goes by the name T4.','The drawing shows the hormone after release from its storage protein.',
    ['Thyroxine · PDB','https://www.rcsb.org/ligand/T44']);
  add('redPulp','Blood passes from strands of tissue called cords into wide channels called sinuses.',
    'Macrophages remove damaged cells.','We show red pulp throughout the spleen and omit white pulp.',blood);
  add('apatite','Calcium ions and phosphate groups form the repeating structure of this mineral.',
    'Apatite is a major component of enamel and bone.','The ideal crystal omits hydrogen.',
    ['Bone structure · OpenStax','https://openstax.org/books/anatomy-and-physiology-2e/pages/6-3-bone-structure']);
}
