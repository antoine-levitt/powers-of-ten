// Orthorhombic polyethylene. Local coordinates in nm. See README for sources.
function polyethylene({origin,pitch,radius,twist,count}) {
  // 300 K fractional coordinates (neutron diffraction on deuterated PE)
  // and room-temperature c from Table 2 of Kurita et al., ACS Omega 2018.
  const a=.7417, b=.4939, c=.2534;
  const sites = [
    {element:'C', x:.040*a, y:.061*b, radius:.040},
    {element:'H', x:.185*a, y:.023*b, radius:.022},
    {element:'H', x:.015*a, y:.278*b, radius:.022}
  ];
  const fibril = 30*b, bundle = 24*fibril;
  const slope = radius*twist*2*Math.PI/count;
  const cos = 1/Math.hypot(1,slope), sin = slope*cos;
  // Rigid in-plane axes approximate the tangent of the twisted fibres.
  // Fix one frame to each yarn so that moving the camera never re-seeds it.
  function frame(point,thread) {
    const {index,vertical} = thread;
    const dx = (point.x - pitch*(origin.x+(vertical?index:0)))*1e9;
    const dy = (point.y - pitch*(origin.y+(vertical?0:index)))*1e9;
    const cs = vertical ? cos : sin, sn = vertical ? sin : -cos;
    return {u:cs*dx-sn*dy, v:sn*dx+cs*dy, cs,sn};
  }

  // A single row of chains along b. Invert successive CH₂ groups about
  // the chain axis. Use an oblique projection (y + 0.55x, z + 0.49x) to separate
  // the two H sites while leaving the spacing of chain centres unchanged.
  function group(j) {
    const sign = j%2===0 ? 1 : -1;
    return sites.map(site => {
      const x = sign*site.x, y = sign*site.y, z = (j+.5)*c/2;
      return {...site,x,y,z,u:b/2+y+.55*x,v:z+.49*x};
    });
  }
  const groups = [group(0),group(1)];
  const distance = (p,q) => Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
  const bonds = [[0,1],[0,2],[0,3]];
  function pick(u,v) {
    const chain = Math.floor(u/b);
    const x = u-chain*b, y = v-Math.floor(v/c)*c;
    // Spheres occlude all sticks, including a bond from the preceding repeat.
    for (const atoms of groups) for (const atom of atoms) {
      if (Math.hypot(x-atom.u,y-atom.v)<=atom.radius) return {atom,chain};
    }
    for (let j=-1;j<=1;j++) {
      const atoms = [...group(j),group(j+1)[0]];
      for (const [i,k] of bonds) {
        const p = atoms[i], q = atoms[k], du=q.u-p.u, dv=q.v-p.v;
        const t = ((x-p.u)*du+(y-p.v)*dv)/(du*du+dv*dv);
        if(t>=0 && t<=1 && Math.hypot(x-p.u-t*du,y-p.v-t*dv)<.009)
          return {bond:'C–'+q.element,length:distance(p,q),chain};
      }
    }
    return {chain};
  }
  const stages = ['Woven cloth','Filaments','Fibril bundles','Microfibrils','Polymer chains','C and H · ball-and-stick'];
  function stage(pixel) {
    const nm = pixel*1e9;
    return nm>130 ? 0 : nm>21 ? 1 : nm>2.8 ? 2 : nm>.078 ? 3 : nm>.014 ? 4 : 5;
  }
  function inspect(point,thread,level) {
    const {u,v} = frame(point,thread);
    const index = Math.floor(u/fibril);
    const number = 1+((index%24)+24)%24;
    const layer = {name:thread.name+' · fibre '+thread.fibre,color:thread.color};
    const trace = level>=4 ? {kind:'chain',label:'Show chain repeat',stop:'Hide repeat',chain:Math.floor(u/b),
      repeat:Math.floor(v/c),vertical:thread.vertical,index:thread.index} : null;
    const result = (title,description) => ({title,description,trace,layers:[layer]});
    if (level===1) return result('Polyethylene fibre','This synthetic filament follows the twist of the yarn. Zoom in to see bundles of smaller strands running along it.');
    if (level===2) return result('Fibril bundle','In this cutaway we group 24 microfibrils into a band about 356 nm wide. The grouping and colours are illustrative.');
    if (level===3) return result('Microfibril '+number,'This 14.8 nm band contains aligned polymer chains. Real fibres also have disordered regions. Here we show the ordered structure.');
    const {atom,bond,length,chain} = pick(u,v);
    const row = 'Chain '+(1+((chain%30)+30)%30)+' of 30 in this row. ';
    if (level===4) return result('Polyethylene chain',row+'A carbon backbone carries two hydrogens per carbon. The pattern repeats every 2.534 Å along the chain.');
    if (atom) {
      const carbon = atom.element==='C';
      return result(carbon?'Carbon · C':'Hydrogen · H',row+(carbon?
        'This carbon bonds to two neighbouring carbons and two hydrogens. The dark spheres form the backbone.':
        'This hydrogen bonds to one carbon. Its position comes from a measurement on deuterated polyethylene.'));
    }
    if (bond) return result(bond+' bond','The 3D distance between nuclei is about '+(length*10).toFixed(2)+' Å. Projection changes the apparent length on screen.');
    return result('Between atoms','The spheres mark atomic sites in a single row of chains. Their outlines are a drawing convention. Electron density is not shown.');
  }
  return {a,b,c,sites,groups,group,distance,bonds,frame,pick,stage,stages,inspect,fibril,bundle};
}
