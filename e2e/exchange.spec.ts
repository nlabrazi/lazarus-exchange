import { type Browser, expect, type Page, test } from '@playwright/test'

const API_OVERRIDE = 'http://localhost:3000/exchange'
const BASE_URL = `/?api=${encodeURIComponent(API_OVERRIDE)}`

// Valid 200x200 PNG image buffer (generated with Sharp)
const VALID_200X200_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAMgAAADICAYAAACtWK6eAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAFEElEQVR4nO3XsZFCQRDEUIIlpo2ps1oS4JwrCmQ8QwmoR/vh8Ty74MAN7K2DBzHicAP704FABCKQIxBH4CG4/3HgC+JwPB5HII7AQ3B9QRyBh+B81oGfWKIS1RGII/AQXF8QR+AhOH5iOQIPwf2WA/9BHJsH5wjEEXgIri+II/AQHD+xHIGH4PoP4gg8BOf3DvxJD4yAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwApZ1IJDACFjWgUACI2BZBwIJjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwApZ1IJDACFjWgUACI2BZBwIJjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwApZ1IJDACFjWgUACI2BZBwIJjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwApZ1IJDACFjWgUACI2BZBwIJjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwApZ1IJDACFjWgUACI2BZBwIJjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwAroOBBIYAcs6EEhgBCzrQCCBEbCsA4EERsCyDgQSGAHLOhBIYAQs60AggRGwrAOBBEbAsg4EEhgByzoQSGAELOtAIIERsKwDgQRGwLIOBBIYAcs6EEhgBCzrQCCBEbCsA4EERsCyDgQSGAHLOhBIYAQs60AggRGwrAOBBEbAsg4EEhgByzoQSGAELOtAIIERsKwDgQRGwLIOBBIYAcs6EEhgBCzrQCCBEbCsA4EERsCyDgQSGAHLOhBIYAQs60AggRGwrAOBBEbAsg4EEhgByzoQSGAELOtAIIERsKwDgQRGwLIOBBIYAcs6EEhgBCzrQCCBEbCsA4EERsCyDgQSGAHLOhBIYAQs60AggRGwrAOBBEbAsg4EEhgByzoQSGAELOtAIIERsKwDgQRGwLIOBBIYAcs6EEhgBCzrQCCBEbCsA4EERsCyDgQSGAHLOhBIYAQs60AggRGwrAOBBEbAsg4EEhgByzoQSGAELOtAIIERsKwDgQRGwLIOBBIYAcs6EEhgBCzrQCCBEbCsA4EERsCyDgQSGAHLOhBIYAQs60AggRGwrAOBBEbAsg4EEhgByzoQSGAELOtAIIERsKwDgQRGwLIOBBIYAcs6EEhgBCzrQCCBEbCsA4EERsCyDgQSGAHLOhBIYAQs60AggRGwrAOBBEbAsg4EEhgByzoQSGAELOtAIIERsKwDgQRGwLIOBBIYAcs6EEhgBCzrQCCBEbCsA4EERsCyDgQSGAHLOhBIYAQs60AggRGwrAOBBEbAsg4EEhgByzoQSGAELOtAIIERsKwDgQRGwLIOBBIYAcs6EEhgBCzrQCCBEbCsA4EERsCyDgQSGAHLOhBIYAQs60AggRGwrAOBBEbAsg4EEhgByzoQSGAELOtAIIERsKwDgQRGwLIOBBIYAcs6EEhgBCzrQCCBEbCsA4EERsCyDgQSGAHLOhBIYAQs60AggRGwrAOBBEbAsg4EEhgByzoQSGAELOtAIIERsKwDgQRGwLIOBBIYAcs6EEhgBCzrQCCBEbCsA4EERsCyDgQSGAHLOhBIYAQs60AggRGwrAOBBEbAsg4EEhgByzoQSGAELOvjBcwXZXN4j1oVAAAAAElFTkSuQmCC',
  'base64',
)

async function openPair(host: Page, browser: Browser) {
  await host.goto(BASE_URL)
  const invite = host.getByRole('textbox', { name: 'Invitation link' })
  await expect(invite).toHaveValue(/\/join\//)
  const guest = await browser.newPage()
  await guest.goto(await invite.inputValue())
  await expect(guest.getByRole('heading', { name: 'Add your file' })).toBeVisible()
  await expect(host.getByRole('heading', { name: 'Add your file' })).toBeVisible()
  return guest
}

async function upload(page: Page, name: string, content: string | Buffer, mimeType = 'text/plain') {
  await page.locator('#fileInput').setInputFiles({ name, mimeType, buffer: Buffer.from(content) })
  await page.getByRole('button', { name: /^(Upload|Replace) file$/ }).click()
  await expect(page.getByRole('region', { name: 'Your file' }).locator('.file-name')).toHaveText(
    name,
  )
}

async function review(page: Page, name: string) {
  const panel = page.getByRole('region', { name: 'Their file' })
  await panel.getByRole('button', { name: 'Open partial preview' }).click()
  await expect(panel.locator('figure')).toBeVisible()
  await expect(panel.locator('figcaption')).toContainText(name)
}

async function accept(page: Page) {
  await page.getByRole('button', { name: 'Accept exchange' }).click()
  await expect(page.locator('#yourMeta')).toContainText('You accepted')
}

async function exchangeFiles(host: Page, guest: Page) {
  await upload(host, 'proposal.txt', 'Proposal for review')
  await upload(guest, 'feedback.txt', 'Review comments')
  await review(host, 'feedback.txt')
  await review(guest, 'proposal.txt')
  await accept(host)
  await expect(host.getByRole('heading', { name: 'Waiting for their acceptance' })).toBeVisible()
  await accept(guest)
}

async function download(page: Page) {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download their file' }).click(),
  ])
  const chunks = []
  for await (const chunk of await file.createReadStream()) chunks.push(Buffer.from(chunk))
  return { name: file.suggestedFilename(), content: Buffer.concat(chunks).toString('utf8') }
}

async function openEndDialog(page: Page) {
  await page.getByText('Session options', { exact: true }).click()
  await page.getByRole('button', { name: 'End exchange' }).click()
  return page.getByRole('dialog', { name: 'End this exchange?' })
}

test('Both people review, accept and download the other original', async ({ page, browser }) => {
  const guest = await openPair(page, browser)
  await expect(guest.getByRole('textbox', { name: 'Invitation link' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Download their file' })).toBeHidden()
  await exchangeFiles(page, guest)
  expect(await download(page)).toEqual({ name: 'feedback.txt', content: 'Review comments' })
  expect(await download(guest)).toEqual({ name: 'proposal.txt', content: 'Proposal for review' })
  await expect(page.getByRole('heading', { name: 'Exchange complete' })).toBeVisible()
  await guest.close()
})

test('The grace period protects a participant who still needs to download', async ({
  page,
  browser,
}) => {
  const guest = await openPair(page, browser)
  await exchangeFiles(page, guest)
  await download(guest)
  const dialog = await openEndDialog(guest)
  await dialog.getByRole('button', { name: 'End exchange' }).click()
  await expect(guest.locator('#sessionFeedback')).toContainText(/grace period/i)
  expect((await download(page)).content).toBe('Review comments')
  await guest.close()
})

test('Ending a completed exchange creates fresh sessions for both people', async ({
  page,
  browser,
}) => {
  const guest = await openPair(page, browser)
  const previous = (await page.locator('#sessionIdDisplay').textContent()) ?? ''
  await exchangeFiles(page, guest)
  await download(page)
  await download(guest)
  await expect(page.getByRole('heading', { name: 'Exchange complete' })).toBeVisible()
  const dialog = await openEndDialog(page)
  await dialog.getByRole('button', { name: 'End exchange' }).click()
  for (const participant of [page, guest]) {
    await expect(participant.getByRole('textbox', { name: 'Invitation link' })).toBeVisible()
    await expect(participant.locator('#sessionIdDisplay')).not.toHaveText(previous)
    await expect(participant.locator('#previewFigure')).toBeHidden()
  }
  await expect(guest.locator('#sessionNotice')).toContainText('other participant ended')
  await guest.close()
})

test('Copy invitation puts the usable join link on the clipboard', async ({ context, page }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto(BASE_URL)
  await page.getByRole('button', { name: 'Copy invitation' }).click()
  await expect(page.locator('#inviteFeedback')).toContainText('Invitation copied')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    await page.getByRole('textbox', { name: 'Invitation link' }).inputValue(),
  )
})

test('A participant can inspect a PNG before uploading their own file', async ({
  page,
  browser,
}) => {
  const guest = await openPair(page, browser)
  await upload(page, 'network-diagram.png', VALID_200X200_PNG, 'image/png')
  await review(guest, 'network-diagram.png')
  await expect(guest.locator('#peerMeta')).toContainText('image/png')
  await expect(guest.getByRole('button', { name: 'Accept exchange' })).toBeHidden()
  await guest.close()
})

test('Rejected uploads show a recoverable error in the sender panel', async ({ page }) => {
  await page.goto(BASE_URL)
  await page.getByLabel('Choose a file').setInputFiles({
    name: 'unsupported.exe',
    mimeType: 'application/x-msdownload',
    buffer: Buffer.from('unsupported'),
  })
  await page.getByRole('button', { name: 'Upload file' }).click()
  await expect(page.locator('#uploadFeedback')).toContainText(/file type not allowed/i)
  await upload(page, 'notes.txt', 'Allowed text file')
})
