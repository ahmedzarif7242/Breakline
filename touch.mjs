import { chromium } from 'playwright'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })
  p.setDefaultTimeout(9500)
  let errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto('http://127.0.0.1:5192/')
  const tap = async (name) => p.getByRole('button', { name, exact: true }).tap()
  for (let name of [
    'Settings',
    'About',
    'Controls',
    'Challenges',
    'Surfer',
    'Board',
  ]) {
    await tap(name)
    if (name === 'Settings') await p.locator('select').selectOption('0')
    if (name === 'Board') await p.getByText('Vector').tap()
    if (name === 'Surfer') await p.getByText('Malia Cruz').tap()
    await tap('Close')
  }
  await tap('Play')
  await p.getByRole('button', { name: /Time Attack/i }).tap()
  await p.waitForSelector('canvas')
  await p.waitForTimeout(1300)
  await tap('Space / Tap to stand')
  await p.waitForTimeout(1200)
  await tap('Q')
  await p.waitForTimeout(900)
  await p.screenshot({ path: 'output/mobile.jpg' })
  console.log(await p.locator('body').innerText())
  await tap('Pause')
  await tap('Restart')
  await p.waitForTimeout(1100)
  await p.getByText('Space / Tap to stand').waitFor()
  console.log(await p.locator('body').innerText())
  await tap('Pause')
  await tap('End session')
  await tap('Replay')
  await p.waitForTimeout(1600)
  await tap('Pause')
  await tap('End session')
  await tap('Main menu')
  console.log('Touch replay successful', errors)
  if (errors.length) throw Error(errors[0])
} finally {
  await b.close()
}
