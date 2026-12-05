import React, { useState, useEffect } from 'react'
import './BrowseCrops.css'
import { browseCrops, makeOffer, placeOrder, getFarmerProfile, getCurrentUser } from './api'
import {
  Search,
  MapPin,
  Sprout,
  Scale,
  IndianRupee,
  Calendar,
  Eye,
  ShoppingCart,
  Tag,
  X,
  AlertCircle,
  UserCheck
} from 'lucide-react'

function BrowseCrops({ language }) {
  const isTamil = language === 'ta'

  const [cropsList, setCropsList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Filters
  const [searchTerm, setSearchTerm] = useState('')
  const [districtFilter, setDistrictFilter] = useState('')
  const [qualityFilter, setQualityFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [minQty, setMinQty] = useState('')

  // Modals
  const [detailCrop, setDetailCrop] = useState(null)
  const [offerModalCrop, setOfferModalCrop] = useState(null)
  const [offerPrice, setOfferPrice] = useState('')
  const [offerQty, setOfferQty] = useState('')
  const [offerMessage, setOfferMessage] = useState('')
  const [offerSubmitting, setOfferSubmitting] = useState(false)

  const [orderModalCrop, setOrderModalCrop] = useState(null)
  const [orderQty, setOrderQty] = useState('')
  const [deliveryAddr, setDeliveryAddr] = useState('')
  const [orderSubmitting, setOrderSubmitting] = useState(false)

  const [comparedCrops, setComparedCrops] = useState([])
  const [showCompareModal, setShowCompareModal] = useState(false)
  const [profileModalFarmer, setProfileModalFarmer] = useState(null)

  const loadCrops = async () => {
    setLoading(true)
    setError('')
    try {
      const filters = {}
      if (searchTerm.trim()) filters.search = searchTerm.trim()
      if (districtFilter.trim()) filters.district = districtFilter.trim()
      if (qualityFilter) filters.quality = qualityFilter
      if (categoryFilter) filters.category = categoryFilter
      if (minPrice) filters.min_price = minPrice
      if (maxPrice) filters.max_price = maxPrice
      if (minQty) filters.min_quantity = minQty
      const data = await browseCrops(filters)
      setCropsList(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || (isTamil ? 'பயிர் பட்டியலைப் பெற முடியவில்லை.' : 'Failed to load available crops.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCrops()
  }, [qualityFilter, categoryFilter])

  const openOrderModal = async (crop) => {
    setOrderModalCrop(crop)
    setOrderQty(String(crop.availableQuantity || crop.quantity))
    try {
      const user = await getCurrentUser()
      const p = user?.profile || {}
      const parts = [p.business_name, p.door_no, p.street, p.area_village, p.district, p.pincode].filter(Boolean)
      setDeliveryAddr(parts.length > 0 ? parts.join(', ') : (p.business_address || ''))
    } catch {
      setDeliveryAddr('')
    }
  }

  const handlePlaceOrderSubmit = async (e) => {
    e.preventDefault()
    if (!orderModalCrop) return
    setOrderSubmitting(true)
    try {
      const res = await placeOrder({
        crop_id: orderModalCrop.id,
        quantity: Number(orderQty),
        delivery_address: deliveryAddr.trim(),
        delivery_district: orderModalCrop.district || 'Tamil Nadu'
      })
      alert(
        isTamil
          ? `ஆர்டர் கோரிக்கை அனுப்பப்பட்டது! ஆர்டர் எண்: ${res.order_number}. விவசாயி ஏற்ற பிறகு உறுதி செய்யப்படும்.`
          : `Order request sent (${res.order_number})! Waiting for farmer confirmation.`
      )
      setOrderModalCrop(null)
      loadCrops()
    } catch (err) {
      alert(err.message || 'Failed to place order.')
    } finally {
      setOrderSubmitting(false)
    }
  }

  const handleOfferSubmit = async (e) => {
    e.preventDefault()
    if (!offerModalCrop) return
    setOfferSubmitting(true)
    try {
      await makeOffer({
        crop_id: offerModalCrop.id,
        farmer_id: offerModalCrop.farmerId,
        offered_price: Number(offerPrice),
        quantity: Number(offerQty),
        message: offerMessage.trim() || `Offer for ${offerModalCrop.cropName}`
      })
      alert(isTamil ? 'சலுகை வெற்றிகரமாக அனுப்பப்பட்டது!' : 'Offer sent to farmer successfully!')
      setOfferModalCrop(null)
    } catch (err) {
      alert(err.message || 'Failed to send offer.')
    } finally {
      setOfferSubmitting(false)
    }
  }

  const handleViewFarmer = async (farmerId) => {
    try {
      const res = await getFarmerProfile(farmerId)
      setProfileModalFarmer(res)
    } catch {
      alert(isTamil ? 'விவசாயி விவரங்களைப் பெற முடியவில்லை.' : 'Unable to load farmer details.')
    }
  }

  const toggleCompare = (crop) => {
    const exists = comparedCrops.some((c) => c.id === crop.id)
    if (exists) {
      setComparedCrops(comparedCrops.filter((c) => c.id !== crop.id))
    } else if (comparedCrops.length < 3) {
      setComparedCrops([...comparedCrops, crop])
    } else {
      alert(isTamil ? 'அதிகபட்சம் 3 பயிர்களை மட்டுமே ஒப்பிட முடியும்.' : 'You can compare up to 3 crops at a time.')
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Filter Bar */}
      <div className="agri-card" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <input
            type="text"
            placeholder={isTamil ? 'பயிர் பெயர் தேடு...' : 'Search crop or variety...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ flex: '1 1 200px', padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--agri-border-strong)' }}
          />
          <input
            type="text"
            placeholder={isTamil ? 'மாவட்டம் / கிராமம்...' : 'Location / District...'}
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            style={{ flex: '1 1 160px', padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--agri-border-strong)' }}
          />
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--agri-border-strong)' }}>
            <option value="">{isTamil ? 'அனைத்து வகைகளும்' : 'All Categories'}</option>
            <option value="Vegetables">{isTamil ? 'காய்கறிகள்' : 'Vegetables'}</option>
            <option value="Fruits">{isTamil ? 'பழங்கள்' : 'Fruits'}</option>
            <option value="Grains">{isTamil ? 'தானியங்கள்' : 'Grains & Pulses'}</option>
            <option value="Spices">{isTamil ? 'மசாலா' : 'Spices & Plantation'}</option>
          </select>
          <select value={qualityFilter} onChange={(e) => setQualityFilter(e.target.value)} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--agri-border-strong)' }}>
            <option value="">{isTamil ? 'அனைத்து தரமும்' : 'All Qualities'}</option>
            <option value="Good">Good</option>
            <option value="Medium">Medium</option>
            <option value="Poor">Poor</option>
          </select>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <input type="number" min="0" placeholder={isTamil ? 'குறைந்த விலை (₹)' : 'Min ₹/kg'} value={minPrice} onChange={(e) => setMinPrice(e.target.value)} style={{ width: '115px', padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--agri-border-strong)' }} />
          <input type="number" min="0" placeholder={isTamil ? 'அதிக விலை (₹)' : 'Max ₹/kg'} value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} style={{ width: '115px', padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--agri-border-strong)' }} />
          <input type="number" min="0" placeholder={isTamil ? 'குறைந்த அளவு (kg)' : 'Min Qty (kg)'} value={minQty} onChange={(e) => setMinQty(e.target.value)} style={{ width: '130px', padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--agri-border-strong)' }} />
          <button type="button" className="agri-btn-primary" onClick={loadCrops}>
            <Search size={15} /> {isTamil ? 'பயிர்களைத் தேடு' : 'Apply Filters'}
          </button>

          {comparedCrops.length > 0 && (
            <button type="button" className="agri-btn-secondary" onClick={() => setShowCompareModal(true)}>
              <Scale size={15} /> {isTamil ? `ஒப்பிடு (${comparedCrops.length})` : `Compare (${comparedCrops.length})`}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="agri-alert agri-alert-error">
          <AlertCircle size={18} /> <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="agri-loading-state">
          <p>{isTamil ? 'விளைபொருட்கள் ஏற்றப்படுகின்றன...' : 'Loading available farm crops...'}</p>
        </div>
      ) : cropsList.length === 0 ? (
        <div className="agri-empty-state">
          <Sprout size={40} color="#668343" />
          <h3>{isTamil ? 'தற்போது பொருத்தமான பயிர்கள் இல்லை' : 'No Available Crops Found'}</h3>
          <p>{isTamil ? 'தேடல் வடிப்பான்களை மாற்றி மீண்டும் முயற்சிக்கவும்.' : 'Try widening your price, location, or quantity filters.'}</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '16px' }}>
          {cropsList.map((crop) => {
            const isCompared = comparedCrops.some((c) => c.id === crop.id)
            return (
              <div key={crop.id} className="agri-card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                {crop.mainPhoto ? (
                  <img src={crop.mainPhoto} alt={crop.cropName} style={{ width: '100%', height: '170px', objectFit: 'cover' }} />
                ) : (
                  <div style={{ width: '100%', height: '140px', background: '#DCE8B9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Sprout size={34} color="#294B2D" />
                  </div>
                )}

                <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '18px', color: '#294B2D' }}>{crop.cropName}</h3>
                      <span style={{ fontSize: '12.5px', color: 'var(--agri-text-muted)' }}>
                        {crop.variety || crop.cropCategory || ''}
                      </span>
                    </div>
                    {crop.qualityGrade && (
                      <span style={{ background: '#DCE8B9', color: '#294B2D', padding: '3px 9px', borderRadius: '14px', fontSize: '11.5px', fontWeight: 700 }}>
                        {crop.qualityGrade}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F9F5EB', padding: '10px', borderRadius: '8px' }}>
                    <div>
                      <span style={{ fontSize: '11.5px', color: 'var(--agri-text-muted)', display: 'block' }}>{isTamil ? 'விலை' : 'Expected Price'}</span>
                      <strong style={{ fontSize: '17px', color: '#294B2D' }}>₹{crop.price} / {crop.unit || 'kg'}</strong>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '11.5px', color: 'var(--agri-text-muted)', display: 'block' }}>{isTamil ? 'கிடைக்கும் அளவு' : 'Available'}</span>
                      <strong style={{ fontSize: '15px', color: '#668343' }}>{crop.availableQuantity} {crop.unit || 'kg'}</strong>
                    </div>
                  </div>

                  <div style={{ fontSize: '12.5px', color: 'var(--agri-text-muted)', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <MapPin size={13} color="#668343" /> {crop.locationAddress || crop.district || 'Tamil Nadu'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleViewFarmer(crop.farmerId)}
                      style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: '#668343', fontWeight: 700, cursor: 'pointer', fontSize: '12.5px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <UserCheck size={13} /> {crop.farmName || crop.farmerName}
                    </button>
                    {crop.availableUntil && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <Calendar size={13} /> {isTamil ? 'கிடைக்கும் வரை:' : 'Available until:'} {crop.availableUntil}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: 'auto', paddingTop: '10px' }}>
                    <button type="button" className="agri-btn-primary" style={{ flex: 1, padding: '8px 10px', fontSize: '13px' }} onClick={() => openOrderModal(crop)}>
                      <ShoppingCart size={14} /> {isTamil ? 'ஆர்டர் செய்' : 'Request Order'}
                    </button>
                    <button
                      type="button"
                      className="agri-btn-secondary"
                      style={{ flex: 1, padding: '8px 10px', fontSize: '13px' }}
                      onClick={() => { setOfferModalCrop(crop); setOfferPrice(String(crop.price)); setOfferQty(String(crop.availableQuantity)); setOfferMessage('') }}
                    >
                      <Tag size={14} /> {isTamil ? 'சலுகை' : 'Make Offer'}
                    </button>
                    <button type="button" className="agri-btn-secondary" style={{ padding: '8px 10px', fontSize: '12.5px' }} onClick={() => setDetailCrop(crop)}>
                      <Eye size={14} />
                    </button>
                    <button type="button" className="agri-btn-secondary" style={{ padding: '8px 10px', fontSize: '12.5px' }} onClick={() => toggleCompare(crop)}>
                      {isCompared ? '✓' : <Scale size={14} />}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Crop Details Modal */}
      {detailCrop && (
        <div className="modal-overlay" onClick={() => setDetailCrop(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{detailCrop.cropName}</h3>
              <button className="modal-close" onClick={() => setDetailCrop(null)}><X size={18} /></button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14px' }}>
              {detailCrop.mainPhoto && <img src={detailCrop.mainPhoto} alt={detailCrop.cropName} style={{ width: '100%', maxHeight: '220px', objectFit: 'cover', borderRadius: '10px' }} />}
              <div><strong>{isTamil ? 'விவசாயி:' : 'Farmer / Farm:'}</strong> {detailCrop.farmName || detailCrop.farmerName}</div>
              <div><strong>{isTamil ? 'தோராய பகுதி:' : 'Approximate Area:'}</strong> {detailCrop.locationAddress}</div>
              <div><strong>{isTamil ? 'வகை / ரகம்:' : 'Category / Variety:'}</strong> {detailCrop.cropCategory || ''} {detailCrop.variety ? `• ${detailCrop.variety}` : ''}</div>
              <div><strong>{isTamil ? 'கிடைக்கும் அளவு:' : 'Available Quantity:'}</strong> {detailCrop.availableQuantity} {detailCrop.unit}</div>
              <div><strong>{isTamil ? 'விலை:' : 'Expected Price:'}</strong> ₹{detailCrop.price} / {detailCrop.unit}</div>
              <div><strong>{isTamil ? 'தோராய தரம்:' : 'Est. Quality:'}</strong> {detailCrop.qualityGrade || (isTamil ? 'சரிபார்க்கப்படவில்லை' : 'Not Checked')}</div>
              {detailCrop.harvestDate && <div><strong>{isTamil ? 'அறுவடை தேதி:' : 'Harvest Date:'}</strong> {detailCrop.harvestDate}</div>}
              {detailCrop.notes && <div><strong>{isTamil ? 'குறிப்புகள்:' : 'Notes:'}</strong> {detailCrop.notes}</div>}
              <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                <button type="button" className="agri-btn-primary" style={{ flex: 1 }} onClick={() => { const c = detailCrop; setDetailCrop(null); openOrderModal(c) }}>
                  {isTamil ? 'ஆர்டர் கோரிக்கை' : 'Request Order'}
                </button>
                <button type="button" className="agri-btn-secondary" style={{ flex: 1 }} onClick={() => { const c = detailCrop; setDetailCrop(null); setOfferModalCrop(c); setOfferPrice(String(c.price)); setOfferQty(String(c.availableQuantity)) }}>
                  {isTamil ? 'சலுகை அனுப்பு' : 'Make Offer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Order Modal */}
      {orderModalCrop && (
        <div className="modal-overlay" onClick={() => setOrderModalCrop(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3><ShoppingCart size={18} /> {orderModalCrop.cropName}</h3>
              <button className="modal-close" onClick={() => setOrderModalCrop(null)}><X size={18} /></button>
            </div>
            <form onSubmit={handlePlaceOrderSubmit} style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-group">
                <label>{isTamil ? 'தேவை அளவு (kg)' : 'Quantity (kg)'}</label>
                <input type="number" min="1" max={orderModalCrop.availableQuantity} value={orderQty} onChange={(e) => setOrderQty(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>{isTamil ? 'விநியோக முகவரி' : 'Delivery Address'}</label>
                <textarea rows={3} value={deliveryAddr} onChange={(e) => setDeliveryAddr(e.target.value)} required />
              </div>
              <div style={{ background: '#F9F5EB', padding: '10px 12px', borderRadius: '8px' }}>
                <strong>{isTamil ? 'மதிப்பிடப்பட்ட மொத்தம்:' : 'Estimated Total:'}</strong> ₹{(Number(orderQty || 0) * orderModalCrop.price).toLocaleString('en-IN')}
              </div>
              <div className="modal-footer">
                <button type="button" className="agri-btn-secondary" onClick={() => setOrderModalCrop(null)}>{isTamil ? 'ரத்து' : 'Cancel'}</button>
                <button type="submit" className="agri-btn-primary" disabled={orderSubmitting}>
                  {orderSubmitting ? '...' : (isTamil ? 'ஆர்டர் கோரிக்கை அனுப்பு' : 'Submit Order Request')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Offer Modal */}
      {offerModalCrop && (
        <div className="modal-overlay" onClick={() => setOfferModalCrop(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3><IndianRupee size={18} /> {isTamil ? 'சலுகை அனுப்பு:' : 'Make Offer:'} {offerModalCrop.cropName}</h3>
              <button className="modal-close" onClick={() => setOfferModalCrop(null)}><X size={18} /></button>
            </div>
            <form onSubmit={handleOfferSubmit} style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-group">
                <label>{isTamil ? 'நீங்கள் வழங்கும் விலை (₹/kg)' : 'Your Offered Price (₹/kg)'}</label>
                <input type="number" min="1" step="0.5" value={offerPrice} onChange={(e) => setOfferPrice(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>{isTamil ? 'அளவு (kg)' : 'Quantity (kg)'}</label>
                <input type="number" min="1" max={offerModalCrop.availableQuantity} value={offerQty} onChange={(e) => setOfferQty(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>{isTamil ? 'செய்தி / குறிப்பு' : 'Note to Farmer'}</label>
                <input type="text" value={offerMessage} onChange={(e) => setOfferMessage(e.target.value)} placeholder={isTamil ? 'எ.கா. நேரடி கொள்முதல்...' : 'e.g. Direct pickup available'} />
              </div>
              <div className="modal-footer">
                <button type="button" className="agri-btn-secondary" onClick={() => setOfferModalCrop(null)}>{isTamil ? 'ரத்து' : 'Cancel'}</button>
                <button type="submit" className="agri-btn-primary" disabled={offerSubmitting}>
                  {offerSubmitting ? '...' : (isTamil ? 'சலுகை அனுப்பு' : 'Send Offer')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Compare Modal */}
      {showCompareModal && (
        <div className="modal-overlay" onClick={() => setShowCompareModal(false)}>
          <div className="modal-dialog" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3><Scale size={18} /> {isTamil ? 'பயிர் ஒப்பீடு' : 'Crop Comparison'}</h3>
              <button className="modal-close" onClick={() => setShowCompareModal(false)}><X size={18} /></button>
            </div>
            <div style={{ padding: '16px 20px', display: 'grid', gridTemplateColumns: `repeat(${comparedCrops.length}, 1fr)`, gap: '12px' }}>
              {comparedCrops.map((c) => (
                <div key={c.id} className="agri-card" style={{ padding: '12px', background: '#F9F5EB' }}>
                  {c.mainPhoto && <img src={c.mainPhoto} alt={c.cropName} style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '8px' }} />}
                  <h4 style={{ margin: '8px 0 4px', color: '#294B2D' }}>{c.cropName}</h4>
                  <div style={{ fontSize: '13px' }}>₹{c.price} / kg</div>
                  <div style={{ fontSize: '13px' }}>{c.availableQuantity} kg</div>
                  <div style={{ fontSize: '12.5px', color: 'var(--agri-text-muted)' }}>{c.qualityGrade || '—'} • {c.district}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Public Approximate Farmer Profile Modal */}
      {profileModalFarmer && (
        <div className="modal-overlay" onClick={() => setProfileModalFarmer(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3><UserCheck size={18} /> {profileModalFarmer.farmer?.full_name}</h3>
              <button className="modal-close" onClick={() => setProfileModalFarmer(null)}><X size={18} /></button>
            </div>
            <div style={{ padding: '16px 20px', fontSize: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div><strong>{isTamil ? 'பண்ணை:' : 'Farm:'}</strong> {profileModalFarmer.farmer?.farm_name || 'Agri Farm'}</div>
              <div><strong>{isTamil ? 'தோராய பகுதி:' : 'Approximate Area:'}</strong> {[profileModalFarmer.farmer?.village, profileModalFarmer.farmer?.taluk, profileModalFarmer.farmer?.district].filter(Boolean).join(', ')}</div>
              {profileModalFarmer.farmer?.farming_type && <div><strong>{isTamil ? 'சாகுபடி முறை:' : 'Farming Type:'}</strong> {profileModalFarmer.farmer.farming_type}</div>}
              {profileModalFarmer.active_crops?.length > 0 && (
                <div style={{ marginTop: '6px' }}>
                  <strong>{isTamil ? 'பிற செயலில் உள்ள பயிர்கள்:' : 'Active Listings:'}</strong>
                  <ul style={{ margin: '4px 0 0', paddingLeft: '18px' }}>
                    {profileModalFarmer.active_crops.map((ac) => (
                      <li key={ac.id}>{ac.cropName} ({ac.quantity} kg @ ₹{ac.price}/kg)</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default BrowseCrops
