// A hand-drawn section of lower epidermis. All paths and organelle
// coordinates are in µm. The camera and inspection API use metres.
function makeLeaf() {
  const centre={x:45,y:30}, angle=.47;
  const frame=placement(centre.x,centre.y,angle);
  const coverage=modelCoverage({
    nucleus:[2,'Nucleus','Chromatin and nuclear pores are still missing.'],
    mitochondrion:[3,'Mitochondrion','The folds are sketched. Their membrane proteins are still missing.'],
    cytoplasm:[2,'Cytoplasm','The cytoskeleton and smaller organelles are still missing.'],
    vacuole:[2,'Vacuole','Water and dissolved substances inside the vacuole are still missing.'],
    wall:[3,'Cell wall','Individual cellulose chains and the surrounding matrix are still missing.'],
    seam:[3,'Middle lamella','The pectin network is still missing.'],
    membrane:[3,'Cell membranes','The molecular structure of this membrane is still missing.'],
    stroma:[3,'Stroma','Soluble proteins and metabolites are still missing.'],
    lumen:[4,'Thylakoid lumen','Water molecules and ions inside the sac are still missing.'],
    lipid:[5,'Thylakoid lipids','Individual atoms in the lipid heads and tails are still missing.'],
    protein:[5,'LHCII protein','Each bead represents one residue. Its individual atoms are still missing.']
  });
  // One centreline per shared boundary. Every junction ends on a neighbour.
  const walls=new Path2D(`
    M 44 29 C 41 22 47 20 43 17 S 36 21 34 17 S 39 12 38 9
      C 37 5 31 11 29 7 S 33 2 32 -4
    M 46 28 C 54 28 54 24 58 25 S 65 30 67 26 S 63 22 66 19
      C 69 16 72 22 75 19 S 71 13 77 10
    M 77 10 C 81 8 79 5 77 4 S 75 0 78 -4
    M 77 10 C 81 16 83 7 87 10 S 87 16 94 15
    M 58 25 C 59 20 52 21 54 17 S 62 19 62 14 S 55 12 54 9
      C 53 5 60 7 59 3 S 54 2 54 -4
    M 46 31 C 51 35 52 40 56 39 S 58 33 62 34 S 62 43 67 42
      C 72 41 68 35 73 35 S 78 39 82 37
    M 82 37 C 86 35 80 32 82 29 S 89 32 90 27 L 94 24
    M 82 37 C 79 40 85 45 82 47 S 77 44 74 47 S 79 53 76 56
      C 73 59 70 54 67 58 L 66 64
    M 82 47 C 86 50 89 44 94 47
    M 44 32 C 43 41 49 40 48 44 S 41 45 42 49 S 49 50 48 54
      C 47 57 42 56 45 64
    M 48 54 C 54 54 51 47 56 47 S 56 54 60 54 S 63 48 67 50 S 63 55 67 58
    M 43 30 C 37 30 34 35 30 33 S 31 26 26 27 S 25 36 20 35
      C 16 34 21 26 15 26 S 13 32 8 32
    M 8 32 C 5 31 6 25 -4 28
    M 8 32 C 13 36 6 38 9 41 S 16 38 17 42 S 10 46 13 50
      C 16 54 21 46 23 51 S 17 56 18 59 L 22 64
    M 13 50 C 9 53 6 46 3 49 S 5 56 -4 55
    M 30 33 C 36 36 26 38 29 42 S 36 38 38 42 S 31 47 32 51
      C 33 55 40 51 39 56 S 32 58 33 64
    M 26 27 C 21 24 29 21 26 18 S 21 21 18 18 S 23 12 19 9
    M 19 9 C 16 6 13 13 10 10 S 10 4 6 4 S 3 11 -4 9
    M 19 9 C 23 8 21 2 25 3 S 25 8 29 7
    M 10 10 C 12 14 6 13 6 17 S 13 18 12 22 S 4 20 2 22 L -4 24`);
  const pore=new Path2D('M0 -6.4 C -2.95 -3.2 -2.8 3.6 0 6.4 C 2.8 3.6 2.95 -3.2 0 -6.4 Z');
  const guard=new Path2D('M0 -10.6 C 4.7 -11 8.8 -6.3 8.95 -.2 C 9.1 6.1 5 11 0 10.6 L0 6.4 C 2.8 3.6 2.95 -3.2 0 -6.4 Z');
  const plastids=[], nuclei=[], mitochondria=[];
  function organelle(list,x,y,a,b,theta,side=0) {
    const pos=side?frame.world(x*side,y):{x,y};
    const phi=side?angle+side*theta:theta;
    list.push({...placement(pos.x,pos.y,phi),a,b,side});
  }
  for(const s of [-1,1]) {
    const t=-s;
    organelle(plastids,2.48,8.05*t,1.81,1.21,-.35*t,s);
    organelle(plastids,5.25,5.27*t,1.94,1.38,-1.05*t,s);
    organelle(plastids,s<0?4.47:4.27,s<0?1.5:-1.58,1.85,1.3,1.28*t,s);
    organelle(plastids,s<0?6.68:6.48,s<0?-.71:.63,1.71,1.23,1.42*t,s);
    organelle(plastids,s<0?3.29:3.67,s<0?-7.58:7.69,2.01,1.47,.66*t,s);
    organelle(nuclei,4.98,-4.09*t,1.84,1.51,.7*t,s);
    for(const [x,y,a] of [[6.94,2.4,1.4],[2.5,5.32,-1],[3.58,-1.25,1.25],[s<0?1.04:1.22,s<0?-9.14:-8.92,.3],[7.3,-4.45,1.16]])
      organelle(mitochondria,x,y*t,.58,.22,a*t,s);
  }
  for(const p of [[15,14,2.7,2.25,.25],[27,10,2.8,2.1,-.28],[21.5,39.5,3.1,2.48,.65],
    [6,45,2.6,2.1,-.4],[38.3,48,2.35,1.8,.72],[61,30.6,2.83,2.24,.34],
    [71,13,2.8,2.1,-.4],[49,8.5,2.7,2,-.55],[85,21,3.15,2.08,.72],
    [72.03,44.68,2.68,1.94,.39],[53.5,59,2.78,2,.28]]) organelle(nuclei,...p);
  for(const [x,y,a] of [[9.23,14.73,-.6],[10.85,25.92,1],[19.53,31.52,1.9],[31,22,.55],[33,11,-.74],
    [42.4,13.7,.43],[56,12,-.1],[56.11,22.62,.8],[64.11,25.9,-1.1],[69.85,20.54,-.5],
    [77.8,33,.6],[81,7,1.6],[65.4,44.5,.23],[51,42,-.45],[44,56,-.1],
    [29,47,-.6],[11,48,1.36],[20.96,53.19,1.1],[86,42,-.4],[2,34,.5],[23,14,1.4],
    [17,21,-.8],[32.56,36.98,-.45],[79,52,1.4],[84.89,27.12,.15],[35,5,.3],[59.81,49.82,.9]])
    organelle(plastids,x,y,1.32,.82,a);
  const hit=document.createElement('canvas').getContext('2d');
  hit.lineJoin=hit.lineCap='round';
  function stroke(path,x,y,width) {
    hit.lineWidth=width;
    return hit.isPointInStroke(path,x,y);
  }
  for(let i=0;i<96;i++){
    const x=(i*35.71+8)%90, y=(i*14.19+8*Math.sin(i)+60)%60;
    if(Math.hypot(x-45,y-30)<12 || stroke(walls,x,y,1.58)) continue;
    if([...nuclei,...plastids,...mitochondria].some(o=>Math.hypot(o.x-x,o.y-y)<o.a+.62)) continue;
    organelle(mitochondria,x,y,.53,.2,i*3.84);
  }
  // An oblong central granum always crosses the plastid centre. Stagger
  // its neighbours and taper the stacks towards the envelope.
  const repeat=.0157, sac=.0125, membrane=.004;
  for(const [id,p] of plastids.entries()) {
    p.rows=[];
    for(let j=-4;j<=4;j++) {
      const row=[];
      for(let i=-3;i<=3;i++) {
        const x=i*.595+(j%2)*.24, y=j*.31+.034*Math.sin(i*3.8+j+id)*Math.sign(i);
        const w=.41+.06*Math.cos(17*i+5*j+id);
        const n=i||j?6+Math.round(2*Math.sin(i*23+j*7+id)):9;
        if(((Math.abs(x)+w/2)/(p.a-.05))**2+((Math.abs(y)+n*.008)/(p.b-.05))**2<1)
          row.push({x,y,w,n});
      }
      if(row.length) p.rows.push(row);
    }
  }
  const antenna=antennaField({repeat,sac,membrane});
  function field(x,y,w,h) {
    const cx=x+w/2,cy=y+h/2,d=Math.hypot(w,h);
    const {u,v}=frame.local(cx,cy);
    const inPore=d<4.4 && hit.isPointInPath(pore,u,v) && !stroke(pore,u,v,d+1.2);
    const inGuard=d<9 && hit.isPointInPath(guard,Math.abs(u),v) && !stroke(guard,Math.abs(u),v,d);
    const nearWall=!inGuard && !inPore && (d>12 || stroke(walls,cx,cy,d+5.1));
    return {inPore,inGuard,nearWall};
  }
  function inspect(point,level=0) {
    const x=point.x*1e6,y=point.y*1e6;
    if(x<0||y<0||x>=90||y>=60) return {title:'Outside the section',description:'The drawing ends here.',layers:[]};
    const {u,v}=frame.local(x,y);
    const inside=hit.isPointInPath(guard,Math.abs(u),v);
    const layers=[inside?{name:'Guard cell',color:'#69a638'}:{name:'Pavement cell',color:'#59b89b'}];
    let find,pinRadius;
    const info=(title,description,id)=>({title,description,layers,find,pinRadius,todo:coverage.at(id,level)});
    if(stroke(pore,u,v,.75)) {
      layers.length=0;
      return info('Pore wall','The thick inner wall of each guard cell faces the air. When the cells take up water, the opening widens.','wall');
    }
    if(hit.isPointInPath(pore,u,v)) return air.inspect(point,level,'Stomatal pore',
      'Air occupies the slit between two guard cells. Carbon dioxide enters the leaf here and water vapour escapes. Keep zooming to see a thin slice of air.');
    if(stroke(guard,Math.abs(u),v,.63)) return info('Guard cell wall','This wall encloses one of the two guard cells. Follow it round to the thicker wall at the pore.','wall');
    if(!inside && stroke(walls,x,y,.35)) {
      if(level>1 && stroke(walls,x,y,.034)) return info('Middle lamella','This pectin-rich layer holds the walls of two neighbours together. Its width here is illustrative.','seam');
      if(level>1 && !stroke(walls,x,y,.334)) return info('Plasma membrane','This thin membrane separates the cell contents from the wall.','membrane');
      return info(level>1?'Primary cell wall':'Two adjoining walls','Each neighbour contributes about 150 nm of wall. The gold seam between them is the middle lamella. Fine lines suggest cellulose fibres.','wall');
    }
    for(const list of [mitochondria,nuclei,plastids]) for(const o of list) {
      if(!!o.side!==inside) continue;
      const {u,v}=o.local(x,y);
      const r=Math.hypot(u/o.a,v/o.b);
      if(r>1) continue;
      if(list===mitochondria) return info('Mitochondrion','The folds of its inner membrane are called cristae. This is one place the cell makes ATP.','mitochondrion');
      if(list===nuclei) return info('Nucleus','This compartment contains most of the cell’s DNA. The darker spot is the nucleolus.','nucleus');
      // An explicit visit targets this particular plastid, never a global
      // example. Convert its local target back to metres only at the boundary.
      function destination(q) {
        const pos=o.world(q.x,q.y);
        return {x:pos.x*1e-6,y:pos.y*1e-6};
      }
      find={label:'Find chlorophyll',span:8e-9,target:()=>destination(antenna.nearest(o,u,v))};
      if(level<2) return info('Chloroplast','Each dark green band contains a stack of flattened sacs. Pick a band and zoom in to separate the membranes.');
      layers.push({name:'Chloroplast',color:'#18794e'});
      if((1-r)*o.b<.026) return info('Double envelope','Two membranes surround this chloroplast. The thylakoids form a separate membrane system inside.','membrane');
      for(const row of o.rows) for(const stack of row) {
        const dy=v-stack.y, idx=Math.round(dy/repeat+(stack.n-1)/2);
        if(idx<0 || idx>=stack.n || Math.abs(u-stack.x)>stack.w/2) continue;
        const end=Math.max(0,Math.abs(u-stack.x)-(stack.w-sac)/2);
        const d=Math.hypot(end,dy-(idx-(stack.n-1)/2)*repeat);
        const detail='This granum contains '+stack.n+' thylakoids. The model repeats every 15.7 nm.';
        if(level===2) return info('Granum',detail);
        const hit=antenna.hit(stack,u,v);
        if(hit) {
          const {pose,pigment,atom}=hit;
          layers.shift();
          layers.push({name:'LHCII',color:'#c07142'});
          if(!pigment) return info('Light-harvesting protein','This antenna holds chlorophylls that collect light for photosystem II. Each amber bead marks an amino acid.','protein');
          const name='Chlorophyll '+pigment.kind+' · '+pigment.site;
          const mg=pigment.mg;
          find={label:'See magnesium',span:1e-9,target:()=>destination(pose.world(mg.x,mg.y))};
          if(level>=5 && atom) {
            const q=pose.local(u,v);
            if(Math.hypot(q.u-atom.x,q.v-atom.y)<atom.r*.05) pinRadius=atom.r*1e-9;
            layers.splice(0,1,{name,color:'#268654'});
            if(atom.el==='Mg') {
              find=null;
              return info('Magnesium · Mg','Four nitrogen atoms surround this magnesium ion in the light-absorbing ring. The blue spheres are nitrogen.');
            }
            return info(atom.name+' · '+atom.el,atom.el==='N' ?
              'This nitrogen is one of four that coordinate the magnesium ion.' :
              'This atom belongs to the pigment. The drawing shows the heavy atoms in the crystal structure. Hydrogens are omitted.');
          }
          return info(name,'One of the pigments that collect light in a leaf. The gold sphere at the centre of its ring is magnesium. This view uses a spinach structure.');
        }
        if(d>sac/2) return info('Stromal gap','A narrow gap separates adjacent sacs in this stack. '+detail,'stroma');
        if(d<sac/2-membrane) return info('Thylakoid lumen','The gold slit lies inside a thylakoid. Protons accumulate here in the light.','lumen');
        return info('Thylakoid membrane','The twin rows show lipids. Amber clusters hold green light-collecting pigments. '+detail,'lipid');
      }
      for(const row of o.rows) for(let j=1;j<row.length;j++) {
        const a=row[j-1],b=row[j];
        if(u<a.x || u>b.x) continue;
        const t=(u-a.x)/(b.x-a.x);
        if(Math.abs(v-(a.y+t*(b.y-a.y)))<.008)
          return info('Stroma lamella','This unstacked stretch of thylakoid membrane joins two grana.','membrane');
      }
      return info('Stroma','Fluid surrounds the stacks of thylakoids. The thin green bridges are unstacked membranes. Zoom out slightly to find a stack.','stroma');
    }
    if(inside) return info('Guard cell','This curved cell and its partner control the opening of the pore. Explore a dark green chloroplast or the blue nucleus.','cytoplasm');
    if(stroke(walls,x,y,2.9)) return info('Cytoplasm','A thin layer of cytoplasm lines the wall around the central vacuole.','cytoplasm');
    return level<2 ? info('Pavement cell','These cells interlock across the leaf. The pale centre is a large fluid-filled vacuole.') :
      info('Vacuole','This compartment holds water and dissolved substances. It occupies much of this pavement cell.','vacuole');
  }
  const stage=pixel=>pixel>45e-9?0:pixel>9e-9?1:pixel>1.3e-9?2:pixel>air.pickPixel?3:pixel>.004e-9?4:5;
  // Named views refer to the model, so links survive changes in layout.
  const centreOf=o=>({x:o.x*1e-6,y:o.y*1e-6});
  const featured=()=>inspect(centreOf(plastids[2])).find.target();
  const views={
    chlorophyll:()=>({target:featured(),span:8e-9}),
    magnesium:()=>({target:featured(),span:1e-9}),
    nucleus:()=>({target:centreOf(nuclei[0]),span:.8e-6})
  };
  return {views,coverage,antenna,field,width:90e-6,height:60e-6,focus:45e-6,maxZoom:5,stage,inspect,
    centre,angle,pore,guard,walls,plastids,nuclei,mitochondria,repeat,sac,membrane};
}
