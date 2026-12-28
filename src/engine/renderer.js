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
    // A wide globe needs a clear limb. A moving regional image will
    // be replaced by native tiles as soon as the gesture settles.
    if(!plan.mix) return pixel>earthScale.overview ? 380000 : 210000;
    return plan.previewBudget?.(pixel,centre) ?? (plan.raster ? 100000 : 420000);
  }
  const preview=v=>!v.site?.atom && !v.site?.space &&
    (!v.plan.mix || v.site?.kind==='block' || v.pixel<9e-6 || v.plan.raster);
  const interactive=interactiveRenderer(canvas,draw,preview,{reuse:true,budget,refine:planet.refine});
  // Only the next nearby scene can use idle time. Changing direction
  // or leaving the scene drops the remaining work.
  let pending,lastPixel=Infinity,revision=0;
  function cancelWarm() {
    if(pending!=null) window.cancelIdleCallback(pending);
    pending=null;
  }
  function render(v,dpr,moving) {
    cancelWarm();
    const approaching=v.pixel<lastPixel;
    lastPixel=v.pixel;
    if(v.site?.atom) {
      planet.release();
      return interactive(v,dpr,moving);
    }
    // Keep at most one suggestion from this frame. No work queue, and
    // a deferred redraw cannot enqueue work for a view we've left.
    let next;
    const ahead=approaching && window.requestIdleCallback ? task=>{next ||= task;} : undefined;
    if(v.site?.space) interactive({...v,ahead},dpr,moving);
    else {
      const {min,max,site,pixel}=v;
      const centre={x:(min.x+max.x)/2,y:(min.y+max.y)/2,site};
      const plan=scene.globe.plan(centre,pixel);
      // A cached crop can bypass planet.draw entirely. Release map
      // resources even on that path, and reblend late satellite tiles.
      if(plan.mix===1) planet.release();
      interactive({...v,plan,centre,ahead,sameSite:blockCrop(site),frame:v.frame ?? plan.frame},dpr,moving);
      if(!moving && plan.worker && revision!==planet.revision) planet.refine.refresh();
      revision=planet.revision;
      ahead?.(plan.model?.anticipate?.(pixel,centre));
    }
    if(next) pending=window.requestIdleCallback(function step(deadline) {
      pending=null;
      if(deadline.timeRemaining()>=9 && next()) pending=window.requestIdleCallback(step);
    });
  }
  render.drawTo=draw;
  render.cancel=()=>{
    cancelWarm();
    interactive.cancel();
    planet.cancel();
    leaf.cancel();
  };
  return render;
}

// Zooming creates a new block site at each span. A crop stays valid
// within one lot while the roof and the people keep the same appearance.
function blockCrop(site) {
  if(site?.kind!=='block' || (site.opening!==0 && site.opening!==1) ||
      (site.anatomy && site.anatomy!==1)) return null;
  return old=>old?.kind==='block' && old.x===site.x && old.y===site.y &&
    old.opening===site.opening && old.anatomy===site.anatomy;
}
