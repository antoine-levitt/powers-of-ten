// Rebuild the two distant views of the epidermis after changing its
// geometry. This uses the same browser code as the live atlas.
const {chromium}=require('playwright-core');
const {writeFileSync,readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  try {
    const page=await browser.newPage();
    await page.goto(pathToFileURL(__dirname+'/index.html').href+'#cloth');
    if(!process.argv.includes('--preview-only')) {
      const data=await page.evaluate(async src=>{
        const img=new Image();
        img.src=src;
        await img.decode();
        const model=makeLeaf(img);
        const {relief,tissue}=leafRenderer(document.createElement('canvas'),model).plates();
        return {relief:relief.toDataURL('image/webp',.7),tissue:tissue.toDataURL('image/webp',.48)};
      },'data:image/webp;base64,'+readFileSync(__dirname+'/blade.webp','base64'));
      for(const [name,url] of Object.entries(data))
        writeFileSync(__dirname+'/'+name+'.webp',Buffer.from(url.split(',')[1],'base64'));
    }
    // A single low-resolution sheet keeps both zoom transitions usable
    // while the requested full-size repeat is still in flight.
    const preview=await page.evaluate(async sources=>{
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
      return c.toDataURL('image/webp',.65);
    },['relief','tissue'].map(name=>'data:image/webp;base64,'+readFileSync(__dirname+'/'+name+'.webp','base64')));
    writeFileSync(__dirname+'/epidermis-preview.webp',Buffer.from(preview.split(',')[1],'base64'));
  } finally {await browser.close();}
})();
