'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Download, ExternalLink, FileText, ShieldCheck, UserRound } from 'lucide-react'

export default function Page() {
  const [prn, setPrn] = useState('')
  const [motherName, setMotherName] = useState('')
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const resultPanelRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!resultUrl) return
    resultPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    return () => URL.revokeObjectURL(resultUrl)
  }, [resultUrl])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setIsError(false)
    setResultUrl(null)

    if (!prn.trim() || !motherName.trim()) {
      setMessage('Please enter your PRN and mother’s name.')
      setIsError(true)
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch('/api/result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prn, motherName }),
      })

      if (!response.ok) {
        const result = await response.json().catch(() => null)
        throw new Error(result?.error || 'Unable to retrieve the result. Please try again.')
      }

      const pdf = await response.blob()
      if (pdf.type !== 'application/pdf') {
        throw new Error('The result PDF is temporarily unavailable.')
      }

      setResultUrl(URL.createObjectURL(pdf))
      setMessage('Your result is ready below.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to retrieve the result. Please try again.')
      setIsError(true)
    } finally {
      setIsLoading(false)
    }
  }

  function clearResult() {
    setMessage('')
    setIsError(false)
    setResultUrl(null)
  }

  return (
    <main className="portal-shell">
      <section className="lookup-panel" aria-labelledby="portal-title">
        <div className="panel-content">
          <div className="identity">
            <div className="institute-mark" aria-hidden="true"><span>N</span><i /></div>
            <p className="institute-name">Nutan Maharashtra Institute<br className="desktop-break" /> of Engineering &amp; Technology</p>
            <p className="portal-label">STUDENT RESULT ACCESS</p>
          </div>

          <div className="form-area">
            <div className="form-heading">
              <p className="eyebrow">WELCOME</p>
              <h1 id="portal-title">View your result</h1>
              <p className="intro">Enter a PRN and mother’s name to open the semester result.</p>
            </div>

            <form onSubmit={handleSubmit} noValidate aria-busy={isLoading}>
              <div className="lookup-fields">
                <div className="lookup-field">
                  <label htmlFor="prn">PRN number</label>
                  <div className="input-wrap">
                    <FileText aria-hidden="true" size={18} />
                    <input
                      id="prn"
                      name="prn"
                      type="text"
                      className="font-mono"
                      inputMode="text"
                      autoComplete="off"
                      spellCheck={false}
                      maxLength={32}
                      placeholder="Enter your PRN number"
                      value={prn}
                      onChange={(event) => {
                        setPrn(event.target.value)
                        clearResult()
                      }}
                      aria-describedby="prn-help prn-message"
                    />
                  </div>
                </div>
                <div className="lookup-field">
                  <label htmlFor="mother-name">Mother&apos;s name</label>
                  <div className="input-wrap">
                    <UserRound aria-hidden="true" size={18} />
                    <input
                      id="mother-name"
                      name="motherName"
                      type="text"
                      autoComplete="off"
                      maxLength={120}
                      placeholder="Enter mother’s name"
                      value={motherName}
                      onChange={(event) => {
                        setMotherName(event.target.value)
                        clearResult()
                      }}
                      aria-describedby="prn-help prn-message"
                    />
                  </div>
                </div>
              </div>
              <p id="prn-help" className="field-hint">Both details are required to open the result.</p>
              <button type="submit" className="submit-button" disabled={isLoading}>
                {isLoading ? 'Checking details…' : 'View result'}
                {!isLoading && <ArrowRight aria-hidden="true" size={18} />}
              </button>
              <p id="prn-message" className={`form-message${isError ? ' error' : ''}`} aria-live="polite">{message}</p>
            </form>

            {resultUrl && (
              <section ref={resultPanelRef} className="result-panel" aria-label="Semester 3 result PDF">
                <div className="result-header">
                  <div>
                    <p className="result-kicker">DOCUMENT READY</p>
                    <h2>Semester 3 result</h2>
                  </div>
                  <div className="result-actions">
                    <a className="open-link" href={resultUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink aria-hidden="true" size={16} />
                      Open PDF
                    </a>
                    <a className="download-link" href={resultUrl} download="NMIET-Sem-3-Result.pdf">
                      <Download aria-hidden="true" size={16} />
                      Download PDF
                    </a>
                  </div>
                </div>
                <iframe
                  className="pdf-frame"
                  src={resultUrl}
                  title="Semester 3 result PDF"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                />
              </section>
            )}

            <div className="privacy-note">
              <ShieldCheck aria-hidden="true" size={18} />
              <p>Your details are used only for this lookup and are not saved by this page.</p>
            </div>
          </div>

          <footer className="panel-footer">
            <span>Student result access</span>
            <span className="footer-dot" aria-hidden="true">·</span>
            <span>Semester 3</span>
          </footer>
        </div>
      </section>

      <aside className="campus-panel" aria-label="Nutan Maharashtra Institute of Engineering and Technology campus">
        <div className="campus-overlay" />
        <div className="campus-caption">
          <span className="caption-rule" />
          <p>LEARNING. ENGINEERING. TOMORROW.</p>
          <h2>Nutan Maharashtra<br />Institute of Engineering &amp; Technology</h2>
          <span className="caption-location">Talegaon Dabhade, Maharashtra</span>
        </div>
        <div className="unofficial-badge">SEMESTER 3 · RESULT ACCESS</div>
      </aside>
    </main>
  )
}
