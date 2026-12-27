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
  return {todos,at};
}
