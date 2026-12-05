/**
 * AIChatWidget.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Home Page floating AI Assistant for AgriAram (அக்ரிஅறம்).
 * Features:
 * - Conversational AI Assistant in Tamil & English (voice & text)
 * - "Register with AI" (AI மூலம் பதிவு செய்) step-by-step guidance
 * - Secure local password collection (never sent to external LLMs)
 * - GPS and interactive address collection
 * - Immediate language switching with instant audio cutoff & response restart
 * - Moderately enlarged responsive UI (440px desktop, full mobile)
 * - Neural Edge-TTS + SpeechSynthesis fallback
 * ─────────────────────────────────────────────────────────────────────────────
 */

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { aiChat, registerFarmer, registerBuyer } from './api'
import './AIChatWidget.css'

function loadVoicePrefs() {
  try {
    return JSON.parse(localStorage.getItem('agriaramVoicePrefs')) || {}
  } catch {
    return {}
  }
}

function saveVoicePrefs(prefs) {
  localStorage.setItem('agriaramVoicePrefs', JSON.stringify(prefs))
}

const SUGGESTIONS = {
  ta: [
    '✨ AI மூலம் பதிவு செய்',
    'தக்காளி விலை என்ன?',
    'அக்ரிஅறம் எப்படி பயன்படுத்துவது?',
    'விவசாயி பதிவு செய்வது எப்படி?',
    'இன்றைய சந்தை விலை என்ன?'
  ],
  en: [
    '✨ Register with AI',
    'What is tomato price today?',
    'How do I use AgriAram?',
    'How to register as a farmer?',
    'What crops are available?'
  ]
}

const FARMER_SUGGESTIONS = {
  ta: [
    'இன்றைய தக்காளி விலை என்ன?',
    'எப்படி அதிக லாபம் பெறுவது?',
    'வாங்குபவர்களை எப்படித் தேடுவது?',
    'பயிர் தரத்தை எப்படிச் சரிபார்ப்பது?',
    'மீதமுள்ள பயிர்களை என்ன செய்வது?'
  ],
  en: [
    'What is tomato price today?',
    'How do I calculate net return?',
    'How to find suitable buyers?',
    'How does crop quality estimation work?',
    'How to handle unsold crops?'
  ]
}

const BUYER_SUGGESTIONS = {
  ta: [
    'இன்றைய தக்காளி விலை என்ன?',
    'பயிர்களை எப்படித் தேடுவது?',
    'என் தேவையை எப்படிப் பதிவிடுவது?',
    'ஆர்டர் நிலையை எங்கே பார்ப்பது?',
    'சலுகைகளை எப்படி அனுப்புவது?'
  ],
  en: [
    'What is tomato price today?',
    'How do I browse available crops?',
    'How to post a buyer requirement?',
    'Where can I track my orders?',
    'How to send an offer to a farmer?'
  ]
}

export default function AIChatWidget({ language, onNavigateToAuth, userRole = 'visitor', userName = '' }) {
  const prefs = loadVoicePrefs()

  // ── State ──────────────────────────────────────────────────────────────────
  const [open, setOpen]               = useState(false)
  const [inputText, setInputText]     = useState('')
  const [messages, setMessages]       = useState([])
  const [processing, setProcessing]   = useState(false)
  const [listening, setListening]     = useState(false)
  const [voiceGender, setVoiceGender] = useState(prefs.gender || 'female')
  const [speechSpeed, setSpeechSpeed] = useState(prefs.speed || 1.0)
  const [audioState, setAudioState]   = useState('idle') // 'idle' | 'playing' | 'paused'
  const [widgetLang, setWidgetLang]   = useState(language || 'ta')
  const [showPassword, setShowPassword] = useState(false)
  const [editingReturn, setEditingReturn] = useState(false)

  // ── AI Registration State Machine ──────────────────────────────────────────
  // regStep: 'idle' | 'role' | 'name' | 'phone' | 'email' | 'password' | 'address_type' | 'manual_village' | 'manual_district' | 'manual_pincode' | 'farmer_details' | 'buyer_details' | 'review' | 'completed'
  const [regStep, setRegStep]         = useState('idle')
  const [regData, setRegData]         = useState({
    role: '',
    full_name: '',
    phone: '',
    email: '',
    password: '',
    latitude: null,
    longitude: null,
    door_no: '',
    street: '',
    area_village: '',
    district: '',
    state: 'Tamil Nadu',
    pincode: '',
    country: 'India',
    farm_name: '',
    land_area: '',
    land_unit: 'acres',
    business_name: '',
    buyer_type: 'Wholesaler / மொத்த வியாபாரி'
  })

  // Sync widget language when parent changes it
  useEffect(() => { setWidgetLang(language || 'ta') }, [language])

  const isTamil = widgetLang === 'ta'

  // ── Refs ───────────────────────────────────────────────────────────────────
  const recognitionRef  = useRef(null)
  const audioRef        = useRef(null)
  const messagesEndRef  = useRef(null)
  const inputRef        = useRef(null)
  const lastSpokenTextRef = useRef('')

  // ── Welcome message when widget opens ─────────────────────────────────────
  useEffect(() => {
    if (open && messages.length === 0) {
      const welcomeText = userRole === 'farmer'
        ? (isTamil
            ? `வணக்கம்${userName ? ` ${userName}` : ''}! நான் அக்ரிஅறம் விவசாய உதவியாளர். சந்தை விலை, பயிர் தரம், வாங்குபவர் சலுகைகள் குறித்து கேளுங்கள்.`
            : `Hello${userName ? ` ${userName}` : ''}! I am your AgriAram Assistant. Ask me about market prices, selling crops, or finding buyers.`)
        : userRole === 'buyer'
          ? (isTamil
              ? `வணக்கம்${userName ? ` ${userName}` : ''}! நான் அக்ரிஅறம் வாங்குபவர் உதவியாளர். பயிர் தேடல், தேவை பதிவு, சலுகை மற்றும் ஆர்டர் விவரங்களைக் கேளுங்கள்.`
              : `Hello${userName ? ` ${userName}` : ''}! I am your AgriAram Buyer Assistant. Ask me about browsing crops, posting requirements, or tracking orders.`)
          : (isTamil
              ? 'வணக்கம்! நான் அக்ரிஅறம் AI உதவியாளர். விவசாயம், சந்தை விலை, பதிவு முறை — எதை வேண்டுமானாலும் கேளுங்கள்! அல்லது "AI மூலம் பதிவு செய்" என்பதைத் தேர்ந்தெடுக்கவும்.'
              : 'Hello! I am the AgriAram AI Assistant. Ask me anything about agriculture, crop prices, or choose "Register with AI" for guided account setup!')
      setMessages([{
        sender: 'assistant',
        text: welcomeText,
        isWelcome: true
      }])
      speakResponse(welcomeText, widgetLang)
    }
  }, [open])

  // ── Auto-scroll chat to latest message ───────────────────────────────────
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, processing])

  // ── Audio controls ────────────────────────────────────────────────────────
  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
    }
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

  // Browser SpeechSynthesis fallback with language and voice matching
  const speakWithBrowserFallback = useCallback((text, targetLang = widgetLang) => {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    const isTa = targetLang === 'ta'
    utterance.lang = isTa ? 'ta-IN' : 'en-IN'
    utterance.rate = speechSpeed

    const voices = window.speechSynthesis.getVoices()
    const targetTag = isTa ? 'ta' : 'en'
    const langVoices = voices.filter(v => (v.lang || '').toLowerCase().includes(targetTag))

    const isFemale = voiceGender === 'female'
    let matchedVoice = langVoices.find(v => {
      const n = (v.name || '').toLowerCase()
      return isFemale
        ? (n.includes('female') || n.includes('zira') || n.includes('samantha') || n.includes('kavya') || !n.includes('male'))
        : (n.includes('male') || n.includes('david') || n.includes('valluvar') || n.includes('ravi'))
    })
    if (!matchedVoice && langVoices.length > 0) matchedVoice = langVoices[0]
    if (matchedVoice) utterance.voice = matchedVoice

    utterance.onstart = () => setAudioState('playing')
    utterance.onend   = () => setAudioState('idle')
    utterance.onerror = () => setAudioState('idle')
    window.speechSynthesis.speak(utterance)
  }, [speechSpeed, voiceGender, widgetLang])

  const playAudio = useCallback((base64DataUrl) => {
    stopAudio()
    const audio = new Audio(base64DataUrl)
    audio.playbackRate = speechSpeed
    audioRef.current = audio

    audio.onplay   = () => setAudioState('playing')
    audio.onpause  = () => { if (!audio.ended) setAudioState('paused') }
    audio.onended  = () => setAudioState('idle')
    audio.onerror  = () => setAudioState('idle')

    audio.play().catch(() => setAudioState('idle'))
  }, [speechSpeed, stopAudio])

  const speakResponse = useCallback((text, targetLang = widgetLang) => {
    lastSpokenTextRef.current = text
    speakWithBrowserFallback(text, targetLang)
  }, [speakWithBrowserFallback, widgetLang])

  // ── Immediate Language Switch Handler ─────────────────────────────────────
  const handleLanguageSwitch = (newLang) => {
    if (newLang === widgetLang) return

    // 1. Immediately abort current audio and speech recognition
    stopAudio()
    try { recognitionRef.current?.abort() } catch {}
    setListening(false)

    // 2. Switch language
    setWidgetLang(newLang)

    // 3. Immediately restart response in the new language
    if (regStep !== 'idle') {
      // If inside AI Registration flow, re-ask the current step question in the new language
      askRegStepQuestion(regStep, newLang)
    } else {
      // Find the last assistant message
      const lastMsg = [...messages].reverse().find(m => m.sender === 'assistant')
      if (lastMsg && (lastMsg.isWelcome || messages.length <= 1)) {
        const newWelcome = newLang === 'ta'
          ? 'வணக்கம்! நான் அக்ரிஅறம் AI உதவியாளர். விவசாயம், சந்தை விலை, பதிவு முறை — எதை வேண்டுமானாலும் கேளுங்கள்!'
          : 'Hello! I am the AgriAram AI Assistant. Ask me anything about agriculture, crop prices, or how to use the platform!'
        setMessages(prev => {
          const copy = [...prev]
          if (copy.length > 0) copy[copy.length - 1] = { sender: 'assistant', text: newWelcome, isWelcome: true }
          return copy
        })
        speakResponse(newWelcome, newLang)
      } else if (lastMsg) {
        const switchNotice = newLang === 'ta' ? 'தமிழ் மொழி தேர்ந்தெடுக்கப்பட்டது.' : 'English language selected.'
        speakResponse(switchNotice, newLang)
      }
    }
  }

  // ── SpeechRecognition Setup ───────────────────────────────────────────────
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
      if (e.error === 'not-allowed') {
        alert(isTamil
          ? '🎙️ மைக்ரோஃபோன் அனுமதி தேவை. உலாவி அமைப்புகளில் இயக்கவும்.'
          : '🎙️ Microphone permission required. Please enable in browser settings.')
      }
    }

    rec.onresult = (e) => {
      const transcript = e.results[0][0].transcript
      if (transcript) {
        setInputText(prev => {
          const existing = prev.trim()
          return existing ? existing + ' ' + transcript : transcript
        })
        setTimeout(() => { inputRef.current?.focus() }, 100)
      }
    }

    recognitionRef.current = rec
    return () => {
      try { rec.abort() } catch {}
    }
  }, [widgetLang, isTamil])

  const toggleMic = () => {
    if (!recognitionRef.current) {
      alert(isTamil
        ? '🎙️ உங்கள் உலாவியில் குரல் உள்ளீடு ஆதரிக்கப்படவில்லை. தட்டச்சு செய்யவும்.'
        : '🎙️ Speech recognition is not supported in your browser. Please type.')
      return
    }
    if (listening) {
      try { recognitionRef.current.stop() } catch {}
    } else {
      try { recognitionRef.current.start() } catch {}
    }
  }

  const handleClose = () => {
    stopAudio()
    try { recognitionRef.current?.abort() } catch {}
    setOpen(false)
  }

  // ── AI Registration Questions Helper ──────────────────────────────────────
  const askRegStepQuestion = (step, lang = widgetLang) => {
    const isTa = lang === 'ta'
    let q = ''

    switch (step) {
      case 'role':
        q = isTa
          ? 'அக்ரிஅறத்திற்கு வரவேற்கிறோம்! நீங்கள் விவசாயியாக அல்லது வாங்குபவராக பதிவு செய்கிறீர்களா?'
          : 'Welcome to AgriAram! Are you registering as a Farmer or Buyer?'
        break
      case 'name':
        q = isTa ? 'உங்கள் முழு பெயர் என்ன?' : 'What is your full name?'
        break
      case 'phone':
        q = isTa ? 'உங்கள் 10 இலக்க கைபேசி எண் என்ன?' : 'What is your 10-digit mobile number?'
        break
      case 'email':
        q = isTa ? 'உங்கள் மின்னஞ்சல் முகவரி என்ன?' : 'What is your email address?'
        break
      case 'password':
        q = isTa
          ? 'தயவுசெய்து குறைந்தது 8 எழுத்துக்கள் கொண்ட பாதுகாப்பான கடவுச்சொல்லை உள்ளிடவும்.'
          : 'Please create a secure password (minimum 8 characters).'
        break
      case 'email':
        q = isTa
          ? 'உங்கள் மின்னஞ்சல் முகவரி என்ன? (விருப்பத்திற்குரியது - இல்லை என்றால் "skip" என்று கூறவும்)'
          : 'What is your email address? (Optional - type or say "skip" if you do not have one)'
        break
      case 'address_door':
        q = isTa
          ? (regData.role === 'farmer' ? 'பண்ணை இருப்பிடம்: உங்கள் பண்ணை வீடு அல்லது கதவு எண் என்ன?' : 'விநியோக முகவரி: உங்கள் கடை அல்லது கதவு எண் என்ன?')
          : (regData.role === 'farmer' ? 'Farm Location: What is your Farm house or Door number?' : 'Delivery Address: What is your Shop or Door number?')
        break
      case 'address_street':
        q = isTa ? 'தெரு அல்லது சாலையின் பெயர் என்ன?' : 'What is the street or road name?'
        break
      case 'manual_village':
        q = isTa ? 'கிராமம் அல்லது பகுதியின் பெயர் என்ன?' : 'What is your village or area name?'
        break
      case 'manual_pincode':
        q = isTa ? 'உங்கள் 6 இலக்க அஞ்சல் குறியீடு (Pincode) என்ன?' : 'What is your 6-digit Pincode?'
        break
      case 'manual_district':
        q = isTa ? 'உங்கள் மாவட்டம் எது? (எ.கா: வேலூர், சேலம்)' : 'What is your district? (e.g. Vellore, Salem)'
        break
      case 'farmer_details':
        q = isTa
          ? 'உங்கள் பண்ணையின் பெயர் மற்றும் நில அளவு (ஏக்கரில்) என்ன? (எ.கா: பசுமை பண்ணை, 5)'
          : 'What is your farm name and land area in acres? (e.g. Green Acres, 5)'
        break
      case 'buyer_details':
        q = isTa
          ? 'உங்கள் வணிகத்தின் பெயர் என்ன? (எ.கா: ராஜா டிரேடர்ஸ்)'
          : 'What is your business name? (e.g. Raja Traders)'
        break
      case 'review':
        q = isTa
          ? 'உங்கள் பதிவு விவரங்கள் தயாராக உள்ளன. சரிபார்த்து "கணக்கை உருவாக்கு" என்பதை அழுத்தவும்.'
          : 'Your registration details are ready! Please review and confirm to create your account.'
        break
      default:
        break
    }

    if (q) {
      setMessages(prev => [...prev, { sender: 'assistant', text: q, isRegPrompt: true }])
      speakResponse(q, lang)
    }
  }

  // ── Start Register with AI ────────────────────────────────────────────────
  const startAiRegistration = () => {
    stopAudio()
    setRegStep('role')
    setRegData({
      role: '',
      full_name: '',
      phone: '',
      email: '',
      password: '',
      latitude: null,
      longitude: null,
      door_no: '',
      street: '',
      area_village: '',
      district: 'Vellore',
      state: 'Tamil Nadu',
      pincode: '',
      country: 'India',
      farm_name: '',
      land_area: '',
      land_unit: 'acres',
      business_name: '',
      buyer_type: 'Wholesaler / மொத்த வியாபாரி'
    })
    askRegStepQuestion('role', widgetLang)
  }

  // ── Jump to edit a specific field and return to review ──────────────────────
  const jumpToEditField = (stepKey) => {
    stopAudio()
    setEditingReturn(true)
    setRegStep(stepKey)
    askRegStepQuestion(stepKey, widgetLang)
  }

  // ── Process Answer in AI Registration State Machine ────────────────────────
  const handleRegAnswer = async (answer) => {
    const val = answer.trim()
    if (!val) return

    setMessages(prev => [...prev, { sender: 'user', text: regStep === 'password' ? '••••••••' : val }])
    setInputText('')
    stopAudio()

    const checkEditReturn = () => {
      if (editingReturn) {
        setEditingReturn(false)
        setRegStep('review')
        setTimeout(() => askRegStepQuestion('review'), 300)
        return true
      }
      return false
    }

    switch (regStep) {
      case 'role': {
        const lower = val.toLowerCase()
        const isFarmerChoice = lower.includes('farm') || lower.includes('விவசாயி') || lower.includes('உழவர்') || lower.includes('1')
        const chosenRole = isFarmerChoice ? 'farmer' : 'buyer'
        setRegData(prev => ({ ...prev, role: chosenRole }))
        if (checkEditReturn()) break
        setRegStep('name')
        setTimeout(() => askRegStepQuestion('name'), 300)
        break
      }

      case 'name': {
        setRegData(prev => ({ ...prev, full_name: val }))
        if (checkEditReturn()) break
        setRegStep('phone')
        setTimeout(() => askRegStepQuestion('phone'), 300)
        break
      }

      case 'phone': {
        const cleanPhone = val.replace(/\D/g, '')
        if (cleanPhone.length < 10) {
          const err = isTamil ? 'தயவுசெய்து சரியான 10 இலக்க கைபேசி எண்ணை உள்ளிடவும்.' : 'Please enter a valid 10-digit phone number.'
          setMessages(prev => [...prev, { sender: 'assistant', text: err }])
          speakResponse(err)
          return
        }
        setRegData(prev => ({ ...prev, phone: cleanPhone.slice(-10) }))
        if (checkEditReturn()) break
        setRegStep('email')
        setTimeout(() => askRegStepQuestion('email'), 300)
        break
      }

      case 'email': {
        const lower = val.toLowerCase().trim()
        if (lower === 'skip' || lower === 'no' || lower === 'none' || lower === 'இல்லை' || lower === '-') {
          setRegData(prev => ({ ...prev, email: null }))
          if (checkEditReturn()) break
          setRegStep('password')
          setTimeout(() => askRegStepQuestion('password'), 300)
          break
        }
        const cleanEmail = val.toLowerCase().replace(/\s/g, '')
        if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
          const err = isTamil ? 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும் அல்லது "skip" என கூறவும்.' : 'Please enter a valid email address or say "skip".'
          setMessages(prev => [...prev, { sender: 'assistant', text: err }])
          speakResponse(err)
          return
        }
        setRegData(prev => ({ ...prev, email: cleanEmail }))
        if (checkEditReturn()) break
        setRegStep('password')
        setTimeout(() => askRegStepQuestion('password'), 300)
        break
      }

      case 'password': {
        if (val.length < 8) {
          const err = isTamil ? 'கடவுச்சொல் குறைந்தது 8 எழுத்துக்கள் கொண்டிருக்க வேண்டும்.' : 'Password must be at least 8 characters long.'
          setMessages(prev => [...prev, { sender: 'assistant', text: err }])
          speakResponse(err)
          return
        }
        setRegData(prev => ({ ...prev, password: val }))
        if (checkEditReturn()) break
        setRegStep('address_door')
        setTimeout(() => askRegStepQuestion('address_door'), 300)
        break
      }

      case 'address_door': {
        setRegData(prev => ({ ...prev, door_no: val }))
        setRegStep('address_street')
        setTimeout(() => askRegStepQuestion('address_street'), 300)
        break
      }

      case 'address_street': {
        setRegData(prev => ({ ...prev, street: val }))
        setRegStep('manual_village')
        setTimeout(() => askRegStepQuestion('manual_village'), 300)
        break
      }

      case 'manual_village': {
        setRegData(prev => ({ ...prev, area_village: val, village: val }))
        setRegStep('manual_pincode')
        setTimeout(() => askRegStepQuestion('manual_pincode'), 300)
        break
      }

      case 'manual_pincode': {
        const cleanPin = val.replace(/\D/g, '').slice(0, 6)
        setRegData(prev => ({ ...prev, pincode: cleanPin }))
        setRegStep('manual_district')
        setTimeout(() => askRegStepQuestion('manual_district'), 300)
        break
      }

      case 'manual_district': {
        setRegData(prev => ({ ...prev, district: val, taluk: val }))
        if (checkEditReturn()) break
        if (regData.role === 'farmer') {
          setRegStep('farmer_details')
          setTimeout(() => askRegStepQuestion('farmer_details'), 300)
        } else {
          setRegStep('buyer_details')
          setTimeout(() => askRegStepQuestion('buyer_details'), 300)
        }
        break
      }

      case 'farmer_details': {
        const parts = val.split(/[, ]+/)
        const land = parseFloat(parts[parts.length - 1]) || 2.0
        const farmName = parts.slice(0, -1).join(' ') || val
        setRegData(prev => ({
          ...prev,
          farm_name: farmName,
          land_area: land
        }))
        setRegStep('review')
        setTimeout(() => askRegStepQuestion('review'), 300)
        break
      }

      case 'buyer_details': {
        setRegData(prev => ({
          ...prev,
          business_name: val,
          buyer_type: 'Wholesaler / மொத்த வியாபாரி'
        }))
        setRegStep('review')
        setTimeout(() => askRegStepQuestion('review'), 300)
        break
      }

      default:
        break
    }
  }

  // ── Handle GPS for AI Registration ────────────────────────────────────────
  const handleRegUseGps = () => {
    if (!navigator.geolocation) {
      alert(isTamil ? 'GPS ஆதரிக்கப்படவில்லை.' : 'GPS not supported.')
      setRegStep('manual_village')
      askRegStepQuestion('manual_village')
      return
    }

    const locMsg = isTamil ? '📍 GPS மூலம் உங்கள் இடத்தை கண்டறிகிறது...' : '📍 Detecting location via GPS...'
    setMessages(prev => [...prev, { sender: 'assistant', text: locMsg }])
    speakResponse(locMsg)

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`)
          const data = await res.json()
          const a = data.address || {}
          const detectedVillage = a.village || a.suburb || a.hamlet || a.town || a.city || 'Katpadi'
          const detectedDistrict = a.state_district || a.county || a.city || 'Vellore'
          const detectedPin = a.postcode || '632014'

          setRegData(prev => ({
            ...prev,
            latitude,
            longitude,
            door_no: a.house_number || '12',
            street: a.road || 'Main Road',
            area_village: detectedVillage,
            district: detectedDistrict,
            pincode: detectedPin,
            taluk: a.county || a.taluk || detectedDistrict
          }))

          const succMsg = isTamil
            ? `✓ இடம் கண்டறியப்பட்டது: ${detectedVillage}, ${detectedDistrict} (${detectedPin})`
            : `✓ Location detected: ${detectedVillage}, ${detectedDistrict} (${detectedPin})`
          setMessages(prev => [...prev, { sender: 'assistant', text: succMsg }])
          speakResponse(succMsg)

          if (regData.role === 'farmer') {
            setRegStep('farmer_details')
            setTimeout(() => askRegStepQuestion('farmer_details'), 500)
          } else {
            setRegStep('buyer_details')
            setTimeout(() => askRegStepQuestion('buyer_details'), 500)
          }
        } catch {
          setRegStep('manual_village')
          askRegStepQuestion('manual_village')
        }
      },
      () => {
        const failMsg = isTamil ? 'இருப்பிட அனுமதி வழங்கப்படவில்லை. கைமுறையாக உள்ளிடவும்.' : 'Location permission denied. Please enter manually.'
        setMessages(prev => [...prev, { sender: 'assistant', text: failMsg }])
        speakResponse(failMsg)
        setRegStep('manual_village')
        setTimeout(() => askRegStepQuestion('manual_village'), 300)
      },
      { timeout: 10000 }
    )
  }

  // ── Final Registration Submission ──────────────────────────────────────────
  const handleConfirmAiRegistration = async () => {
    // Robust validation: ensure no incomplete accounts are created
    if (!regData.full_name || regData.full_name.trim().length < 2) {
      const err = isTamil ? 'முழு பெயரை உள்ளிடவும்.' : 'Please enter your full name.'
      setMessages(prev => [...prev, { sender: 'assistant', text: err }])
      speakResponse(err)
      jumpToEditField('name')
      return
    }
    if (!regData.phone || regData.phone.replace(/\D/g, '').length < 10) {
      const err = isTamil ? 'சரியான 10 இலக்க கைபேசி எண்ணை உள்ளிடவும்.' : 'Please enter valid 10-digit mobile number.'
      setMessages(prev => [...prev, { sender: 'assistant', text: err }])
      speakResponse(err)
      jumpToEditField('phone')
      return
    }
    if (regData.email && (!regData.email.includes('@') || !regData.email.includes('.'))) {
      const err = isTamil ? 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும் அல்லது காலியாக விடவும்.' : 'Please enter valid email address or leave blank.'
      setMessages(prev => [...prev, { sender: 'assistant', text: err }])
      speakResponse(err)
      jumpToEditField('email')
      return
    }
    if (!regData.password || regData.password.length < 8) {
      const err = isTamil ? 'கடவுச்சொல் குறைந்தது 8 எழுத்துக்கள் இருக்க வேண்டும்.' : 'Password must contain at least 8 characters.'
      setMessages(prev => [...prev, { sender: 'assistant', text: err }])
      speakResponse(err)
      jumpToEditField('password')
      return
    }
    if (!regData.area_village || !regData.district) {
      const err = isTamil ? 'கிராமம் அல்லது பகுதி முகவரியை உள்ளிடவும்.' : 'Please enter village or address details.'
      setMessages(prev => [...prev, { sender: 'assistant', text: err }])
      speakResponse(err)
      jumpToEditField('manual_village')
      return
    }

    setProcessing(true)
    stopAudio()

    try {
      if (regData.role === 'farmer') {
        await registerFarmer({
          full_name: regData.full_name,
          email: regData.email,
          phone: regData.phone,
          password: regData.password,
          farm_name: regData.farm_name || 'Agri Farm',
          village: regData.area_village || 'Vellore',
          district: regData.district || 'Vellore',
          state: regData.state || 'Tamil Nadu',
          pincode: regData.pincode || '632014',
          land_area: parseFloat(regData.land_area) || 2.0,
          land_unit: regData.land_unit || 'acres',
          latitude: regData.latitude || null,
          longitude: regData.longitude || null,
          door_no: regData.door_no || null,
          street: regData.street || null,
          area_village: regData.area_village || 'Vellore',
          taluk: regData.taluk || null,
          country: 'India'
        })
      } else {
        await registerBuyer({
          full_name: regData.full_name,
          email: regData.email,
          phone: regData.phone,
          password: regData.password,
          business_name: regData.business_name || 'Agri Enterprises',
          buyer_type: regData.buyer_type || 'Wholesaler / மொத்த வியாபாரி',
          district: regData.district || 'Vellore',
          state: regData.state || 'Tamil Nadu',
          pincode: regData.pincode || '632014',
          latitude: regData.latitude || null,
          longitude: regData.longitude || null,
          door_no: regData.door_no || null,
          street: regData.street || null,
          area_village: regData.area_village || 'Vellore',
          taluk: regData.taluk || null,
          country: 'India'
        })
      }

      setRegStep('completed')
      const successMsg = isTamil
        ? `🎉 வாழ்த்துகள் ${regData.full_name}! உங்கள் ${regData.role === 'farmer' ? 'விவசாயி' : 'வாங்குபவர்'} கணக்கு வெற்றிகரமாக உருவாக்கப்பட்டது! இப்போது உங்கள் கைபேசி எண் மற்றும் கடவுச்சொல் கொண்டு உள்நுழையலாம்.`
        : `🎉 Congratulations ${regData.full_name}! Your ${regData.role === 'farmer' ? 'Farmer' : 'Buyer'} account has been created successfully! You can now log in with your mobile number and password.`

      setMessages(prev => [...prev, { sender: 'assistant', text: successMsg }])
      speakResponse(successMsg)
    } catch (err) {
      const errMsg = isTamil
        ? `❌ பதிவு தோல்வியடைந்தது: ${err.message || 'மின்னஞ்சல் அல்லது கைபேசி ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது.'}`
        : `❌ Registration failed: ${err.message || 'Email or phone already registered.'}`
      setMessages(prev => [...prev, { sender: 'assistant', text: errMsg }])
      speakResponse(errMsg)
    } finally {
      setProcessing(false)
    }
  }

  // ── General Message Send Handler ──────────────────────────────────────────
  const handleSend = async (directText) => {
    const q = (directText || inputText || '').trim()
    if (!q) return

    // If "Register with AI" chip clicked or typed
    if (q.includes('AI மூலம் பதிவு செய்') || q.includes('Register with AI') || q.toLowerCase() === 'register') {
      setInputText('')
      startAiRegistration()
      return
    }

    // If currently inside AI Registration flow
    if (regStep !== 'idle' && regStep !== 'completed') {
      handleRegAnswer(q)
      return
    }

    // Normal AI Chat
    setMessages(prev => [...prev, { sender: 'user', text: q }])
    setInputText('')
    setProcessing(true)
    stopAudio()

    try {
      const res = await aiChat(q, widgetLang, userRole || 'visitor', voiceGender, speechSpeed)
      const reply = res.reply || res.text_response || (
        isTamil ? 'மன்னிக்கவும், தகவலைப் பெற முடியவில்லை.' : 'Sorry, could not process your request.'
      )
      setMessages(prev => [...prev, { sender: 'assistant', text: reply }])

      if (res.audio_base64) {
        playAudio(res.audio_base64)
      } else {
        speakResponse(reply, widgetLang)
      }
    } catch {
      const fallback = isTamil
        ? 'மன்னிக்கவும், சர்வர் இணைப்பில் பிழை ஏற்பட்டது.'
        : 'Sorry, could not connect to the AI service. Please try again.'
      setMessages(prev => [...prev, { sender: 'assistant', text: fallback }])
      speakResponse(fallback, widgetLang)
    } finally {
      setProcessing(false)
    }
  }

  const suggestionSource = userRole === 'farmer'
    ? FARMER_SUGGESTIONS
    : userRole === 'buyer'
      ? BUYER_SUGGESTIONS
      : SUGGESTIONS
  const suggestions = suggestionSource[widgetLang] || suggestionSource.ta

  return (
    <>
      {/* ── Floating Action Button ── */}
      <button
        className="ai-widget-fab"
        onClick={() => setOpen(true)}
        title={isTamil ? 'AI உதவியாளர் திற' : 'Open AI Assistant'}
        aria-label="Open AI Chat"
      >
        <span className="ai-widget-fab-icon">🌾</span>
        <span className="ai-widget-fab-label">
          {isTamil ? 'AI உதவி' : 'AI Help'}
        </span>
      </button>

      {/* ── Chat panel ── */}
      {open && (
        <div className="ai-widget-backdrop" onClick={(e) => { if (e.target === e.currentTarget) handleClose() }}>
          <div className="ai-widget-panel" role="dialog" aria-label="AgriAram AI Assistant">

            {/* Header */}
            <div className="ai-widget-header">
              <div className="ai-widget-header-left">
                <span className="ai-widget-header-icon">🌾</span>
                <div>
                  <h3 className="ai-widget-title">
                    {isTamil ? 'அக்ரிஅறம் AI உதவியாளர்' : 'AgriAram AI Assistant'}
                  </h3>
                  <span className="ai-widget-subtitle">
                    {isTamil ? 'குரல் & உரை வழிகாட்டி' : 'Voice & Text Assistant'}
                  </span>
                </div>
              </div>
              <button className="ai-widget-close" onClick={handleClose} aria-label="Close">✕</button>
            </div>

            {/* Voice controls & Language Switch Bar */}
            <div className="ai-widget-controls">
              {/* Language toggle with immediate audio cutoff */}
              <div className="ai-widget-ctrl-group">
                <button
                  className={`ai-widget-ctrl-btn ${widgetLang === 'ta' ? 'active' : ''}`}
                  onClick={() => handleLanguageSwitch('ta')}
                >தமிழ்</button>
                <button
                  className={`ai-widget-ctrl-btn ${widgetLang === 'en' ? 'active' : ''}`}
                  onClick={() => handleLanguageSwitch('en')}
                >English</button>
              </div>

              {/* Gender toggle */}
              <div className="ai-widget-ctrl-group">
                <button
                  className={`ai-widget-ctrl-btn ${voiceGender === 'female' ? 'active' : ''}`}
                  onClick={() => {
                    setVoiceGender('female')
                    saveVoicePrefs({ ...loadVoicePrefs(), gender: 'female' })
                  }}
                  title={isTamil ? 'பெண் குரல்' : 'Female Voice'}
                >♀ {isTamil ? 'பெண்' : 'Female'}</button>
                <button
                  className={`ai-widget-ctrl-btn ${voiceGender === 'male' ? 'active' : ''}`}
                  onClick={() => {
                    setVoiceGender('male')
                    saveVoicePrefs({ ...loadVoicePrefs(), gender: 'male' })
                  }}
                  title={isTamil ? 'ஆண் குரல்' : 'Male Voice'}
                >♂ {isTamil ? 'ஆண்' : 'Male'}</button>
              </div>

              {/* Speed selector */}
              <div className="ai-widget-ctrl-group">
                {[0.75, 1.0, 1.25].map(s => (
                  <button
                    key={s}
                    className={`ai-widget-ctrl-btn ${speechSpeed === s ? 'active' : ''}`}
                    onClick={() => {
                      setSpeechSpeed(s)
                      saveVoicePrefs({ ...loadVoicePrefs(), speed: s })
                    }}
                  >{s}x</button>
                ))}
              </div>

              {/* Audio playback controls */}
              {audioState !== 'idle' && (
                <div className="ai-widget-ctrl-group ai-widget-audio-ctrl">
                  {audioState === 'playing' && (
                    <button className="ai-widget-ctrl-btn" onClick={pauseAudio} title="Pause">⏸</button>
                  )}
                  {audioState === 'paused' && (
                    <button className="ai-widget-ctrl-btn active" onClick={resumeAudio} title="Resume">▶</button>
                  )}
                  <button className="ai-widget-ctrl-btn" onClick={stopAudio} title="Stop">⏹</button>
                </div>
              )}
            </div>

            {/* Top "Register with AI" Banner (shown when idle) */}
            {regStep === 'idle' && (
              <div className="ai-reg-trigger-banner">
                <div className="ai-reg-trigger-info">
                  <span className="ai-reg-trigger-icon">✨</span>
                  <div className="ai-reg-trigger-text">
                    <strong>{isTamil ? 'AI மூலம் பதிவு செய்' : 'Register with AI'}</strong>
                    <span>{isTamil ? 'எளிய குரல் வழிகாட்டி மூலம் கணக்கை உருவாக்கவும்' : 'Conversational step-by-step account creation'}</span>
                  </div>
                </div>
                <button className="ai-reg-trigger-btn" onClick={startAiRegistration}>
                  {isTamil ? 'தொடங்கு' : 'Start'}
                </button>
              </div>
            )}

            {/* Messages area */}
            <div className="ai-widget-messages">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`ai-widget-bubble ${m.sender === 'user' ? 'user' : 'assistant'}`}
                >
                  {m.text}
                </div>
              ))}

              {/* Quick Choice Buttons for specific registration steps */}
              {regStep === 'role' && (
                <div className="ai-reg-choice-row">
                  <button className="ai-reg-choice-btn" onClick={() => handleRegAnswer('Farmer')}>
                    🌾 {isTamil ? 'விவசாயி (Farmer)' : 'Farmer'}
                  </button>
                  <button className="ai-reg-choice-btn" onClick={() => handleRegAnswer('Buyer')}>
                    🏢 {isTamil ? 'வாங்குபவர் (Buyer)' : 'Buyer'}
                  </button>
                </div>
              )}

              {regStep === 'email' && (
                <div className="ai-reg-choice-row">
                  <button className="ai-reg-choice-btn" onClick={() => handleRegAnswer('skip')}>
                    ⏭️ {isTamil ? 'மின்னஞ்சலைத் தவிர் (Skip Email)' : 'Skip Email'}
                  </button>
                </div>
              )}

              {/* Summary Review Card */}
              {regStep === 'review' && (
                <div className="ai-reg-summary-card">
                  <div className="ai-reg-summary-title">
                    <h4>{isTamil ? 'பதிவு விவரங்கள் சுருக்கம்' : 'Registration Summary'}</h4>
                    <span className="ai-reg-badge">{regData.role === 'farmer' ? (isTamil ? 'விவசாயி' : 'Farmer') : (isTamil ? 'வாங்குபவர்' : 'Buyer')}</span>
                  </div>

                  <div className="ai-reg-details-grid">
                    <div className="ai-reg-row">
                      <span>{isTamil ? 'பெயர்:' : 'Name:'}</span>
                      <div className="ai-reg-val-group">
                        <strong>{regData.full_name}</strong>
                        <button type="button" className="ai-reg-edit-chip" onClick={() => jumpToEditField('name')} title="Edit Name">✏️</button>
                      </div>
                    </div>
                    <div className="ai-reg-row">
                      <span>{isTamil ? 'கைபேசி:' : 'Mobile:'}</span>
                      <div className="ai-reg-val-group">
                        <strong>{regData.phone}</strong>
                        <button type="button" className="ai-reg-edit-chip" onClick={() => jumpToEditField('phone')} title="Edit Phone">✏️</button>
                      </div>
                    </div>
                    <div className="ai-reg-row">
                      <span>{isTamil ? 'மின்னஞ்சல்:' : 'Email:'}</span>
                      <div className="ai-reg-val-group">
                        <strong>{regData.email}</strong>
                        <button type="button" className="ai-reg-edit-chip" onClick={() => jumpToEditField('email')} title="Edit Email">✏️</button>
                      </div>
                    </div>
                    <div className="ai-reg-row">
                      <span>{isTamil ? 'கடவுச்சொல்:' : 'Password:'}</span>
                      <div className="ai-reg-val-group">
                        <strong>••••••••</strong>
                        <button type="button" className="ai-reg-edit-chip" onClick={() => jumpToEditField('password')} title="Edit Password">✏️</button>
                      </div>
                    </div>
                    <div className="ai-reg-row">
                      <span>{isTamil ? 'இருப்பிடம்:' : 'Location:'}</span>
                      <div className="ai-reg-val-group">
                        <strong>{regData.area_village}, {regData.district} ({regData.pincode})</strong>
                        <button type="button" className="ai-reg-edit-chip" onClick={() => jumpToEditField('address_type')} title="Edit Address">✏️</button>
                      </div>
                    </div>
                    {regData.role === 'farmer' ? (
                      <div className="ai-reg-row">
                        <span>{isTamil ? 'பண்ணை & நிலம்:' : 'Farm & Land:'}</span>
                        <div className="ai-reg-val-group">
                          <strong>{regData.farm_name} ({regData.land_area} {regData.land_unit})</strong>
                          <button type="button" className="ai-reg-edit-chip" onClick={() => jumpToEditField('farmer_details')} title="Edit Farm Details">✏️</button>
                        </div>
                      </div>
                    ) : (
                      <div className="ai-reg-row">
                        <span>{isTamil ? 'வணிகம்:' : 'Business:'}</span>
                        <div className="ai-reg-val-group">
                          <strong>{regData.business_name}</strong>
                          <button type="button" className="ai-reg-edit-chip" onClick={() => jumpToEditField('buyer_details')} title="Edit Business Details">✏️</button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="ai-reg-actions-row">
                    <button
                      className="ai-reg-confirm-btn"
                      onClick={handleConfirmAiRegistration}
                      disabled={processing}
                    >
                      {processing ? (isTamil ? 'பதிவாகிறது...' : 'Creating...') : (isTamil ? '✓ கணக்கை உருவாக்கு' : '✓ Confirm & Register')}
                    </button>
                    <button
                      className="ai-reg-restart-btn"
                      onClick={startAiRegistration}
                    >
                      {isTamil ? 'திருத்து' : 'Edit'}
                    </button>
                  </div>
                </div>
              )}

              {/* Completed action button */}
              {regStep === 'completed' && (
                <div className="ai-reg-choice-row">
                  <button
                    className="ai-reg-choice-btn"
                    onClick={() => {
                      handleClose()
                      if (onNavigateToAuth) onNavigateToAuth()
                    }}
                  >
                    🔑 {isTamil ? 'உள்நுழைவுப் பக்கத்திற்குச் செல்' : 'Go to Login Page'}
                  </button>
                </div>
              )}

              {processing && (
                <div className="ai-widget-bubble assistant ai-widget-typing">
                  <span>●</span><span>●</span><span>●</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Suggestion chips (only in normal mode) */}
            {regStep === 'idle' && (
              <div className="ai-widget-suggestions">
                {suggestions.map((s, i) => (
                  <button key={i} className="ai-widget-chip" onClick={() => handleSend(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}

            {/* Password security hint during password creation */}
            {regStep === 'password' && (
              <div className="ai-reg-password-hint">
                <span>🔒 {isTamil ? 'பாதுகாப்பான உள்ளீடு (LLM-க்கு அனுப்பப்படாது)' : 'Secure input (never sent to external AI)'}</span>
                <button
                  type="button"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px' }}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? '👁️' : '🔒'}
                </button>
              </div>
            )}

            {/* Text input + mic */}
            <form
              className="ai-widget-input-row"
              onSubmit={(e) => { e.preventDefault(); handleSend() }}
            >
              <button
                type="button"
                className={`ai-widget-mic ${listening ? 'listening' : ''}`}
                onClick={toggleMic}
                title={listening
                  ? (isTamil ? 'நிறுத்து' : 'Stop')
                  : (isTamil ? 'பேசுங்கள்' : 'Speak')}
              >
                {listening ? '⏹️' : '🎙️'}
              </button>

              <input
                ref={inputRef}
                className="ai-widget-input"
                type={regStep === 'password' && !showPassword ? 'password' : 'text'}
                placeholder={
                  regStep === 'password'
                    ? (isTamil ? 'கடவுச்சொல்லை உள்ளிடவும் (குறைந்தது 8 எழுத்துக்கள்)...' : 'Enter password (min 8 characters)...')
                    : regStep !== 'idle'
                    ? (isTamil ? 'உங்கள் பதிலை தட்டச்சு செய்யவும் அல்லது பேசவும்...' : 'Type or speak your answer...')
                    : (isTamil ? 'கேள்வி கேளுங்கள் அல்லது பேசுங்கள்...' : 'Type or speak your question...')
                }
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                disabled={processing}
              />

              <button
                type="submit"
                className="ai-widget-send"
                disabled={processing || !inputText.trim()}
              >
                {isTamil ? 'அனுப்பு' : 'Send'}
              </button>
            </form>

            {listening && (
              <p className="ai-widget-listening-hint">
                🔴 {isTamil ? 'கேட்கிறது... பேசுங்கள், உரை உள்ளீட்டில் தோன்றும்' : 'Listening... Speak now, text will appear in the input'}
              </p>
            )}

          </div>
        </div>
      )}
    </>
  )
}
