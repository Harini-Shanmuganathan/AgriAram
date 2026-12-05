import React, { useState, useEffect } from 'react'
import './AuthPage.css'
import Logo from './Logo'
import {
  registerFarmer,
  registerBuyer,
  loginUser,
  logoutUser,
  sendOtp,
  verifyOtp,
  forgotPassword,
  lookupPincode
} from './api'

const TAMIL_NADU_DISTRICTS = [
  'Ariyalur', 'Chengalpattu', 'Chennai', 'Coimbatore', 'Cuddalore',
  'Dharmapuri', 'Dindigul', 'Erode', 'Kallakurichi', 'Kanchipuram',
  'Kanyakumari', 'Karur', 'Krishnagiri', 'Madurai', 'Mayiladuthurai',
  'Nagapattinam', 'Namakkal', 'Nilgiris', 'Perambalur', 'Pudukkottai',
  'Ramanathapuram', 'Ranipet', 'Salem', 'Sivaganga', 'Tenkasi',
  'Thanjavur', 'Theni', 'Thoothukudi', 'Tiruchirappalli', 'Tirunelveli',
  'Tirupattur', 'Tiruppur', 'Tiruvallur', 'Tiruvannamalai', 'Tiruvarur',
  'Vellore', 'Viluppuram', 'Virudhunagar'
]

const POPULAR_VILLAGES_BY_DISTRICT = {
  Vellore: ['Katpadi', 'Gudiyatham', 'Anaicut', 'Kaniyambadi', 'Pennathur', 'Thorapadi'],
  Tirupattur: ['Jolarpet', 'Natrampalli', 'Vaniyambadi', 'Ambur', 'Alangayam'],
  Ranipet: ['Walajah', 'Arcot', 'Arakkonam', 'Nemili', 'Sholinghur'],
  Salem: ['Omalur', 'Attur', 'Mettur', 'Sankari', 'Yercaud', 'Edappadi'],
  Coimbatore: ['Pollachi', 'Mettupalayam', 'Sulur', 'Annur', 'Kinathukadavu'],
  Madurai: ['Melur', 'Vadipatti', 'Usilampatti', 'Thirumangalam', 'Sholavandan'],
  Thanjavur: ['Kumbakonam', 'Papanasam', 'Pattukkottai', 'Orathanadu', 'Budalur']
}

const INDIAN_STATES = [
  'Tamil Nadu', 'Andhra Pradesh', 'Karnataka', 'Kerala', 'Telangana',
  'Maharashtra', 'Gujarat', 'Puducherry', 'Other'
]

function AuthPage({ role, language, onLanguageChange, onBack, onLogin }) {
  const [mode, setMode] = useState('login') // 'login', 'register', 'forgot'
  const [showPassword, setShowPassword] = useState(false)
  const [showOptionalFarmDetails, setShowOptionalFarmDetails] = useState(false)
  const [loading, setLoading] = useState(false)

  // OTP state
  const [otpSent, setOtpSent] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [otpVerified, setOtpVerified] = useState(false)
  const [otpLoading, setOtpLoading] = useState(false)

  // Forgot password state
  const [forgotTarget, setForgotTarget] = useState('')
  const [forgotOtp, setForgotOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [forgotStep, setForgotStep] = useState(1) // 1: enter email/phone, 2: enter otp & new pwd

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    // Farmer fields
    farm_name: '',
    land_area: '',
    land_unit: 'acres',
    location_instructions: '',
    // Buyer fields
    business_name: '',
    buyer_type: 'Wholesaler / மொத்த வியாபாரி',
    business_address: '',
    delivery_instructions: '',
    alternate_phone: '',
    // Structured Address fields
    door_no: '',
    building_name: '',
    street: '',
    area_village: '',
    village: '',
    landmark: '',
    taluk: '',
    district: 'Vellore',
    state: 'Tamil Nadu',
    pincode: '',
    country: 'India'
  })

  const [villageSuggestions, setVillageSuggestions] = useState(
    POPULAR_VILLAGES_BY_DISTRICT['Vellore'] || []
  )

  const isFarmer = (role || '').toLowerCase() === 'farmer'
  const isRegister = mode === 'register'
  const isForgot = mode === 'forgot'

  const translations = {
    en: {
      login: 'Login',
      loginIdentifier: 'Mobile Number or Email',
      register: 'Create Account',
      forgot: 'Reset Password',
      name: 'Full Name',
      email: 'Email Address (Optional)',
      phone: 'Mobile Number',
      password: 'Password',
      newPassword: 'New Password (min 8 chars)',
      continue: 'Login',
      create: 'Register',
      resetBtn: 'Update Password',
      switch: "Don't have an account?",
      existing: 'Already have an account?',
      forgotLink: 'Forgot Password?',
      back: 'Back to Home',
      farm: 'Farm Name',
      farmAreaAcres: 'Total Farm Area (in acres)',
      business: 'Business Name',
      buyerType: 'Buyer Type',
      alternatePhone: 'Alternate Mobile Number (Optional)',
      // Farm Address section
      farmLocationHeader: 'Farm Location – Where Your Crops Are Available',
      farmLocationSub: 'This address will help buyers understand where the products are located and help coordinate transportation and pickup.',
      // Buyer Delivery Address section
      deliveryLocationHeader: 'Delivery Address – Where You Want Your Orders Delivered',
      deliveryLocationSub: 'Please enter the complete delivery location where you want your purchased products delivered.',
      doorNo: 'Door / House Number',
      buildingNameFarmer: 'Building / Farm Name (Optional)',
      buildingNameBuyer: 'Building / Apartment Name (Optional)',
      streetName: 'Street Name',
      areaVillage: 'Village / Area',
      pincode: 'Pincode (6 digits)',
      taluk: 'Taluk',
      district: 'District',
      state: 'State',
      country: 'Country',
      landmark: 'Nearby Landmark (Optional)',
      farmInstructions: 'Additional Farm Location Instructions (Optional)',
      deliveryInstructions: 'Delivery Instructions (Optional)',
      loading: 'Please wait...',
      sendOtp: 'Send OTP',
      verifyOtp: 'Verify OTP',
      otpVerified: '✓ Mobile Verified',
      welcome: 'Welcome to AgriAram',
      farmerHeading: 'Empowering Farmers. Connecting Markets.',
      farmerDesc: 'AgriAram helps farmers discover suitable buyers, compare selling opportunities and make informed decisions to achieve better returns.',
      buyerHeading: 'Direct Sourcing. Smarter Procurement.',
      buyerDesc: 'AgriAram connects wholesale buyers and retailers directly with verified farmers for fresh, quality harvest at fair benchmark prices.',
      farmerPortal: 'Farmer Portal',
      buyerPortal: 'Buyer Portal',
      easy: 'Easy to Use',
      tamil: 'Tamil Voice Support',
      direct: 'Direct Trade Without Middlemen',
      smartAi: 'AI Quality & Price Forecasting',
      farmerSubtitle: 'Sign in to manage crops, view buyer offers and maximize earnings',
      buyerSubtitle: 'Sign in to browse produce, post requirements and order directly'
    },
    ta: {
      login: 'உள்நுழைக',
      loginIdentifier: 'கைபேசி எண் அல்லது மின்னஞ்சல்',
      register: 'கணக்கை உருவாக்கு',
      forgot: 'கடவுச்சொல்லை மீட்டமை',
      name: 'முழு பெயர்',
      email: 'மின்னஞ்சல் முகவரி (விருப்பத்திற்குரியது)',
      phone: 'கைபேசி எண்',
      password: 'கடவுச்சொல்',
      newPassword: 'புதிய கடவுச்சொல் (குறைந்தது 8 எழுத்துக்கள்)',
      continue: 'உள்நுழைக',
      create: 'பதிவு செய்க',
      resetBtn: 'கடவுச்சொல்லை புதுப்பி',
      switch: 'கணக்கு இல்லையா?',
      existing: 'ஏற்கனவே கணக்கு உள்ளதா?',
      forgotLink: 'கடவுச்சொல் மறந்துவிட்டதா?',
      back: 'முகப்புக்குச் செல்ல',
      farm: 'பண்ணை பெயர்',
      farmAreaAcres: 'மொத்த பண்ணை நிலப்பரப்பு (ஏக்கரில்)',
      business: 'வணிகத்தின் பெயர்',
      buyerType: 'வாங்குபவர் வகை',
      alternatePhone: 'மாற்று கைபேசி எண் (விருப்பத்திற்குரியது)',
      // Farm Address section
      farmLocationHeader: 'பண்ணை இருப்பிடம் – உங்கள் விளைபொருட்கள் கிடைக்கும் இடம்',
      farmLocationSub: 'வாங்குபவர்கள் விளைபொருட்கள் இருக்கும் இடத்தை அறியவும், போக்குவரத்து மற்றும் எடுத்துச் செல்வதை ஒருங்கிணைக்கவும் இந்த முகவரி உதவும்.',
      // Buyer Delivery Address section
      deliveryLocationHeader: 'விநியோக முகவரி – உங்கள் ஆர்டர்கள் டெலிவரி செய்யப்பட வேண்டிய இடம்',
      deliveryLocationSub: 'நீங்கள் வாங்கிய விளைபொருட்களை டெலிவரி செய்ய வேண்டிய முழுமையான முகவரியை உள்ளிடவும்.',
      doorNo: 'கதவு / வீடு எண்',
      buildingNameFarmer: 'கட்டிடம் / பண்ணை பெயர் (விருப்பத்திற்குரியது)',
      buildingNameBuyer: 'கட்டிடம் / அடுக்குமாடி பெயர் (விருப்பத்திற்குரியது)',
      streetName: 'தெரு பெயர்',
      areaVillage: 'கிராமம் / பகுதி',
      pincode: 'அஞ்சல் குறியீடு (6 இலக்கங்கள்)',
      taluk: 'தாலுகா',
      district: 'மாவட்டம்',
      state: 'மாநிலம்',
      country: 'நாடு',
      landmark: 'அருகிலுள்ள அடையாளம் (Landmark - விருப்பத்திற்குரியது)',
      farmInstructions: 'கூடுதல் பண்ணை இருப்பிட வழிமுறைகள் (விருப்பத்திற்குரியது)',
      deliveryInstructions: 'விநியோக வழிமுறைகள் (விருப்பத்திற்குரியது)',
      loading: 'தயவுசெய்து காத்திருக்கவும்...',
      sendOtp: 'OTP அனுப்புக',
      verifyOtp: 'சரிபார்க்க',
      otpVerified: '✓ சரிபார்க்கப்பட்டது',
      welcome: 'அக்ரிஅறத்திற்கு வரவேற்கிறோம்',
      farmerHeading: 'விவசாயிகளுக்கு அதிகாரமளித்தல். சந்தைகளை இணைத்தல்.',
      farmerDesc: 'அக்ரிஅறம் விவசாயிகளுக்கு சிறந்த வாங்குபவர்களைக் கண்டறியவும், விற்பனை வாய்ப்புகளை ஒப்பிடவும், அதிக வருமானம் பெறவும் உதவுகிறது.',
      buyerHeading: 'நேரடி கொள்முதல். வெளிப்படையான வர்த்தகம்.',
      buyerDesc: 'அக்ரிஅறம் வாங்குபவர்களுக்கு சரிபார்க்கப்பட்ட விவசாயிகளிடமிருந்து புதிய விளைபொருட்களை நியாயமான மண்டி விலையில் பெற உதவுகிறது.',
      farmerPortal: 'விவசாயி தளம்',
      buyerPortal: 'வாங்குபவர் தளம்',
      easy: 'எளிதாகப் பயன்படுத்தலாம்',
      tamil: 'தமிழ் ஆதரவு',
      direct: 'தரகர்கள் இல்லாத நேரடி வர்த்தகம்',
      smartAi: 'AI தர மதிப்பீடு மற்றும் விலை கணிப்பு',
      farmerSubtitle: 'விளைபொருட்களை நிர்வகிக்க மற்றும் சிறந்த வருமானம் பெற உள்நுழையவும்',
      buyerSubtitle: 'விவசாயிகளிடமிருந்து நேரடியாக வாங்க மற்றும் தேவைகளை பதிவு செய்ய உள்நுழையவும்'
    }
  }

  const t = translations[language] || translations.en

  // Update village suggestions when district changes
  useEffect(() => {
    if (form.district && POPULAR_VILLAGES_BY_DISTRICT[form.district]) {
      setVillageSuggestions(POPULAR_VILLAGES_BY_DISTRICT[form.district])
    } else {
      setVillageSuggestions([])
    }
  }, [form.district])

  const updateField = (e) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))

    // Trigger pincode auto-fill when 6 digits entered
    if (name === 'pincode' && value.trim().length === 6 && /^\d+$/.test(value.trim())) {
      handlePincodeLookup(value.trim())
    }
  }

  const handlePincodeLookup = async (pin) => {
    try {
      const res = await lookupPincode(pin)
      if (res && res.success) {
        setForm(prev => ({
          ...prev,
          district: res.district || prev.district,
          state: res.state || prev.state,
          area_village: res.villages && res.villages[0] ? res.villages[0] : prev.area_village || prev.village,
          village: res.villages && res.villages[0] ? res.villages[0] : prev.village
        }))
        if (res.villages && res.villages.length > 0) {
          setVillageSuggestions(res.villages)
        }
      }
    } catch {
      // Manual input preserved on error
    }
  }

  // Handle Send OTP
  const handleSendOtp = async () => {
    if (!form.phone || form.phone.trim().length < 10) {
      alert(language === 'ta' ? 'சரியான 10 இலக்க கைபேசி எண்ணை உள்ளிடவும்.' : 'Please enter a valid 10-digit phone number.')
      return
    }

    setOtpLoading(true)
    try {
      const res = await sendOtp(form.phone.trim(), 'registration')
      setOtpSent(true)
      let msg = language === 'ta' ? 'OTP உங்கள் கைபேசிக்கு அனுப்பப்பட்டது!' : 'OTP dispatched to your phone!'
      if (res.dev_otp) {
        msg += ` (Dev/Test Code: ${res.dev_otp})`
      }
      alert(msg)
    } catch (err) {
      alert(err.message || 'Failed to send OTP')
    } finally {
      setOtpLoading(false)
    }
  }

  // Handle Verify OTP
  const handleVerifyOtp = async () => {
    if (!otpCode || otpCode.trim().length !== 6) {
      alert(language === 'ta' ? 'சரியான 6 இலக்க OTP ஐ உள்ளிடவும்.' : 'Please enter the 6-digit OTP code.')
      return
    }

    setOtpLoading(true)
    try {
      await verifyOtp(form.phone.trim(), otpCode.trim(), 'registration')
      setOtpVerified(true)
      alert(language === 'ta' ? 'கைபேசி எண் வெற்றிகரமாக சரிபார்க்கப்பட்டது!' : 'Mobile number verified successfully!')
    } catch (err) {
      alert(err.message || 'OTP verification failed')
    } finally {
      setOtpLoading(false)
    }
  }

  // Handle Forgot Password OTP Send
  const handleForgotSendOtp = async (e) => {
    e.preventDefault()
    if (!forgotTarget.trim()) {
      alert(language === 'ta' ? 'மின்னஞ்சல் அல்லது கைபேசி எண் தேவை.' : 'Email or phone number is required.')
      return
    }

    setLoading(true)
    try {
      const res = await sendOtp(forgotTarget.trim(), 'forgot_password')
      setForgotStep(2)
      let msg = language === 'ta' ? 'கடவுச்சொல் மீட்டமைப்பு OTP அனுப்பப்பட்டது!' : 'Password reset OTP dispatched!'
      if (res.dev_otp) {
        msg += ` (Dev/Test Code: ${res.dev_otp})`
      }
      alert(msg)
    } catch (err) {
      alert(err.message || 'Failed to request reset OTP.')
    } finally {
      setLoading(false)
    }
  }

  // Handle Forgot Password Reset
  const handleForgotReset = async (e) => {
    e.preventDefault()
    if (!forgotOtp.trim() || newPassword.length < 8) {
      alert(language === 'ta' ? 'OTP மற்றும் குறைந்தபட்சம் 8 எழுத்துக்கள் கொண்ட கடவுச்சொல்லை உள்ளிடவும்.' : 'Please enter valid OTP and password with min 8 characters.')
      return
    }

    setLoading(true)
    try {
      await forgotPassword(forgotTarget.trim(), forgotOtp.trim(), newPassword)
      alert(language === 'ta' ? 'கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது! இப்போது உள்நுழையவும்.' : 'Password reset successfully! Please login.')
      setMode('login')
      setForgotStep(1)
      setForgotTarget('')
      setForgotOtp('')
      setNewPassword('')
    } catch (err) {
      alert(err.message || 'Password reset failed.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (isRegister) {
        // Validate Full Name (Mandatory)
        if (!form.full_name || form.full_name.trim().length < 2) {
          throw new Error(language === 'ta' ? 'முழு பெயரை உள்ளிடவும் (குறைந்தது 2 எழுத்துக்கள்).' : 'Please enter your full name (min 2 characters).')
        }

        // Validate Mobile Number (Mandatory)
        const cleanedPhone = form.phone ? form.phone.replace(/\D/g, '') : ''
        if (!cleanedPhone || cleanedPhone.length !== 10) {
          throw new Error(language === 'ta' ? 'சரியான 10 இலக்க கைபேசி எண்ணை உள்ளிடவும்.' : 'Please enter a valid 10-digit mobile number.')
        }

        // Validate Password (Mandatory)
        if (!form.password || form.password.length < 8) {
          throw new Error(language === 'ta' ? 'கடவுச்சொல் குறைந்தது 8 எழுத்துக்கள் இருக்க வேண்டும்.' : 'Password must contain at least 8 characters.')
        }

        // Validate Email (Optional)
        const cleanEmail = form.email && form.email.trim() ? form.email.trim().toLowerCase() : null
        if (cleanEmail && (!cleanEmail.includes('@') || !cleanEmail.includes('.'))) {
          throw new Error(language === 'ta' ? 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும் அல்லது காலியாக விடவும்.' : 'Please enter a valid email address or leave it blank.')
        }

        // Common Location Validation
        const effectiveVillage = (form.area_village || form.village || '').trim()

        if (!effectiveVillage) {
          throw new Error(language === 'ta' ? 'கிராமம் அல்லது பகுதியை உள்ளிடவும்.' : 'Please enter Village / Area.')
        }
        const cleanPincode = (form.pincode || '').trim()
        if (!cleanPincode || !/^\d{6}$/.test(cleanPincode)) {
          throw new Error(language === 'ta' ? 'சரியான 6 இலக்க இந்திய அஞ்சல் குறியீட்டை உள்ளிடவும்.' : 'Please enter a valid 6-digit Indian Pincode.')
        }
        if (!form.district || !form.district.trim()) {
          throw new Error(language === 'ta' ? 'மாவட்டத்தைத் தேர்ந்தெடுக்கவும்.' : 'Please select District.')
        }
        if (!form.state || !form.state.trim()) {
          throw new Error(language === 'ta' ? 'மாநிலத்தைத் தேர்ந்தெடுக்கவும்.' : 'Please select State.')
        }

        // Buyer delivery address stays strictly complete; Farmer detailed pickup fields are optional
        if (!isFarmer) {
          if (!form.door_no || !form.door_no.trim()) {
            throw new Error(language === 'ta' ? 'கதவு / வீடு எண்ணை உள்ளிடவும்.' : 'Please enter Door / House Number.')
          }
          if (!form.street || !form.street.trim()) {
            throw new Error(language === 'ta' ? 'தெரு பெயரை உள்ளிடவும்.' : 'Please enter Street Name.')
          }
          if (!form.taluk || !form.taluk.trim()) {
            throw new Error(language === 'ta' ? 'தாலுகா பெயரை உள்ளிடவும்.' : 'Please enter Taluk.')
          }
        }

        const commonData = {
          full_name: form.full_name.trim(),
          email: cleanEmail,
          phone: cleanedPhone,
          password: form.password,
          door_no: form.door_no ? form.door_no.trim() : null,
          building_name: form.building_name ? form.building_name.trim() : null,
          street: form.street ? form.street.trim() : null,
          area_village: effectiveVillage,
          landmark: form.landmark ? form.landmark.trim() : null,
          taluk: form.taluk ? form.taluk.trim() : null,
          district: form.district.trim(),
          state: form.state ? form.state.trim() : 'Tamil Nadu',
          pincode: cleanPincode,
          country: form.country ? form.country.trim() : 'India'
        }

        if (isFarmer) {
          let landNum = null
          if (form.land_area !== '' && form.land_area !== null && form.land_area !== undefined) {
            landNum = Number(form.land_area)
            if (isNaN(landNum) || landNum <= 0) {
              throw new Error(language === 'ta' ? 'பண்ணை பரப்பளவு சரியான நேர்மறை எண்ணாக இருக்க வேண்டும்.' : 'Farm area must be a valid positive number.')
            }
          }

          await registerFarmer({
            ...commonData,
            farm_name: form.farm_name ? form.farm_name.trim() : null,
            village: effectiveVillage,
            land_area: landNum,
            land_unit: form.land_unit || 'acres',
            location_instructions: form.location_instructions ? form.location_instructions.trim() : null
          })
        } else {
          if (!form.business_name || !form.business_name.trim()) {
            throw new Error(language === 'ta' ? 'வணிகத்தின் பெயரை உள்ளிடவும்.' : 'Please enter Business Name.')
          }
          if (!form.buyer_type || !form.buyer_type.trim()) {
            throw new Error(language === 'ta' ? 'வாங்குபவர் வகையைத் தேர்ந்தெடுக்கவும்.' : 'Please select Buyer Type.')
          }

          const parts = [commonData.door_no, commonData.building_name, commonData.street, effectiveVillage, commonData.taluk, commonData.district, cleanPincode].filter(Boolean)
          const composedAddr = parts.join(', ')
          const cleanAltPhone = form.alternate_phone ? form.alternate_phone.replace(/\D/g, '') : null

          await registerBuyer({
            ...commonData,
            business_name: form.business_name.trim(),
            buyer_type: form.buyer_type.trim(),
            business_address: composedAddr,
            delivery_instructions: form.delivery_instructions ? form.delivery_instructions.trim() : null,
            alternate_phone: cleanAltPhone && cleanAltPhone.length === 10 ? cleanAltPhone : null
          })
        }

        alert(
          language === 'ta'
            ? 'பதிவு வெற்றிகரமாக முடிந்தது! இப்போது உங்கள் கைபேசி எண் மற்றும் கடவுச்சொல் கொண்டு உள்நுழையவும்.'
            : 'Registration successful! Please login using your mobile number and password.'
        )
        setMode('login')
        setForm(prev => ({
          ...prev,
          email: cleanedPhone // pre-fill login with registered phone; keep password intact
        }))
        setOtpSent(false)
        setOtpVerified(false)
      } else {
        const identifier = (form.email || form.phone || '').trim()
        const userPassword = (form.password || '').trim()
        if (!identifier) {
          throw new Error(language === 'ta' ? 'கைபேசி எண் அல்லது மின்னஞ்சலை உள்ளிடவும்.' : 'Please enter your mobile number or email.')
        }
        if (!userPassword) {
          throw new Error(language === 'ta' ? 'கடவுச்சொல்லை உள்ளிடவும்.' : 'Please enter your password.')
        }

        const expectedRole = isFarmer ? 'farmer' : 'buyer'
        const result = await loginUser(identifier, form.password, expectedRole)

        const returnedRole = (result.role || '').toLowerCase()
        if (returnedRole !== expectedRole) {
          logoutUser()
          throw new Error(
            language === 'ta'
              ? 'சரியான கணக்கு வகையைத் தேர்ந்தெடுக்கவும் (விவசாயி / வாங்குபவர்).'
              : 'Please select the correct account type (Farmer / Buyer).'
          )
        }

        onLogin(result.full_name)
      }
    } catch (error) {
      alert(error.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      {/* Left Column: Branding / Agricultural Visual / Value Showcase */}
      <div className={`auth-split-left ${isFarmer ? 'auth-farmer-theme' : 'auth-buyer-theme'}`}>
        <div className="auth-brand-header">
          <Logo variant="light" size="md" />
          <div className={`auth-role-badge ${isFarmer ? 'farmer-role-badge' : 'buyer-role-badge'}`}>
            {isFarmer ? t.farmerPortal : t.buyerPortal}
          </div>
        </div>

        <div className="auth-left-hero">
          <div className="auth-welcome-pill">🌱 {t.welcome}</div>
          <h1 className="auth-hero-heading">
            {isFarmer ? t.farmerHeading : t.buyerHeading}
          </h1>
          <p className="auth-hero-desc">
            {isFarmer ? t.farmerDesc : t.buyerDesc}
          </p>

          <div className="auth-left-showcase">
            <div className="showcase-item">
              <div className="showcase-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
              </div>
              <div className="showcase-text">
                <strong>{language === 'ta' ? 'நேரடி உழவர்-வாங்குபவர் வர்த்தகம்' : 'Direct Farmer-to-Buyer Trade'}</strong>
                <span>{language === 'ta' ? 'இடைத்தரகர் கமிஷன் கட்டணம் இன்றி நியாயமான விலை' : 'Zero middlemen fees with verified contract security'}</span>
              </div>
            </div>

            <div className="showcase-item">
              <div className="showcase-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 6v6l4 2"/>
                </svg>
              </div>
              <div className="showcase-text">
                <strong>{language === 'ta' ? 'மண்டி நேரலை விலை கண்காணிப்பு' : 'Live Mandi Benchmark Rates'}</strong>
                <span>{language === 'ta' ? 'தமிழ்நாடு மாவட்ட வாரியான துல்லியமான சந்தை விலை' : 'Real-time wholesale market prices across Tamil Nadu'}</span>
              </div>
            </div>

            <div className="showcase-item">
              <div className="showcase-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
              </div>
              <div className="showcase-text">
                <strong>{language === 'ta' ? 'AI தர மதிப்பீடு & குரல் உதவி' : 'AI Quality Score & Voice Assistant'}</strong>
                <span>{language === 'ta' ? 'புகைப்படம் மூலம் தானியங்கி தர சரிபார்ப்பு & தமிழ் குரல் ஆதரவு' : 'Instant crop quality grading and bilingual Tamil voice guide'}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-left-footer">
          <div className="auth-feature-pills">
            <span className="feature-pill">✓ {t.easy}</span>
            <span className="feature-pill">✓ {t.tamil}</span>
            <span className="feature-pill">✓ {t.direct}</span>
            <span className="feature-pill">✓ {t.smartAi}</span>
          </div>
        </div>
      </div>

      {/* Right Column: Centered Form Card + Top Action Bar */}
      <div className="auth-split-right">
        <div className="auth-right-nav">
          <button type="button" className="auth-nav-back" onClick={onBack}>
            ← {t.back}
          </button>

          <div className="language-selector">
            <button
              type="button"
              className={language === 'ta' ? 'active-language' : ''}
              onClick={() => onLanguageChange && onLanguageChange('ta')}
            >
              தமிழ்
            </button>
            <button
              type="button"
              className={language === 'en' ? 'active-language' : ''}
              onClick={() => onLanguageChange && onLanguageChange('en')}
            >
              English
            </button>
          </div>
        </div>

        <div className="auth-card-wrapper">
          <div className="auth-card">
            {/* Forgot Password Mode */}
            {isForgot ? (
              <>
                <h1>{t.forgot}</h1>
                <p className="auth-card-subtitle">
                  {language === 'ta'
                    ? 'உங்கள் பதிவுசெய்த மின்னஞ்சல் அல்லது கைபேசி எண்ணை உள்ளிடவும்.'
                    : 'Enter your registered email address or mobile number.'}
                </p>

                {forgotStep === 1 ? (
                  <form onSubmit={handleForgotSendOtp}>
                    <label>{t.email} / {t.phone}</label>
                    <input
                      type="text"
                      placeholder="9876543210 or example@gmail.com"
                      value={forgotTarget}
                      onChange={e => setForgotTarget(e.target.value)}
                      required
                    />
                    <button type="submit" disabled={loading}>
                      {loading ? t.loading : t.sendOtp}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleForgotReset}>
                    <label>6-Digit OTP</label>
                    <input
                      type="text"
                      maxLength="6"
                      placeholder="123456"
                      value={forgotOtp}
                      onChange={e => setForgotOtp(e.target.value)}
                      required
                    />

                    <label>{t.newPassword}</label>
                    <div className="password-field-container">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Min 8 characters"
                        value={newPassword}
                        onChange={e => setNewPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        className="password-toggle-btn"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? '👁️' : '🔒'}
                      </button>
                    </div>

                    <button type="submit" disabled={loading}>
                      {loading ? t.loading : t.resetBtn}
                    </button>
                  </form>
                )}

                <p className="auth-switch">
                  <button type="button" onClick={() => setMode('login')}>
                    ← {language === 'ta' ? 'உள்நுழைவுக்குத் திரும்பு' : 'Back to Login'}
                  </button>
                </p>

                <button className="back-button" onClick={onBack}>
                  {t.back}
                </button>
              </>
            ) : (
              /* Login / Register Mode */
              <>
                <h1>
                  {isFarmer ? (language === 'ta' ? 'விவசாயி' : 'Farmer') : (language === 'ta' ? 'வாங்குபவர்' : 'Buyer')}{' '}
                  {isRegister ? t.register : t.login}
                </h1>
                <p className="auth-card-subtitle">
                  {isFarmer ? t.farmerSubtitle : t.buyerSubtitle}
                </p>

                <form onSubmit={handleSubmit}>
                  {/* Common: Full Name (Mandatory for registration) */}
                  {isRegister && (
                    <>
                      <label>{t.name} <span className="req">*</span></label>
                      <input
                        name="full_name"
                        type="text"
                        placeholder={language === 'ta' ? 'எ.கா: ரமேஷ் குமார்' : 'e.g. Ramesh Kumar'}
                        value={form.full_name}
                        onChange={updateField}
                        required
                      />
                    </>
                  )}

                  {/* Login vs Register Identifiers */}
                  {!isRegister ? (
                    <>
                      <label>{t.loginIdentifier}</label>
                      <input
                        name="email"
                        type="text"
                        placeholder={language === 'ta' ? '10 இலக்க கைபேசி எண் அல்லது மின்னஞ்சல்' : '10-digit mobile number or email'}
                        value={form.email}
                        onChange={updateField}
                        required
                        autoComplete="username"
                      />
                    </>
                  ) : (
                    <>
                      {/* Mobile Number (Mandatory for registration) */}
                      <label>{t.phone} <span className="req">*</span></label>
                      <div className="inline-input-group">
                        <input
                          name="phone"
                          type="tel"
                          maxLength="10"
                          placeholder="10-digit mobile (e.g. 9876543210)"
                          value={form.phone}
                          onChange={updateField}
                          required
                        />
                        {!otpVerified ? (
                          <button
                            type="button"
                            className="inline-btn"
                            disabled={otpLoading || !form.phone}
                            onClick={handleSendOtp}
                          >
                            {otpLoading ? '...' : t.sendOtp}
                          </button>
                        ) : (
                          <span className="otp-status-badge">{t.otpVerified}</span>
                        )}
                      </div>

                      {otpSent && !otpVerified && (
                        <div className="inline-input-group">
                          <input
                            type="text"
                            maxLength="6"
                            placeholder="Enter 6-digit OTP"
                            value={otpCode}
                            onChange={e => setOtpCode(e.target.value)}
                          />
                          <button
                            type="button"
                            className="inline-btn"
                            disabled={otpLoading}
                            onClick={handleVerifyOtp}
                          >
                            {otpLoading ? '...' : t.verifyOtp}
                          </button>
                        </div>
                      )}

                      {/* Email Address (Optional for both roles) */}
                      <label>{t.email}</label>
                      <input
                        name="email"
                        type="email"
                        placeholder={language === 'ta' ? 'example@gmail.com (விருப்பத்திற்குரியது)' : 'example@gmail.com (Optional)'}
                        value={form.email}
                        onChange={updateField}
                      />
                    </>
                  )}

                  {/* Password (Mandatory) */}
                  <label>{t.password} {isRegister && <span className="req">*</span>}</label>
                  <div className="password-field-container">
                    <input
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder={isRegister ? (language === 'ta' ? 'குறைந்தது 8 எழுத்துக்கள்' : 'Min 8 characters') : t.password}
                      value={form.password}
                      onChange={updateField}
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowPassword(!showPassword)}
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? '👁️' : '🔒'}
                    </button>
                  </div>

                  {!isRegister && (
                    <div className="auth-forgot-link">
                      <button type="button" onClick={() => setMode('forgot')}>
                        {t.forgotLink}
                      </button>
                    </div>
                  )}

                  {/* Registration Fields for Farmer */}
                  {isRegister && isFarmer && (
                    <>
                      {/* Essential Location for Discovery */}
                      <div className="auth-address-box">
                        <div className="auth-address-box-header">
                          <div>
                            <h3 className="auth-address-box-title">
                              {language === 'ta' ? 'பண்ணை பகுதி விவரம்' : 'Farm Area & Location'}
                            </h3>
                            <p className="auth-address-box-subtitle">
                              {language === 'ta'
                                ? 'கிராமம் மற்றும் மாவட்டம் மட்டுமே வாங்குபவர் தேடலில் காண்பிக்கப்படும். முழு முகவரி பாதுகாப்பாக இருக்கும்.'
                                : 'Only your village and district are used for buyer discovery. Exact pickup details stay private until needed.'}
                            </p>
                          </div>
                        </div>

                        <div className="auth-address-grid">
                          <div className="auth-field-half">
                            <label>{t.areaVillage} <span className="req">*</span></label>
                            <input
                              name="area_village"
                              type="text"
                              list="farmer-village-suggestions"
                              placeholder={language === 'ta' ? 'எ.கா: காட்பாடி, அகரம்' : 'e.g. Katpadi, Agaram'}
                              value={form.area_village}
                              onChange={updateField}
                              required
                            />
                            {villageSuggestions.length > 0 && (
                              <datalist id="farmer-village-suggestions">
                                {villageSuggestions.map(v => <option key={v} value={v} />)}
                              </datalist>
                            )}
                          </div>

                          <div className="auth-field-half">
                            <label>{t.pincode} <span className="req">*</span></label>
                            <input
                              name="pincode"
                              type="text"
                              maxLength="6"
                              placeholder="632014"
                              value={form.pincode}
                              onChange={updateField}
                              required
                            />
                          </div>

                          <div className="auth-field-half">
                            <label>{t.district} <span className="req">*</span></label>
                            <select name="district" value={form.district} onChange={updateField} required>
                              {TAMIL_NADU_DISTRICTS.map(d => (
                                <option key={d} value={d}>{d}</option>
                              ))}
                            </select>
                          </div>

                          <div className="auth-field-half">
                            <label>{t.state} <span className="req">*</span></label>
                            <select name="state" value={form.state} onChange={updateField} required>
                              {INDIAN_STATES.map(s => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Optional Farm Details Toggle */}
                      <div style={{ margin: '12px 0' }}>
                        <button
                          type="button"
                          onClick={() => setShowOptionalFarmDetails(!showOptionalFarmDetails)}
                          style={{
                            width: '100%',
                            padding: '10px 14px',
                            borderRadius: '8px',
                            border: '1px dashed #4d8539',
                            background: '#f5f9ed',
                            color: '#17431F',
                            fontWeight: '600',
                            fontSize: '13.5px',
                            cursor: 'pointer',
                            textAlign: 'left',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                          }}
                        >
                          <span>
                            {language === 'ta'
                              ? '+ விருப்பமான பண்ணை & விரிவான முகவரி விவரங்கள் (பின்னரும் சேர்க்கலாம்)'
                              : '+ Optional Farm & Detailed Pickup Address (Can add later in Profile)'}
                          </span>
                          <span>{showOptionalFarmDetails ? '▲' : '▼'}</span>
                        </button>
                      </div>

                      {showOptionalFarmDetails && (
                        <div className="auth-address-box">
                          <div className="auth-address-grid">
                            <div className="auth-field-half">
                              <label>{t.farm} ({language === 'ta' ? 'விருப்பம்' : 'Optional'})</label>
                              <input
                                name="farm_name"
                                type="text"
                                placeholder={language === 'ta' ? 'எ.கா: பசுமை இயற்கை பண்ணை' : 'e.g. Green Valley Farm'}
                                value={form.farm_name}
                                onChange={updateField}
                              />
                            </div>

                            <div className="auth-field-half">
                              <label>{t.taluk} ({language === 'ta' ? 'விருப்பம்' : 'Optional'})</label>
                              <input
                                name="taluk"
                                type="text"
                                placeholder={language === 'ta' ? 'எ.கா: காட்பாடி' : 'e.g. Katpadi'}
                                value={form.taluk}
                                onChange={updateField}
                              />
                            </div>

                            <div className="auth-field-half">
                              <label>{t.farmAreaAcres} ({language === 'ta' ? 'விருப்பம்' : 'Optional'})</label>
                              <input
                                name="land_area"
                                type="number"
                                step="0.1"
                                min="0.1"
                                placeholder="e.g. 5"
                                value={form.land_area}
                                onChange={updateField}
                              />
                            </div>

                            <div className="auth-field-half">
                              <label>{language === 'ta' ? 'நில அலகு' : 'Land Unit'}</label>
                              <select name="land_unit" value={form.land_unit} onChange={updateField}>
                                <option value="acres">{language === 'ta' ? 'ஏக்கர்' : 'Acres'}</option>
                                <option value="hectares">{language === 'ta' ? 'ஹெக்டேர்' : 'Hectares'}</option>
                                <option value="cents">{language === 'ta' ? 'சென்ட்' : 'Cents'}</option>
                              </select>
                            </div>

                            <div className="auth-field-half">
                              <label>{t.doorNo} ({language === 'ta' ? 'விருப்பம்' : 'Optional'})</label>
                              <input
                                name="door_no"
                                type="text"
                                placeholder={language === 'ta' ? 'எ.கா: 12/4B' : 'e.g. 12/4B or Survey No 45'}
                                value={form.door_no}
                                onChange={updateField}
                              />
                            </div>

                            <div className="auth-field-half">
                              <label>{t.buildingNameFarmer}</label>
                              <input
                                name="building_name"
                                type="text"
                                placeholder={language === 'ta' ? 'எ.கா: கிருஷ்ணா பண்ணை' : 'e.g. Krishna Farm House'}
                                value={form.building_name}
                                onChange={updateField}
                              />
                            </div>

                            <div className="auth-field-full">
                              <label>{t.streetName} ({language === 'ta' ? 'விருப்பம்' : 'Optional'})</label>
                              <input
                                name="street"
                                type="text"
                                placeholder={language === 'ta' ? 'எ.கா: மேலூர் மெயின் ரோடு' : 'e.g. Melur Main Road'}
                                value={form.street}
                                onChange={updateField}
                              />
                            </div>

                            <div className="auth-field-full">
                              <label>{t.landmark}</label>
                              <input
                                name="landmark"
                                type="text"
                                placeholder={language === 'ta' ? 'எ.கா: பிள்ளையார் கோவில் அருகில்' : 'e.g. Near Pillayar Kovil'}
                                value={form.landmark}
                                onChange={updateField}
                              />
                            </div>

                            <div className="auth-field-full">
                              <label>{t.farmInstructions}</label>
                              <textarea
                                name="location_instructions"
                                rows="2"
                                placeholder={language === 'ta' ? 'பண்ணை வழித்தட குறிப்பு...' : 'Pickup directions if needed...'}
                                value={form.location_instructions}
                                onChange={updateField}
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* Registration Fields for Buyer */}
                  {isRegister && !isFarmer && (
                    <>
                      <label>{t.business} <span className="req">*</span></label>
                      <input
                        name="business_name"
                        type="text"
                        placeholder={language === 'ta' ? 'எ.கா: ராஜா டிரேடர்ஸ் / ஸ்ரீ முருகன் ஸ்டோர்ஸ்' : 'e.g. Raja Traders / Sri Murugan Wholesale'}
                        value={form.business_name}
                        onChange={updateField}
                        required
                      />

                      <label>{t.buyerType} <span className="req">*</span></label>
                      <select name="buyer_type" value={form.buyer_type} onChange={updateField} required>
                        <option value="Wholesaler / மொத்த வியாபாரி">Wholesaler / மொத்த வியாபாரி</option>
                        <option value="Retailer / சில்லறை விற்பனையாளர்">Retailer / சில்லறை விற்பனையாளர்</option>
                        <option value="Supermarket / பல்பொருள் அங்காடி">Supermarket / பல்பொருள் அங்காடி</option>
                        <option value="Food Processing / உணவு பதப்படுத்துதல்">Food Processing / உணவு பதப்படுத்துதல்</option>
                        <option value="Exporter / ஏற்றுமதியாளர்">Exporter / ஏற்றுமதியாளர்</option>
                        <option value="Hotel & Catering / உணவகம்">Hotel & Catering / உணவகம்</option>
                      </select>

                      <label>{t.alternatePhone}</label>
                      <input
                        name="alternate_phone"
                        type="tel"
                        maxLength="10"
                        placeholder={language === 'ta' ? '10 இலக்க மாற்று எண் (விருப்பத்திற்குரியது)' : '10-digit alternate mobile number'}
                        value={form.alternate_phone}
                        onChange={updateField}
                      />

                      {/* Section: Delivery Address – Where You Want Your Orders Delivered */}
                      <div className="auth-address-box">
                        <div className="auth-address-box-header">
                          <span className="auth-address-box-icon">📦</span>
                          <div>
                            <h3 className="auth-address-box-title">{t.deliveryLocationHeader}</h3>
                            <p className="auth-address-box-subtitle">{t.deliveryLocationSub}</p>
                          </div>
                        </div>

                        <div className="auth-address-grid">
                          <div className="auth-field-half">
                            <label>{t.doorNo} <span className="req">*</span></label>
                            <input
                              name="door_no"
                              type="text"
                              placeholder={language === 'ta' ? 'எ.கா: 45A, கடை எண் 12' : 'e.g. 45A, Shop No 12'}
                              value={form.door_no}
                              onChange={updateField}
                              required
                            />
                          </div>
                          <div className="auth-field-half">
                            <label>{t.buildingNameBuyer}</label>
                            <input
                              name="building_name"
                              type="text"
                              placeholder={language === 'ta' ? 'எ.கா: மார்க்கெட் காம்ப்ளக்ஸ்' : 'e.g. Market Complex, APMC Yard'}
                              value={form.building_name}
                              onChange={updateField}
                            />
                          </div>

                          <div className="auth-field-full">
                            <label>{t.streetName} <span className="req">*</span></label>
                            <input
                              name="street"
                              type="text"
                              placeholder={language === 'ta' ? 'எ.கா: காந்தி ரோடு, காய்கறி மார்க்கெட்' : 'e.g. Gandhi Road, Vegetable Mandi'}
                              value={form.street}
                              onChange={updateField}
                              required
                            />
                          </div>

                          <div className="auth-field-half">
                            <label>{t.areaVillage} <span className="req">*</span></label>
                            <input
                              name="area_village"
                              type="text"
                              placeholder={language === 'ta' ? 'எ.கா: சேலம் டவுன், சூரமங்கலம்' : 'e.g. Salem Town, Suramangalam'}
                              value={form.area_village}
                              onChange={updateField}
                              required
                            />
                          </div>
                          <div className="auth-field-half">
                            <label>{t.landmark}</label>
                            <input
                              name="landmark"
                              type="text"
                              placeholder={language === 'ta' ? 'எ.கா: பழைய பேருந்து நிலையம் அருகில்' : 'e.g. Near Old Bus Stand'}
                              value={form.landmark}
                              onChange={updateField}
                            />
                          </div>

                          <div className="auth-field-half">
                            <label>{t.pincode} <span className="req">*</span></label>
                            <input
                              name="pincode"
                              type="text"
                              maxLength="6"
                              placeholder="636001"
                              value={form.pincode}
                              onChange={updateField}
                              required
                            />
                          </div>
                          <div className="auth-field-half">
                            <label>{t.taluk} <span className="req">*</span></label>
                            <input
                              name="taluk"
                              type="text"
                              placeholder={language === 'ta' ? 'எ.கா: சேலம் தெற்கு தாலுகா' : 'e.g. Salem South Taluk'}
                              value={form.taluk}
                              onChange={updateField}
                              required
                            />
                          </div>

                          <div className="auth-field-half">
                            <label>{t.district} <span className="req">*</span></label>
                            <select name="district" value={form.district} onChange={updateField} required>
                              {TAMIL_NADU_DISTRICTS.map(d => (
                                <option key={d} value={d}>{d}</option>
                              ))}
                            </select>
                          </div>
                          <div className="auth-field-half">
                            <label>{t.state} <span className="req">*</span></label>
                            <select name="state" value={form.state} onChange={updateField} required>
                              {INDIAN_STATES.map(s => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                          </div>

                          <div className="auth-field-full">
                            <label>{t.deliveryInstructions}</label>
                            <textarea
                              name="delivery_instructions"
                              rows="2"
                              placeholder={language === 'ta' ? 'பொருட்கள் இறக்கும் நேரம், குடோன் விபரம்...' : 'Unloading hours, warehouse gate number, contact person...'}
                              value={form.delivery_instructions}
                              onChange={updateField}
                            />
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  <button type="submit" disabled={loading}>
                    {loading ? t.loading : isRegister ? t.create : t.continue}
                  </button>
                </form>

                <p className="auth-switch">
                  {isRegister ? t.existing : t.switch}
                  <button
                    type="button"
                    onClick={() => {
                      const nextMode = isRegister ? 'login' : 'register'
                      setMode(nextMode)
                      if (nextMode === 'login' && !form.email && form.phone) {
                        setForm(prev => ({ ...prev, email: prev.phone.replace(/\D/g, '') }))
                      }
                      setOtpSent(false)
                      setOtpVerified(false)
                    }}
                  >
                    {isRegister ? t.login : t.register}
                  </button>
                </p>

                <button className="back-button" onClick={onBack}>
                  {t.back}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default AuthPage
