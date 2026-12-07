import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { chromium, expect } from '@playwright/test'

await mkdir('docs/screenshots', { recursive: true })
const server = spawn(process.execPath, ['dist-server/server/main.js'], { windowsHide: true, stdio: 'pipe' })
let serverOutput = ''
server.stderr.on('data', data => { serverOutput += data })
let browser
try {
  for (let i = 0; i < 80; i++) {
    if (server.exitCode !== null) throw new Error(`Cannot start capture server: ${serverOutput}`)
    try { if ((await fetch('http://127.0.0.1:4173/api/sync')).ok()) break } catch { /* wait for local server */ }
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 })
  await page.goto('http://127.0.0.1:4173/?room=screenshot')
  await expect(page.locator('#shell-status')).toHaveText('✓ Оболочка доступна офлайн')
  await page.screenshot({ path: 'docs/screenshots/01-laboratory.png', fullPage: true })
  await page.locator('#scenario-merge').click()
  await expect(page.locator('#notice')).toContainText('обе вставки есть в каждой реплике')
  for (const id of ['A', 'B']) await page.locator(`#replica-${id} summary`).click()
  await page.screenshot({ path: 'docs/screenshots/02-crdt-merged.png', fullPage: true })
  await page.locator('#scenario-replay').click()
  await expect(page.locator('#notice')).toContainText('Идемпотентность проверена')
  await page.screenshot({ path: 'docs/screenshots/03-idempotence.png', fullPage: true })
  await page.locator('#mode-overwrite').click()
  await expect(page.locator('#scenario-merge')).toBeEnabled()
  await page.locator('#scenario-merge').click()
  await expect(page.locator('#notice')).toContainText('Вставка A «Сделать API» потеряна')
  await page.screenshot({ path: 'docs/screenshots/04-overwrite-loss.png', fullPage: true })
  await page.locator('#scenario-offline').click()
  await expect(page.locator('#notice')).toContainText('WebSocket listener остановлен, HTTP-сервер доступен')
  await page.reload()
  await expect(page.locator('#replica-A [data-storage]')).toHaveText('✓ В IndexedDB')
  await page.screenshot({ path: 'docs/screenshots/05-offline-restored.png', fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: 'docs/screenshots/06-mobile.png', fullPage: true })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('http://127.0.0.1:4173/talk.html#9')
  await expect(page.locator('.slide.active')).toContainText('HTTP-сервер остаётся доступен')
  await page.screenshot({ path: 'docs/screenshots/07-talk.png' })
  console.log('Captured 7 screenshots of the running production build; no mockups.')
} finally {
  await browser?.close()
  server.kill()
}
