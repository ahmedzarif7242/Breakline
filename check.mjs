import { chromium } from 'playwright'
let b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  let page = await b.newPage({ viewport: { width: 1120, height: 660 } })
  page.on('console', (m) => { if(m.type()==='error') process.exitCode=1;
    if (m.type() === 'error' || m.type() === 'warning')
      console.log(m.text().slice(0, 1200))
  })
  page.on('pageerror', (e) => console.log(e.stack?.slice(0, 550)))
  page.on('response', (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url())
  })
  await page.goto(
    process.argv.includes('--offline')
      ? new URL('./Breakline.html', import.meta.url).href
      : 'http://127.0.0.1:5192/',
  )
  const snap = async (name) => {
    await page.waitForTimeout(1350)
    console.log((await page.locator('body').innerText()).slice(0, 200))
    await page.screenshot({ path: 'output/' + name + '.jpg' })
  }
  await snap('menu')
  await page
    .getByText('Free Surf', { exact: true })
    .first()
    .click({ timeout: 7000 })
  await page.waitForSelector('canvas', { timeout: 15000 })
  await snap('paddle')
  await page.keyboard.press('Space')
  await snap('surf')
  await snap('surf2')
  await snap('crest')
  await snap('tube')
  await page.keyboard.press('KeyC')
  await page.keyboard.press('KeyC')
  await snap('face')
  await page.keyboard.press('KeyC')
  await page.keyboard.press('KeyC')
  await page.keyboard.press('Space')
  await page.keyboard.press('KeyE')
  await page.waitForTimeout(650)
  await page.screenshot({ path: 'output/air.jpg' })
  await page.keyboard.press('Escape')
  await page.getByText('End session').click({ timeout: 4000 })
  await page.getByText('Main menu').click()
  await page.setViewportSize({ width: 390, height: 844 })
  await snap('phone')
} finally {
  await b.close()
}

