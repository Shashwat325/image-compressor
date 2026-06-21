import { useState, useRef, useCallback, useEffect } from 'react'
import imageCompression from 'browser-image-compression'
import './App.css'

function formatSize(bytes) {
  if (bytes === 0) return '0 B'
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
}

export default function App() {
  const [image, setImage] = useState(null)
  const [quality, setQuality] = useState(80)
  const [compressed, setCompressed] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [compressing, setCompressing] = useState(false)
  const [tab, setTab] = useState('side-by-side')
  const fileInputRef = useRef(null)
  const abortRef = useRef(null)

  const compress = useCallback(async (imgObj, q) => {
    if (!imgObj) return
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setCompressing(true)
    try {
      // maxSizeMB is set to q% of original — guarantees file gets smaller
      const maxSizeMB = (imgObj.file.size * (q / 100)) / (1024 * 1024)
      const options = {
        initialQuality: q / 100,
        maxSizeMB: Math.max(maxSizeMB, 0.01), // floor at 10KB to avoid errors
        useWebWorker: true,
        signal: controller.signal,
      }
      const compressedBlob = await imageCompression(imgObj.file, options)
      const dataUrl = await imageCompression.getDataUrlFromFile(compressedBlob)
      setCompressed({ dataUrl, size: compressedBlob.size, blob: compressedBlob })
    } catch (err) {
      if (err.name !== 'AbortError') console.error(err)
    } finally {
      setCompressing(false)
    }
  }, [])

  useEffect(() => {
    if (image) compress(image, quality)
  }, [image, quality, compress])

  const handleFile = useCallback((file) => {
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new window.Image()
      img.onload = () => {
        setImage({ file, dataUrl: e.target.result, width: img.naturalWidth, height: img.naturalHeight })
        setQuality(80)
        setTab('side-by-side')
        setCompressed(null)
      }
      img.src = e.target.result
    }
    reader.readAsDataURL(file)
  }, [])

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files[0])
  }, [handleFile])

  const handleDownload = () => {
    if (!compressed) return
    const ext = image.file.type === 'image/png' ? 'png' : 'jpg'
    const name = image.file.name.replace(/\.[^/.]+$/, '')
    const url = URL.createObjectURL(compressed.blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${name}_compressed.${ext}`
    a.click()
    URL.revokeObjectURL(url)
  }

  const reset = () => { setImage(null); setCompressed(null); setQuality(80) }

  const saved = image && compressed ? image.file.size - compressed.size : 0
  const reduction = image && saved > 0 ? Math.round((saved / image.file.size) * 100) : 0

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">⬡</span>
            <span className="logo-text">Squish</span>
          </div>
          <p className="tagline">Compress images in your browser — free, instant, private.</p>
          <button  onClick={() => window.open('https://digitalheroesco.com/', '_blank')} className="btn-digital">
            Build for Digital Heroes
          </button>
        </div>
      </header>

      <main className="main">
        {!image ? (
          <div
            className={`dropzone${dragging ? ' dragging' : ''}`}
            onClick={() => fileInputRef.current?.click()}
            onDrop={onDrop}
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            role="button"
            tabIndex={0}
            aria-label="Upload image"
            onKeyDown={e => e.key === 'Enter' && fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: 'none' }}
              onChange={e => handleFile(e.target.files[0])}
            />
            <div className="dropzone-icon">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="17 8 12 3 7 8"/>
                <line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
            </div>
            <p className="dropzone-title">Drop your image here</p>
            <p className="dropzone-sub">or click to browse · JPG, PNG, WebP</p>
            <p className="dropzone-note">Your image never leaves your device.</p>
          </div>
        ) : (
          <div className="workspace">
            <div className="stats-row">
              <div className="stat">
                <span className="stat-label">Original</span>
                <span className="stat-value">{formatSize(image.file.size)}</span>
              </div>
              <div className="stat-arrow">→</div>
              <div className="stat">
                <span className="stat-label">Compressed</span>
                <span className="stat-value">
                  {compressing ? <span className="pulsing">…</span> : compressed ? formatSize(compressed.size) : '—'}
                </span>
              </div>
              <div className="stat">
                <span className="stat-label">Saved</span>
                <span className="stat-value stat-green">
                  {compressing ? '…' : saved > 0 ? `${formatSize(saved)} (${reduction}%)` : '—'}
                </span>
              </div>
              <div className="stat">
                <span className="stat-label">Dimensions</span>
                <span className="stat-value mono">{image.width} × {image.height}</span>
              </div>
            </div>

            <div className="quality-block">
              <div className="quality-header">
                <label htmlFor="quality-slider">Quality</label>
                <span className="quality-val">{quality}%</span>
              </div>
              <input
                id="quality-slider"
                type="range"
                min={10}
                max={100}
                step={1}
                value={quality}
                onChange={e => setQuality(Number(e.target.value))}
              />
              <div className="quality-labels">
                <span>Smaller file</span>
                <span>Higher quality</span>
              </div>
            </div>

            <div className="tabs">
              {['side-by-side', 'original', 'compressed'].map(t => (
                <button key={t} className={`tab${tab === t ? ' active' : ''}`} onClick={() => setTab(t)}>
                  {t === 'side-by-side' ? 'Side by side' : t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>

            <div className={`preview-area${tab === 'side-by-side' ? ' two-col' : ''}`}>
              {(tab === 'side-by-side' || tab === 'original') && (
                <div className="preview-block">
                  <span className="preview-label">Original · {formatSize(image.file.size)}</span>
                  <img src={image.dataUrl} alt="Original" className="preview-img" />
                </div>
              )}
              {(tab === 'side-by-side' || tab === 'compressed') && (
                <div className="preview-block">
                  <span className="preview-label">Compressed{compressed ? ` · ${formatSize(compressed.size)}` : ''}</span>
                  {compressing
                    ? <div className="preview-loading">Compressing…</div>
                    : compressed && <img src={compressed.dataUrl} alt="Compressed" className="preview-img" />
                  }
                </div>
              )}
            </div>

            <div className="actions">
              <button className="btn-primary" onClick={handleDownload} disabled={!compressed || compressing}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="7 10 12 15 17 10"/>
                  <line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                {compressing ? 'Compressing…' : 'Download compressed'}
              </button>
              <button className="btn-ghost" onClick={reset}>Compress another</button>
            </div>
          </div>
        )}
      </main>

      <footer className="footer">
        <p>Built with React · No files uploaded · 100% browser-based</p>
      </footer>
    </div>
  )
}
