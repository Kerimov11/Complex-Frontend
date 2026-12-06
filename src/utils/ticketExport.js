import { formatDateAZ } from './datetime'

function svgElementToImage(svgEl) {
  return new Promise((resolve, reject) => {
    try {
      const serializer = new XMLSerializer()
      let source = serializer.serializeToString(svgEl)
      if (!source.includes('xmlns="http://www.w3.org/2000/svg"')) {
        source = source.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')
      }
      const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const img = new Image()
      img.onload = () => {
        URL.revokeObjectURL(url)
        resolve(img)
      }
      img.onerror = (err) => {
        URL.revokeObjectURL(url)
        reject(err)
      }
      img.src = url
    } catch (err) {
      reject(err)
    }
  })
}

/**
 * Bileti yüksək keyfiyyətli PNG kart kimi yaradıb cihaza yükləyir.
 */
export async function downloadTicketImage(ticket, qrContainerEl) {
  const canvas = document.createElement('canvas')
  canvas.width = 960
  canvas.height = 500
  const ctx = canvas.getContext('2d')

  // Arxa fon qradienti
  const grad = ctx.createLinearGradient(0, 0, 960, 500)
  grad.addColorStop(0, '#040b18')
  grad.addColorStop(0.55, '#0b192e')
  grad.addColorStop(1, '#071224')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 960, 500)

  // Çərçivə
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)'
  ctx.lineWidth = 3
  ctx.strokeRect(20, 20, 920, 460)

  // Başlıq zolağı
  ctx.fillStyle = '#38bdf8'
  ctx.font = 'bold 16px Segoe UI, Arial, sans-serif'
  ctx.fillText('HEYDƏR ƏLİYEV İDMAN VƏ KONSERT KOMPLEKSİ · BUZ ARENASI', 52, 68)

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 38px Consolas, monospace'
  ctx.fillText(ticket.ticketCode || 'BİLET', 52, 122)

  ctx.fillStyle = '#94a3b8'
  ctx.font = '16px Segoe UI, Arial, sans-serif'
  const statusText = ticket.statusLabel || ticket.status || 'Aktiv'
  ctx.fillText(`Status: ${statusText}`, 52, 154)

  // Xətt
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(52, 178)
  ctx.lineTo(610, 178)
  ctx.stroke()

  // Məlumatlar
  const dateStr = ticket.sessionDate ? formatDateAZ(ticket.sessionDate) : 'Sərbəst tarix (İş saatları daxilində)'
  const durationStr = `${ticket.durationMinutes || 60} dəqiqəlik sürüş`
  const sizesStr = (ticket.skateSizes || []).join(', ') || '—'
  const countStr = `${ticket.participantCount || 1} nəfər`

  const rows = [
    ['TARİX VƏ SEANS', `${dateStr} · ${durationStr}`],
    ['İŞTİRAKÇI SAYI', countStr],
    ['KONKİ RAZMERİ', sizesStr],
    ['SAHİB HESAB', ticket.username ? `@${ticket.username}` : 'Müştəri'],
  ]

  let y = 220
  rows.forEach(([label, val]) => {
    ctx.fillStyle = '#64748b'
    ctx.font = 'bold 13px Segoe UI, Arial, sans-serif'
    ctx.fillText(label, 52, y)
    ctx.fillStyle = '#f8fafc'
    ctx.font = 'bold 20px Segoe UI, Arial, sans-serif'
    ctx.fillText(String(val), 52, y + 26)
    y += 62
  })

  // Sağ tərəfdə ağ QR qutusu
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(660, 95, 240, 240)

  const svgEl = qrContainerEl?.querySelector?.('svg')
  const qrCanvas = qrContainerEl?.querySelector?.('canvas')
  if (svgEl) {
    try {
      const qrImg = await svgElementToImage(svgEl)
      ctx.drawImage(qrImg, 680, 115, 200, 200)
    } catch {
      // ignore
    }
  } else if (qrCanvas) {
    ctx.drawImage(qrCanvas, 680, 115, 200, 200)
  }

  ctx.fillStyle = '#cbd5e1'
  ctx.font = 'bold 14px Segoe UI, Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('Turniket və Kassa üçün QR', 780, 365)
  ctx.font = '12px Segoe UI, Arial, sans-serif'
  ctx.fillStyle = '#64748b'
  ctx.fillText('4 yaşdan kiçik uşaqların buza girişi qadağandır', 780, 445)
  ctx.textAlign = 'left'

  const dataUrl = canvas.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = `buz-arenasi-bilet-${ticket.ticketCode || 'qr'}.png`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

/**
 * Bileti PDF kimi saxlamaq və ya çap etmək üçün xüsusi pəncərə açır.
 */
export async function printTicketPdf(ticket, qrContainerEl) {
  let qrSvgHtml = ''
  const svgEl = qrContainerEl?.querySelector?.('svg')
  if (svgEl) {
    qrSvgHtml = new XMLSerializer().serializeToString(svgEl)
  }
  const dateStr = ticket.sessionDate ? formatDateAZ(ticket.sessionDate) : 'Sərbəst tarix'
  const sizesStr = (ticket.skateSizes || []).join(', ') || '—'

  // Bilet sahələri (məs. kod) müştəri tərəfindən təyin oluna bildiyi üçün HTML-ə yazmazdan əvvəl escape edilir.
  const esc = (value) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')

  const esc = (value) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')

  const win = window.open('', '_blank', 'width=760,height=640')
  if (!win) return
  win.document.write(`<!doctype html>
<html lang="az">
<head>
  <meta charset="utf-8" />
  <title>Bilet - ${esc(ticket.ticketCode)}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f8fafc; color: #0f172a; padding: 32px; }
    .card { max-width: 640px; margin: 0 auto; border: 2px solid #0284c7; border-radius: 16px; padding: 28px; background: #fff; display: flex; justify-content: space-between; gap: 24px; align-items: center; }
    .eyebrow { color: #0284c7; font-size: 11px; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; }
    .code { font-family: monospace; font-size: 28px; font-weight: 800; margin: 6px 0 14px; }
    .row { margin: 8px 0; font-size: 14px; }
    .label { color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 700; }
    .qr { border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; text-align: center; }
    .qr svg { width: 160px; height: 160px; }
    .note { max-width: 640px; margin: 16px auto 0; font-size: 12px; color: #475569; text-align: center; }
    @media print { body { background: #fff; padding: 0; } }
  </style>
</head>
<body>
  <div class="card">
    <div>
      <div class="eyebrow">Heydər Əliyev İdman və Konsert Kompleksi · Buz Arenası</div>
      <div class="code">${esc(ticket.ticketCode)}</div>
      <div class="row"><div class="label">Tarix və Müddət</div><b>${esc(dateStr)} · ${esc(ticket.durationMinutes || 60)} dəq</b></div>
      <div class="row"><div class="label">İştirakçı sayı</div><b>${esc(ticket.participantCount || 1)} nəfər</b></div>
      <div class="row"><div class="label">Konki razmeri</div><b>${esc(sizesStr)}</b></div>
      <div class="row"><div class="label">Status</div><b>${esc(ticket.statusLabel || 'Aktiv')}</b></div>
    </div>
    <div class="qr">
      ${qrSvgHtml}
      <div style="font-size:11px;margin-top:6px;color:#475569;font-weight:700;">Giriş QR Kodu</div>
    </div>
  </div>
  <div class="note">Bu bileti PDF olaraq saxlaya və ya çap edə bilərsiniz. Arenaya girişdə QR kodu təqdim edin.</div>
  <script>window.onload = () => { setTimeout(() => window.print(), 250); };</script>
</body>
</html>`)
  win.document.close()
}

/**
 * Bileti Web Share API vasitəsilə paylaşır və ya mübadilə buferinə kopyalayır.
 */
export async function shareTicket(ticket) {
  const dateStr = ticket.sessionDate ? formatDateAZ(ticket.sessionDate) : 'Sərbəst tarix'
  const text = `⛸️ HƏİKK Buz Arenası Bileti\nKod: ${ticket.ticketCode}\nTarix: ${dateStr} (${ticket.durationMinutes || 60} dəq)\nİştirakçı: ${ticket.participantCount || 1} nəfər | Konki: ${(ticket.skateSizes || []).join(', ') || '—'}`

  if (navigator.share) {
    try {
      await navigator.share({
        title: `Buz Arenası Bileti — ${ticket.ticketCode}`,
        text,
      })
      return { shared: true, method: 'native' }
    } catch {
      // user cancelled or share failed
    }
  }
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(text)
    return { shared: true, method: 'clipboard' }
  }
  return { shared: false }
}

/**
 * Cədvəl məlumatlarını UTF-8 BOM CSV (Excel uyğun) faylı kimi yükləyir.
 */
export function downloadCsvRows(filename, headers, rows) {
  // Excel/Sheets "=", "@" və s. ilə başlayan hüceyrəni düstur kimi icra edir (CSV injection). Müştəri
  // tərəfindən daxil edilən ad/qeyd sahələri bu cür başlaya bilər — başına ' qoyub mətnə çeviririk.
  // Telefon/mənfi rəqəm kimi zərərsiz "+" və "-" ilə başlayan dəyərlərə toxunmuruq.
  const neutralizeFormula = (text) => {
    if (/^[=@\t\r]/.test(text)) return `'${text}`
    if (/^[+-]/.test(text) && !/^[+-][\d\s().,-]*$/.test(text)) return `'${text}`
    return text
  }
  const escapeCell = (val) => {
    const s = neutralizeFormula(val === null || val === undefined ? '' : String(val))
    if (s.includes(';') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`
    }
    return s
  }
  const lines = [
    headers.map(escapeCell).join(';'),
    ...rows.map((row) => row.map(escapeCell).join(';')),
  ]
  const blob = new Blob(['\uFEFF' + lines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
