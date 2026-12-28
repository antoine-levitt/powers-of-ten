// Use the very same map projection, sampler and city geometry as the
// synchronous renderer. The offline build inlines these dependencies.
importScripts('../engine/detail.js?v=92b0bd81cba6','terrain.js?v=424d373ed92e','desert.js?v=dfd3d07608a9','city.js?v=af9410935caa','roads.js?v=e851b236cf7f','landscape.js?v=8a7f575539c1','earth.js?v=a3687e15177f');

let land,job;
const channel=new MessageChannel();
channel.port1.onmessage=()=>{
  if(!job) return;
  const {id,bounds,row,data}=job,{w,h,y0,dy}=bounds;
  const deadline=performance.now()+6;
  do {
    const j=job.j++;
    row(data,j,y0+(j+.5)*dy);
    if(job.j===h) {
      postMessage({id,w,h,data,final:!job.next},[data.buffer]);
      job=job.next?.();
      if(!job) return;
      break;
    }
  } while(performance.now()<deadline);
  // Yield between batches so another request can replace an old view.
  channel.port2.postMessage(null);
};
self.onmessage=({data})=>{
  if(data.origin) {
    const globe=earthProjection(data.origin);
    land=landscapes(globe,decodeCover(data.cover),globe.position(...fieldSite),data.stalk,cityScene(globe));
    return;
  }
  if(data.cancel) {
    job=null;
    return;
  }
  const {id,centre,width,height,spanX,spanY,pixel}=data;
  const passes=mapQuality.passes(pixel,width,height);
  function pass() {
    const {limit,quick}=passes.shift();
    const bounds=terrain.bounds(centre,pixel,width,height,spanX,spanY,limit);
    const row=land.prepare(bounds,centre,quick);
    return {id,bounds,row,data:new Uint8ClampedArray(4*bounds.w*bounds.h),j:0,
      next:passes.length ? pass : null};
  }
  if(!job) channel.port2.postMessage(null);
  job=pass();
};
