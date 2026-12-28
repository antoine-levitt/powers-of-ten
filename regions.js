// Displacements from a molecular hit to the projected atom centre.
// Keep the offset in metres and rotate it back through nested placements.
function atomOffset(x,y,r=.069) {
  return {x:x*1e-9,y:y*1e-9,r:r*1e-9};
}
function rotateHit(hit,{cs,sn}) {
  if(!hit.offsetAtom) return hit;
  const {x,y,r}=hit.offsetAtom;
  return {...hit,offsetAtom:{x:x*cs-y*sn,y:x*sn+y*cs,r}};
}

// A placement in the parent's coordinates. Child geometry has its own unit
// (e.g. nm inside a plastid described in µm). Canvas and picking use inverses.
function placement(x,y,phi=0,unit=1) {
  const cs=Math.cos(phi), sn=Math.sin(phi);
  return {
    x,y,phi,cs,sn,unit,
    local(x0,y0) {
      return {u:(cs*(x0-x)+sn*(y0-y))/unit, v:(cs*(y0-y)-sn*(x0-x))/unit};
    },
    world(u,v) {
      return {x:x+unit*(cs*u-sn*v),y:y+unit*(sn*u+cs*v)};
    },
    apply(ctx) {
      ctx.transform(unit*cs,unit*sn,-unit*sn,unit*cs,x,y);
    }
  };
}

// A TODO belongs to the region hit by the specimen's own geometry test.
// Keep its stable key separate from visitor-facing names and descriptions.
function modelCoverage(entries) {
  const todos=Object.entries(entries).map(([id,[level,region,note]])=>({id,level,region,note}));
  const byId=new Map(todos.map(item=>[item.id,item]));
  function at(id,level) {
    if(!id) return;
    const item=byId.get(id);
    if(!item) throw new Error('Unknown model TODO '+id);
    if(level>=item.level) return item;
  }
  // The renderer supplies the local path or stroke. Screen alignment
  // keeps the checkerboard independent of the model's rotation and units.
  let checks;
  function mark(ctx,id,level,viewport,dpr,path,width) {
    if(viewport.hideCoverage || !at(id,level)) return;
    if(!checks) {
      const tile=document.createElement('canvas');
      tile.width=tile.height=36;
      const pen=tile.getContext('2d');
      for(const [x,y] of [[0,0],[18,18],[0,18],[18,0]]) {
        pen.fillStyle=x===y ? '#eeeaff3c' : '#31274933';
        pen.fillRect(x,y,18,18);
      }
      checks=ctx.createPattern(tile,'repeat');
    }
    ctx.save();
    checks.setTransform(ctx.getTransform().inverse().scale(dpr));
    if(width) {
      ctx.lineWidth=width;ctx.strokeStyle=checks;ctx.stroke(path);
    } else {
      ctx.fillStyle=checks;ctx.fill(path);
    }
    ctx.restore();
  }
  return {todos,at,mark};
}
