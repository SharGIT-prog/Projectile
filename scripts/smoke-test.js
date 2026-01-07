const puppeteer = require('puppeteer')

;(async ()=>{
  const browser = await puppeteer.launch({args:['--no-sandbox','--disable-setuid-sandbox']})
  const page = await browser.newPage()
  const errors = []
  page.on('console', msg=>{
    if(msg.type() === 'error') errors.push('CONSOLE_ERROR: '+msg.text())
  })
  page.on('pageerror', err=> errors.push('PAGEERROR: '+err.message))

  try{
    const res = await page.goto('http://localhost:5173', {waitUntil:'networkidle0',timeout:5000})
    console.log('status', res.status())
    await page.waitForTimeout(1000)
    if(errors.length){
      console.error('Errors captured:', errors)
      process.exit(2)
    } else {
      console.log('No console errors detected')
      await browser.close()
      process.exit(0)
    }
  }catch(e){
    console.error('Smoke test failed:', e)
    await browser.close()
    process.exit(1)
  }
})()
