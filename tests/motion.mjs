import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = process.env.DNEVIX_URL ?? 'http://127.0.0.1:5180'
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })

async function run(mobile) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }
  const context = await browser.newContext({
    viewport, isMobile: mobile, hasTouch: mobile, locale: 'ru-RU', reducedMotion: 'no-preference',
  })
  const errors = []
  try {
    await context.addInitScript(() => {
      window.pulses = 0
      Object.defineProperty(navigator, 'vibrate', { value(pattern) {
        if ([pattern].flat().some(ms => ms > 0)) window.pulses++
        return true
      } })
      // Catch brief replays even when a later assertion sees the correct final page.
      window.launches = 0
      new MutationObserver(records => {
        for (const record of records) {
          for (const node of record.addedNodes) {
            if (node.matches?.('.launch') || node.querySelector?.('.launch')) window.launches++
          }
        }
      }).observe(document, { childList: true, subtree: true })
    })
    const page = await context.newPage()
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(6000)
    page.setDefaultNavigationTimeout(30000)
    const launch = page.locator('.launch')
    const button = name => page.getByRole('button', { name, exact: true })
    const heading = name => page.getByRole('heading', { name, exact: true }).waitFor()
    const tap = name => button(name).tap()
    const skip = button('Пропустить заставку')
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await skip.waitFor()
    const bounds = await launch.boundingBox()
    assert.ok(bounds && bounds.width >= viewport.width - 1 && bounds.height >= viewport.height - 1)

    if (!mobile) {
      await skip.click()
      await launch.waitFor({ state: 'hidden', timeout: 1500 })
      await heading('Добро пожаловать!')
      await page.reload()
      await skip.waitFor()
      await page.keyboard.press('Escape')
      await launch.waitFor({ state: 'hidden', timeout: 1500 })
      await heading('Добро пожаловать!')
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.reload()
      await heading('Добро пожаловать!')
      assert.equal(await page.evaluate(() => window.launches), 0)
    } else {
      await Promise.all([
        launch.waitFor({ state: 'hidden', timeout: 6700 }),
        (async () => {
          // Sample the animation for visual review only, without asserting frame timing.
          await page.waitForTimeout(550)
          await page.screenshot({ path: '.artifacts/intro-mobile.png' })
          await page.waitForTimeout(1300)
          await page.screenshot({ path: '.artifacts/intro-wordmark.png' })
        })(),
      ])
      await heading('Добро пожаловать!')
      await tap('Включить тёмную тему')
      await button('Включить светлую тему').waitFor()
      await page.getByLabel('Ваше имя').fill('Анна')
      await tap('Продолжить')
      for (const title of ['Создайте PIN-код', 'Повторите PIN-код']) {
        await heading(title)
        for (const digit of '1234') await tap(digit)
      }
      await heading('Привет, Анна!')
      await tap('Задания')
      await tap('Добавить задание')
      await page.getByLabel('Предмет', { exact: true }).fill('Химия')
      await page.getByLabel('Текст задания').fill('Параграф 3')
      await tap('Добавить')
      const task = page.getByRole('checkbox')
      await task.waitFor()
      const before = await page.evaluate(() => window.pulses)
      assert.ok(before > 0, 'No touch feedback during setup or navigation')
      await task.tap()
      await page.getByText('Выполнено', { exact: true }).waitFor()
      assert.equal(await task.getAttribute('aria-checked'), 'true')
      assert.ok(await page.evaluate(() => window.pulses) > before, 'Missing completion feedback')
      await tap('Настройки')
      const vibration = page.getByRole('switch', { name: 'Виброотклик' })
      await vibration.tap()
      await vibration.getAttribute('aria-checked').then(value => assert.equal(value, 'false'))
      const muted = await page.evaluate(() => window.pulses)
      await tap('Главная')
      await tap('Настройки')
      assert.equal(await page.evaluate(() => window.pulses), muted)
      await tap('Заблокировать дневник')
      await heading('Введите PIN-код')
      assert.equal(await page.evaluate(() => window.launches), 1, 'Unexpected intro replay')
      await page.reload()
      await skip.tap()
      await launch.waitFor({ state: 'hidden', timeout: 1500 })
      await heading('Введите PIN-код')
      await page.getByLabel('Введите PIN-код').fill('1234')
      await heading('Привет, Анна!')
      await tap('Настройки')
      assert.equal(await vibration.getAttribute('aria-checked'), 'false')
      await page.getByRole('switch', { name: 'Заставка при запуске' }).tap()
      await page.reload()
      await heading('Введите PIN-код')
      assert.equal(await page.evaluate(() => window.launches), 0, 'Intro preference was lost')
    }
    assert.deepEqual(errors, [])
    console.log('Motion checks passed at ' + viewport.width + '×' + viewport.height)
  } catch (error) {
    console.error('Motion checks failed', viewport, errors)
    throw error
  } finally {
    await context.close()
  }
}

try {
  await run(false)
  await run(true)
} finally {
  await browser.close()
}
