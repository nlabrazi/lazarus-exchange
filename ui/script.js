import { createApiClient } from './utilities/api.js'
import { createAuthManager } from './utilities/auth.js'
import { API_BASE, apiOverride, LEADER_STORAGE_KEY, POLL_CONFIG } from './utilities/config.js'
import { byId, feedback, renderExchange } from './utilities/dom.js'
import { createStatusPoller } from './utilities/poller.js'
import {
  buildShareLink,
  getAuthToken,
  getSessionState,
  initSessionFromUrl,
} from './utilities/session.js'

const api = createApiClient(API_BASE)
const auth = createAuthManager(api)
const request = auth.runAuthedRequest
let status = null
let reviewedFile = null
let busy = ''
let restarting = false
let invitationExpiry = 0

const poller = createStatusPoller({
  apiClient: api,
  getAuthToken,
  onStatus: receiveStatus,
  onReset: () => {
    if (busy !== 'reset') startFresh('The other participant ended the previous exchange.')
  },
  config: POLL_CONFIG,
  leaderStorageKey: LEADER_STORAGE_KEY,
})

function render() {
  if (status)
    renderExchange(status, {
      reviewed: Boolean(reviewedFile && reviewedFile === status.peer?.fileId),
      selected: byId('fileInput').files[0],
      busy,
    })
}

function clearPreview() {
  reviewedFile = null
  byId('previewFigure').hidden = true
  byId('previewImage').removeAttribute('src')
  byId('previewCaption').textContent = ''
}

function receiveStatus(next) {
  if (status?.peer?.fileId !== next.peer?.fileId) {
    clearPreview()
    feedback(
      'peerFeedback',
      status?.peer?.uploaded ? 'Their file changed. Open the new preview.' : '',
    )
  }
  if (next.me.fileId !== status?.me?.fileId) byId('uploadArea').open = !next.me.uploaded
  if (next.state === 'unlocked' || next.state === 'completed') byId('fileInput').value = ''
  status = next
  render()
}

function errorMessage(error) {
  return error instanceof TypeError
    ? 'Connection interrupted. Check your connection and try again.'
    : error.message
}

async function act(name, output, task) {
  if (busy || restarting) return
  const trigger = document.activeElement
  busy = name
  feedback(output)
  render()
  try {
    await task()
  } catch (error) {
    feedback(output, errorMessage(error), true)
    if (error.status === 401) startFresh('Your previous session has ended.')
    if (error.status === 409) await poller.refresh()
  } finally {
    busy = ''
    render()
    if (document.activeElement === document.body && trigger instanceof HTMLElement) {
      if (trigger.checkVisibility()) trigger.focus({ preventScroll: true })
      else if (name === 'preview' && !byId('consent').hidden)
        byId('accept').focus({ preventScroll: true })
      else byId('statusBox').focus({ preventScroll: true })
    }
  }
}

async function makeInvitation() {
  const invite = await (await request('Invitation', api.createInvite)).json()
  byId('shareLink').value = buildShareLink(invite.inviteCode, apiOverride)
  invitationExpiry = invite.expiresAt
  byId('copy').textContent = 'Copy invitation'
}

async function copyInvitation() {
  if (!byId('shareLink').value || Date.now() >= invitationExpiry) {
    await makeInvitation()
    feedback('inviteFeedback', 'Fresh invitation ready. Copy it to invite your partner.')
    return
  }
  try {
    await navigator.clipboard.writeText(byId('shareLink').value)
    feedback(
      'inviteFeedback',
      'Invitation copied. Send it to the person you want to exchange with.',
    )
  } catch {
    byId('shareLink').select()
    feedback('inviteFeedback', 'Select and copy the invitation link to share it.')
  }
}

function fileSelected() {
  feedback('uploadFeedback')
  render()
  if (byId('fileInput').files.length) byId('upload').focus()
}

async function upload() {
  const file = byId('fileInput').files[0]
  if (!file) return
  const form = new FormData()
  form.append('file', file)
  byId('uploadProgress').textContent = 'Uploading…'
  try {
    await request('Upload', (token) =>
      api.upload(token, form, (percent) => {
        byId('uploadProgress').textContent =
          percent === 100 ? 'Preparing the preview…' : `Uploading ${percent}%`
      }),
    )
    byId('fileInput').value = ''
    feedback('uploadFeedback', 'File uploaded.')
    await poller.refresh()
  } finally {
    byId('uploadProgress').textContent = ''
  }
}

async function preview() {
  const file = status.peer
  const res = await request('Preview', (token) => api.previewUrl(token, file.fileId))
  const payload = await res.json()
  if (status.peer?.fileId !== file.fileId) return
  const image = byId('previewImage')
  image.src = payload.previewUrl
  try {
    await image.decode()
  } catch {
    if (status.peer?.fileId !== file.fileId) return
    clearPreview()
    throw new Error('The preview could not be opened. Try opening it again.')
  }
  if (status.peer?.fileId !== file.fileId) return
  reviewedFile = file.fileId
  byId('previewCaption').textContent = `Partial preview of ${file.originalname}`
  byId('previewFigure').hidden = false
}

async function accept() {
  if (!reviewedFile || reviewedFile !== status.peer?.fileId) return
  await request('Validation', (token) => api.validate(token, status.me.fileId, reviewedFile))
  feedback('peerFeedback', 'You accepted the exchange.')
  await poller.refresh()
}

async function download() {
  const fileName = status.peer.originalname
  const res = await request('Download', api.download)
  const url = URL.createObjectURL(await res.blob())
  const link = document.createElement('a')
  link.download = fileName
  link.href = url
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  feedback('peerFeedback', 'Download started.')
  await poller.refresh()
}

function startFresh(message) {
  if (restarting) return
  restarting = true
  poller.stop()
  auth.clearAuthState()
  try {
    sessionStorage.setItem('lazarus_session_notice', message)
  } catch {}
  location.reload()
}

async function reset() {
  await request('Reset', api.reset)
  startFresh('Previous exchange ended. This is a new session.')
}

const drop = byId('dropZone')
drop.addEventListener('dragover', (event) => {
  event.preventDefault()
  drop.classList.add('over')
})
drop.addEventListener('dragleave', () => drop.classList.remove('over'))
drop.addEventListener('drop', (event) => {
  event.preventDefault()
  drop.classList.remove('over')
  if (busy || byId('uploadArea').hidden) return
  if (event.dataTransfer.files.length !== 1) {
    feedback('uploadFeedback', 'Choose one file to exchange.', true)
    return
  }
  byId('fileInput').files = event.dataTransfer.files
  fileSelected()
})
byId('fileInput').addEventListener('change', fileSelected)
byId('clearSelection').addEventListener('click', () => {
  byId('fileInput').value = ''
  fileSelected()
  byId('fileInput').focus()
})
byId('copy').addEventListener('click', () => act('copy', 'inviteFeedback', copyInvitation))
byId('upload').addEventListener('click', () => act('upload', 'uploadFeedback', upload))
byId('preview').addEventListener('click', () => act('preview', 'peerFeedback', preview))
byId('accept').addEventListener('click', () => act('accept', 'peerFeedback', accept))
byId('download').addEventListener('click', () => act('download', 'peerFeedback', download))
byId('reset').addEventListener('click', () => {
  byId('resetDialog').returnValue = 'cancel'
  byId('resetDialog').showModal()
})
byId('resetDialog').addEventListener('close', () => {
  if (byId('resetDialog').returnValue === 'end') act('reset', 'sessionFeedback', reset)
})
byId('retry').addEventListener('click', () => location.reload())

async function init() {
  initSessionFromUrl()
  try {
    const notice = sessionStorage.getItem('lazarus_session_notice')
    sessionStorage.removeItem('lazarus_session_notice')
    if (notice) feedback('sessionNotice', notice)
  } catch {}
  try {
    await auth.ensureSessionIdentity()
    const current = await (await request('Session', api.status)).json()
    if (!current?.me) {
      auth.clearAuthState()
      throw new Error('This exchange has ended. Try again to start a new one.')
    }
    const { sessionId, userId } = getSessionState()
    byId('sessionIdDisplay').textContent = sessionId
    byId('youDisplay').textContent = userId
    if (!current.peer) {
      try {
        await makeInvitation()
      } catch (error) {
        byId('copy').textContent = 'Get invitation'
        feedback('inviteFeedback', errorMessage(error), true)
      }
    }
    receiveStatus(current)
    poller.start()
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) poller.scheduleSoon()
    })
  } catch (error) {
    const invalidInvite = getSessionState().inviteCode && [404, 409, 410].includes(error.status)
    byId('statusBox').textContent = invalidInvite
      ? 'Invitation unavailable'
      : 'Unable to open the exchange'
    byId('guidance').textContent =
      errorMessage(error) + (invalidInvite ? ' Ask the sender for a fresh invitation.' : '')
    byId('presence').textContent = 'Disconnected'
    byId('retry').hidden = Boolean(invalidInvite)
  }
}

window.addEventListener('pagehide', () => poller.stop())
window.addEventListener('pageshow', (event) => {
  if (event.persisted && status) poller.start()
})
init()
