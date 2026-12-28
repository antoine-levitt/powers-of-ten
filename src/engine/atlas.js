// One scene serves all routes. Each wrapper extends the same coordinate,
// inspection and navigation interfaces with its own local frames.
async function makeAtlas(signal) {
  const [thumbnail,overview]=await Promise.all([
    loadImage('assets/leaf/thumbnail.webp?v=0f90ebcfad76',signal),
    loadImage('assets/earth/overview.webp?v=c3cb50af6a22',signal)
  ]);
  const maps={
    thumbnail,
    preview:'assets/leaf/epidermis-preview.webp?v=b17565454ea9',
    relief:'assets/leaf/relief.webp?v=37cc3e5d5d3b',
    tissue:'assets/leaf/tissue.webp?v=b06bb3aaaeab'
  };
  const leaf={...makeLeaf(),maps};
  const earth=onEarth(forestFloor(leaf),overview);
  return withAtoms(solarSystem(earth));
}

// Share decoded images across the globe, leaf and deep-sky renderers.
// A cancelled request must never populate the cache with a stale bitmap.
const images=pixelCache(48*1024*1024);
async function loadImage(src,signal) {
  const cached=images.get(src);
  if(cached) return cached;
  let image;
  if(typeof createImageBitmap==='function' && location.protocol!=='file:') {
    // Decode directly into the drawable bitmap. Going through an <img>
    // first can retain a second decoded copy in the browser's image cache.
    const response=await fetch(src,{signal});
    if(!response.ok) throw new Error('Image request failed ('+response.status+')');
    image=await createImageBitmap(await response.blob());
  } else {
    image=new Image();
    const stop=()=>image.removeAttribute('src');
    signal?.addEventListener('abort',stop,{once:true});
    try {
      image.src=src;
      await image.decode();
    } finally {
      signal?.removeEventListener('abort',stop);
    }
  }
  if(signal?.aborted) {
    image.close?.();
    throw signal.reason;
  }
  images.put(src,image);
  return image;
}
