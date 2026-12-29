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

// Test a disc against a filled path or a round stroke, all in the
// path's local units. A point is a disc of radius zero. Return 1 for
// full coverage, -1 for a miss and 0 when clipping may be needed.
const pathCoverage=(()=>{
  let pen;
  function stroke(path,x,y,width) {
    pen.lineWidth=width;
    return pen.isPointInStroke(path,x,y);
  }
  return function coverage(path,x,y,r=0,width=0,rule='nonzero') {
    if(!path) return 1;
    if(!pen) {
      pen=document.createElement('canvas').getContext('2d');
      pen.lineCap=pen.lineJoin='round';
    }
    if(!width) {
      if(r && stroke(path,x,y,2*r)) return 0;
      if(!pen.isPointInPath(path,x,y,rule)) return -1;
      // A Canvas stroke wider than a closed loop can collapse. Never
      // promote that small feature to a full-screen background.
      if(r && (!pen.isPointInPath(path,x-r,y,rule) || !pen.isPointInPath(path,x+r,y,rule)
        || !pen.isPointInPath(path,x,y-r,rule) || !pen.isPointInPath(path,x,y+r,rule))) return 0;
      return 1;
    }
    // Dilate to exclude misses, erode to prove full coverage.
    if(!stroke(path,x,y,width+2*r)) return -1;
    if(!r || width>2*r && stroke(path,x,y,width-2*r)) return 1;
    return 0;
  };
})();

// Layers are in paint order. Geometry and any parent clip use the same
// local units. A missing path is an unbounded background.
function layerCoverage({path,extent,clip,rule},x,y,r) {
  const hit=pathCoverage(path,x,y,r,extent,rule);
  return hit<0 || !clip ? hit : Math.min(hit,pathCoverage(clip,x,y,r));
}

// A model can supply a cheaper or analytic coverage test. For a point
// it must be exact. For a view it can always request clipping with 0.
function regionStack(layers,coverage=layerCoverage) {
  function at(x,y) {
    return layers.findLast(layer=>coverage(layer,x,y,0)>0);
  }
  function visible(x,y,r) {
    const visible=[];
    let base;
    for(let i=layers.length-1;i>=0;i--) {
      const layer=layers[i],hit=coverage(layer,x,y,r);
      if(hit<0) continue;
      visible.push(layer);
      if(hit>0) {
        base=layer;
        break;
      }
    }
    // Only the base can be drawn without its mask. An empty stack
    // leaves the parent visible, as does a stack of partial hits.
    return {layers:visible.reverse(),base};
  }
  return {at,visible};
}

// Tissue patterns are sampled in device pixels. Transform the outline
// instead of the pattern, including when a section is reflected.
function paintField(c,path,pattern,width=0) {
  if(!pattern) return;
  const m=c.getTransform(),device=new Path2D();
  device.addPath(path,m);
  c.save();c.resetTransform();
  if(width) {
    c.strokeStyle=pattern;c.lineWidth=width*Math.hypot(m.a,m.b);c.stroke(device);
  } else {
    c.fillStyle=pattern;c.fill(device);
  }
  c.restore();
}
