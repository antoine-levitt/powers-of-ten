// Dev check. Compare one field with a mosaic of four subfields at twice
// the sampling rate. Coordinates and pixel size are in metres.
async function checkContinuity({id='cloth',x,y,side=192,
    pixel,steps=32,keepImages=false}={}) {
  const entry=specimens[id];
  const scene=entry.scene ? {...entry.scene} : await entry.make();
  x ??= scene.width/2;
  y ??= scene.height/2;
  pixel ??= scene.width/1366;
  const surface=(n)=>{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=n;
    return canvas.getContext('2d',{alpha:false,willReadFrequently:true});
  };
  const ctx=surface(side), mosaic=surface(2*side), half=surface(side);
  const fallback=entry.draw?.drawTo ? null : entry.renderer(ctx.canvas,scene);
  const draw=entry.draw?.drawTo;
  const render=(left,top,pixel)=>{
    const min={x:left,y:top}, max={x:left+side*pixel,y:top+side*pixel};
    if(draw) draw(ctx,{min,max,pixel},1);
    else fallback({min,max,pixel},1,false);
  };
  const samples=[];
  for(let n=0;n<=steps;n++){
    const z=steps ? (scene.maxZoom ?? 3)*n/steps : 0;
    const px=pixel*10**-z, span=side*px;
    const left=x-span/2, top=y-span/2;
    render(left,top,px);
    const coarse=ctx.getImageData(0,0,side,side);
    for(let i=0;i<2;i++) for(let j=0;j<2;j++) {
      render(left+i*span/2,top+j*span/2,px/2);
      mosaic.drawImage(ctx.canvas,i*side,j*side);
    }
    half.drawImage(mosaic.canvas,0,0,side,side);
    const fine=half.getImageData(0,0,side,side);
    let absolute=0;
    const bias=[0,0,0];
    for(let i=0;i<coarse.data.length;i+=4) for(let j=0;j<3;j++){
      const delta=fine.data[i+j]-coarse.data[i+j];
      absolute+=Math.abs(delta);
      bias[j]+=delta;
    }
    const error=absolute/(side*side*3);
    const drift=Math.max(...bias.map(Math.abs))/(side*side);
    const row={z,error,drift};
    if(keepImages) Object.assign(row,{coarse,fine});
    samples.push(row);
    if(n%4===0) await new Promise(requestAnimationFrame);
  }
  fallback?.cancel();
  return samples;
}
