import { useState, useRef, useEffect } from 'react'
import './App.css'

interface Design {
  bgColors: [string, string]
  accentColor: string
  textColor: string
  category: string
  emoji: string
  catchCopy: string
}

const GENRES = ['テック・AI', 'マネー・投資', 'ライフスタイル', 'キャリア', 'その他']

const BLOG_NAME = 'くらしの複利'

// 16進カラーの輝度を計算して明るい背景かどうか判定
function isLightColor(hex: string): boolean {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.55
}

async function drawThumbnail(canvas: HTMLCanvasElement, title: string, design: Design) {
  await document.fonts.ready
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const W = 1200
  const H = 630
  canvas.width = W
  canvas.height = H

  // 背景の明るさに応じてテキストカラーを自動決定
  const textColor = isLightColor(design.bgColors[0]) ? '#2d2520' : '#ffffff'

  // 背景グラデーション
  const grad = ctx.createLinearGradient(0, 0, W, H)
  grad.addColorStop(0, design.bgColors[0])
  grad.addColorStop(1, design.bgColors[1])
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, H)

  // 装飾円（右上）
  ctx.beginPath()
  ctx.arc(W - 80, 80, 200, 0, Math.PI * 2)
  ctx.fillStyle = design.accentColor + '22'
  ctx.fill()

  // 装飾円（左下）
  ctx.beginPath()
  ctx.arc(100, H - 80, 150, 0, Math.PI * 2)
  ctx.fillStyle = design.accentColor + '18'
  ctx.fill()

  // 左のアクセントライン
  ctx.fillStyle = design.accentColor
  ctx.fillRect(60, 100, 6, H - 200)

  // カテゴリバッジ
  const badgeX = 90
  const badgeY = 90
  ctx.fillStyle = design.accentColor
  ctx.beginPath()
  ctx.roundRect(badgeX, badgeY, 180, 44, 22)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 20px "Hiragino Sans", "Noto Sans JP", sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(design.category, badgeX + 20, badgeY + 29)

  // 絵文字（右上装飾）
  ctx.font = '120px sans-serif'
  ctx.textAlign = 'right'
  ctx.globalAlpha = 0.18
  ctx.fillText(design.emoji, W - 60, 260)
  ctx.globalAlpha = 1.0

  // メインタイトル
  // 全角=1.0、半角=0.55 で文字幅を推定し、1行に収まるフォントサイズを選ぶ
  const TEXT_LEFT = 90
  const TEXT_MAX_PX = W - 160  // 1040px

  function emWidth(str: string): number {
    return [...str].reduce((sum, ch) => sum + (/[\u0020-\u007E]/.test(ch) ? 0.55 : 1.0), 0)
  }

  // 62px〜44px で1行に収まるサイズを探す
  let fontSize = 44
  for (let s = 62; s >= 44; s -= 2) {
    if (emWidth(title) * s <= TEXT_MAX_PX) { fontSize = s; break }
  }

  const lineHeight = fontSize + 24
  const maxEmPerLine = TEXT_MAX_PX / fontSize

  // 折り返し
  const lines: string[] = []
  let cur = ''
  for (const ch of title) {
    if (emWidth(cur + ch) > maxEmPerLine) { lines.push(cur); cur = ch }
    else cur += ch
  }
  if (cur) lines.push(cur)

  const lineCount = Math.min(lines.length, 2)
  const titleStartY = lineCount === 1
    ? H / 2 + fontSize / 2
    : H / 2 - (lineCount * lineHeight) / 2 + fontSize

  ctx.fillStyle = textColor
  ctx.textAlign = 'left'
  ctx.font = `bold ${fontSize}px "Hiragino Sans", "Noto Sans JP", sans-serif`
  lines.slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, TEXT_LEFT, titleStartY + i * lineHeight)
  })

  // キャッチコピー
  ctx.font = '28px "Hiragino Sans", "Noto Sans JP", sans-serif'
  ctx.fillStyle = design.accentColor
  ctx.fillText(design.catchCopy, TEXT_LEFT + 2, titleStartY + lineCount * lineHeight + 14)

  // ブログ名（右下）
  ctx.font = 'bold 24px "Hiragino Sans", "Noto Sans JP", sans-serif'
  ctx.fillStyle = textColor
  ctx.globalAlpha = 0.7
  ctx.textAlign = 'right'
  ctx.fillText(BLOG_NAME, W - 60, H - 40)
  ctx.globalAlpha = 1.0
}

export default function App() {
  const [title, setTitle] = useState('')
  const [genre, setGenre] = useState(GENRES[0])
  const [loading, setLoading] = useState(false)
  const [design, setDesign] = useState<Design | null>(null)
  const [error, setError] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (canvasRef.current && design && title) {
      void drawThumbnail(canvasRef.current, title, design)
    }
  }, [design, title])

  async function handleGenerate() {
    if (!title.trim()) {
      setError('記事タイトルを入力してください')
      return
    }
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, genre }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setDesign(data.design)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'エラーが発生しました')
    } finally {
      setLoading(false)
    }
  }

  function handleDownload() {
    if (!canvasRef.current) return
    const link = document.createElement('a')
    link.download = 'thumbnail.png'
    link.href = canvasRef.current.toDataURL('image/png')
    link.click()
  }

  return (
    <div className="app">
      <header className="header">
        <h1>サムネイルメーカー</h1>
        <p>AIがデザインを生成します</p>
      </header>

      <main className="main">
        <div className="form-section">
          <div className="field">
            <label>記事タイトル</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="例：NISAで始める資産形成入門"
              maxLength={40}
            />
            <span className="char-count">{title.length}/40</span>
          </div>

          <div className="field">
            <label>ジャンル</label>
            <div className="genre-buttons">
              {GENRES.map(g => (
                <button
                  key={g}
                  className={`genre-btn ${genre === g ? 'active' : ''}`}
                  onClick={() => setGenre(g)}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="error">{error}</p>}

          <button
            className="generate-btn"
            onClick={handleGenerate}
            disabled={loading}
          >
            {loading ? '生成中...' : 'サムネイルを生成'}
          </button>
        </div>

        {design && (
          <div className="preview-section">
            <h2>プレビュー</h2>
            <div className="canvas-wrapper">
              <canvas ref={canvasRef} />
            </div>
            <button className="download-btn" onClick={handleDownload}>
              PNGでダウンロード
            </button>
          </div>
        )}

        {!design && (
          <div className="canvas-wrapper placeholder">
            <canvas ref={canvasRef} width={1200} height={630} />
            <p className="placeholder-text">タイトルを入力して生成ボタンを押してください</p>
          </div>
        )}
      </main>
    </div>
  )
}
