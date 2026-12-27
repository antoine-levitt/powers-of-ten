// Physical model of one imaginary print. Local unit = screen pitch.
function makePrint(image) {
  const pitch = 400e-6, width = 384, height = 256;
  const plates = [
    ['Yellow',  '#ffdf16',  0],
    ['Magenta', '#fb334f', 75],
    ['Cyan',    '#00a2c2', 15],
    ['Black',   '#152639', 45]
  ].map(([name, color, angle]) => ({
    name, color, c:Math.cos(angle*Math.PI/180), s:Math.sin(angle*Math.PI/180)
  }));

  // Average the illustration near each screen centre. The separations are
  // chosen for colour and contrast, not calibrated for a particular press.
  const source = document.createElement('canvas');
  source.width = 2*width;
  source.height = 2*height;
  const ctx = source.getContext('2d');
  ctx.drawImage(image, 0, 0, source.width, source.height);
  const rgb = ctx.getImageData(0,0,source.width,source.height).data;
  function separation(x, y, plate) {
    const i = 4 * (Math.floor(x*2) + source.width * Math.floor(y*2));
    const r = Math.min(1,rgb[i]/255), g = Math.min(1,rgb[i+1]/241), b = Math.min(1,rgb[i+2]/210);
    const k = (1 - Math.max(r,g,b)) ** 1.32;
    const amount = [(1-b-.8*k-.57*(1-g-k))/.95, (1-g-.92*k-.31*(1-r-k))/.82, 1-r-.91*k, k][plate];
    return Math.max(0, Math.min(1, amount));
  }

  function random(seed) {
    return () => {
      seed = Math.imul(1664525, seed) + 1013904223 | 0;
      return (seed >>> 0) / 4294967296;
    };
  }
  // Dot contours are reused at all resolutions, including point queries.
  const rand = random(101);
  const contours = Array.from({length:32}, () => {
    const radii = Array.from({length:16}, () => .93 + .14*rand());
    return Array.from({length:128}, (_,i) => {
      const t = 2*Math.PI*i/128, j = i>>3, f = (i%8)/8;
      const r = radii[j]*(1-f) + radii[(j+1)%16]*f + .038*(rand()-.5);
      return [r*Math.cos(t), r*Math.sin(t)];
    });
  });
  // Keep the four halftone screens in packed bins. Only expand visible
  // dots into objects and construct identifiers when a dot is inspected.
  const size=8, stride=width/size;
  const bins=Array.from({length:stride*height/size},()=>plates.map(()=>[]));
  plates.forEach(({s,c}, p) => {
    for (let j = Math.floor(-s*width)-1; j <= c*height+1; j++) {
      for (let i = -1; i <= c*width+s*height+1; i++) {
        const u = i+.5 + .043*(rand()-.5), v = j+.5 + .043*(rand()-.5);
        const x = c*u-s*v, y = s*u+c*v;
        if (x<0 || y<0 || x>=width || y>=height) continue;
        const a = separation(x,y,p);
        if (a < .012) continue;
        const r = Math.sqrt(a/Math.PI) + .09 * Math.max(0,(a-.78)/.22)**2;
        bins[Math.floor(x/size)+stride*Math.floor(y/size)][p].push(x,y,r,i,j);
      }
    }
    for(const bin of bins) bin[p]=new Float64Array(bin[p]);
  });
  source.width=source.height=0;

  function forEachDot(plate,visit) {
    for(const bin of bins) {
      const list=bin[plate];
      for(let d=0;d<list.length;d+=5) visit(list[d],list[d+1],list[d+2]);
    }
  }

  // Bin by centre. A one-pitch margin includes all crossing dots.
  function near(x0,y0,x1,y1) {
    const found = plates.map(() => []);
    for (let j = Math.max(0, Math.floor((y0-1)/size)); j <= Math.min(height/size-1, Math.floor((y1+1)/size)); j++)
      for (let i = Math.max(0,Math.floor((x0-1)/size)); i <= Math.min(stride-1,Math.floor((x1+1)/size)); i++)
        bins[i+j*stride].forEach((list,p) => {
          for(let offset=0;offset<list.length;offset+=5) {
            const x=list[offset],y=list[offset+1];
            if(x<x0-1 || x>x1+1 || y<y0-1 || y>y1+1) continue;
            const col=list[offset+3],row=list[offset+4];
            const shape=(Math.imul(col,373)^Math.imul(row,71)^(p*13))&31;
            found[p].push({x,y,r:list[offset+2],shape,col,row});
          }
        });
    return found;
  }

  // Fibre ribbons. Repeat a 3.2 mm square, including fibres crossing its edges.
  const fibres = Array.from({length:640}, (_,id) => {
    const angle = rand()*Math.PI, length = 1.1 + 3.3*rand(), thickness = .033+.05*rand();
    const arc = .42*(rand()-.5), wave = .04*rand(), phase = 7*rand();
    const upper = [], lower = [];
    for (let i=0; i<=48; i++) {
      const t = i/48, x = (t-.5)*length;
      const y = arc*Math.sin(t*Math.PI)+wave*Math.sin(10*t+phase);
      const w = .5*thickness*(.9+.2*rand())*Math.min(1,12*t,12*(1-t));
      upper.push([x,y-w]);
      lower.push([x,y+w]);
    }
    return {id,x:rand()*size,y:rand()*size,c:Math.cos(angle),s:Math.sin(angle),length,thickness,
            tone:rand(),upper,lower,outline:upper.concat(lower.slice().reverse())};
  });
  function fibresIn(x0,y0,x1,y1) {
    const visible = [];
    for (let j = Math.floor((y0-3)/size); j <= Math.floor((y1+3)/size); j++)
      for (let i = Math.floor((x0-3)/size); i <= Math.floor((x1+3)/size); i++)
        for (const f of fibres) {
          const x = f.x+i*size, y = f.y+j*size;
          const dx = Math.abs(f.c)*f.length/2 + .32, dy = Math.abs(f.s)*f.length/2 + .32;
          if (x+dx<x0 || x-dx>x1 || y+dy<y0 || y-dy>y1) continue;
          visible.push({x,y,f});
        }
    return visible;
  }

  function inside(points,x,y) {
    let hit = false;
    for (let i=0,j=points.length-1; i<points.length; j=i++) {
      const [a,b] = points[i], [u,v] = points[j];
      if ((b>y)!=(v>y) && x < (u-a)*(y-b)/(v-b)+a) hit = !hit;
    }
    return hit;
  }
  function inspect(point) {
    const x = point.x/pitch, y = point.y/pitch;
    const layers = [];
    if (x>=0 && y>=0 && x<width && y<height) {
      near(x,y,x,y).forEach((list,p) => {
        const hit = list.find(d => inside(contours[d.shape],(x-d.x)/d.r,(y-d.y)/d.r));
        if (hit) layers.push({...plates[p],id:p+'-'+hit.col+'-'+hit.row, diameter:Math.round(2*hit.r*pitch*1e6)});
      });
    }
    const fibre = fibresIn(x,y,x,y).reverse().find(({x:a,y:b,f}) =>
      inside(f.outline, (x-a)*f.c+(y-b)*f.s, (y-b)*f.c-(x-a)*f.s));
    const title = layers.length>1 ? 'Overlapping inks' : layers.length ? layers[0].name+' ink' : fibre ? 'Paper fibre' : 'Paper';
    const ink = layers.length ? layers.map(l=>l.name+' dot ≈ '+l.diameter+' µm across.').join(' ') : 'No ink covers this point.';
    const paper = fibre ? 'Fibre width ≈ '+Math.round(fibre.f.thickness*pitch*1e6)+' µm.' : 'No individual fibre is drawn here.';
    const topic=layers.length>1 ? 'overlap' : layers.length ? 'ink'+layers[0].name : fibre ? 'paperFibre' : 'paper';
    return {title,topic,layers,observation:ink+' '+paper};
  }
  function query({min,max,pixel}) {
    const box = [min.x/pitch,min.y/pitch,max.x/pitch,max.y/pitch];
    const scale = pitch/pixel;
    return {box,scale,dots:scale>22 ? near(...box) : null, fibres:scale>450 ? fibresIn(...box) : null};
  }
  function labelAt(point,pixel) {
    // At low magnification the screen dots and paper are unresolved.
    if(pitch/pixel<6) return;
    const {title}=inspect(point);
    if(title==='Paper' || (title==='Paper fibre' && pitch/pixel<100)) return;
    return title;
  }
  const context=camera=>({title:pitch/camera.pixel<6 ? 'Ink on paper' : 'Halftone print',topic:'halftone'});
  return {context,labelAt,width:width*pitch, height:height*pitch, focus:.613*width*pitch, query, inspect,
          tileSize:size, tileFibres: fibresIn(0,0,size,size), image, pitch, plates, contours, forEachDot, columns:width, rows:height};
}
