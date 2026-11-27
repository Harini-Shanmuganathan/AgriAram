/**
 * VoiceAssistantModal.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * AI Voice Assistant for Farmer and Buyer Dashboards.
 *
 * Features:
 *  - Calls /ai/chat (centralized AI) with authenticated role
 *  - EDITABLE TRANSCRIPT: speech → input bar → review/edit → manual Send
 *  - Plays Edge-TTS neural audio (Pallavi/Valluvar/Neerja/Prabhat)
 *  - Browser SpeechSynthesis fallback when Edge-TTS is unavailable
 *  - Gender toggle (Female / Male) persisted in localStorage
 *  - Speed selector (0.75x / 1.0x / 1.25x) persisted in localStorage
 *  - Play / Pause / Resume / Stop audio playback controls
 *  - Helpful error messages for mic permission denied
 *  - All existing navigation action logic preserved
 * ─────────────────────────────────────────────────────────────────────────────
 */

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { aiChat } from './api'

// ── Load / save voice prefs from localStorage ─────────────────────────────────
function loadPref(key, defaultVal) {
  try {
    const v = localStorage.getItem(key)
    return v !== null ? JSON.parse(v) : defaultVal
  } catch { return defaultVal }
}

function VoiceAssistantModal({ language, role, onClose, onNavigate }) {
  const isTamil = language === 'ta'

  // ── Voice preference state ─────────────────────────────────────────────────
  const [voiceGender, setVoiceGender] = useState(() => loadPref('agriaramVoiceGender', 'female'))
  const [speechSpeed, setSpeechSpeed] = useState(() => loadPref('agriaramSpeechSpeed', 1.0))

  // ── Chat state ─────────────────────────────────────────────────────────────
  const [listening, setListening]   = useState(false)
  const [inputText, setInputText]   = useState('')
  const [messages, setMessages]     = useState([
    {
      sender: 'assistant',
      text: isTamil
        ? 'வணக்கம்! நான் உங்கள் அக்ரிஅறம் AI உதவியாளர். உங்கள் பயிர்கள், விலைகள், வாங்குபவர்கள் பற்றி கேளுங்கள்!'
        : 'Hello! I am your AgriAram AI Assistant. Ask me about your crops, prices, buyers, or orders!'
    }
  ])
  const [processing, setProcessing] = useState(false)
  const [audioState, setAudioState] = useState('idle') // 'idle' | 'playing' | 'paused'

  // ── Refs ───────────────────────────────────────────────────────────────────
  const recognitionRef  = useRef(null)
  const audioRef        = useRef(null)
  const messagesEndRef  = useRef(null)
  const inputRef        = useRef(null)

  // ── Auto-scroll ────────────────────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, processing])

  // ── Setup SpeechRecognition ───────────────────────────────────────────────
  // IMPORTANT: Speech is placed into the input bar for review/edit, NOT auto-sent.
  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) return

    const rec = new SR()
    rec.lang = isTamil ? 'ta-IN' : 'en-IN'
    rec.continuous = false
    rec.interimResults = false

    rec.onstart = () => setListening(true)
    rec.onend   = () => setListening(false)

    rec.onerror = (e) => {
      console.warn('Speech recognition error:', e.error)
      setListening(false)

      // Show helpful messages for common errors
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        alert(isTamil
          ? '🎙️ மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. உலாவி அமைப்புகளில் மைக்ரோஃபோன் அணுகலை இயக்கவும்.'
          : '🎙️ Microphone permission denied. Please enable microphone access in your browser settings.')
      } else if (e.error === 'no-speech') {
        // Silently ignore — user just didn't speak
      } else if (e.error === 'network') {
        alert(isTamil
          ? '🌐 இணைய இணைப்பு தேவை. உங்கள் இணையத்தை சரிபார்க்கவும்.'
          : '🌐 Network connection required for speech recognition. Please check your internet.')
      }
    }

    // KEY CHANGE: Append recognized speech to input bar instead of auto-sending
    rec.onresult = (e) => {
      const transcript = e.results[0][0].transcript
      if (transcript) {
        setInputText(prev => {
          // If input already has text, append with a space separator
          const existing = prev.trim()
          return existing ? existing + ' ' + transcript : transcript
        })
        // Focus the input so user can review and edit
        setTimeout(() => { inputRef.current?.focus() }, 100)
      }
    }

    recognitionRef.current = rec

    return () => {
      try { rec.abort() } catch {}
    }
  }, [language, isTamil])

  // ── Cleanup audio on unmount ──────────────────────────────────────────────
  useEffect(() => {
    return () => { stopAudio() }
  }, [])

  // ── Persist voice prefs ───────────────────────────────────────────────────
  const updateGender = (g) => {
    setVoiceGender(g)
    localStorage.setItem('agriaramVoiceGender', JSON.stringify(g))
  }
  const updateSpeed = (s) => {
    setSpeechSpeed(s)
    localStorage.setItem('agriaramSpeechSpeed', JSON.stringify(s))
  }

  // ── Audio controls ────────────────────────────────────────────────────────
  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
    }
    // Also stop browser speech synthesis fallback
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
    setAudioState('idle')
  }, [])

  const pauseAudio = () => {
    if (audioRef.current && audioState === 'playing') {
      audioRef.current.pause()
      setAudioState('paused')
    } else if (window.speechSynthesis && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause()
      setAudioState('paused')
    }
  }

  const resumeAudio = () => {
    if (audioRef.current && audioState === 'paused') {
      audioRef.current.play()
      setAudioState('playing')
    } else if (window.speechSynthesis && window.speechSynthesis.paused) {
      window.speechSynthesis.resume()
      setAudioState('playing')
    }
  }

  // Browser SpeechSynthesis fallback
  const speakWithBrowserFallback = (text) => {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = isTamil ? 'ta-IN' : 'en-IN'
    utterance.rate = speechSpeed
    const voices = window.speechSynthesis.getVoices()
    const targetLang = isTamil ? 'ta' : 'en'
    const match = voices.find(v => v.lang.includes(targetLang))
    if (match) utterance.voice = match
    utterance.onstart = () => setAudioState('playing')
    utterance.onend   = () => setAudioState('idle')
    utterance.onerror = () => setAudioState('idle')
    window.speechSynthesis.speak(utterance)
  }

  const playAudio = (base64DataUrl, speed) => {
    stopAudio()
    const audio = new Audio(base64DataUrl)
    audio.playbackRate = speed
    audioRef.current = audio

    audio.onplay  = () => setAudioState('playing')
    audio.onpause = () => { if (!audio.ended) setAudioState('paused') }
    audio.onended = () => setAudioState('idle')
    audio.onerror = () => setAudioState('idle')

    audio.play().catch(() => setAudioState('idle'))
  }

  // ── Send a message to /ai/chat (only on explicit Send click or Enter) ──────
  const handleUserQuery = async (query) => {
    const q = (typeof query === 'string' ? query : inputText || '').trim()
    if (!q) return

    const userRole = (role || 'farmer').toLowerCase()

    setMessages(prev => [...prev, { sender: 'user', text: q }])
    setInputText('')
    setProcessing(true)
    stopAudio()

    try {
      // Call the centralized AI endpoint
      const res = await aiChat(q, language, userRole, voiceGender, speechSpeed)

      const reply = res.reply || res.text_response ||
        (isTamil ? 'மன்னிக்கவும், தகவலைப் பெற முடியவில்லை.' : 'Sorry, could not process your request.')

      setMessages(prev => [...prev, { sender: 'assistant', text: reply }])

      // Play neural audio if returned; otherwise use browser fallback
      if (res.audio_base64) {
        playAudio(res.audio_base64, speechSpeed)
      } else {
        speakWithBrowserFallback(reply)
      }

      // Handle navigation actions (unchanged from original)
      if (res.action && res.action.startsWith('navigate_')) {
        const pageKey = res.action.replace('navigate_', '')
        setTimeout(() => {
          if (onNavigate) onNavigate(pageKey)
        }, 1500)
      }
    } catch {
      const fallback = isTamil
        ? 'மன்னிக்கவும், சர்வர் இணைப்பில் பிழை ஏற்பட்டது.'
        : 'Sorry, could not connect to the AI service. Please try again.'
      setMessages(prev => [...prev, { sender: 'assistant', text: fallback }])
    } finally {
      setProcessing(false)
    }
  }

  // ── Mic toggle ────────────────────────────────────────────────────────────
  const startListening = () => {
    if (!recognitionRef.current) {
      alert(isTamil
        ? '🎙️ உங்கள் உலாவியில் குரல் உள்ளீடு ஆதரிக்கப்படவில்லை. கீழே தட்டச்சு செய்யவும்.'
        : '🎙️ Speech recognition is not supported in your browser. Please type below.')
      return
    }
    try { recognitionRef.current.start() } catch { recognitionRef.current.stop() }
  }

  const stopListening = () => {
    if (recognitionRef.current) recognitionRef.current.stop()
  }

  // ── Sample commands (same as original) ───────────────────────────────────
  const sampleCommands = isTamil
    ? [
        'தக்காளி விலை என்ன?',
        'வெங்காயம் விலை கணிப்பு',
        role === 'Farmer' ? 'விளைபொருள் சேர்க்க' : 'பயிர்களைப் பார்க்க',
        role === 'Farmer' ? 'வாங்குபவர் சலுகைகள்' : 'தேவை பதிவு செய்',
        'எனது ஆர்டர்கள்'
      ]
    : [
        'What is tomato price?',
        'Onion price forecast',
        role === 'Farmer' ? 'Add Crop' : 'Browse Crops',
        role === 'Farmer' ? 'Buyer Offers' : 'Post Requirement',
        'My Orders'
      ]

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: '15px' }}>
      <div style={{ background: 'white', borderRadius: '16px', maxWidth: '520px', width: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>

        {/* ── Modal Header ── */}
        <div style={{ background: '#245c35', color: 'white', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '24px' }}>🎙️</span>
            <div>
              <h3 style={{ margin: 0, fontSize: '18px' }}>
                {isTamil ? 'தமிழ் AI உதவியாளர்' : 'AI Voice Assistant'}
              </h3>
              <small style={{ opacity: 0.85 }}>AgriAram Smart Voice Intelligence</small>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'white', fontSize: '22px', cursor: 'pointer' }}
          >✕</button>
        </div>

        {/* ── Voice Controls Bar ── */}
        <div style={{ background: '#eef6ec', borderBottom: '1px solid #d8edd9', padding: '8px 14px', display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', flexShrink: 0 }}>

          {/* Gender toggle */}
          <div style={{ display: 'flex', gap: '3px', background: '#d8edd9', borderRadius: '8px', padding: '2px' }}>
            {['female', 'male'].map(g => (
              <button
                key={g}
                onClick={() => updateGender(g)}
                style={{
                  border: 'none',
                  background: voiceGender === g ? '#245c35' : 'transparent',
                  color: voiceGender === g ? 'white' : '#245c35',
                  borderRadius: '6px',
                  padding: '4px 11px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'inherit'
                }}
              >
                {g === 'female'
                  ? (isTamil ? '♀ பெண் குரல்' : '♀ Female')
                  : (isTamil ? '♂ ஆண் குரல்' : '♂ Male')}
              </button>
            ))}
          </div>

          {/* Speed selector */}
          <div style={{ display: 'flex', gap: '3px', background: '#d8edd9', borderRadius: '8px', padding: '2px' }}>
            {[0.75, 1.0, 1.25].map(s => (
              <button
                key={s}
                onClick={() => updateSpeed(s)}
                style={{
                  border: 'none',
                  background: speechSpeed === s ? '#245c35' : 'transparent',
                  color: speechSpeed === s ? 'white' : '#245c35',
                  borderRadius: '6px',
                  padding: '4px 10px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'inherit'
                }}
              >
                {s}x
              </button>
            ))}
          </div>

          {/* Audio playback controls */}
          {audioState !== 'idle' && (
            <div style={{ display: 'flex', gap: '3px', marginLeft: 'auto' }}>
              {audioState === 'playing' && (
                <button onClick={pauseAudio} style={{ border: '1px solid #c2e2c5', background: 'white', borderRadius: '6px', padding: '4px 10px', cursor: 'pointer', color: '#245c35', fontSize: '13px' }}>⏸ {isTamil ? 'இடை நிறுத்து' : 'Pause'}</button>
              )}
              {audioState === 'paused' && (
                <button onClick={resumeAudio} style={{ border: '1px solid #245c35', background: '#245c35', borderRadius: '6px', padding: '4px 10px', cursor: 'pointer', color: 'white', fontSize: '13px' }}>▶ {isTamil ? 'தொடர்' : 'Resume'}</button>
              )}
              <button onClick={stopAudio} style={{ border: '1px solid #c2e2c5', background: 'white', borderRadius: '6px', padding: '4px 10px', cursor: 'pointer', color: '#dc2626', fontSize: '13px' }}>⏹ {isTamil ? 'நிறுத்து' : 'Stop'}</button>
            </div>
          )}
        </div>

        {/* ── Messages Body ── */}
        <div style={{ flex: 1, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', background: '#f8faf7' }}>
          {messages.map((m, idx) => (
            <div
              key={idx}
              style={{
                alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '82%',
                padding: '12px 16px',
                borderRadius: '14px',
                background: m.sender === 'user' ? '#245c35' : 'white',
                color: m.sender === 'user' ? 'white' : '#222',
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                fontSize: '14px',
                lineHeight: '1.5'
              }}
            >
              {m.text}
            </div>
          ))}

          {processing && (
            <div style={{ alignSelf: 'flex-start', color: '#166534', fontSize: '13px', fontStyle: 'italic' }}>
              ⏳ {isTamil ? 'பதிலளிக்கிறது...' : 'Processing...'}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* ── Quick Suggestion Chips ── */}
        <div style={{ padding: '8px 16px', background: '#eef6ec', display: 'flex', gap: '8px', overflowX: 'auto', whiteSpace: 'nowrap', flexShrink: 0, borderTop: '1px solid #d8edd9' }}>
          {sampleCommands.map((cmd, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleUserQuery(cmd)}
              style={{
                background: 'white',
                border: '1px solid #c2e2c5',
                borderRadius: '16px',
                padding: '5px 12px',
                fontSize: '12px',
                color: '#245c35',
                cursor: 'pointer',
                flexShrink: 0,
                fontFamily: 'inherit'
              }}
            >
              💬 {cmd}
            </button>
          ))}
        </div>

        {/* ── Voice and Text Input Controls ── */}
        {/* Speech goes into input bar for review/edit — NOT auto-sent */}
        <div style={{ padding: '16px', background: 'white', borderTop: '1px solid #e5eee2', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button
              type="button"
              onClick={listening ? stopListening : startListening}
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                border: 'none',
                background: listening ? '#dc2626' : '#245c35',
                color: 'white',
                fontSize: '22px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: listening ? '0 0 15px rgba(220, 38, 38, 0.5)' : 'none',
                transition: 'all 0.2s ease',
                flexShrink: 0
              }}
              title={listening
                ? (isTamil ? 'கேட்கிறது... நிறுத்த கிளிக் செய்யவும்' : 'Listening… click to stop')
                : (isTamil ? 'பேசுங்கள் — உரை உள்ளீட்டில் தோன்றும்' : 'Speak — text will appear in the input')}
            >
              {listening ? '⏹️' : '🎙️'}
            </button>

            <form
              onSubmit={(e) => { e.preventDefault(); handleUserQuery(inputText) }}
              style={{ display: 'flex', gap: '8px', flex: 1 }}
            >
              <input
                ref={inputRef}
                type="text"
                placeholder={isTamil ? 'கேள்வி கேளுங்கள் அல்லது பேசுங்கள்...' : 'Type or speak your question...'}
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                style={{
                  flex: 1,
                  padding: '12px 14px',
                  borderRadius: '25px',
                  border: '1px solid #cbdccf',
                  fontSize: '14px',
                  outline: 'none',
                  fontFamily: 'inherit'
                }}
              />
              <button
                type="submit"
                disabled={processing || !inputText.trim()}
                style={{
                  padding: '10px 18px',
                  background: '#245c35',
                  color: 'white',
                  border: 'none',
                  borderRadius: '20px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  opacity: (processing || !inputText.trim()) ? 0.5 : 1
                }}
              >
                {isTamil ? 'அனுப்பு' : 'Send'}
              </button>
            </form>
          </div>

          {listening && (
            <p style={{ margin: '8px 0 0', textAlign: 'center', color: '#dc2626', fontSize: '12px', fontWeight: 'bold' }}>
              🔴 {isTamil ? 'கேட்கிறது... பேசுங்கள், உரை உள்ளீட்டில் தோன்றும். அனுப்பு பொத்தானை அழுத்தி அனுப்பவும்.' : 'Listening... Speak now. Text appears in the input. Click Send when ready.'}
            </p>
          )}
        </div>

      </div>
    </div>
  )
}

export default VoiceAssistantModal
