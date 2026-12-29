// A single worker owns one overscanned landscape at a time.
function landscapeRefinement(globe,satellite) {
  let worker,failed=false,receive,refresh,sequence=0;
  function accepts(v) {
    return !failed && !!window.Worker && !!v.plan?.worker;
  }
  function stop() {
    receive=refresh=null;
    worker?.terminate();
    worker=null;
  }
  function fail() {
    failed=true;
    const fallback=receive;
    stop();
    fallback?.(null);
  }
  function start(v,width,height,show) {
    if(!worker) {
      const url='src/earth/land-worker.js?v=ae56b8b59d06';
      try {
        worker=new Worker(url);
        worker.onerror=fail;
        worker.onmessage=({data:{id,w,h,data,final}})=>{
          if(receive && id===sequence) receive(new ImageData(data,w,h),final);
        };
        worker.postMessage({origin:globe.origin,cover:coverRuns,stalk:globe.land.stalk});
      } catch {
        fail();
        return;
      } finally {
        if(url.startsWith('blob:')) URL.revokeObjectURL(url);
      }
    }
    const {min,max,pixel}=v;
    const centre={x:(min.x+max.x)/2,y:(min.y+max.y)/2};
    // Both layers are opaque. Drawing the satellite image last with
    // complementary opacity preserves the blend on every worker pass.
    const alpha=1-v.plan.mix;
    const overlay=alpha ? ctx=>{
      ctx.save();
      ctx.globalAlpha=alpha;
      satellite(ctx,centre,pixel,(max.x-min.x)/ctx.canvas.width);
      ctx.restore();
    } : null;
    receive=(image,final)=>{
      // A tile can finish decoding after the final terrain pass. Keep
      // that pass only during the blend to recompose without resampling.
      if(overlay && image) refresh=()=>show(image,overlay,final);
      show(image,overlay,final);
    };
    worker.postMessage({id:++sequence,centre,width,height,pixel,spanX:max.x-min.x,spanY:max.y-min.y});
    return ()=>{
      receive=refresh=null;
      worker?.postMessage({cancel:true});
    };
  }
  // Translating a curved projection is only an approximation.
  const reproject=v=>globe.curvature(v.pixel)>0;
  return {accepts,start,stop,reproject,refresh:()=>refresh?.()};
}
