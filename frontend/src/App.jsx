import React, { useState, useEffect } from 'react'
import { getCurrentUser, logoutUser, getFarmerSummary, getBuyerSummary } from './api'
import './App.css'

import AuthPage from './AuthPage'
import FarmerLayout from './FarmerLayout'
import BuyerLayout from './BuyerLayout'
import FarmerDashboard from './FarmerDashboard'
import BuyerDashboard from './BuyerDashboard'
import FarmerProfile from './FarmerProfile'
import BuyerProfile from './BuyerProfile'

import AIChatWidget from './AIChatWidget'
import Logo from './Logo'

import BrowseCrops from './BrowseCrops'
import PostRequirement from './PostRequirement'
import MyBuyerOffers from './MyBuyerOffers'
import BuyerOrders from './BuyerOrders'
import BuyerNotifications from './BuyerNotifications'

import AddCrop from './AddCrop'
import MyCrops from './MyCrops'
import FindBuyers from './FindBuyers'
import MyOrders from './MyOrders'
import Notifications from './Notifications'
import SalesHistory from './SalesHistory'
import PriceForecastPage from './PriceForecastPage'

import {
  Sprout,
  Package,
  Tag,
  Search,
  ShoppingBag,
  Bell,
  History,
  User,
  TrendingUp,
  ClipboardPlus
} from 'lucide-react'

import './FarmerTheme.css'
import './FarmerDashboard.css'
import './BuyerDashboard.css'
import './AddCrop.css'
import './MyCrops.css'
import './BuyerOffers.css'
import './FindBuyers.css'
import './MyOrders.css'
import './Notifications.css'
import './GroupSelling.css'
import './SalesHistory.css'
import './FarmerProfile.css'
import './BuyerOrders.css'
import './BuyerNotifications.css'
import './BrowseCrops.css'
import './PostRequirement.css'
import './MyBuyerOffers.css'
import './AIChatWidget.css'

function App() {
  const [page, setPage] = useState('home')
  const [selectedRole, setSelectedRole] = useState('')

  const [language, setLanguage] = useState(
    localStorage.getItem('agriaramLanguage') || 'ta'
  )

  const [farmerName, setFarmerName] = useState('')
  const [buyerName, setBuyerName] = useState('')
  const [profilePhoto, setProfilePhoto] = useState('')
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const [findBuyersCropId, setFindBuyersCropId] = useState(null)

  const [checkingSession, setCheckingSession] = useState(
    () => Boolean(sessionStorage.getItem('access_token'))
  )

  const handleLanguageChange = (lang) => {
    setLanguage(lang)
    localStorage.setItem('agriaramLanguage', lang)
  }

  const syncUserContext = async (navigateToHome = false) => {
    const token = sessionStorage.getItem('access_token')
    if (!token) return
    try {
      const user = await getCurrentUser()
      const role = user.role === 'farmer' ? 'Farmer' : 'Buyer'
      const name = user.full_name || sessionStorage.getItem('full_name') || ''
      setSelectedRole(role)
      setProfilePhoto(user.profile_photo || user?.profile?.profile_photo || '')

      if (role === 'Farmer') {
        setFarmerName(name)
        if (navigateToHome) setPage('farmerDashboard')
        getFarmerSummary()
          .then((s) => setUnreadNotifications(Number(s?.unread_notifications || 0)))
          .catch(() => {})
      } else {
        setBuyerName(name)
        if (navigateToHome) setPage('buyerDashboard')
        getBuyerSummary()
          .then((s) => setUnreadNotifications(Number(s?.unread_notifications || 0)))
          .catch(() => {})
      }
    } catch {
      logoutUser()
      setPage('home')
    }
  }

  // Check existing session & fetch metadata from backend
  useEffect(() => {
    const checkSession = async () => {
      const token = sessionStorage.getItem('access_token')
      if (!token) {
        setCheckingSession(false)
        return
      }
      await syncUserContext(true)
      setCheckingSession(false)
    }

    checkSession()
  }, [])

  const content = {
    ta: {
      home: 'முகப்பு',
      about: 'எங்களைப் பற்றி',
      how: 'எப்படிச் செயல்படுகிறது',
      contact: 'தொடர்பு',
      welcome: 'அக்ரிஅறத்திற்கு வரவேற்கிறோம்',
      headline1: 'விவசாயம் செழிக்கட்டும்!',
      headline2: 'உழவர் வாழ்வு உயரட்டும்!',
      tagline: 'அதிகம் விளைவிப்போம். சிறப்பாக விற்போம். அதிகம் வருமானம் பெறுவோம்.',
      description: 'விவசாயிகளையும் வாங்குபவர்களையும் நேரடியாக இணைக்கும் ஸ்மார்ட் தளம்.',
      farmer: 'நான் விவசாயி',
      buyer: 'நான் வாங்குபவர்',
      easy: 'எளிதாகப் பயன்படுத்தலாம்',
      tamil: 'தமிழ் ஆதரவு',
      direct: 'நேரடி தொடர்பு',
      howTitle: 'விவசாயிகளுக்கு எளிய வழி',
      howSubtitle: 'இணைந்து விற்பனை செய்ய 4 எளிய படிகள்',
      join: 'அக்ரிஅறத்தில் இணையுங்கள்',
      joinText: 'விவசாயியாக அல்லது வாங்குபவராக விரைவாகப் பதிவு செய்யுங்கள்.',
      list: 'விளைபொருட்களைப் பதிவிடுங்கள்',
      listText: 'உங்கள் விளைபொருட்களின் விவரங்கள், அளவு மற்றும் விலையைப் பகிருங்கள்.',
      connect: 'வாங்குபவர்களுடன் இணையுங்கள்',
      connectText: 'சரியான வாங்குபவர்களைக் கண்டறிந்து நேரடி சலுகைகளை ஒப்பிடுங்கள்.',
      earn: 'சிறந்த வருமானம் பெறுங்கள்',
      earnText: 'போக்குவரத்து செலவைக் கழித்து அதிக நிகர லாபம் தரும் சலுகையைத் தேர்ந்தெடுங்கள்.',
      empowerBadge: 'ஸ்மார்ட் விவசாயம்',
      empowerTitle: 'ஸ்மார்ட் விவசாயம் மூலம் உழவர் முன்னேற்றம்',
      empowerDesc: 'தொழில்நுட்பம், வெளிப்படைத்தன்மை மற்றும் சிறந்த முடிவுகள் மூலம் விவசாயிகளையும் வாங்குபவர்களையும் நேரடியாக இணைக்கிறோம்.',
      pillar1Title: 'நேரடி சந்தை இணைப்பு',
      pillar1Desc: 'இடைத்தரகர்கள் இன்றி விவசாயிகள் தங்கள் விளைபொருட்களை மொத்த வாங்குபவர்களிடம் நேரடியாக விற்கலாம்.',
      pillar2Title: 'வெளிப்படையான விலை & தரம்',
      pillar2Desc: 'மண்டி நேரலை விலைகள் மற்றும் அறிவியல் அடிப்படையிலான விளைபொருள் தர மதிப்பீடு.',
      pillar3Title: 'துல்லியமான நிகர லாபம்',
      pillar3Desc: 'தூரம் மற்றும் போக்குவரத்து செலவுகளைக் கணக்கிட்டு அதிக நிகர லாபம் தரும் வாங்குபவரைத் தேர்வு செய்தல்.',
      footer: 'விவசாயிகளையும் வாங்குபவர்களையும் நேரடியாக இணைக்கிறோம்',
      slogan: 'உழவர் உயர்வு • விவசாயம் வளர்ச்சி'
    },
    en: {
      home: 'Home',
      about: 'About Us',
      how: 'How It Works',
      contact: 'Contact',
      welcome: 'Welcome to AgriAram',
      headline1: 'Let Agriculture Flourish!',
      headline2: 'Let Farmers Prosper!',
      tagline: 'Grow More. Sell Better. Earn More.',
      description: 'A smart technology platform directly connecting farmers and verified buyers.',
      farmer: "I'm a Farmer",
      buyer: "I'm a Buyer",
      easy: 'Easy to Use',
      tamil: 'Tamil Support',
      direct: 'Direct Connection',
      howTitle: 'How AgriAram Works',
      howSubtitle: 'Four simple steps to connect, trade and prosper',
      join: 'Join AgriAram',
      joinText: 'Register as a verified farmer or wholesale buyer in minutes.',
      list: 'List Your Crops',
      listText: 'Share crop details, available quantity and your expected benchmark price.',
      connect: 'Connect with Buyers',
      connectText: 'Discover suitable buyers across Tamil Nadu and compare real-time offers.',
      earn: 'Get Better Returns',
      earnText: 'Evaluate transparent transport expenses and maximize your net returns.',
      empowerBadge: 'Smart Agriculture',
      empowerTitle: 'Empowering Farmers Through Smart Agriculture',
      empowerDesc: 'Connecting farmers and buyers through technology, transparency and smarter agricultural decisions.',
      pillar1Title: 'Direct Farm-to-Buyer Trade',
      pillar1Desc: 'Eliminate middlemen commissions and trade directly with verified wholesale buyers.',
      pillar2Title: 'Transparent Pricing & Quality',
      pillar2Desc: 'Live benchmark mandi rates coupled with standardized produce quality estimation.',
      pillar3Title: 'Maximized Net Returns',
      pillar3Desc: 'Dynamic distance and freight calculations to maximize take-home farmer earnings.',
      footer: 'Connecting Farmers and Buyers Directly',
      slogan: 'Farmers Prosper • Agriculture Grows'
    }
  }

  const t = content[language] || content.en

  if (checkingSession) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f3f8ef', color: '#245c35', fontSize: '20px', fontWeight: 'bold' }}>
        🌾 AgriAram - {language === 'ta' ? 'ஏற்றப்படுகிறது...' : 'Loading AgriAram...'}
      </div>
    )
  }

  // Authentication
  if (page === 'auth') {
    return (
      <AuthPage
        role={selectedRole}
        language={language}
        onLanguageChange={handleLanguageChange}
        onBack={() => setPage('home')}
        onLogin={(name) => {
          if (selectedRole === 'Farmer') {
            setFarmerName(name)
            setPage('farmerDashboard')
          } else {
            setBuyerName(name)
            setPage('buyerDashboard')
          }
          syncUserContext(false)
        }}
      />
    )
  }

  const handleLogout = () => {
    logoutUser()
    setFarmerName('')
    setBuyerName('')
    setProfilePhoto('')
    setUnreadNotifications(0)
    setSelectedRole('')
    setPage('home')
  }

  const isTa = language === 'ta'

  const renderWithFarmerLayout = ({ title, subtitle, icon, showBack = true }, node) => (
    <FarmerLayout
      language={language}
      onLanguageChange={handleLanguageChange}
      farmerName={farmerName}
      profilePhoto={profilePhoto}
      unreadNotifications={unreadNotifications}
      onNavigateNotifications={() => setPage('notifications')}
      onNavigateProfile={() => setPage('farmerProfile')}
      onLogout={handleLogout}
      onNavigateDashboard={() => setPage('farmerDashboard')}
      pageTitle={title}
      pageSubtitle={subtitle}
      pageIcon={icon}
      showBack={showBack}
    >
      {node}
    </FarmerLayout>
  )

  const renderWithBuyerLayout = ({ title, subtitle, icon, showBack = true }, node) => (
    <BuyerLayout
      language={language}
      onLanguageChange={handleLanguageChange}
      buyerName={buyerName}
      profilePhoto={profilePhoto}
      unreadNotifications={unreadNotifications}
      onNavigateNotifications={() => setPage('buyerNotifications')}
      onNavigateProfile={() => setPage('buyerProfile')}
      onLogout={handleLogout}
      onNavigateDashboard={() => setPage('buyerDashboard')}
      pageTitle={title}
      pageSubtitle={subtitle}
      pageIcon={icon}
      showBack={showBack}
    >
      {node}
    </BuyerLayout>
  )

  // Farmer Profile
  if (page === 'farmerProfile') {
    return renderWithFarmerLayout(
      {
        title: isTa ? 'எனது சுயவிவரம்' : 'My Profile',
        subtitle: isTa ? 'உங்கள் தனிப்பட்ட மற்றும் பண்ணை விவரங்களைப் பார்க்க மற்றும் புதுப்பிக்க.' : 'Manage your photo, farm details, pickup area, language, and password.',
        icon: User
      },
      <FarmerProfile
        language={language}
        onLanguageChange={handleLanguageChange}
        onProfileUpdated={(u) => {
          if (u?.full_name) setFarmerName(u.full_name)
          if (u?.profile_photo !== undefined) setProfilePhoto(u.profile_photo)
        }}
      />
    )
  }

  // Buyer Profile
  if (page === 'buyerProfile') {
    return renderWithBuyerLayout(
      {
        title: isTa ? 'வாங்குபவர் சுயவிவரம்' : 'Buyer Profile',
        subtitle: isTa ? 'வணிக விவரம், டெலிவரி முகவரி, புகைப்படம் மற்றும் கடவுச்சொல்.' : 'Manage business details, delivery address, photo, and security settings.',
        icon: User
      },
      <BuyerProfile
        language={language}
        onLanguageChange={handleLanguageChange}
        onProfileUpdated={(u) => {
          if (u?.full_name) setBuyerName(u.full_name)
          if (u?.profile_photo !== undefined) setProfilePhoto(u.profile_photo)
        }}
      />
    )
  }

  // Farmer - Add Crop (AI Crop Quality Check integrated inside)
  if (page === 'addCrop') {
    return renderWithFarmerLayout(
      {
        title: isTa ? 'உங்கள் பயிரை விற்பனை செய்யுங்கள்' : 'Sell Your Crop',
        subtitle: isTa ? 'வாங்குபவர்கள் உங்கள் விளைபொருளை எளிதாகக் கண்டறிந்து வாங்க பயிர் விவரங்களை வழங்கவும்.' : 'Provide crop details so buyers can easily discover and purchase your produce.',
        icon: Sprout
      },
      <AddCrop
        language={language}
        hideHeader
        onBack={() => setPage('farmerDashboard')}
        onSave={() => setPage('myCrops')}
      />
    )
  }

  // Farmer - My Crops (Unsold Crop Recovery integrated inside)
  if (page === 'myCrops') {
    return renderWithFarmerLayout(
      {
        title: isTa ? 'எனது பயிர்கள்' : 'My Crops',
        subtitle: isTa ? 'பதிவிட்ட பயிர்கள், மீதமுள்ள அளவு மற்றும் மீட்பு வழிகாட்டல்.' : 'Manage listed crops, stock quantities, and unsold crop recovery suggestions.',
        icon: Package
      },
      <MyCrops
        language={language}
        onAddCrop={() => setPage('addCrop')}
        onFindBuyers={(cropId) => {
          setFindBuyersCropId(cropId || null)
          setPage('findBuyers')
        }}
      />
    )
  }

  // Farmer - Find Buyers (Recommendations + Offers + Calculations integrated inside)
  if (page === 'findBuyers' || page === 'recommendedBuyers' || page === 'buyerOffers') {
    return renderWithFarmerLayout(
      {
        title: isTa ? 'வாங்குபவர்களைத் தேடு' : 'Find Buyers',
        subtitle: isTa ? 'பொருந்தும் வாங்குபவர்கள், செலவுக்குப் பின் நிகரத் தொகை மற்றும் சலுகைகள்.' : 'Select a crop, compare buyer returns after expenses, and manage offers.',
        icon: Search
      },
      <FindBuyers language={language} initialCropId={findBuyersCropId} />
    )
  }

  // Farmer - Price Forecast
  if (page === 'priceForecast') {
    return renderWithFarmerLayout(
      {
        title: isTa ? 'விலை முன்னறிவிப்பு' : 'Price Forecast',
        subtitle: isTa ? 'தினசரி சந்தை விலை நிலவரம் மற்றும் 2, 3, 7 நாள் கணிப்புகள்.' : 'Daily mandi reference updates and short-term regression estimates.',
        icon: TrendingUp
      },
      <PriceForecastPage language={language} />
    )
  }

  // Farmer - My Orders
  if (page === 'myOrders') {
    return renderWithFarmerLayout(
      {
        title: isTa ? 'எனது ஆர்டர்கள்' : 'My Orders',
        subtitle: isTa ? 'ஆர்டர் கோரிக்கைகள், விநியோக நிலை மற்றும் கட்டண உறுதிப்படுத்தல்.' : 'Accept buyer requests, update preparation/dispatch status, and confirm payments.',
        icon: ShoppingBag
      },
      <MyOrders language={language} />
    )
  }

  // Farmer - Sales History
  if (page === 'salesHistory') {
    return renderWithFarmerLayout(
      {
        title: isTa ? 'விற்பனை வரலாறு' : 'Sales History',
        subtitle: isTa ? 'நிறைவடைந்த விற்பனைகள் மற்றும் பெற்ற மொத்த வருவாய்.' : 'Review completed transactions and verified net earnings.',
        icon: History
      },
      <SalesHistory language={language} />
    )
  }

  // Farmer - Notifications (Bell Icon)
  if (page === 'notifications') {
    return renderWithFarmerLayout(
      {
        title: isTa ? 'அறிவிப்புகள்' : 'Notifications',
        subtitle: isTa ? 'புதிய சலுகைகள், பயிர் காலாவதி மற்றும் ஆர்டர் அறிவிப்புகள்.' : 'View new offers, crop reminders, and order status updates.',
        icon: Bell
      },
      <Notifications
        language={language}
        onNavigatePage={(dest) => setPage(dest)}
        onNotificationsUpdated={(cnt) => setUnreadNotifications(cnt)}
      />
    )
  }

  // Buyer - Browse Crops
  if (page === 'browseCrops') {
    return renderWithBuyerLayout(
      {
        title: isTa ? 'விளைபொருட்களைப் பார்க்க' : 'Browse Crops',
        subtitle: isTa ? 'விலை, இடம், அளவு மற்றும் தரம் வாரியாக புதிய பயிர்களைத் தேடுங்கள்.' : 'Filter fresh farm listings by crop, location, price, quantity, and quality.',
        icon: Sprout
      },
      <BrowseCrops language={language} />
    )
  }

  // Buyer - Post Requirement
  if (page === 'postRequirement') {
    return renderWithBuyerLayout(
      {
        title: isTa ? 'தேவை பதிவு செய்ய' : 'Post Requirement',
        subtitle: isTa ? 'உங்களுக்குத் தேவையான பயிர் விவரங்களைச் சரிபார்த்து வெளியிடுங்கள்.' : 'Publish your produce demand with quantity, target date, and price range.',
        icon: ClipboardPlus
      },
      <PostRequirement
        language={language}
        onSave={() => setPage('myBuyerOffers')}
      />
    )
  }

  // Buyer - My Offers & Posted Requirements
  if (page === 'myBuyerOffers') {
    return renderWithBuyerLayout(
      {
        title: isTa ? 'எனது தேவைகள் & சலுகைகள்' : 'My Offers',
        subtitle: isTa ? 'நிலுவை, ஏற்கப்பட்ட, நிராகரிக்கப்பட்ட மற்றும் எதிர் சலுகைகளைக் காண்க.' : 'Track all pending, accepted, rejected, and countered offers.',
        icon: Tag
      },
      <MyBuyerOffers language={language} />
    )
  }

  // Buyer - My Orders
  if (page === 'buyerOrders') {
    return renderWithBuyerLayout(
      {
        title: isTa ? 'எனது ஆர்டர்கள்' : 'My Orders',
        subtitle: isTa ? 'உங்கள் ஆர்டர் நிலை மற்றும் டெலிவரி விவரங்களைக் கண்காணிக்கவும்.' : 'Track order approval, dispatch status, delivery confirmation, and issues.',
        icon: ShoppingBag
      },
      <BuyerOrders language={language} />
    )
  }

  // Buyer - Notifications (Bell Icon)
  if (page === 'buyerNotifications') {
    return renderWithBuyerLayout(
      {
        title: isTa ? 'அறிவிப்புகள்' : 'Notifications',
        subtitle: isTa ? 'விவசாயி சலுகைகள் மற்றும் ஆர்டர் புதுப்பிப்புகள்.' : 'Stay updated on farmer offers, requirement replies, and deliveries.',
        icon: Bell
      },
      <BuyerNotifications
        language={language}
        onNavigatePage={(dest) => setPage(dest)}
        onNotificationsUpdated={(cnt) => setUnreadNotifications(cnt)}
      />
    )
  }

  // Buyer Dashboard
  if (page === 'buyerDashboard') {
    return renderWithBuyerLayout(
      { showBack: false },
      <BuyerDashboard
        language={language}
        buyerName={buyerName}
        onBrowseCrops={() => setPage('browseCrops')}
        onPostRequirement={() => setPage('postRequirement')}
        onMyOffers={() => setPage('myBuyerOffers')}
        onOrders={() => setPage('buyerOrders')}
        onNotifications={() => setPage('buyerNotifications')}
        onProfile={() => setPage('buyerProfile')}
      />
    )
  }

  // Farmer Dashboard (Strictly 6 core activities)
  if (page === 'farmerDashboard') {
    return renderWithFarmerLayout(
      { showBack: false },
      <FarmerDashboard
        language={language}
        farmerName={farmerName}
        onAddCrop={() => setPage('addCrop')}
        onMyCrops={() => setPage('myCrops')}
        onFindBuyers={() => {
          setFindBuyersCropId(null)
          setPage('findBuyers')
        }}
        onPriceForecast={() => setPage('priceForecast')}
        onOrders={() => setPage('myOrders')}
        onSalesHistory={() => setPage('salesHistory')}
      />
    )
  }

  // Home Page
  return (
    <div className="app">
      <header className="navbar">
        <Logo variant="dark" size="md" />

        <nav>
          <a href="#home">{t.home}</a>
          <a href="#about">{t.about}</a>
          <a href="#how-it-works">{t.how}</a>
          <a href="#contact">{t.contact}</a>
        </nav>

        <div className="language-selector">
          <button
            className={language === 'ta' ? 'active-language' : ''}
            onClick={() => handleLanguageChange('ta')}
          >
            தமிழ்
          </button>

          <button
            className={language === 'en' ? 'active-language' : ''}
            onClick={() => handleLanguageChange('en')}
          >
            English
          </button>
        </div>
      </header>

      {/* Hero section with cinematic looping agricultural video and birds overlay */}
      <section className="hero" id="home">
        <video
          className="hero-video"
          autoPlay
          loop
          muted
          playsInline
          poster="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=2200&q=90"
        >
          <source src="/videos/hero-farm.mp4" type="video/mp4" />
          <source src="/videos/hero-farm.webm" type="video/webm" />
        </video>

        {/* Cinematic birds gliding naturally across the sky */}
        <div className="hero-birds" aria-hidden="true">
          <div className="bird bird-1"></div>
          <div className="bird bird-2"></div>
          <div className="bird bird-3"></div>
        </div>

        <div className="hero-overlay"></div>

        <div className="hero-content">
          <div className="welcome-tag">
            🌱 {t.welcome}
          </div>

          <h1>
            {t.headline1}
            <br />
            <span>{t.headline2}</span>
          </h1>

          <h2>{t.tagline}</h2>
          <p>{t.description}</p>

          {/* Professional Farmer and Buyer Selection Cards */}
          <div className="hero-role-selection">
            <button
              type="button"
              className="role-hero-card farmer-role-card"
              onClick={() => {
                if (sessionStorage.getItem('access_token') && selectedRole === 'Farmer') {
                  setPage('farmerDashboard')
                } else {
                  setSelectedRole('Farmer')
                  setPage('auth')
                }
              }}
            >
              <div className="role-card-icon-box">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="role-card-svg">
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
                  <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
                </svg>
              </div>
              <div className="role-card-content">
                <span className="role-card-primary">{t.farmer}</span>
                <span className="role-card-sub">
                  {language === 'ta' ? 'விவசாயி • விளைபொருள் விற்க' : 'Farmer • Sell Harvest'}
                </span>
              </div>
              <span className="role-card-arrow" aria-hidden="true">→</span>
            </button>

            <button
              type="button"
              className="role-hero-card buyer-role-card"
              onClick={() => {
                if (sessionStorage.getItem('access_token') && selectedRole === 'Buyer') {
                  setPage('buyerDashboard')
                } else {
                  setSelectedRole('Buyer')
                  setPage('auth')
                }
              }}
            >
              <div className="role-card-icon-box">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="role-card-svg">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                  <polyline points="9 22 9 12 15 12 15 22"/>
                </svg>
              </div>
              <div className="role-card-content">
                <span className="role-card-primary">{t.buyer}</span>
                <span className="role-card-sub">
                  {language === 'ta' ? 'வாங்குபவர் • கொள்முதல் செய்ய' : 'Buyer • Source Produce'}
                </span>
              </div>
              <span className="role-card-arrow" aria-hidden="true">→</span>
            </button>
          </div>

          <div className="hero-note">
            <span>✓</span> {t.easy}
            <span>✓</span> {t.tamil}
            <span>✓</span> {t.direct}
          </div>
        </div>
      </section>

      {/* Redesigned Professional How AgriAram Works Section */}
      <section className="how-section" id="how-it-works">
        <div className="section-heading">
          <p>HOW AGRIARAM WORKS</p>
          <h2>{t.howTitle}</h2>
          <span>{t.howSubtitle}</span>
        </div>

        <div className="steps-container">
          <div className="step-card">
            <div className="step-badge-number">01</div>
            <div className="step-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <line x1="19" y1="8" x2="19" y2="14"/>
                <line x1="22" y1="11" x2="16" y2="11"/>
              </svg>
            </div>
            <h3>{t.join}</h3>
            <p>{t.joinText}</p>
          </div>

          <div className="step-card">
            <div className="step-badge-number">02</div>
            <div className="step-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a9 9 0 0 1 9 9c0 4.97-4.03 9-9 9A9 9 0 0 1 3 11"/>
                <path d="M12 2v20"/>
                <path d="M12 7c3 0 5 2 5 5"/>
                <path d="M12 12c-3 0-5 2-5 5"/>
              </svg>
            </div>
            <h3>{t.list}</h3>
            <p>{t.listText}</p>
          </div>

          <div className="step-card">
            <div className="step-badge-number">03</div>
            <div className="step-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
            </div>
            <h3>{t.connect}</h3>
            <p>{t.connectText}</p>
          </div>

          <div className="step-card">
            <div className="step-badge-number">04</div>
            <div className="step-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23"/>
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
              </svg>
            </div>
            <h3>{t.earn}</h3>
            <p>{t.earnText}</p>
          </div>
        </div>
      </section>

      {/* Empowering Farmers Through Smart Agriculture (Professional section replacing AI promo) */}
      <section className="empower-section" id="about">
        <div className="empower-container">
          <div className="empower-header">
            <span className="empower-badge">🌱 {t.empowerBadge}</span>
            <h2>{t.empowerTitle}</h2>
            <p className="empower-desc">{t.empowerDesc}</p>
          </div>

          <div className="empower-grid">
            <div className="empower-card">
              <div className="empower-icon-wrap">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
                  <line x1="12" y1="22.08" x2="12" y2="12"/>
                </svg>
              </div>
              <h3>{t.pillar1Title}</h3>
              <p>{t.pillar1Desc}</p>
            </div>

            <div className="empower-card">
              <div className="empower-icon-wrap">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="16" y1="13" x2="8" y2="13"/>
                  <line x1="16" y1="17" x2="8" y2="17"/>
                  <polyline points="10 9 9 9 8 9"/>
                </svg>
              </div>
              <h3>{t.pillar2Title}</h3>
              <p>{t.pillar2Desc}</p>
            </div>

            <div className="empower-card">
              <div className="empower-icon-wrap">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="20" x2="18" y2="10"/>
                  <line x1="12" y1="20" x2="12" y2="4"/>
                  <line x1="6" y1="20" x2="6" y2="14"/>
                </svg>
              </div>
              <h3>{t.pillar3Title}</h3>
              <p>{t.pillar3Desc}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Professional Footer */}
      <footer id="contact">
        <div className="footer-brand-wrap">
          <Logo variant="light" size="lg" />
        </div>
        <p className="footer-tagline">{t.footer}</p>
        <p className="footer-slogan">{t.slogan}</p>
        <p className="copyright">
          © 2026 AgriAram (அக்ரிஅறம்). All rights reserved. • Smart Agricultural Marketplace
        </p>
      </footer>

      {/* ── Home Page AI Assistant floating widget (visitor mode) ── */}
      <AIChatWidget
        language={language}
        onNavigateToAuth={() => {
          setSelectedRole('Farmer')
          setPage('auth')
        }}
      />

    </div>
  )
}

export default App
