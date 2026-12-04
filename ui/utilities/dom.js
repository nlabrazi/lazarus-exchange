export const byId = (id) => document.getElementById(id)

function exchangeStep({ me, peer, state }, reviewed) {
  if (!peer)
    return [
      0,
      'Invite your exchange partner',
      'Share the link with one person. Your original files unlock when you both accept.',
    ]
  if (state === 'completed')
    return [3, 'Exchange complete', 'Both participants have downloaded their files.']
  if (state === 'unlocked') {
    return me.downloaded
      ? [3, 'Your download has started', 'Waiting for the other person to download your file.']
      : [
          3,
          'Your download is ready',
          'You both accepted. You can now download their original file.',
        ]
  }
  if (!me.uploaded)
    return [
      1,
      'Add your file',
      'The other participant has joined. Choose the file you want to exchange.',
    ]
  if (!peer.uploaded)
    return [
      1,
      'Waiting for their file',
      'Your upload is ready. This page will update when their file arrives.',
    ]
  if (me.validated)
    return [
      2,
      'Waiting for their acceptance',
      'You accepted the exchange. Both originals stay locked until they accept too.',
    ]
  if (reviewed)
    return [
      2,
      'Ready to accept?',
      peer.validated
        ? 'They have accepted. Your acceptance will unlock both originals.'
        : 'Review the files below and decide whether to accept the exchange.',
    ]
  return [
    2,
    'Review their file',
    'Open the partial preview before deciding whether to accept the exchange.',
  ]
}

function fileDetails(participant, acceptance) {
  if (!participant?.uploaded) return ''
  const bytes = participant.size
  const size =
    bytes < 1024
      ? `${bytes} B`
      : bytes < 1048576
        ? `${(bytes / 1024).toFixed(1)} KB`
        : `${(bytes / 1048576).toFixed(1)} MB`
  return [participant.mimetype, size, participant.validated ? acceptance : 'Uploaded'].join(' · ')
}

export function feedback(id, message = '', error = false) {
  const node = byId(id)
  node.textContent = message
  node.classList.toggle('error', error)
}

export function renderExchange(status, { reviewed, selected, busy }) {
  const { me, peer, state } = status
  const unlocked = state === 'unlocked' || state === 'completed'
  const [step, title, guidance] = exchangeStep(status, reviewed)
  // Keep the live region quiet when only a control or file selection changes.
  if (byId('statusBox').textContent !== title) byId('statusBox').textContent = title
  if (byId('guidance').textContent !== guidance) byId('guidance').textContent = guidance
  const steps = document.querySelector('.steps')
  steps.hidden = false
  Array.from(steps.children).forEach((item, index) => {
    if (index === step) item.setAttribute('aria-current', 'step')
    else item.removeAttribute('aria-current')
    item.classList.toggle('done', index < step || state === 'completed')
  })
  byId('presence').textContent = peer ? '2 of 2 joined' : '1 of 2 joined'
  byId('files').hidden = false
  byId('sessionOptions').hidden = false
  byId('inviteArea').hidden = Boolean(peer)
  byId('inviteFeedback').hidden = Boolean(peer)
  byId('yourName').textContent = me.originalname || 'No file uploaded'
  byId('yourMeta').textContent = fileDetails(me, 'You accepted')
  byId('peerName').textContent =
    peer?.originalname || (peer ? 'Waiting for their upload' : 'Waiting for a participant')
  byId('peerMeta').textContent = fileDetails(peer, 'They accepted')
  byId('uploadArea').hidden = unlocked
  byId('changeFile').hidden = !me.uploaded
  byId('replacementHint').hidden = !me.uploaded
  byId('pickerLabel').textContent = me.uploaded ? 'Choose a replacement' : 'Choose a file'
  byId('fileInput').disabled = Boolean(busy)
  byId('selection').hidden = !selected
  byId('selectedName').textContent = selected ? selected.name : ''
  byId('upload').textContent = me.uploaded ? 'Replace file' : 'Upload file'
  byId('pickerLabel').classList.toggle('emphasized', Boolean(peer && !me.uploaded))
  byId('preview').classList.toggle('primary', Boolean(me.uploaded && !selected))
  byId('preview').textContent = busy === 'preview' ? 'Opening preview…' : 'Open partial preview'
  byId('accept').textContent = busy === 'accept' ? 'Accepting…' : 'Accept exchange'
  byId('preview').hidden = !peer?.previewReady || reviewed || unlocked
  byId('consent').hidden =
    !reviewed || !me.uploaded || me.validated || unlocked || Boolean(selected)
  byId('download').hidden = !unlocked
  byId('download').textContent = me.downloaded ? 'Download again' : 'Download their file'
  for (const id of ['copy', 'upload', 'clearSelection', 'preview', 'accept', 'download', 'reset']) {
    byId(id).disabled = Boolean(busy)
  }
}
