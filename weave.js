// A crossing is determined by the two yarn colours and which one is on top.
// Rasterise the two possible relief patterns once per level, then tint them.
function clothRenderer(canvas,scene) {
  const {columns,rows,origin,warp,weft,warpAbove,palette,radius,phase,winding,repeat} = scene;
  const output = canvas.getContext('2d',{alpha:false});
  const colours = palette.map(({color})=>color.slice(1).match(/../g).map(s=>parseInt(s,16)));
  const gap = [34,25,24];
  const tau = 2*Math.PI;
  const clamp = x => Math.max(0,Math.min(1,x));

  function relief(n,vertical) {
    const depth = new Float32Array(n*n);
    const yarn = new Uint8Array(n*n);
    const curve = new Float32Array(n), light = new Float32Array(n);
    const angles = new Float32Array(n), rim = new Float32Array(n);
    const coords = new Float32Array(n), turn = new Float32Array(n);
    for(let i=0;i<n;i++) {
      const u = coords[i] = (i+.5)/n-.5;
      const t = u/radius;
      turn[i] = winding(u);
      curve[i] = Math.cos(Math.PI*u);
      light[i] = Math.sqrt(Math.max(0,1-t*t));
      angles[i] = Math.abs(t)<1 ? phase(u) : 0;
      rim[i] = clamp((Math.abs(u)-radius+.12)/.12);
    }
    // A ridge of light and a fine dark valley between each pair of fibres.
    const texture = new Float32Array(4096);
    for(let i=0;i<texture.length;i++) {
      const a = i/texture.length;
      const groove = Math.exp(-180*Math.min(a,1-a)**2);
      const sheen = Math.exp(-110*(a-.31)**2);
      texture[i] = .79+.28*Math.sin(a*Math.PI)+.105*Math.cos((a-.34)*tau)-.20*groove+.12*sheen;
      if (n>96) texture[i] += .026*Math.sin(9*tau*a)+.02*Math.sin(13*tau*a+.5);
    }
    // The helical phase separates into a row and a column. Use the
    // sine addition formula so the two million texels only need products.
    const tint=Array.from({length:4},(_,i)=>1+.067*Math.sin(i*Math.PI/2+.63));
    const sin=Float64Array.from(angles,a=>.047*Math.sin(2*tau*a));
    const cos=Float64Array.from(angles,a=>.047*Math.cos(2*tau*a));
    function along(sign) {
      const phase=Float64Array.from(coords,(u,i)=>tau*(u+sign*2*turn[i]));
      return {sin:phase.map(Math.sin),cos:phase.map(Math.cos)};
    }
    const verticalLight=along(-1),horizontalLight=along(1);
    for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
      const idx = x+y*n;
      const onWarp = light[x]>0, onWeft = light[y]>0;
      if (!onWarp && !onWeft) continue;
      const v = onWarp && (!onWeft || vertical);
      const above = v===vertical;
      const u = v ? x : y, s = v ? y : x;
      const a = angles[u] - (v ? turn[s] : -turn[s]);
      const stripe = texture[Math.floor(a*4096)&4095];
      const variation = tint[Math.floor(a)&3];
      const round = .47+.60*light[u]-.30*coords[u];
      const lift = above ? .79+.34*curve[s] : .79-.32*curve[s]-.27*(1-rim[s]);
      const axial = v ? verticalLight : horizontalLight;
      const glint = 1+sin[u]*axial.cos[s]+cos[u]*axial.sin[s];
      depth[idx] = round*lift*stripe*variation*glint;
      yarn[idx] = v ? 1 : 2;
    }
    return {depth,yarn};
  }

  const crossingKey=(i,j)=>(warp[i]*colours.length+weft[j])*2+Number(warpAbove(i,j));
  function crossings(n,limit) {
    const cache = new Map(), patterns = [relief(n,false),relief(n,true)];
    return (i,j) => {
      const a = warp[i], b = weft[j], parity = +warpAbove(i,j);
      const key = crossingKey(i,j);
      if (cache.has(key)) return cache.get(key);
      const {depth,yarn} = patterns[parity];
      const tile = document.createElement('canvas');
      tile.width = tile.height = n;
      const c = tile.getContext('2d',{alpha:false});
      const pixels = c.createImageData(n,n);
      const rgb = pixels.data;
      const dyes = [gap,colours[a],colours[b]];
      for(let k=0;k<depth.length;k++) {
        const col = dyes[yarn[k]], l = yarn[k] ? depth[k] : 1;
        const sheen = Math.max(0,l-1)*65;
        rgb[4*k] = col[0]*l+sheen;
        rgb[4*k+1] = col[1]*l+sheen;
        rgb[4*k+2] = col[2]*l+sheen;
        rgb[4*k+3] = 255;
      }
      c.putImageData(pixels,0,0);
      if (cache.size>=limit) cache.delete(cache.keys().next().value);
      cache.set(key,tile);
      return tile;
    };
  }

  // Every smaller swatch is an area average of the next larger one.
  // Filtering each 2x step keeps thin ridges from aliasing into bright dots.
  function halfSize(image) {
    const dst=document.createElement('canvas');
    dst.width=image.width/2;
    dst.height=image.height/2;
    dst.getContext('2d',{alpha:false}).drawImage(image,0,0,dst.width,dst.height);
    return dst;
  }
  // At overview scale we need every colour pair, but only at 192 px
  // and below. Cache reductions by colour, independently of eviction of
  // their larger parents. At close range only a few crossings are visible.
  function reduced(source) {
    const cache=new Map();
    return (i,j)=>{
      const key=crossingKey(i,j);
      if(!cache.has(key)) cache.set(key,halfSize(source(i,j)));
      return cache.get(key);
    };
  }
  const fine = crossings(384,16), medium = reduced(fine);
  const small = reduced(medium), tiny = reduced(small);
  const patch = reduced(tiny);
  const proof=document.createElement('canvas');
  proof.width=proof.height=repeat*24;
  const g=proof.getContext('2d',{alpha:false});
  for(let j=0;j<repeat;j++) for(let i=0;i<repeat;i++)
    g.drawImage(patch(i,j),i*24,j*24);
  const swatches=[];
  for(let image=proof;image.width>=repeat*3;image=halfSize(image)) {
    swatches.push({pattern:output.createPattern(image,'repeat'),pitch:image.width/repeat});
  }
  const ox = origin.x-.5, oy = origin.y-.5;
  function repeatSwatch(ctx,x,y,k,alpha) {
    const {pattern,pitch}=swatches.find(s=>s.pitch<=1.5*k) ?? swatches.at(-1);
    pattern.setTransform(new DOMMatrix([k/pitch,0,0,k/pitch,(ox-x)*k,(oy-y)*k]));
    ctx.fillStyle=pattern;
    ctx.globalAlpha=alpha;
    ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
    ctx.globalAlpha=1;
  }
  const close=crossings(1024,6);

  const cutaway = cutawayRenderer(output,scene);

  function highlight(ctx,{index,vertical},x,y,k,dpr) {
    // In this frame the selected thread runs down the y axis.
    ctx.save();
    if (vertical) ctx.translate((index+origin.x-x)*k,(origin.y-y)*k);
    else ctx.transform(0,1,1,0,(origin.x-x)*k,(index+origin.y-y)*k);
    const length = vertical ? rows : columns;
    const start = vertical ? y-origin.y : x-origin.x;
    const end = start+(vertical ? ctx.canvas.height : ctx.canvas.width)/k;
    const r = radius*k;
    const shade = new Path2D(), hidden = new Path2D(), outline = new Path2D();
    shade.rect(-(rows+columns)*k,-k,2*(rows+columns)*k,(length+2)*k);
    for(let i=Math.max(0,Math.floor(start));i<=Math.min(length,Math.ceil(end));i++) {
      if (warpAbove(index,i)===vertical) {
        const a = (i-1+radius)*k, b = (i+1-radius)*k;
        shade.rect(-r,a,2*r,b-a);
        outline.rect(-r,a,2*r,b-a);
      } else {
        hidden.moveTo(0,i*k-r);
        hidden.lineTo(0,i*k+r);
      }
    }
    ctx.fillStyle = 'rgba(5,16,29,.68)';
    ctx.fill(shade,'evenodd');
    ctx.strokeStyle = '#fff7d4';
    ctx.lineWidth = 1.4*dpr;
    ctx.stroke(outline);
    ctx.setLineDash([4*dpr,4*dpr]);
    ctx.lineWidth = 2*dpr;
    ctx.stroke(hidden);
    ctx.restore();
  }
  function draw(ctx,viewport,dpr,trace) {
    const canvas=ctx.canvas;
    const {x,y,right,bottom,scale} = scene.query(viewport);
    const k = scale*dpr;
    ctx.resetTransform();
    ctx.fillStyle = '#221918';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.save();
    ctx.beginPath();
    const l=Math.max(0,-x*k), t=Math.max(0,-y*k);
    ctx.rect(l,t,Math.min(canvas.width,(columns-x)*k)-l,Math.min(canvas.height,(rows-y)*k)-t);
    ctx.clip();
    const px = i => Math.round((i+ox-x)*k);
    const py = j => Math.round((j+oy-y)*k);
    const start = 32;
    if(scale>start && viewport.pixel>Math.pow(10,.5)*1e-9) {
      const tile = scale>640 ? close :
                   k>250 ? fine : k>125 ? medium : k>63 ? small : tiny;
      const i0 = Math.max(0,Math.floor(x-ox)), i1 = Math.min(columns+1,Math.ceil(right-ox));
      const j0 = Math.max(0,Math.floor(y-oy)), j1 = Math.min(rows+1,Math.ceil(bottom-oy));
      for(let j=j0;j<j1;j++) for(let i=i0;i<i1;i++) {
        ctx.drawImage(tile(i,j),px(i),py(j),px(i+1)-px(i),py(j+1)-py(j));
      }
    }
    if(scale<start+15) repeatSwatch(ctx,x,y,k,clamp((start+15-scale)/15));
    cutaway(ctx,viewport,dpr,trace);
    if (trace && trace.kind!=='chain' && viewport.pixel>1.3e-7) highlight(ctx,trace,x,y,k,dpr);
    ctx.restore();
  }
  return interactiveRenderer(canvas,draw,v=>v.pixel<1.5e-7);
}
