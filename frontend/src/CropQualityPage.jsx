import React, { useState, useRef, useEffect } from 'react'
import { estimateCropQuality } from './api'
import { Camera, Upload, RotateCcw, Sparkles, CheckCircle2, Info, AlertCircle } from 'lucide-react'

function CropQualityPage({ language }) {
  const isTamil = language === 'ta'
  const [cropName, setCropName] = useState('')
  const [photo, setPhoto] = useState('')
  const [cameraOpen, setCameraOpen] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const videoRef = useRef(null)
  const streamRef = useRef(null)

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    setCameraOpen(false)
  }

  useEffect(() => {
    return () => stopCamera()
  }, [])

  const runAnalysis = async (base64Img) => {
    setError('')
    setAnalyzing(true)
    setResult(null)
    try {
      const data = await estimateCropQuality(base64Img, cropName.trim())
      setResult(data)
    } catch (err) {
      setError(err.message || (isTamil ? 'தர மதிப்பீட்டைப் பெற முடியவில்லை.' : 'Could not analyze image quality. Please try again.'))
    } finally {
      setAnalyzing(false)
    }
  }

  const openCamera = async () => {
    setError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(isTamil ? 'கேமரா கிடைக்கவில்லை. புகைப்படத்தை பதிவேற்றவும்.' : 'Camera is unavailable on this device. Please upload a photo.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      })
      streamRef.current = stream
      setCameraOpen(true)
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play().catch(() => {})
        }
      }, 100)
    } catch {
      setError(isTamil ? 'கேமரா அனுமதி கிடைக்கவில்லை.' : 'Unable to access camera. Please upload a photo file.')
    }
  }

  const capturePhoto = () => {
    if (!videoRef.current || !videoRef.current.videoWidth) return
    const video = videoRef.current
    const canvas = document.createElement('canvas')
    const maxWidth = 900
    const scale = Math.min(1, maxWidth / video.videoWidth)
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
    const imgData = canvas.toDataURL('image/jpeg', 0.8)
    setPhoto(imgData)
    stopCamera()
    runAnalysis(imgData)
  }

  const handleUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const base64Img = ev.target.result
      setPhoto(base64Img)
      runAnalysis(base64Img)
    }
    reader.readAsDataURL(file)
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', alignItems: 'start' }}>
      <div className="agri-card" style={{ padding: '24px' }}>
        <h2 style={{ margin: '0 0 8px', fontSize: '18px', color: 'var(--agri-forest-deep)' }}>
          {isTamil ? 'பயிர் புகைப்படத்தைப் பதிவேற்றவும்' : 'Upload or Capture Crop Photograph'}
        </h2>
        <p style={{ margin: '0 0 18px', fontSize: '13.5px', color: 'var(--agri-text-muted)' }}>
          {isTamil
            ? 'புகைப்படத்தில் தெரியும் நிறம் மற்றும் தன்மையை அடிப்படையாகக் கொண்டு தோராய தரம் கணிக்கப்படும்.'
            : 'Upload a clear daylight photograph of your harvested crop to check its visible quality grade.'}
        </p>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
            {isTamil ? 'பயிரின் பெயர் (விருப்பம்)' : 'Crop Name (Optional)'}
          </label>
          <input
            type="text"
            placeholder={isTamil ? 'எ.கா: தக்காளி, வெங்காயம்' : 'e.g. Tomato, Onion, Banana'}
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--agri-border-strong)' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <button type="button" className="agri-btn-secondary" onClick={openCamera}>
            <Camera size={16} />
            {isTamil ? 'கேமரா திற' : 'Use Camera'}
          </button>

          <label className="agri-btn-primary" style={{ cursor: 'pointer' }}>
            <Upload size={16} />
            {isTamil ? 'புகைப்படம் பதிவேற்ற' : 'Upload Photo'}
            <input type="file" accept="image/*" onChange={handleUpload} style={{ display: 'none' }} />
          </label>
        </div>

        {error && (
          <div className="agri-alert agri-alert-error">
            <AlertCircle size={17} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {cameraOpen && (
          <div style={{ marginTop: '12px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--agri-border)' }}>
            <video ref={videoRef} autoPlay playsInline style={{ width: '100%', maxHeight: '280px', objectFit: 'cover', background: '#111' }} />
            <div style={{ display: 'flex', gap: '10px', padding: '10px', background: '#F5F8E9' }}>
              <button type="button" className="agri-btn-primary" onClick={capturePhoto}>
                {isTamil ? 'படம் எடுக்கவும்' : 'Capture'}
              </button>
              <button type="button" className="agri-btn-secondary" onClick={stopCamera}>
                {isTamil ? 'ரத்து' : 'Cancel'}
              </button>
            </div>
          </div>
        )}

        {photo && !cameraOpen && (
          <div style={{ marginTop: '14px' }}>
            <img
              src={photo}
              alt="Crop preview"
              style={{ width: '100%', maxHeight: '280px', objectFit: 'cover', borderRadius: '10px', border: '1px solid var(--agri-border)' }}
            />
            <button
              type="button"
              className="agri-btn-secondary"
              style={{ marginTop: '10px' }}
              onClick={() => {
                setPhoto('')
                setResult(null)
              }}
            >
              <RotateCcw size={15} />
              {isTamil ? 'வேறு படம் தேர்வு செய்' : 'Choose Another Photo'}
            </button>
          </div>
        )}
      </div>

      {/* Analysis Result Card */}
      <div className="agri-card" style={{ padding: '24px' }}>
        <h2 style={{ margin: '0 0 16px', fontSize: '18px', color: 'var(--agri-forest-deep)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles size={19} color="#287C3F" />
          {isTamil ? 'மதிப்பீட்டு முடிவுகள்' : 'Quality Assessment Result'}
        </h2>

        {analyzing ? (
          <div className="agri-loading-state">
            <p>{isTamil ? 'புகைப்படத்தின் தரம் ஆய்வு செய்யப்படுகிறது...' : 'Evaluating visible crop quality...'}</p>
          </div>
        ) : result ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ background: '#F5F8E9', border: '1px solid var(--agri-border-strong)', borderRadius: '10px', padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <div style={{ fontSize: '12.5px', color: 'var(--agri-text-muted)' }}>
                  {isTamil ? 'பார்வைத் தர மதிப்பீடு' : 'Estimated Visible Quality'}
                </div>
                <strong style={{ fontSize: '20px', color: 'var(--agri-forest-deep)' }}>
                  {isTamil ? (result.tamil_grade || result.quality_grade) : result.quality_grade}
                </strong>
              </div>
              {result.quality_score !== undefined && (
                <span style={{ background: '#287C3F', color: '#fff', padding: '6px 14px', borderRadius: '20px', fontSize: '14px', fontWeight: 700 }}>
                  {result.quality_score} / 100
                </span>
              )}
            </div>

            {Array.isArray(result.features) && result.features.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {result.features.map((feat, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', color: 'var(--agri-text)' }}>
                    <CheckCircle2 size={15} color="#287C3F" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            )}

            {result.recommendation && (
              <p style={{ margin: 0, fontSize: '14px', color: 'var(--agri-text)', lineHeight: 1.55 }}>
                {result.recommendation}
              </p>
            )}

            <div className="agri-alert agri-alert-warn" style={{ marginBottom: 0 }}>
              <Info size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>
                {isTamil
                  ? 'குறிப்பு: இது புகைப்படத்தின் அடிப்படையில் வழங்கப்படும் தோராய மதிப்பீடு மட்டுமே. இது அறிவியல் ஆய்வகச் சான்றிதழ் அல்ல.'
                  : 'Disclaimer: This is an estimated visual assessment based on your uploaded photograph and is not a laboratory-certified grade.'}
              </span>
            </div>
          </div>
        ) : (
          <div className="agri-empty-state" style={{ padding: '32px 16px' }}>
            <Sparkles size={32} color="#287C3F" />
            <p>
              {isTamil
                ? 'தர மதிப்பீட்டைப் பார்க்க இடதுபுறத்தில் உள்ள பயிர் புகைப்படத்தைப் பதிவேற்றவும்.'
                : 'Upload or capture a crop photograph on the left to view the visible quality estimate.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default CropQualityPage
