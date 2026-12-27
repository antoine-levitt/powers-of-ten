function printRenderer(canvas, scene) {
  const output = canvas.getContext('2d', {alpha:false});
  const preview = document.createElement('canvas');
  const draft = preview.getContext('2d', {alpha:false});
  const {image, columns, rows, plates, contours} = scene;
  const paper = '#fff1d2';
  const fade = (x,lo,hi) => Math.min(1,Math.max(0,(x-lo)/(hi-lo)));
  const polygon = points => {
    const path = new Path2D();
    for (const [x,y] of points) path.lineTo(x,y);
    path.closePath();
    return path;
  };
  const shapes = contours.map(polygon);
  // Use the same silhouettes as stamps while thousands of dots fit on screen.
  const stamps = plates.map(({color}) => {
    const sheet = document.createElement('canvas');
    sheet.width = 8*128;
    sheet.height = 4*128;
    const c = sheet.getContext('2d');
    c.fillStyle = color;
    shapes.forEach((shape,i)=>{
      c.setTransform(56,0,0,56,128*(i%8)+64,128*Math.floor(i/8)+64);
      c.fill(shape);
    });
    return sheet;
  });
  const layer = document.createElement('canvas');
  const ink = layer.getContext('2d',{alpha:false});
  function makeProof() {
    // At low magnification reuse a single raster of the four screens.
    const bitmap = document.createElement('canvas');
    const k = 10;
    bitmap.width = columns*k;
    bitmap.height = rows*k;
    const c = bitmap.getContext('2d', {alpha:false});
    const {width:w, height:h} = bitmap;
    const pixels = c.createImageData(w,h);
    const data = pixels.data;
    const mask = new Uint8Array(w*h);
    for (let i=0; i<data.length; i+=4) {
      data[i]=255; data[i+1]=241; data[i+2]=210; data[i+3]=255;
    }
    // Rasterise small circular footprints, approximating edge coverage
    // over a one-pixel ring. Same-ink overlaps share one coverage mask.
    scene.dots.forEach((dots,p) => {
      mask.fill(0);
      for (const dot of dots) {
        const x=dot.x*k-.5, y=dot.y*k-.5, r=dot.r*k+.5;
        const x0=Math.max(0,Math.ceil(x-r)), x1=Math.min(w-1,Math.floor(x+r));
        const y0=Math.max(0,Math.ceil(y-r)), y1=Math.min(h-1,Math.floor(y+r));
        for (let j=y0; j<=y1; j++) for (let i=x0; i<=x1; i++) {
          const a = r-Math.sqrt((x-i)**2+(y-j)**2);
          if (a>0) mask[j*w+i]=Math.max(mask[j*w+i],Math.min(255,255*a));
        }
      }
      const [red,green,blue] = plates[p].color.slice(1).match(/../g).map(s=>(255-parseInt(s,16))/(255*255));
      for (let i=0; i<mask.length; i++) {
        const a = mask[i];
        if (!a) continue;
        data[i*4] *= 1-a*red;
        data[i*4+1] *= 1-a*green;
        data[i*4+2] *= 1-a*blue;
      }
    });
    c.putImageData(pixels,0,0);
    return bitmap;
  }

  function drawInk(ctx,dots,scale) {
    const canvas = ctx.canvas;
    if (scale<105 && (layer.width!==canvas.width || layer.height!==canvas.height)) {
      layer.width=canvas.width;
      layer.height=canvas.height;
    }
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    dots.forEach((list,p) => {
      if (scale<105) {
        ink.resetTransform();
        ink.fillStyle = 'white';
        ink.fillRect(0,0,layer.width,layer.height);
        ink.setTransform(ctx.getTransform());
        for (const {x,y,r,shape} of list) {
          const a=r*64/56;
          ink.drawImage(stamps[p],128*(shape%8),128*Math.floor(shape/8),128,128,x-a,y-a,2*a,2*a);
        }
        ctx.save();
        ctx.resetTransform();
        ctx.drawImage(layer,0,0);
        ctx.restore();
        return;
      }
      ctx.fillStyle = plates[p].color;
      // Use a single fill per screen so overlapping dots of the same
      // ink don't change colour.
      const path = new Path2D();
      for (const {x,y,r,shape} of list)
        path.addPath(shapes[shape],new DOMMatrix([r,0,0,r,x,y]));
      ctx.fill(path);
    });
    ctx.restore();
  }

  const ribbons = new Map();
  function drawPaper(ctx,fibres,fast = false) {
    for (const {x,y,f} of fibres) {
      ctx.save();
      ctx.transform(f.c,f.s,-f.s,f.c,x,y);
      if (!ribbons.has(f)) {
        const strands = Array.from({length:7}, (_,i) => {
          const t = (i+1)/8;
          const path = new Path2D();
          f.upper.forEach(([a,b],j) => path.lineTo(a,b*(1-t)+t*f.lower[j][1]));
          return path;
        });
        ribbons.set(f,{body:polygon(f.outline),strands});
      }
      const {body,strands} = ribbons.get(f);
      ctx.fillStyle = 'rgba(86,50,12,.14)';
      ctx.translate(.004,.006);
      ctx.fill(body);
      ctx.translate(-.004,-.006);
      ctx.fillStyle = f.tone<.35 ? '#f3ddb7' : f.tone<.63 ? '#f9e9c9' : '#fff4da';
      ctx.fill(body);
      if (!fast) {
        ctx.strokeStyle = '#9b652f50';
        ctx.lineWidth = .001;
        ctx.stroke(body);
      }
      ctx.globalAlpha = .72;
      for (let i=0; i<strands.length; i++) {
        if (fast && i%2===0) continue;  // leave fine highlights for the settled frame
        ctx.lineWidth = f.thickness * (i%2 ? .022 : .06);
        ctx.strokeStyle = i%2 ? '#91591a45' : '#ffffffa0';
        ctx.stroke(strands[i]);
      }
      ctx.restore();
    }
  }

  function paperTile() {
    const paperCanvas = document.createElement('canvas');
    paperCanvas.width = paperCanvas.height = scene.tileSize*256;
    const c = paperCanvas.getContext('2d',{alpha:false});
    c.scale(256,256);
    c.fillStyle = paper;
    c.fillRect(0,0,scene.tileSize,scene.tileSize);
    drawPaper(c,scene.tileFibres);
    const pattern = output.createPattern(paperCanvas,'repeat');
    pattern.setTransform(new DOMMatrix().scale(1/256));
    return pattern;
  }

  // Build both fixed rasters before input starts, including on narrow screens.
  const proof = makeProof();
  const tile = paperTile();
  function draw(ctx,viewport,dpr,fast) {
    const canvas = ctx.canvas;
    const {box:[x,y],scale,dots,fibres} = scene.query(viewport);
    const k = scale*dpr;
    ctx.resetTransform();
    ctx.fillStyle = paper;
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(k,0,0,k,-x*k,-y*k);
    ctx.save();
    const fibreStart = fast ? 900 : 450;
    if (scale>fibreStart) drawPaper(ctx,fibres,fast);
    if (scale>42 && scale<fibreStart+200) {
      ctx.fillStyle = tile;
      ctx.globalAlpha = fade(scale,42,180)*(1-fade(scale,fibreStart,fibreStart+200));
      ctx.fillRect(x-1,y-1,canvas.width/k+2,canvas.height/k+2);
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    ctx.rect(0,0,columns,rows);
    ctx.clip();
    const inkStart = fast ? 42 : 22;
    if (scale>inkStart) drawInk(ctx,dots,scale);
    if (scale<inkStart+14 && scale>2.8) {
      ctx.globalAlpha = 1-fade(scale,inkStart,inkStart+14);
      ctx.imageSmoothingQuality = 'low';
      ctx.drawImage(proof,0,0,columns,rows);
    }
    if (scale<7) {
      ctx.globalAlpha = 1-fade(scale,2.8,7);
      ctx.drawImage(image,0,0,columns,rows);
    }
    ctx.restore();
  }

  // Keep the camera and hit testing at full precision. Only the moving
  // image has a smaller pixel budget. Use a single scale for both axes
  // so rounding the buffer size never moves the point under the cursor.
  let settle;
  function render(viewport,dpr,moving) {
    clearTimeout(settle);
    const scale = scene.pitch/viewport.pixel;
    if (!moving || scale<=22) return draw(output,viewport,dpr,false);
    const factor = Math.min(1, Math.sqrt(320000/(canvas.width*canvas.height)));
    const w = Math.ceil(canvas.width*factor), h = Math.ceil(canvas.height*factor);
    if (preview.width!==w || preview.height!==h) {
      preview.width=w;
      preview.height=h;
    }
    draw(draft,viewport,dpr*factor,true);
    output.resetTransform();
    output.drawImage(preview,0,0,w/factor,h/factor);
    settle = setTimeout(() => draw(output,viewport,dpr,false), 75);
  }
  render.cancel = () => clearTimeout(settle);
  return render;
}
