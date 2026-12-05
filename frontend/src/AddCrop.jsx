import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ImagePlus,
  Loader2,
  MapPin,
  Sprout,
  Trash2,
  TrendingUp,
  Upload
} from 'lucide-react'
import {
  addCrop,
  estimateCropQuality,
  getCurrentUser,
  getPriceForecast,
  reverseGeocode
} from './api'
import { AgriFormField } from './components/AgriUI'
import './AddCrop.css'

const CROP_SUGGESTIONS = [
  'Tomato',
  'Onion',
  'Brinjal',
  'Banana',
  'Paddy',
  'Mango',
  'Potato',
  'Okra',
  'Chilli',
  'Turmeric',
  'Coconut',
  'Sugarcane',
  'Groundnut',
  'Maize',
  'Cotton',
  'Carrot',
  'Cabbage',
  'Cauliflower',
  'Drumstick',
  'Watermelon'
]

const CATEGORY_OPTIONS = [
  { value: 'Vegetables', labelEn: 'Vegetables', labelTa: 'காய்கறிகள்' },
  { value: 'Fruits', labelEn: 'Fruits', labelTa: 'பழங்கள்' },
  { value: 'Grains & Cereals', labelEn: 'Grains & Cereals', labelTa: 'தானியங்கள்' },
  { value: 'Pulses', labelEn: 'Pulses', labelTa: 'பருப்பு வகைகள்' },
  { value: 'Spices', labelEn: 'Spices', labelTa: 'மசாலாப் பொருட்கள்' },
  { value: 'Oilseeds', labelEn: 'Oilseeds', labelTa: 'எண்ணெய் வித்துக்கள்' },
  { value: 'Plantation / Cash Crops', labelEn: 'Plantation / Cash Crops', labelTa: 'பணப்பயிர்கள்' },
  { value: 'Other', labelEn: 'Other', labelTa: 'மற்றவை' }
]

const UNIT_OPTIONS = [
  { value: 'kg', labelEn: 'kg', labelTa: 'கிலோ' },
  { value: 'quintal', labelEn: 'quintal', labelTa: 'குவிண்டால்' },
  { value: 'ton', labelEn: 'ton', labelTa: 'டன்' },
  { value: 'bag', labelEn: 'bag', labelTa: 'மூட்டை' },
  { value: 'crate', labelEn: 'crate', labelTa: 'கூடை' },
  { value: 'bunch', labelEn: 'bunch', labelTa: 'குலை' }
]

const TAMIL_NADU_DISTRICTS = [
  'Ariyalur', 'Chengalpattu', 'Chennai', 'Coimbatore', 'Cuddalore', 'Dharmapuri',
  'Dindigul', 'Erode', 'Kallakurichi', 'Kanchipuram', 'Kanyakumari', 'Karur',
  'Krishnagiri', 'Madurai', 'Mayiladuthurai', 'Nagapattinam', 'Namakkal',
  'Nilgiris', 'Perambalur', 'Pudukkottai', 'Ramanathapuram', 'Ranipet',
  'Salem', 'Sivaganga', 'Tenkasi', 'Thanjavur', 'Theni', 'Thoothukudi',
  'Tiruchirappalli', 'Tirunelveli', 'Tirupathur', 'Tiruppur', 'Tiruvallur',
  'Tiruvannamalai', 'Tiruvarur', 'Vellore', 'Viluppuram', 'Virudhunagar'
]

function compressImageToJpeg(file, maxWidth = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1
        const w = Math.round(img.width * scale)
        const h = Math.round(img.height * scale)
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.onerror = () => reject(new Error('Invalid image file'))
      img.src = reader.result
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

export default function AddCrop({ language = 'en', onBack, onSave, hideHeader = false }) {
  const isTa = language === 'ta'

  const [step, setStep] = useState(1)
  const [maxReachedStep, setMaxReachedStep] = useState(1)

  // Step 1: Crop Details
  const [cropName, setCropName] = useState('')
  const [cropCategory, setCropCategory] = useState('Vegetables')
  const [variety, setVariety] = useState('')
  const [quantity, setQuantity] = useState('')
  const [unit, setUnit] = useState('kg')
  const [harvestDate, setHarvestDate] = useState('')
  const [availableUntil, setAvailableUntil] = useState('')
  const [expectedPrice, setExpectedPrice] = useState('')
  const [notes, setNotes] = useState('')

  // Live Market Price Estimate
  const [marketLoading, setMarketLoading] = useState(false)
  const [marketForecast, setMarketForecast] = useState(null)

  // Step 2: Farm / Pickup Location
  const [doorNo, setDoorNo] = useState('')
  const [street, setStreet] = useState('')
  const [village, setVillage] = useState('')
  const [taluk, setTaluk] = useState('')
  const [district, setDistrict] = useState('')
  const [stateName, setStateName] = useState('Tamil Nadu')
  const [pincode, setPincode] = useState('')
  const [landmark, setLandmark] = useState('')
  const [pickupInstructions, setPickupInstructions] = useState('')
  const [latitude, setLatitude] = useState(null)
  const [longitude, setLongitude] = useState(null)
  const [locationSource, setLocationSource] = useState('manual')
  const [locating, setLocating] = useState(false)
  const [locationMessage, setLocationMessage] = useState('')
  const [locationError, setLocationError] = useState('')

  // Step 3: Images & Quality Estimate
  const [photo, setPhoto] = useState('')
  const [capturedAt, setCapturedAt] = useState('')
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [qualityLoading, setQualityLoading] = useState(false)
  const [qualityResult, setQualityResult] = useState(null)
  const [qualityError, setQualityError] = useState('')

  // Form errors & submission
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const fileInputRef = useRef(null)
  const cameraInputRef = useRef(null)

  // Pre-fill farm location from saved farmer profile if fields are empty
  useEffect(() => {
    let active = true
    getCurrentUser()
      .then((user) => {
        if (!active || !user?.profile) return
        const p = user.profile
        setDoorNo((prev) => prev || p.door_no || '')
        setStreet((prev) => prev || p.street || '')
        setVillage((prev) => prev || p.area_village || p.village || '')
        setTaluk((prev) => prev || p.taluk || '')
        setDistrict((prev) => prev || p.district || '')
        setStateName((prev) => prev || p.state || 'Tamil Nadu')
        setPincode((prev) => prev || p.pincode || '')
        setLandmark((prev) => prev || p.landmark || '')
        setPickupInstructions((prev) => prev || p.location_instructions || '')
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  // Debounced Market Price Estimate as farmer types Crop Name
  useEffect(() => {
    const trimmed = cropName.trim()
    if (!trimmed || trimmed.length < 2) {
      setMarketForecast(null)
      setMarketLoading(false)
      return
    }
    let active = true
    setMarketLoading(true)
    const timer = setTimeout(() => {
      getPriceForecast(trimmed)
        .then((res) => {
          if (active) setMarketForecast(res)
        })
        .catch(() => {
          if (active) setMarketForecast(null)
        })
        .finally(() => {
          if (active) setMarketLoading(false)
        })
    }, 350)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [cropName])

  const stepsMeta = useMemo(
    () => [
      {
        id: 1,
        label: isTa ? '1. பயிர் விவரங்கள்' : '1. Crop Details',
        sub: isTa ? 'பெயர், அளவு, விலை' : 'Name, qty & price'
      },
      {
        id: 2,
        label: isTa ? '2. பண்ணை முகவரி' : '2. Farm Location',
        sub: isTa ? 'எடுக்கும் இடம்' : 'Pickup address'
      },
      {
        id: 3,
        label: isTa ? '3. புகைப்படங்கள்' : '3. Images',
        sub: isTa ? 'படம் & தரம்' : 'Photo & check'
      },
      {
        id: 4,
        label: isTa ? '4. சரிபார்' : '4. Review',
        sub: isTa ? 'உறுதி செய்து வெளியிடு' : 'Confirm & publish'
      }
    ],
    [isTa]
  )

  const clearFieldError = (key) => {
    setErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const validateStep1 = () => {
    const nextErrors = {}
    if (!cropName.trim()) {
      nextErrors.cropName = isTa ? 'பயிர் பெயரை உள்ளிடவும்' : 'Please enter crop name'
    }
    if (!quantity || Number(quantity) <= 0) {
      nextErrors.quantity = isTa ? 'சரியான அளவை உள்ளிடவும்' : 'Please enter a valid quantity'
    }
    if (!expectedPrice || Number(expectedPrice) <= 0) {
      nextErrors.expectedPrice = isTa ? 'எதிர்பார்க்கும் விலையை உள்ளிடவும்' : 'Please enter your expected selling price'
    }
    if (harvestDate && availableUntil && availableUntil < harvestDate) {
      nextErrors.availableUntil = isTa
        ? 'கிடைக்கும் கடைசி தேதி அறுவடை தேதிக்குப் பிறகு இருக்க வேண்டும்'
        : 'Available until date must be on or after harvest date'
    }
    setErrors((prev) => ({ ...prev, ...nextErrors }))
    return Object.keys(nextErrors).length === 0
  }

  const validateStep2 = () => {
    const nextErrors = {}
    if (!village.trim()) {
      nextErrors.village = isTa ? 'கிராமம் / நகரத்தை உள்ளிடவும்' : 'Please enter village or town'
    }
    if (!district.trim()) {
      nextErrors.district = isTa ? 'மாவட்டத்தை உள்ளிடவும்' : 'Please enter district'
    }
    if (pincode.trim() && !/^\d{6}$/.test(pincode.trim())) {
      nextErrors.pincode = isTa ? '6 இலக்க அஞ்சல் குறியீட்டை உள்ளிடவும்' : 'Pincode must be 6 digits'
    }
    setErrors((prev) => ({ ...prev, ...nextErrors }))
    return Object.keys(nextErrors).length === 0
  }

  const goToStep = (targetStep) => {
    setSubmitError('')
    if (targetStep <= step) {
      setStep(targetStep)
      return
    }
    if (targetStep > maxReachedStep) return
    if (step === 1 && !validateStep1()) return
    if (step === 2 && !validateStep2()) return
    setStep(targetStep)
  }

  const handleNext = () => {
    setSubmitError('')
    if (step === 1 && !validateStep1()) return
    if (step === 2 && !validateStep2()) return
    const next = Math.min(4, step + 1)
    setStep(next)
    setMaxReachedStep((prev) => Math.max(prev, next))
  }

  const handlePrev = () => {
    setSubmitError('')
    setStep((prev) => Math.max(1, prev - 1))
  }

  const handleUseCurrentLocation = () => {
    setLocationError('')
    setLocationMessage('')

    if (!navigator.geolocation) {
      setLocationError(
        isTa
          ? 'உங்கள் உலாவியில் இருப்பிட சேவை ஆதரிக்கப்படவில்லை.'
          : 'Geolocation is not supported in this browser.'
      )
      return
    }

    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6))
        const lon = Number(pos.coords.longitude.toFixed(6))
        setLatitude(lat)
        setLongitude(lon)
        setLocationSource('gps')
        try {
          const geo = await reverseGeocode(lat, lon)
          if (geo?.door_no) setDoorNo(geo.door_no)
          if (geo?.street) setStreet(geo.street)
          if (geo?.village) {
            setVillage(geo.village)
            clearFieldError('village')
          }
          if (geo?.taluk) setTaluk(geo.taluk)
          if (geo?.district) {
            setDistrict(geo.district)
            clearFieldError('district')
          }
          if (geo?.state) setStateName(geo.state)
          if (geo?.pincode) {
            setPincode(geo.pincode)
            clearFieldError('pincode')
          }
          setLocationMessage(
            isTa
              ? 'தற்போதைய இருப்பிடம் பெறப்பட்டது. தேவைப்பட்டால் முகவரிகளை திருத்தலாம்.'
              : 'Current location captured. You can edit any address field below.'
          )
        } catch {
          setLocationMessage(
            isTa
              ? 'GPS ஆயத்தொலைவுகள் சேமிக்கப்பட்டன. உங்கள் முகவரி விவரங்களை சரிபார்க்கவும்.'
              : 'GPS coordinates saved. Please verify or fill in the address fields below.'
          )
        } finally {
          setLocating(false)
        }
      },
      (err) => {
        setLocating(false)
        if (err?.code === 1) {
          setLocationError(
            isTa
              ? 'இருப்பிட அனுமதி மறுக்கப்பட்டது. உங்கள் முகவரியை கைமுறையாக உள்ளிடலாம்.'
              : 'Location permission was denied. You can enter your address manually below.'
          )
        } else {
          setLocationError(
            isTa
              ? 'இருப்பிடத்தை பெற முடியவில்லை. முகவரியை கைமுறையாக உள்ளிடவும்.'
              : 'Unable to fetch current location. Please enter your address manually.'
          )
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const runQualityCheck = async (dataUrl) => {
    setQualityLoading(true)
    setQualityError('')
    try {
      const res = await estimateCropQuality(dataUrl, cropName.trim() || 'Produce')
      setQualityResult(res)
    } catch (err) {
      setQualityError(err?.message || (isTa ? 'தர மதிப்பீடு செய்ய முடியவில்லை.' : 'Could not run photo quality check.'))
    } finally {
      setQualityLoading(false)
    }
  }

  const handlePhotoSelected = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setPhotoError('')
    setQualityResult(null)
    setQualityError('')

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (file.type && !allowed.includes(file.type.toLowerCase())) {
      setPhotoError(
        isTa
          ? 'JPG, PNG அல்லது WEBP படங்களை மட்டும் பதிவேற்றவும்.'
          : 'Please upload a JPG, PNG, or WEBP image.'
      )
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      setPhotoError(
        isTa
          ? 'படத்தின் அளவு 15MB-க்கு குறைவாக இருக்க வேண்டும்.'
          : 'Image size must be under 15 MB.'
      )
      return
    }

    setUploadingPhoto(true)
    try {
      const compressed = await compressImageToJpeg(file)
      setPhoto(compressed)
      setCapturedAt(new Date().toISOString())
      setUploadingPhoto(false)
      await runQualityCheck(compressed)
    } catch {
      setUploadingPhoto(false)
      setPhotoError(
        isTa
          ? 'படத்தை படிக்க முடியவில்லை. வேறு படத்தை முயற்சிக்கவும்.'
          : 'Could not process this image. Please try another photo.'
      )
    }
  }

  const handleRemovePhoto = () => {
    setPhoto('')
    setCapturedAt('')
    setQualityResult(null)
    setQualityError('')
    setPhotoError('')
  }

  const formattedAddress = useMemo(() => {
    const parts = [
      doorNo.trim(),
      street.trim(),
      village.trim(),
      taluk.trim(),
      district.trim(),
      stateName.trim(),
      pincode.trim()
    ].filter(Boolean)
    return parts.join(', ')
  }, [doorNo, street, village, taluk, district, stateName, pincode])

  const handleSubmit = async () => {
    if (!validateStep1()) {
      setStep(1)
      return
    }
    if (!validateStep2()) {
      setStep(2)
      return
    }

    setSubmitError('')
    setSubmitting(true)
    try {
      const payload = {
        crop_name: cropName.trim(),
        crop_category: cropCategory,
        variety: variety.trim() || null,
        quantity: Number(quantity),
        price: Number(expectedPrice),
        unit,
        main_photo: photo || null,
        latitude: latitude || null,
        longitude: longitude || null,
        location_address: formattedAddress || `${village.trim()}, ${district.trim()}`,
        pickup_door_no: doorNo.trim() || null,
        pickup_street: street.trim() || null,
        pickup_village: village.trim(),
        pickup_taluk: taluk.trim() || null,
        district: district.trim(),
        state: stateName.trim() || 'Tamil Nadu',
        pickup_pincode: pincode.trim() || null,
        pickup_landmark: landmark.trim() || null,
        pickup_instructions: pickupInstructions.trim() || null,
        location_source: locationSource,
        harvest_date: harvestDate || null,
        available_until: availableUntil || null,
        notes: notes.trim() || null,
        captured_at: capturedAt || null
      }

      await addCrop(payload)
      if (onSave) onSave()
    } catch (err) {
      setSubmitError(
        err?.message ||
          (isTa ? 'பயிரை சேமிப்பதில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.' : 'Failed to publish crop. Please try again.')
      )
    } finally {
      setSubmitting(false)
    }
  }

  const forecastData = marketForecast?.available ? marketForecast.data : null

  return (
    <div className="add-crop-page">
      {!hideHeader && (
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>
            {isTa ? 'உங்கள் பயிரை விற்பனை செய்யுங்கள்' : 'Sell Your Crop'}
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 14, color: '#64748B' }}>
            {isTa
              ? 'வாங்குபவர்கள் உங்கள் விளைபொருளை எளிதாகக் கண்டறிந்து வாங்க பயிர் விவரங்களை வழங்கவும்.'
              : 'Provide crop details so buyers can easily discover and purchase your produce.'}
          </p>
        </div>
      )}

      {/* 4-Step Progress Indicator */}
      <nav className="ac-stepper" aria-label={isTa ? 'பயிர் பதிவேற்ற படிகள்' : 'Crop listing steps'}>
        {stepsMeta.map((s) => {
          const isActive = step === s.id
          const isDone = step > s.id
          const canClick = s.id <= maxReachedStep
          return (
            <button
              key={s.id}
              type="button"
              className={`ac-step-btn ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
              onClick={() => goToStep(s.id)}
              disabled={!canClick}
            >
              <span className="ac-step-num">
                {isDone ? <Check size={15} strokeWidth={2.6} /> : s.id}
              </span>
              <span className="ac-step-label-wrap">
                <span className="ac-step-label">{s.label}</span>
                <span className="ac-step-sub">{s.sub}</span>
              </span>
            </button>
          )
        })}
      </nav>

      {submitError && (
        <div className="ac-alert ac-alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{submitError}</span>
        </div>
      )}

      {/* STEP 1: CROP DETAILS */}
      {step === 1 && (
        <section className="ac-card">
          <div className="ac-card-header">
            <div>
              <div className="ac-card-title-row">
                <span className="ac-card-icon">
                  <Sprout size={20} />
                </span>
                <div>
                  <h2 className="ac-card-title">{isTa ? 'பயிர் விவரங்கள்' : 'Crop Details'}</h2>
                </div>
              </div>
              <p className="ac-card-subtitle">
                {isTa
                  ? 'அறுவடை செய்த பயிரின் விவரங்கள் மற்றும் எதிர்பார்க்கும் விலையை உள்ளிடவும்.'
                  : 'Enter information about your harvested crop.'}
              </p>
              <p className="ac-required-note">
                {isTa ? '* கட்டாய புலங்கள்' : '* Required fields'}
              </p>
            </div>
          </div>

          <div className="agri-form-grid-2">
            {/* Row 1: Crop Name | Crop Category */}
            <AgriFormField
              label={isTa ? 'பயிர் பெயர்' : 'Crop Name'}
              hint={isTa ? 'தட்டச்சு செய்யவும் (எ.கா. தக்காளி, நெல்)' : 'Type any crop name (e.g., Tomato, Paddy)'}
              error={errors.cropName}
            >
              <input
                type="text"
                list="agriaram-crop-suggestions"
                className={`agri-input ${errors.cropName ? 'has-error' : ''}`}
                value={cropName}
                onChange={(e) => {
                  setCropName(e.target.value)
                  clearFieldError('cropName')
                }}
                placeholder={isTa ? 'எ.கா. தக்காளி / Tomato' : 'e.g., Tomato, Onion, Paddy'}
              />
              <datalist id="agriaram-crop-suggestions">
                {CROP_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </AgriFormField>

            <AgriFormField label={isTa ? 'பயிர் வகை' : 'Crop Category'}>
              <select
                className="agri-select"
                value={cropCategory}
                onChange={(e) => setCropCategory(e.target.value)}
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {isTa ? `${c.labelTa} (${c.labelEn})` : c.labelEn}
                  </option>
                ))}
              </select>
            </AgriFormField>

            {/* Row 2: Crop Variety | Quantity + Unit */}
            <AgriFormField label={isTa ? 'பயிர் ரகம் (விருப்பம்)' : 'Crop Variety (Optional)'}>
              <input
                type="text"
                className="agri-input"
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                placeholder={isTa ? 'எ.கா. நாட்டு, ஹைப்ரிட், பொன்னி' : 'e.g., Naatu, Hybrid, Ponni'}
              />
            </AgriFormField>

            <AgriFormField
              label={isTa ? 'அளவு & அலகு' : 'Quantity & Unit'}
              error={errors.quantity}
            >
              <div className="ac-qty-split">
                <input
                  type="number"
                  min="0.1"
                  step="any"
                  className={`agri-input ac-qty-input ${errors.quantity ? 'has-error' : ''}`}
                  value={quantity}
                  onChange={(e) => {
                    setQuantity(e.target.value)
                    clearFieldError('quantity')
                  }}
                  placeholder={isTa ? 'எ.கா. 500' : 'e.g., 500'}
                />
                <select
                  className="agri-select ac-unit-select"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  aria-label={isTa ? 'அலகு' : 'Unit'}
                >
                  {UNIT_OPTIONS.map((u) => (
                    <option key={u.value} value={u.value}>
                      {isTa ? `${u.labelTa} (${u.labelEn})` : u.labelEn}
                    </option>
                  ))}
                </select>
              </div>
            </AgriFormField>

            {/* Row 3: Harvest Date | Available Until */}
            <AgriFormField label={isTa ? 'அறுவடை தேதி (விருப்பம்)' : 'Harvest Date (Optional)'}>
              <input
                type="date"
                className="agri-input"
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
              />
            </AgriFormField>

            <AgriFormField
              label={isTa ? 'விற்பனைக்கு கிடைக்கும் கடைசி தேதி (விருப்பம்)' : 'Available Until (Optional)'}
              error={errors.availableUntil}
            >
              <input
                type="date"
                className={`agri-input ${errors.availableUntil ? 'has-error' : ''}`}
                value={availableUntil}
                onChange={(e) => {
                  setAvailableUntil(e.target.value)
                  clearFieldError('availableUntil')
                }}
              />
            </AgriFormField>

            {/* Row 4: Expected Selling Price | Additional Crop Notes */}
            <AgriFormField
              label={isTa ? `எதிர்பார்க்கும் விலை (₹ / ${unit})` : `Expected Selling Price (₹ / ${unit})`}
              hint={isTa ? 'ஒரு அலகிற்கான உங்கள் விற்பனை விலை' : `Your selling price per ${unit}`}
              error={errors.expectedPrice}
            >
              <input
                type="number"
                min="1"
                step="any"
                className={`agri-input ${errors.expectedPrice ? 'has-error' : ''}`}
                value={expectedPrice}
                onChange={(e) => {
                  setExpectedPrice(e.target.value)
                  clearFieldError('expectedPrice')
                }}
                placeholder={isTa ? 'எ.கா. 35' : 'e.g., 35'}
              />
            </AgriFormField>

            <AgriFormField label={isTa ? 'கூடுதல் குறிப்புகள் (விருப்பம்)' : 'Additional Crop Notes (Optional)'}>
              <input
                type="text"
                className="agri-input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  isTa
                    ? 'எ.கா. இயற்கை முறையில் விளைந்தது, புதிய அறுவடை'
                    : 'e.g., Fresh morning harvest, naturally grown'
                }
              />
            </AgriFormField>
          </div>

          {/* Horizontally Centered Estimated Market Price Box */}
          <div className="ac-market-box" aria-live="polite">
            <div className="ac-market-head">
              <div className="ac-market-title">
                <TrendingUp size={18} />
                <span>{isTa ? 'மதிப்பிடப்பட்ட சந்தை விலை' : 'Estimated Market Price'}</span>
              </div>
              <span className="ac-market-badge">
                {isTa ? 'தகவல் வழிகாட்டி மட்டும்' : 'Reference Estimate'}
              </span>
            </div>

            {!cropName.trim() ? (
              <p className="ac-market-note">
                {isTa
                  ? 'இன்றைய மதிப்பிடப்பட்ட சந்தை விலையைக் காண மேலே பயிர் பெயரை உள்ளிடவும்.'
                  : 'Enter a crop name above to view today’s estimated market price range.'}
              </p>
            ) : marketLoading ? (
              <p className="ac-market-note" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Loader2 size={15} className="ac-spin" />
                <span>{isTa ? 'சந்தை விலை மதிப்பீடு சரிபார்க்கப்படுகிறது...' : 'Checking market price estimate...'}</span>
              </p>
            ) : forecastData ? (
              <>
                <div className="ac-market-metrics">
                  <div className="ac-market-stat">
                    <div className="ac-market-stat-label">
                      {isTa ? 'இன்றைய சந்தை விலை' : 'Today’s Reference'}
                    </div>
                    <div className="ac-market-stat-val">
                      ₹{forecastData.current_price} / kg
                    </div>
                  </div>
                  <div className="ac-market-stat">
                    <div className="ac-market-stat-label">
                      {isTa ? 'பரிந்துரைக்கப்பட்ட வரம்பு' : 'Suggested Range'}
                    </div>
                    <div className="ac-market-stat-val">
                      ₹{forecastData.suggested_low} – ₹{forecastData.suggested_high}
                    </div>
                  </div>
                  <div className="ac-market-stat">
                    <div className="ac-market-stat-label">
                      {isTa ? 'நாளைய கணிப்பு' : 'Tomorrow Estimate'}
                    </div>
                    <div className="ac-market-stat-val">
                      ₹{forecastData.tomorrow_estimate} / kg
                    </div>
                  </div>
                </div>
                <p className="ac-market-note">
                  {marketForecast.reference_market ? `${marketForecast.reference_market} • ` : ''}
                  {isTa
                    ? 'இது மதிப்பிடப்பட்ட சந்தை வழிகாட்டுதல் மட்டுமே; உறுதி செய்யப்பட்ட வாங்குபவர் சலுகை அல்ல.'
                    : 'This is a reference market estimate to guide your pricing, not a confirmed buyer offer.'}
                </p>
              </>
            ) : (
              <p className="ac-market-note">
                {isTa
                  ? `"${cropName.trim()}" பயிருக்கு நேரடி சந்தை மதிப்பீடு இல்லை. மேலே உங்கள் எதிர்பார்க்கும் விலையை உள்ளிடலாம்.`
                  : `No live reference estimate is available for "${cropName.trim()}". Enter your preferred selling price above.`}
              </p>
            )}
          </div>

          <div className="ac-footer">
            {onBack ? (
              <button type="button" className="ac-btn-secondary" onClick={onBack}>
                <ArrowLeft size={16} />
                <span>{isTa ? 'முகப்புக்குத் திரும்பு' : 'Back to Dashboard'}</span>
              </button>
            ) : (
              <div />
            )}
            <div className="ac-footer-right">
              <button type="button" className="ac-btn-primary" onClick={handleNext}>
                <span>{isTa ? 'அடுத்து: பண்ணை முகவரி' : 'Next: Farm Location'}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* STEP 2: FARM / PICKUP LOCATION */}
      {step === 2 && (
        <section className="ac-card">
          <div className="ac-card-header">
            <div style={{ flex: '1 1 320px' }}>
              <div className="ac-card-title-row">
                <span className="ac-card-icon">
                  <MapPin size={20} />
                </span>
                <h2 className="ac-card-title">{isTa ? 'எடுக்கும் முகவரி' : 'Pickup Location'}</h2>
              </div>
              <p className="ac-card-subtitle">
                {isTa
                  ? 'உங்கள் கிராமம் மற்றும் மாவட்டம் மட்டுமே பொதுவில் தெரியும். ஆர்டர் ஏற்கப்பட்ட பிறகே முழு முகவரி பகிரப்படும்.'
                  : 'Only your village and district are publicly visible. Your exact pickup address is shared only after an order is accepted.'}
              </p>
              <p className="ac-required-note">
                {isTa ? '* கட்டாய புலங்கள்' : '* Required fields'}
              </p>
            </div>

            <button
              type="button"
              className="ac-loc-btn"
              onClick={handleUseCurrentLocation}
              disabled={locating}
            >
              {locating ? <Loader2 size={16} className="ac-spin" /> : <MapPin size={16} />}
              <span>
                {locating
                  ? isTa
                    ? 'இருப்பிடம் பெறுகிறது...'
                    : 'Getting Location...'
                  : isTa
                  ? 'தற்போதைய இருப்பிடம்'
                  : 'Use Current Location'}
              </span>
            </button>
          </div>

          {locationMessage && (
            <div className="ac-alert ac-alert-success">
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{locationMessage}</span>
            </div>
          )}

          {locationError && (
            <div className="ac-alert ac-alert-error">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{locationError}</span>
            </div>
          )}

          <div className="agri-form-grid-2">
            <AgriFormField label={isTa ? 'கதவு / நில எண்' : 'Door / Plot Number'}>
              <input
                type="text"
                className="agri-input"
                value={doorNo}
                onChange={(e) => setDoorNo(e.target.value)}
                placeholder={isTa ? 'எ.கா. 12 / 4A' : 'e.g., 12 / Plot 4A'}
              />
            </AgriFormField>

            <AgriFormField label={isTa ? 'தெரு / சாலை பெயர்' : 'Street / Road Name'}>
              <input
                type="text"
                className="agri-input"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder={isTa ? 'எ.கா. காந்தி சாலை' : 'e.g., Main Road / Gandhi Street'}
              />
            </AgriFormField>

            <AgriFormField
              label={isTa ? 'கிராமம் / நகரம்' : 'Village / Town'}
              error={errors.village}
            >
              <input
                type="text"
                className={`agri-input ${errors.village ? 'has-error' : ''}`}
                value={village}
                onChange={(e) => {
                  setVillage(e.target.value)
                  clearFieldError('village')
                }}
                placeholder={isTa ? 'எ.கா. பொள்ளாச்சி' : 'e.g., Pollachi'}
              />
            </AgriFormField>

            <AgriFormField label={isTa ? 'தாலுகா' : 'Taluk'}>
              <input
                type="text"
                className="agri-input"
                value={taluk}
                onChange={(e) => setTaluk(e.target.value)}
                placeholder={isTa ? 'எ.கா. பொள்ளாச்சி தாலுகா' : 'e.g., Pollachi Taluk'}
              />
            </AgriFormField>

            <AgriFormField
              label={isTa ? 'மாவட்டம்' : 'District'}
              error={errors.district}
            >
              <input
                type="text"
                list="agriaram-tn-districts"
                className={`agri-input ${errors.district ? 'has-error' : ''}`}
                value={district}
                onChange={(e) => {
                  setDistrict(e.target.value)
                  clearFieldError('district')
                }}
                placeholder={isTa ? 'எ.கா. கோயம்புத்தூர்' : 'e.g., Coimbatore'}
              />
              <datalist id="agriaram-tn-districts">
                {TAMIL_NADU_DISTRICTS.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </AgriFormField>

            <AgriFormField label={isTa ? 'மாநிலம்' : 'State'}>
              <input
                type="text"
                className="agri-input"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="Tamil Nadu"
              />
            </AgriFormField>

            <AgriFormField
              label={isTa ? 'அஞ்சல் குறியீடு (Pincode)' : 'Pincode'}
              error={errors.pincode}
            >
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                className={`agri-input ${errors.pincode ? 'has-error' : ''}`}
                value={pincode}
                onChange={(e) => {
                  setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))
                  clearFieldError('pincode')
                }}
                placeholder="642001"
              />
            </AgriFormField>

            <AgriFormField label={isTa ? 'அடையாளம் (Landmark)' : 'Landmark'}>
              <input
                type="text"
                className="agri-input"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder={isTa ? 'எ.கா. அரசு பள்ளி அருகில்' : 'e.g., Near Primary School'}
              />
            </AgriFormField>

            <div style={{ gridColumn: '1 / -1' }}>
              <AgriFormField label={isTa ? 'பொருள் எடுப்பதற்கான குறிப்புகள் (விருப்பம்)' : 'Pickup Instructions (Optional)'}>
                <input
                  type="text"
                  className="agri-input"
                  value={pickupInstructions}
                  onChange={(e) => setPickupInstructions(e.target.value)}
                  placeholder={
                    isTa
                      ? 'எ.கா. காலை 7 மணி முதல் மாலை 6 மணி வரை தொடர்பு கொள்ளலாம்'
                      : 'e.g., Available for pickup between 7 AM and 6 PM'
                  }
                />
              </AgriFormField>
            </div>
          </div>

          <div className="ac-footer">
            <button type="button" className="ac-btn-secondary" onClick={handlePrev}>
              <ArrowLeft size={16} />
              <span>{isTa ? 'முந்தைய படி' : 'Previous'}</span>
            </button>
            <div className="ac-footer-right">
              <button type="button" className="ac-btn-primary" onClick={handleNext}>
                <span>{isTa ? 'அடுத்து: புகைப்படங்கள்' : 'Next: Images'}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* STEP 3: IMAGES & QUALITY CHECK */}
      {step === 3 && (
        <section className="ac-card">
          <div className="ac-card-header">
            <div>
              <div className="ac-card-title-row">
                <span className="ac-card-icon">
                  <ImagePlus size={20} />
                </span>
                <h2 className="ac-card-title">
                  {isTa ? 'பயிர் புகைப்படம் & தர சோதனை' : 'Crop Photos & Quality Check'}
                </h2>
              </div>
              <p className="ac-card-subtitle">
                {isTa
                  ? 'தெளிவான புகைப்படத்தை பதிவேற்றுவது வாங்குபவர்களின் நம்பிக்கையை அதிகரிக்கும்.'
                  : 'Upload a clear photo of your harvested produce to build buyer trust.'}
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            style={{ display: 'none' }}
            onChange={handlePhotoSelected}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            style={{ display: 'none' }}
            onChange={handlePhotoSelected}
          />

          {photoError && (
            <div className="ac-alert ac-alert-error">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{photoError}</span>
            </div>
          )}

          {!photo ? (
            <div className="ac-upload-dropzone">
              <div className="ac-upload-icon">
                {uploadingPhoto ? <Loader2 size={24} className="ac-spin" /> : <Upload size={24} />}
              </div>
              <h3 className="ac-upload-title">
                {uploadingPhoto
                  ? isTa
                    ? 'புகைப்படம் தயாராகிறது...'
                    : 'Preparing your photo...'
                  : isTa
                  ? 'பயிர் புகைப்படத்தை இங்கே பதிவேற்றவும்'
                  : 'Upload a clear photo of your crop'}
              </h3>
              <p className="ac-upload-desc">
                {isTa
                  ? 'ஆதரிக்கப்படும் வகைகள்: JPG, PNG, WEBP (அதிகபட்சம் 15MB)'
                  : 'Supported formats: JPG, PNG, WEBP (up to 15 MB, automatically optimized)'}
              </p>
              <div className="ac-upload-actions">
                <button
                  type="button"
                  className="ac-btn-primary"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={16} />
                  <span>{isTa ? 'புகைப்படம் தேர்வு செய்' : 'Upload Photo'}</span>
                </button>
                <button
                  type="button"
                  className="ac-btn-secondary"
                  disabled={uploadingPhoto}
                  onClick={() => cameraInputRef.current?.click()}
                >
                  <Camera size={16} />
                  <span>{isTa ? 'கேமராவில் எடு' : 'Take Photo'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="ac-preview-grid">
              <div className="ac-preview-box">
                <img src={photo} alt={cropName || 'Crop preview'} className="ac-preview-img" />
                <div className="ac-preview-bar">
                  <button
                    type="button"
                    className="ac-btn-secondary"
                    style={{ height: 38, padding: '0 14px', fontSize: 13 }}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={14} />
                    <span>{isTa ? 'மாற்று' : 'Replace Photo'}</span>
                  </button>
                  <button type="button" className="ac-btn-danger-ghost" onClick={handleRemovePhoto}>
                    <Trash2 size={14} />
                    <span>{isTa ? 'நீக்கு' : 'Remove'}</span>
                  </button>
                </div>
              </div>

              <div
                className={`ac-quality-card ${
                  qualityResult
                    ? qualityResult.is_valid_crop === false
                      ? 'is-invalid'
                      : 'is-valid'
                    : ''
                }`}
              >
                <div style={{ fontSize: 12.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#475569' }}>
                  {isTa ? 'AI காட்சி தர மதிப்பீடு' : 'AI Visual Quality Estimate'}
                </div>

                {qualityLoading ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14, color: '#475569', fontSize: 14 }}>
                    <Loader2 size={18} className="ac-spin" />
                    <span>{isTa ? 'படம் ஆய்வு செய்யப்படுகிறது...' : 'Analyzing crop photo...'}</span>
                  </div>
                ) : qualityError ? (
                  <p style={{ margin: '10px 0 0', fontSize: 13.5, color: '#B91C1C' }}>{qualityError}</p>
                ) : qualityResult ? (
                  <>
                    <div className="ac-quality-grade">
                      {isTa
                        ? qualityResult.tamil_grade || qualityResult.quality_grade
                        : qualityResult.quality_grade}
                    </div>
                    <p style={{ margin: '0 0 10px', fontSize: 14, color: '#1F2937', lineHeight: 1.5 }}>
                      {isTa
                        ? qualityResult.tamil_recommendation || qualityResult.recommendation || qualityResult.detail_ta
                        : qualityResult.recommendation || qualityResult.detail}
                    </p>
                    <p style={{ margin: 0, fontSize: 12, color: '#475569', lineHeight: 1.45 }}>
                      {isTa
                        ? qualityResult.disclaimer_ta ||
                          'குறிப்பு: இது புகைப்படத்தின் நிறம் மற்றும் தெளிவின் அடிப்படையிலான ஆரம்ப மதிப்பீடு மட்டுமே; ஆய்வக சோதனை அல்ல.'
                        : qualityResult.disclaimer ||
                          'Note: This is an automated visual heuristic estimate based on the uploaded photo, not a certified lab inspection.'}
                    </p>
                  </>
                ) : (
                  <p style={{ margin: '10px 0 0', fontSize: 13.5, color: '#64748B' }}>
                    {isTa ? 'புகைப்படம் பதிவேற்றப்பட்டது.' : 'Photo uploaded and ready.'}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="ac-footer">
            <button type="button" className="ac-btn-secondary" onClick={handlePrev}>
              <ArrowLeft size={16} />
              <span>{isTa ? 'முந்தைய படி' : 'Previous'}</span>
            </button>
            <div className="ac-footer-right">
              <button type="button" className="ac-btn-primary" onClick={handleNext}>
                <span>{isTa ? 'அடுத்து: சரிபார்' : 'Next: Review'}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* STEP 4: REVIEW & PUBLISH */}
      {step === 4 && (
        <section className="ac-card">
          <div className="ac-card-header">
            <div>
              <div className="ac-card-title-row">
                <span className="ac-card-icon">
                  <ClipboardCheck size={20} />
                </span>
                <h2 className="ac-card-title">{isTa ? 'உங்கள் பதிவை சரிபார்க்கவும்' : 'Review Your Listing'}</h2>
              </div>
              <p className="ac-card-subtitle">
                {isTa
                  ? 'வெளியிடுவதற்கு முன் அனைத்து விவரங்களும் சரியாக உள்ளதா என சரிபார்க்கவும்.'
                  : 'Check all details before publishing your crop listing to buyers.'}
              </p>
            </div>
          </div>

          <div className="ac-review-grid">
            <div className="ac-review-box">
              <div className="ac-review-head">
                <h3 className="ac-review-title">{isTa ? 'பயிர் & விலை விவரம்' : 'Crop & Pricing'}</h3>
                <button type="button" className="ac-edit-link" onClick={() => setStep(1)}>
                  {isTa ? 'திருத்து' : 'Edit'}
                </button>
              </div>
              <div className="ac-review-rows">
                <div className="ac-review-row">
                  <span className="ac-review-key">{isTa ? 'பயிர்' : 'Crop'}</span>
                  <span className="ac-review-val">{cropName}</span>
                </div>
                <div className="ac-review-row">
                  <span className="ac-review-key">{isTa ? 'வகை' : 'Category'}</span>
                  <span className="ac-review-val">{cropCategory}</span>
                </div>
                {variety && (
                  <div className="ac-review-row">
                    <span className="ac-review-key">{isTa ? 'ரகம்' : 'Variety'}</span>
                    <span className="ac-review-val">{variety}</span>
                  </div>
                )}
                <div className="ac-review-row">
                  <span className="ac-review-key">{isTa ? 'அளவு' : 'Quantity'}</span>
                  <span className="ac-review-val">
                    {quantity} {unit}
                  </span>
                </div>
                <div className="ac-review-row">
                  <span className="ac-review-key">{isTa ? 'எதிர்பார்க்கும் விலை' : 'Expected Price'}</span>
                  <span className="ac-review-val" style={{ color: '#1B5E20' }}>
                    ₹{expectedPrice} / {unit}
                  </span>
                </div>
                {harvestDate && (
                  <div className="ac-review-row">
                    <span className="ac-review-key">{isTa ? 'அறுவடை தேதி' : 'Harvest Date'}</span>
                    <span className="ac-review-val">{harvestDate}</span>
                  </div>
                )}
                {availableUntil && (
                  <div className="ac-review-row">
                    <span className="ac-review-key">{isTa ? 'கிடைக்கும் கடைசி தேதி' : 'Available Until'}</span>
                    <span className="ac-review-val">{availableUntil}</span>
                  </div>
                )}
                {notes && (
                  <div className="ac-review-row">
                    <span className="ac-review-key">{isTa ? 'குறிப்புகள்' : 'Notes'}</span>
                    <span className="ac-review-val">{notes}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="ac-review-box">
              <div className="ac-review-head">
                <h3 className="ac-review-title">{isTa ? 'எடுக்கும் முகவரி' : 'Pickup Location'}</h3>
                <button type="button" className="ac-edit-link" onClick={() => setStep(2)}>
                  {isTa ? 'திருத்து' : 'Edit'}
                </button>
              </div>
              <div className="ac-review-rows">
                <div className="ac-review-row">
                  <span className="ac-review-key">{isTa ? 'பொதுத் தோற்றம்' : 'Publicly Visible'}</span>
                  <span className="ac-review-val">
                    {village}, {district}
                  </span>
                </div>
                <div className="ac-review-row">
                  <span className="ac-review-key">{isTa ? 'முழு முகவரி' : 'Full Address'}</span>
                  <span className="ac-review-val">{formattedAddress}</span>
                </div>
                {landmark && (
                  <div className="ac-review-row">
                    <span className="ac-review-key">{isTa ? 'அடையாளம்' : 'Landmark'}</span>
                    <span className="ac-review-val">{landmark}</span>
                  </div>
                )}
                {pickupInstructions && (
                  <div className="ac-review-row">
                    <span className="ac-review-key">{isTa ? 'குறிப்புகள்' : 'Instructions'}</span>
                    <span className="ac-review-val">{pickupInstructions}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="ac-review-box is-full">
              <div className="ac-review-head">
                <h3 className="ac-review-title">{isTa ? 'புகைப்படம் & தரம்' : 'Photo & Quality Check'}</h3>
                <button type="button" className="ac-edit-link" onClick={() => setStep(3)}>
                  {isTa ? 'திருத்து' : 'Edit'}
                </button>
              </div>
              {photo ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
                  <img
                    src={photo}
                    alt={cropName}
                    style={{ width: 96, height: 76, objectFit: 'cover', borderRadius: 10, border: '1px solid #E5E7EB' }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15, color: '#1F2937' }}>
                      {qualityResult
                        ? isTa
                          ? qualityResult.tamil_grade || qualityResult.quality_grade
                          : qualityResult.quality_grade
                        : isTa
                        ? 'புகைப்படம் இணைக்கப்பட்டது'
                        : 'Photo attached'}
                    </div>
                    <div style={{ fontSize: 13, color: '#64748B', marginTop: 4 }}>
                      {qualityResult
                        ? isTa
                          ? qualityResult.tamil_recommendation || qualityResult.recommendation
                          : qualityResult.recommendation
                        : isTa
                        ? 'வாங்குபவர்களுக்கு உங்கள் பயிர் புகைப்படம் காண்பிக்கப்படும்.'
                        : 'Your crop photo will be displayed to buyers.'}
                    </div>
                  </div>
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: 13.5, color: '#64748B' }}>
                  {isTa
                    ? 'புகைப்படம் எதுவும் பதிவேற்றப்படவில்லை. புகைப்படம் இல்லாமலும் வெளியிடலாம்.'
                    : 'No photo uploaded. You can still publish without a photo or add one now.'}
                </p>
              )}
            </div>
          </div>

          <div className="ac-footer">
            <button type="button" className="ac-btn-secondary" onClick={handlePrev} disabled={submitting}>
              <ArrowLeft size={16} />
              <span>{isTa ? 'முந்தைய படி' : 'Previous'}</span>
            </button>
            <div className="ac-footer-right">
              <button type="button" className="ac-btn-primary" onClick={handleSubmit} disabled={submitting}>
                {submitting ? <Loader2 size={16} className="ac-spin" /> : <CheckCircle2 size={16} />}
                <span>
                  {submitting
                    ? isTa
                      ? 'வெளியிடப்படுகிறது...'
                      : 'Publishing...'
                    : isTa
                    ? 'பயிரை வெளியிடு'
                    : 'Publish Crop'}
                </span>
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
