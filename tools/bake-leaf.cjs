// Rebuild the two distant views of the epidermis after changing its
// geometry. This uses the same browser code as the live atlas.
const {chromium}=require('playwright-core');
const {writeFileSync,readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  try {
    const page=await browser.newPage();
    await page.goto(pathToFileURL(__dirname+'/../index.html').href+'#leaf');
    if(!process.argv.includes('--preview-only')) {
      const data=await page.evaluate(()=>{
        const model=makeLeaf();
        const {relief,tissue}=leafArtwork(model).plates();
        return {relief:relief.toDataURL('image/webp',.7),tissue:tissue.toDataURL('image/webp',.48)};
      });
      for(const [name,url] of Object.entries(data))
        writeFileSync(__dirname+'/../assets/leaf/'+name+'.webp',Buffer.from(url.split(',')[1],'base64'));
    }
    // A single low-resolution sheet keeps both zoom transitions usable
    // while the requested full-size repeat is still in flight.
    const [preview,thumbnail]=await page.evaluate(async sources=>{
      const c=document.createElement('canvas');
      c.width=624;c.height=2*528;
      const ctx=c.getContext('2d');
      ctx.imageSmoothingQuality='high';
      for(const [i,src] of sources.entries()) {
        const image=new Image();
        image.src=src;
        await image.decode();
        ctx.drawImage(image,0,i*528,624,528);
      }
      const small=document.createElement('canvas');
      small.width=c.width/4;small.height=c.height/4;
      const pen=small.getContext('2d');
      pen.imageSmoothingQuality='high';
      pen.drawImage(c,0,0,small.width,small.height);
      return [c,small].map(tile=>tile.toDataURL('image/webp',.65));
    },['relief','tissue'].map(name=>'data:image/webp;base64,'+readFileSync(__dirname+'/../assets/leaf/'+name+'.webp','base64')));
    writeFileSync(__dirname+'/../assets/leaf/thumbnail.webp',Buffer.from(thumbnail.split(',')[1],'base64'));
    writeFileSync(__dirname+'/../assets/leaf/epidermis-preview.webp',Buffer.from(preview.split(',')[1],'base64'));
  } finally {await browser.close();}
})();
