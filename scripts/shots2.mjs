import puppeteer from 'puppeteer-core'
const BASE='http://localhost:4173', OUT='/downloads/sufra/screenshots'
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none'],defaultViewport:{width:1440,height:950,deviceScaleFactor:2}})
const errs=[]
const p = await b.newPage()
p.on('pageerror',e=>errs.push(e.stack||e.message))
p.on('console',m=>{ if(m.type()==='error') errs.push('console: '+m.text()) })
await p.goto(BASE+'/',{waitUntil:'networkidle2'})
await p.evaluate(()=>localStorage.setItem('sufra.lang','ar'))
await p.reload({waitUntil:'networkidle2'})
await sleep(900)
await p.screenshot({path:`${OUT}/01-landing.png`})
const g = await b.newPage()
g.on('pageerror',e=>errs.push('guest: '+(e.stack||e.message)))
await g.setViewport({width:430,height:932,deviceScaleFactor:2,isMobile:true,hasTouch:true})
await g.goto(BASE+'/t/sufra-t01',{waitUntil:'networkidle2'})
await sleep(1000)
await g.screenshot({path:`${OUT}/02-guest-menu.png`})
const y = await g.evaluate(()=>{
  const rows=[...document.querySelectorAll('.menu-item')]
  const r=rows.find(x=>x.textContent.includes('حمام مشوي'))
  if(!r) return 0
  window.scrollTo(0, r.getBoundingClientRect().top + window.scrollY - 420)
  return window.scrollY
})
await sleep(700)
await g.screenshot({path:`${OUT}/02b-guest-menu-scrolled.png`})
console.log('scrolled to', y)
console.log('ERRORS', JSON.stringify(errs))
await b.close()
