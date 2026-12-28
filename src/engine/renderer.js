// Assemble the renderers here. A specimen supplies drawing operations to
// its parent without needing to know which wider view is displaying it.
function atlasRenderer(canvas,scene,invalidate) {
  const leaf=leafArtwork(scene,invalidate);
  const planet=planetRenderer(scene,invalidate,leaf);
  const space=spaceRenderer(scene.globe,planet,invalidate);
  function draw(ctx,v,dpr,moving) {
    if(v.site?.space) return space(ctx,v,dpr);
    if(v.site?.atom) return scene.atomic.paint(ctx,v,dpr,moving,draw);
    planet(ctx,v,dpr,moving);
  }
  function budget({pixel,plan,centre}) {
    return plan.previewBudget?.(pixel,centre) ?? (plan.raster ? 100000 : 420000);
  }
  const preview=v=>!v.site?.atom && !v.site?.space && (v.pixel<9e-6 || v.plan.raster);
  const interactive=interactiveRenderer(canvas,draw,preview,{reuse:true,budget,refine:planet.refine});
  function render(v,dpr,moving) {
    if(v.site?.atom || v.site?.space) return interactive(v,dpr,moving);
    const {min,max,site,pixel}=v;
    const centre={x:(min.x+max.x)/2,y:(min.y+max.y)/2,site};
    const plan=scene.globe.plan(centre,pixel);
    interactive({...v,plan,centre,frame:v.frame ?? plan.frame},dpr,moving);
  }
  render.drawTo=draw;
  render.cancel=()=>{
    interactive.cancel();
    planet.cancel();
    leaf.cancel();
  };
  return render;
}
