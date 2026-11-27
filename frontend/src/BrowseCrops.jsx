import React, { useState, useEffect } from 'react'
import './BrowseCrops.css'
import Logo from './Logo'
import { browseCrops, placeOrder, makeOffer, getFarmerProfile, getCurrentUser } from './api'

function BrowseCrops({ crops: initialCrops = [], language, onBack }) {
  const [cropsList, setCropsList] = useState(initialCrops)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [district, setDistrict] = useState('')
  const [quality, setQuality] = useState('')

  // Modals
  const [orderModalCrop, setOrderModalCrop] = useState(null)
  const [orderQty, setOrderQty] = useState('')
  const [deliveryAddr, setDeliveryAddr] = useState('')
  const [orderSubmitting, setOrderSubmitting] = useState(false)

  // Fetch buyer profile to prefill delivery address
  useEffect(() => {
    getCurrentUser()
      .then(res => {
        if (res && res.profile) {
          const p = res.profile
          const savedAddr = p.business_address || [p.door_no, p.building_name, p.street, p.area_village, p.taluk, p.district, p.pincode].filter(Boolean).join(', ')
          if (savedAddr) {
            setDeliveryAddr(savedAddr)
          }
        }
      })
      .catch(() => {})
  }, [])

  const [offerModalCrop, setOfferModalCrop] = useState(null)
  const [offerPrice, setOfferPrice] = useState('')
  const [offerQty, setOfferQty] = useState('')
  const [offerMessage, setOfferMessage] = useState('')
  const [offerSubmitting, setOfferSubmitting] = useState(false)

  const [comparedCrops, setComparedCrops] = useState([])
  const [showCompareModal, setShowCompareModal] = useState(false)

  const [profileModalFarmer, setProfileModalFarmer] = useState(null)
  const [profileLoading, setProfileLoading] = useState(false)

  const content = {
    ta: {
      title: 'கிடைக்கும் விளைபொருட்கள்',
      subtitle: 'விவசாயிகள் விற்பனைக்கு சேர்த்துள்ள புதிய விளைபொருட்கள்',
      back: 'பின்செல்',
      searchPlaceholder: 'பயிரின் பெயர் (உதா: தக்காளி)...',
      allDistricts: 'அனைத்து மாவட்டங்கள்',
      allQualities: 'அனைத்து தரங்கள்',
      quantity: 'அளவு',
      price: 'விலை',
      perKg: '/ கிலோ',
      location: 'இருப்பிடம்',
      locationCaptured: 'GPS இருப்பிடம் பதிவு செய்யப்பட்டது',
      noCrops: 'தற்போது விளைபொருட்கள் எதுவும் கிடைக்கவில்லை.',
      noCropsSub: 'விவசாயிகள் விளைபொருட்களைச் சேர்த்ததும் இங்கே காணலாம்.',
      available: 'கிடைக்கிறது',
      buyNow: '🛒 வாங்கு',
      makeOffer: '💰 சலுகை',
      compare: '⚖️ ஒப்பிடு',
      compared: '✓ தேர்வு',
      viewProfile: '👨‍🌾 விவசாயி விவரம்',
      compareTitle: 'விளைபொருட்கள் ஒப்பீடு',
      close: 'மூடுக',
      farmer: 'விவசாயி'
    },
    en: {
      title: 'Available Crops',
      subtitle: 'Fresh crops listed by farmers for direct purchase',
      back: 'Back',
      searchPlaceholder: 'Search crop (e.g. Tomato)...',
      allDistricts: 'All Districts',
      allQualities: 'All Quality Grades',
      quantity: 'Quantity',
      price: 'Price',
      perKg: '/ kg',
      location: 'Location',
      locationCaptured: 'GPS location captured',
      noCrops: 'No crops are available right now.',
      noCropsSub: 'Crops added by farmers will appear here.',
      available: 'Available',
      buyNow: '🛒 Buy Now',
      makeOffer: '💰 Make Offer',
      compare: '⚖️ Compare',
      compared: '✓ Selected',
      viewProfile: '👨‍🌾 Farmer Profile',
      compareTitle: 'Side-by-Side Crop Comparison',
      close: 'Close',
      farmer: 'Farmer'
    }
  }

  const t = content[language] || content.en

  const fetchFilteredCrops = async () => {
    setLoading(true)
    try {
      const data = await browseCrops({ search, district, quality })
      if (Array.isArray(data) && data.length > 0) {
        setCropsList(data)
      } else if (!search && !district && !quality && initialCrops && initialCrops.length > 0) {
        setCropsList(initialCrops)
      } else {
        setCropsList([])
      }
    } catch (err) {
      console.warn('API error:', err)
      if (initialCrops) setCropsList(initialCrops)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFilteredCrops()
  }, [search, district, quality])

  // Order Placement
  const handlePlaceOrderSubmit = async (e) => {
    e.preventDefault()
    if (!orderQty || Number(orderQty) <= 0 || !deliveryAddr.trim()) return

    setOrderSubmitting(true)
    try {
      const res = await placeOrder({
        crop_id: orderModalCrop.id,
        quantity: Number(orderQty),
        delivery_address: deliveryAddr.trim()
      })
      alert(
        language === 'ta'
          ? `ஆர்டர் வெற்றிகரமாக பதிவு செய்யப்பட்டது! ஆர்டர் எண்: ${res.order_number}`
          : `Order placed successfully! Order Number: ${res.order_number}`
      )
      setOrderModalCrop(null)
      setOrderQty('')
      setDeliveryAddr('')
      fetchFilteredCrops()
    } catch (err) {
      alert(err.message || 'Failed to place order.')
    } finally {
      setOrderSubmitting(false)
    }
  }

  // Make Offer
  const handleOfferSubmit = async (e) => {
    e.preventDefault()
    if (!offerPrice || Number(offerPrice) <= 0 || !offerQty || Number(offerQty) <= 0) return

    setOfferSubmitting(true)
    try {
      await makeOffer({
        crop_id: offerModalCrop.id,
        farmer_id: offerModalCrop.farmerId,
        offered_price: Number(offerPrice),
        quantity: Number(offerQty),
        transport_cost: 300,
        other_cost: 150,
        message: offerMessage.trim() || 'Counter offer submitted via Browse Crops.'
      })
      alert(
        language === 'ta'
          ? 'உங்கள் விலை சலுகை விவசாயிக்கு அனுப்பப்பட்டது!'
          : 'Your offer has been submitted to the farmer!'
      )
      setOfferModalCrop(null)
      setOfferPrice('')
      setOfferQty('')
      setOfferMessage('')
    } catch (err) {
      alert(err.message || 'Failed to submit offer.')
    } finally {
      setOfferSubmitting(false)
    }
  }

  // Compare toggling
  const toggleCompare = (crop) => {
    if (comparedCrops.some(c => c.id === crop.id)) {
      setComparedCrops(prev => prev.filter(c => c.id !== crop.id))
    } else {
      if (comparedCrops.length >= 3) {
        alert(language === 'ta' ? 'அதிகபட்சம் 3 பயிர்களை மட்டுமே ஒப்பிட முடியும்.' : 'You can compare up to 3 crops at a time.')
        return
      }
      setComparedCrops(prev => [...prev, crop])
    }
  }

  // Farmer Profile View
  const handleViewProfile = async (farmerId) => {
    if (!farmerId) return
    setProfileLoading(true)
    try {
      const data = await getFarmerProfile(farmerId)
      setProfileModalFarmer(data)
    } catch (err) {
      alert(err.message || 'Unable to load profile.')
    } finally {
      setProfileLoading(false)
    }
  }

  return (
    <div className="browse-crops-page">
      <header className="browse-crops-header">
        <Logo variant="dark" size="sm" />
        <div style={{ display: 'flex', gap: '10px' }}>
          {comparedCrops.length > 1 && (
            <button onClick={() => setShowCompareModal(true)}>
              ⚖️ {t.compare} ({comparedCrops.length})
            </button>
          )}
          <button onClick={onBack}>{t.back}</button>
        </div>
      </header>

      <main className="browse-crops-main">
        <div className="browse-crops-welcome">
          <h1>{t.title}</h1>
          <p>{t.subtitle}</p>
        </div>

        {/* Filter bar */}
        <div className="browse-filter-bar">
          <input
            type="text"
            placeholder={t.searchPlaceholder}
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ flex: '1 1 200px' }}
          />

          <select value={district} onChange={e => setDistrict(e.target.value)}>
            <option value="">{t.allDistricts}</option>
            <option value="Vellore">Vellore / வேலூர்</option>
            <option value="Tirupattur">Tirupattur / திருப்பத்தூர்</option>
            <option value="Ranipet">Ranipet / ராணிப்பேட்டை</option>
            <option value="Salem">Salem / சேலம்</option>
            <option value="Coimbatore">Coimbatore / கோயம்புத்தூர்</option>
            <option value="Madurai">Madurai / மதுரை</option>
            <option value="Thanjavur">Thanjavur / தஞ்சாவூர்</option>
            <option value="Chennai">Chennai / சென்னை</option>
          </select>

          <select value={quality} onChange={e => setQuality(e.target.value)}>
            <option value="">{t.allQualities}</option>
            <option value="Good">Good / உயர்தரம் (Grade A)</option>
            <option value="Medium">Medium / நடுத்தர தரம் (Grade B)</option>
            <option value="Poor">Poor / குறைந்த தரம் (Grade C)</option>
          </select>
        </div>

        {loading ? (
          <div className="browse-empty">
            <span>⏳</span>
            <h3>{language === 'ta' ? 'விளைபொருட்கள் தேடப்படுகிறது...' : 'Loading crops from database...'}</h3>
          </div>
        ) : cropsList.length === 0 ? (
          <div className="browse-empty">
            <span>🌱</span>
            <h3>{t.noCrops}</h3>
            <p>{t.noCropsSub}</p>
          </div>
        ) : (
          <div className="browse-crops-grid">
            {cropsList.map((crop) => {
              const isCompared = comparedCrops.some(c => c.id === crop.id)

              return (
                <div className="browse-crop-card" key={crop.id}>
                  {crop.mainPhoto ? (
                    <img
                      src={crop.mainPhoto}
                      alt={crop.cropName}
                      className="browse-crop-photo"
                    />
                  ) : (
                    <div className="browse-crop-no-photo">🌾</div>
                  )}

                  <div className="browse-crop-details">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="browse-available">{t.available}</span>
                      {crop.qualityGrade && (
                        <span style={{ fontSize: '12px', fontWeight: 'bold', color: crop.qualityGrade === 'Good' ? '#15803d' : '#a16207' }}>
                          ⭐ {crop.qualityGrade} ({crop.qualityScore || 85}/100)
                        </span>
                      )}
                    </div>

                    <h2>{crop.cropName}</h2>
                    {crop.variety && <p>{crop.variety}</p>}

                    {crop.farmerName && (
                      <p style={{ margin: '4px 0', fontSize: '13px', color: '#166534', fontWeight: 'bold' }}>
                        👨‍🌾 {crop.farmerName} {crop.farmName ? `(${crop.farmName})` : ''}
                      </p>
                    )}

                    <div className="browse-crop-info">
                      <div>
                        <span>{t.quantity}</span>
                        <strong>{crop.availableQuantity || crop.quantity} kg</strong>
                      </div>

                      <div>
                        <span>{t.price}</span>
                        <strong>₹{crop.price} {t.perKg}</strong>
                      </div>
                    </div>

                    <p className="browse-location">
                      📍 {crop.district || 'Tamil Nadu'}{' '}
                      {crop.location?.latitude ? `(GPS Verified)` : ''}
                    </p>

                    {crop.farmerId && (
                      <span
                        className="browse-profile-link"
                        onClick={() => handleViewProfile(crop.farmerId)}
                      >
                        {t.viewProfile} →
                      </span>
                    )}

                    <div className="browse-crop-actions">
                      <button
                        type="button"
                        className="browse-action-btn browse-buy-btn"
                        onClick={() => {
                          setOrderModalCrop(crop)
                          setOrderQty(String(crop.availableQuantity || crop.quantity))
                        }}
                      >
                        {t.buyNow}
                      </button>

                      <button
                        type="button"
                        className="browse-action-btn browse-offer-btn"
                        onClick={() => {
                          setOfferModalCrop(crop)
                          setOfferPrice(String(crop.price))
                          setOfferQty(String(crop.availableQuantity || crop.quantity))
                        }}
                      >
                        {t.makeOffer}
                      </button>

                      <button
                        type="button"
                        className="browse-action-btn browse-compare-btn"
                        onClick={() => toggleCompare(crop)}
                      >
                        {isCompared ? t.compared : t.compare}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Order Modal */}
        {orderModalCrop && (
          <div className="edit-crop-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
            <div style={{ background: 'white', padding: '28px', borderRadius: '14px', maxWidth: '440px', width: '92%' }}>
              <h2 style={{ color: '#245c35', marginTop: 0 }}>🛒 {t.buyNow}: {orderModalCrop.cropName}</h2>
              <p style={{ color: '#666' }}>{t.price}: ₹{orderModalCrop.price} / kg</p>

              <form onSubmit={handlePlaceOrderSubmit}>
                <label style={{ display: 'block', margin: '12px 0 5px', fontWeight: 'bold' }}>
                  {t.quantity} (kg)
                </label>
                <input
                  type="number"
                  min="1"
                  max={orderModalCrop.availableQuantity || orderModalCrop.quantity}
                  value={orderQty}
                  onChange={e => setOrderQty(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc', boxSizing: 'border-box' }}
                  required
                />

                <label style={{ display: 'block', margin: '12px 0 5px', fontWeight: 'bold' }}>
                  {language === 'ta' ? 'விநியோக முகவரி (சரிபார்த்து புதுப்பிக்கவும்)' : 'Delivery Address (Review or edit for this order)'}
                </label>
                <textarea
                  rows="3"
                  value={deliveryAddr}
                  onChange={e => setDeliveryAddr(e.target.value)}
                  placeholder={language === 'ta' ? 'உங்கள் கடை அல்லது வணிக முகவரி...' : 'Enter your delivery address...'}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc', boxSizing: 'border-box' }}
                  required
                />

                <div style={{ background: '#f0fdf4', padding: '12px', borderRadius: '8px', margin: '14px 0', fontSize: '15px' }}>
                  <strong>{language === 'ta' ? 'மதிப்பிடப்பட்ட மொத்த தொகை' : 'Estimated Total'}:</strong> ₹{(Number(orderQty || 0) * orderModalCrop.price).toLocaleString('en-IN')}
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="submit"
                    disabled={orderSubmitting}
                    style={{ flex: 1, padding: '12px', background: '#245c35', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
                  >
                    {orderSubmitting ? '...' : (language === 'ta' ? 'ஆர்டரை உறுதி செய்' : 'Confirm Order')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderModalCrop(null)}
                    style={{ padding: '12px 18px', background: '#e5e7eb', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
                  >
                    {t.close}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Offer Modal */}
        {offerModalCrop && (
          <div className="edit-crop-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
            <div style={{ background: 'white', padding: '28px', borderRadius: '14px', maxWidth: '440px', width: '92%' }}>
              <h2 style={{ color: '#245c35', marginTop: 0 }}>💰 {t.makeOffer}: {offerModalCrop.cropName}</h2>
              <p style={{ color: '#666' }}>{language === 'ta' ? 'விவசாயி கேட்கும் விலை' : 'Listed Price'}: ₹{offerModalCrop.price} / kg</p>

              <form onSubmit={handleOfferSubmit}>
                <label style={{ display: 'block', margin: '12px 0 5px', fontWeight: 'bold' }}>
                  {language === 'ta' ? 'நீங்கள் வழங்கும் விலை (₹/கிலோ)' : 'Your Proposed Price (₹/kg)'}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  value={offerPrice}
                  onChange={e => setOfferPrice(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc', boxSizing: 'border-box' }}
                  required
                />

                <label style={{ display: 'block', margin: '12px 0 5px', fontWeight: 'bold' }}>
                  {t.quantity} (kg)
                </label>
                <input
                  type="number"
                  min="1"
                  value={offerQty}
                  onChange={e => setOfferQty(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc', boxSizing: 'border-box' }}
                  required
                />

                <label style={{ display: 'block', margin: '12px 0 5px', fontWeight: 'bold' }}>
                  {language === 'ta' ? 'குறிப்பு அல்லது செய்தி' : 'Note to Farmer'}
                </label>
                <input
                  type="text"
                  placeholder={language === 'ta' ? 'உதாரணம்: உடனடியாக ரொக்க பணம் தருகிறோம்' : 'Example: Immediate cash pickup'}
                  value={offerMessage}
                  onChange={e => setOfferMessage(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc', boxSizing: 'border-box' }}
                />

                <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                  <button
                    type="submit"
                    disabled={offerSubmitting}
                    style={{ flex: 1, padding: '12px', background: '#245c35', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
                  >
                    {offerSubmitting ? '...' : (language === 'ta' ? 'சலுகை அனுப்பு' : 'Submit Offer')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOfferModalCrop(null)}
                    style={{ padding: '12px 18px', background: '#e5e7eb', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
                  >
                    {t.close}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Side-by-Side Comparison Modal */}
        {showCompareModal && (
          <div className="edit-crop-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '15px' }}>
            <div style={{ background: 'white', padding: '24px', borderRadius: '15px', maxWidth: '750px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
              <h2 style={{ color: '#245c35', marginTop: 0 }}>⚖️ {t.compareTitle}</h2>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${comparedCrops.length}, 1fr)`, gap: '15px', marginTop: '18px' }}>
                {comparedCrops.map(c => (
                  <div key={c.id} style={{ border: '1px solid #d1fae5', borderRadius: '10px', padding: '14px', background: '#f8fafc' }}>
                    {c.mainPhoto && <img src={c.mainPhoto} alt={c.cropName} style={{ width: '100%', height: '120px', objectFit: 'cover', borderRadius: '8px' }} />}
                    <h3 style={{ color: '#166534', margin: '8px 0' }}>{c.cropName}</h3>
                    <p style={{ margin: '5px 0' }}><strong>{t.price}:</strong> ₹{c.price}/kg</p>
                    <p style={{ margin: '5px 0' }}><strong>{t.quantity}:</strong> {c.availableQuantity || c.quantity} kg</p>
                    <p style={{ margin: '5px 0' }}><strong>AI Grade:</strong> {c.qualityGrade || 'Good'} ({c.qualityScore || 85}/100)</p>
                    <p style={{ margin: '5px 0' }}><strong>Location:</strong> {c.district || 'Tamil Nadu'}</p>
                    <p style={{ margin: '5px 0', fontSize: '13px', color: '#15803d' }}><strong>Farmer:</strong> {c.farmerName || 'Registered Farmer'}</p>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                style={{ width: '100%', marginTop: '20px', padding: '12px', background: '#245c35', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
              >
                {t.close}
              </button>
            </div>
          </div>
        )}

        {/* Farmer Profile Modal */}
        {profileModalFarmer && (
          <div className="edit-crop-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
            <div style={{ background: 'white', padding: '24px', borderRadius: '14px', maxWidth: '480px', width: '92%' }}>
              <h2 style={{ color: '#245c35', marginTop: 0 }}>👨‍🌾 {profileModalFarmer.farmer?.full_name}</h2>
              <div style={{ lineHeight: '1.8', color: '#333' }}>
                <p>🏡 <strong>{language === 'ta' ? 'பண்ணை பெயர்' : 'Farm'}:</strong> {profileModalFarmer.farmer?.farm_name || 'Agri Farm'}</p>
                <p>📍 <strong>{language === 'ta' ? 'கிராமம் & மாவட்டம்' : 'Location'}:</strong> {profileModalFarmer.farmer?.village}, {profileModalFarmer.farmer?.district}, {profileModalFarmer.farmer?.state}</p>
                <p>🌾 <strong>{language === 'ta' ? 'நில அளவு' : 'Land Area'}:</strong> {profileModalFarmer.farmer?.land_area} {profileModalFarmer.farmer?.land_unit || 'acres'}</p>
                <p>📞 <strong>{language === 'ta' ? 'தொலைபேசி' : 'Contact'}:</strong> {profileModalFarmer.farmer?.phone || 'Verified via AgriAram'}</p>
              </div>

              {profileModalFarmer.active_crops && profileModalFarmer.active_crops.length > 0 && (
                <div style={{ marginTop: '16px' }}>
                  <h4 style={{ color: '#166534', margin: '0 0 8px' }}>{language === 'ta' ? 'மற்ற செயலில் உள்ள பயிர்கள்' : 'Other Active Listings'}:</h4>
                  <ul style={{ paddingLeft: '20px', margin: 0, color: '#555' }}>
                    {profileModalFarmer.active_crops.map(ac => (
                      <li key={ac.id}>{ac.cropName} ({ac.quantity} kg @ ₹{ac.price}/kg)</li>
                    ))}
                  </ul>
                </div>
              )}

              <button
                type="button"
                onClick={() => setProfileModalFarmer(null)}
                style={{ width: '100%', marginTop: '20px', padding: '12px', background: '#245c35', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
              >
                {t.close}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default BrowseCrops
