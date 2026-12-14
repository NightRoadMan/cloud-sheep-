import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
await build({absWorkingDir:process.cwd(),entryPoints:['src/main.js'],bundle:true,minify:true,outfile:'app.js'})
const app=readFileSync('app.js','utf8')
const hash=data=>createHash('sha256').update(data).digest('hex').slice(0,12)
const cover='cloud-sheep.jpg'
const html=readFileSync('src/index-template.html','utf8')
  .replaceAll(cover,cover+'?v='+hash(readFileSync(cover)))
  // The loading screen must work even while the network is stalled.
  .replace(/url\((loader(?:-cloud)?\.webp)\)/g,(_,name)=>
    'url(data:image/webp;base64,'+readFileSync('src/'+name).toString('base64')+')')
const version=hash(html+app+hash(readFileSync('meadow.png'))+hash(readFileSync('vapor.png')))
const boot=`<script defer src="app.js?v=${version}" onerror="loadFailed()"></script>
<script>
(()=>{
  const current='${version}'
  let last=-Infinity
  async function check(){
    if(document.hidden||performance.now()-last<15000)return
    last=performance.now()
    try{
      const r=await fetch('version.json?check='+Math.floor(Date.now()/60000),{cache:'no-store'})
      if(!r.ok)return
      const {version}=await r.json()
      const url=new URL(location.href)
      if(!/^[a-f0-9]{12}$/.test(version)||current===version||url.searchParams.get('v')===version)return
      url.searchParams.set('v',version)
      location.replace(url)
    }catch{}
  }
  addEventListener('pageshow',check)
  document.addEventListener('visibilitychange',check)
})()
</script>`
let online=html.replace('<!--BOOT-->',()=>boot)
for(const image of ['meadow.png','vapor.png']){
  online=online.replace(image,image+'?v='+hash(readFileSync(image)))
}
writeFileSync('index.html',online)
writeFileSync('version.json',JSON.stringify({version})+'\n')
if(process.argv[2]){
  const inline=html.replace(/src="(\w+\.png)"/g,(_,name)=>'src="data:image/png;base64,'+readFileSync(name).toString('base64')+'"')
  writeFileSync(process.argv[2],inline.replace('<!--BOOT-->',()=>'<script>'+app+'</script>'))
}
console.log(version)
