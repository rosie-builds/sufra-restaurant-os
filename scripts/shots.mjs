import puppeteer from 'puppeteer-core'
import fs from 'node:fs'

const BASE = 'http://localhost:4173'
const OUT = '/downloads/sufra/screenshots'
fs.mkdirSync(OUT, { recursive: true })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--lang=ar'],
  defaultViewport: { width: 1440, height: 950, deviceScaleFactor: 2 }
})

const errors = []
const page = await browser.newPage()
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
page.on('pageerror', (e) => errors.push('pageerror: ' + e.stack || e.message))

async function shot(p, name, full = false) {
  await sleep(450)
  await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: full })
  console.log('shot', name)
}

// 1. landing
await page.goto(BASE + '/', { waitUntil: 'networkidle2' })
await page.evaluate(() => localStorage.setItem('sufra.lang', 'ar'))
await page.reload({ waitUntil: 'networkidle2' })
await sleep(800)
await shot(page, '01-landing')

// 2. guest on mobile
const guest = await browser.newPage()
guest.on('pageerror', (e) => errors.push('guest pageerror: ' + e.stack || e.message))
await guest.setViewport({ width: 430, height: 932, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
await guest.goto(BASE + '/t/sufra-t01', { waitUntil: 'networkidle2' })
await sleep(900)
await shot(guest, '02-guest-menu')

// add items
const adds = await guest.$$('.add-btn')
console.log('add buttons:', adds.length)
await adds[2].click()
await sleep(200)
const adds2 = await guest.$$('.add-btn')
await adds2[3].click()
await sleep(200)
const adds3 = await guest.$$('.add-btn')
await adds3[4].click()
await sleep(400)
await shot(guest, '03-guest-menu-with-cart')

// open cart sheet
await guest.evaluate(() => {
  const b = [...document.querySelectorAll('.cart-bar .btn')][0]
  b?.click()
})
await sleep(600)
await shot(guest, '04-guest-cart')

// send order
await guest.evaluate(() => {
  const b = [...document.querySelectorAll('.sheet .btn-primary')][0]
  b?.click()
})
await sleep(1200)
await shot(guest, '05-guest-order-sent')

// 3. kitchen (open BEFORE order ideally; check it shows new ticket live)
const kitchen = await browser.newPage()
kitchen.on('pageerror', (e) => errors.push('kitchen pageerror: ' + e.stack || e.message))
await kitchen.setViewport({ width: 1440, height: 950, deviceScaleFactor: 2 })
await kitchen.goto(BASE + '/kitchen', { waitUntil: 'networkidle2' })
await sleep(1200)
await shot(kitchen, '06-kitchen')

// advance one ticket: click first "ابدأ التحضير"
await kitchen.evaluate(() => {
  const btns = [...document.querySelectorAll('.ticket-actions .btn')]
  btns[0]?.click()
})
await sleep(900)
await shot(kitchen, '07-kitchen-after-start')

// 4. admin dashboard
const admin = await browser.newPage()
admin.on('pageerror', (e) => errors.push('admin pageerror: ' + e.stack || e.message))
await admin.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 2 })
await admin.goto(BASE + '/admin', { waitUntil: 'networkidle2' })
await sleep(1200)
await shot(admin, '08-admin-dashboard')

// menu
await admin.goto(BASE + '/admin/menu', { waitUntil: 'networkidle2' })
await sleep(900)
await shot(admin, '09-admin-menu')

// tables + QR modal
await admin.goto(BASE + '/admin/tables', { waitUntil: 'networkidle2' })
await sleep(900)
await shot(admin, '10-admin-tables')
await admin.evaluate(() => {
  const b = [...document.querySelectorAll('.table-tile .btn')].find((x) => x.textContent.trim() === 'QR')
  b?.click()
})
await sleep(900)
await shot(admin, '11-admin-qr')

// reports
await admin.goto(BASE + '/admin/reports', { waitUntil: 'networkidle2' })
await sleep(1000)
await shot(admin, '12-admin-reports', true)

// print sheet
const pr = await browser.newPage()
await pr.setViewport({ width: 900, height: 1200, deviceScaleFactor: 2 })
await pr.goto(BASE + '/print/report', { waitUntil: 'networkidle2' })
await sleep(1500)
await shot(pr, '13-report-pdf', true)

// english check
await admin.goto(BASE + '/admin', { waitUntil: 'networkidle2' })
await admin.evaluate(() => {
  const b = document.querySelector('.lang-btn')
  b?.click()
})
await sleep(900)
await shot(admin, '14-admin-english')

console.log('ERRORS:', JSON.stringify(errors, null, 1))
await browser.close()
