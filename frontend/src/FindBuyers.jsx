import React, { useState, useEffect } from 'react'
import './FindBuyers.css'
import './BuyerOffers.css'
import {
  getMyCrops,
  getRecommendedBuyers,
  browseRequirements,
  makeOffer,
  getFarmerOffers,
  updateOfferStatus
} from './api'
import { AgriFormField } from './components/AgriUI'
import {
  Search,
  MapPin,
  Send,
  Building2,
  CheckCircle2,
  XCircle,
  Info,
  X,
  AlertCircle,
  Compass,
  Tag,
  Sprout,
  Scale,
  IndianRupee,
  ArrowRight,
  ArrowLeft,
  Truck
} from 'lucide-react'

const TAMIL_NADU_DISTRICTS = [
  'All', 'Chennai', 'Coimbatore', 'Cuddalore', 'Dharmapuri', 'Dindigul',
  'Erode', 'Kanchipuram', 'Krishnagiri', 'Madurai', 'Namakkal',
  'Ranipet', 'Salem', 'Thanjavur', 'Theni', 'Tiruchirappalli',
  'Tirunelveli', 'Tiruvannamalai', 'Vellore', 'Viluppuram', 'Virudhunagar'
]

function FindBuyers({ language, initialCropId = null }) {
  const isTamil = language === 'ta'
  const [activeTab, setActiveTab] = useState('recommended') // 'recommended' | 'browse' | 'offers'

  const [myCrops, setMyCrops] = useState([])
  const [selectedCropId, setSelectedCropId] = useState(initialCropId ? String(initialCropId) : '')
  const [radiusKm, setRadiusKm] = useState('50')

  const [recommendedList, setRecommendedList] = useState([])
  const [recLoading, setRecLoading] = useState(false)
  const [recError, setRecError] = useState('')

  const [allRequirements, setAllRequirements] = useState([])
  const [browseLoading, setBrowseLoading] = useState(false)
  const [browseError, setBrowseError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDistrict, setSelectedDistrict] = useState('All')

  // Offers
  const [offers, setOffers] = useState([])
  const [offersLoading, setOffersLoading] = useState(false)
  const [offersError, setOffersError] = useState('')

  // Buyer Selection & Offer Modal (Pickup/Delivery arrangement shown ONLY after selecting a buyer)
  const [selectedBuyer, setSelectedBuyer] = useState(null)
  const [offerStep, setOfferStep] = useState(1)
  const [proposalQty, setProposalQty] = useState('')
  const [proposalPrice, setProposalPrice] = useState('')
  const [proposalNote, setProposalNote] = useState('')
  const [submittingOffer, setSubmittingOffer] = useState(false)

  useEffect(() => {
    getMyCrops()
      .then((list) => {
        if (Array.isArray(list)) {
          const active = list.filter((c) => Number(c.availableQuantity || 0) > 0 && c.status !== 'Removed')
          setMyCrops(active)
          if (!selectedCropId && active.length > 0) {
            setSelectedCropId(String(active[0].id))
          }
        }
      })
      .catch(() => {})
  }, [])

  const fetchRecommended = async (cropIdVal = selectedCropId, radiusVal = radiusKm) => {
    setRecLoading(true)
    setRecError('')
    try {
      const filters = { radius_km: radiusVal }
      if (cropIdVal) filters.crop_id = cropIdVal
      const data = await getRecommendedBuyers(filters)
      setRecommendedList(Array.isArray(data) ? data : [])
    } catch (err) {
      setRecError(err.message || 'Failed to load buyer matches.')
    } finally {
      setRecLoading(false)
    }
  }

  const fetchAllReqs = async () => {
    setBrowseLoading(true)
    setBrowseError('')
    try {
      const filters = {}
      if (searchTerm.trim()) filters.search = searchTerm.trim()
      if (selectedDistrict && selectedDistrict !== 'All') filters.district = selectedDistrict
      const data = await browseRequirements(filters)
      setAllRequirements(Array.isArray(data) ? data : [])
    } catch (err) {
      setBrowseError(err.message || 'Failed to browse buyer requirements.')
    } finally {
      setBrowseLoading(false)
    }
  }

  const fetchOffers = async () => {
    setOffersLoading(true)
    setOffersError('')
    try {
      const data = await getFarmerOffers()
      setOffers(Array.isArray(data) ? data : [])
    } catch (err) {
      setOffersError(err.message || 'Failed to load offers.')
    } finally {
      setOffersLoading(false)
    }
  }

  useEffect(() => {
    fetchRecommended(selectedCropId, radiusKm)
  }, [selectedCropId, radiusKm])

  useEffect(() => {
    fetchOffers()
  }, [])

  useEffect(() => {
    if (activeTab === 'browse') fetchAllReqs()
    if (activeTab === 'offers') fetchOffers()
  }, [activeTab, selectedDistrict])

  const getExistingOfferForRequirement = (reqId, buyerId) =>
    offers.find((o) => o.requirementId === reqId || (buyerId && o.buyerId === buyerId && o.status === 'Pending'))

  const openOfferModal = (buyer) => {
    setSelectedBuyer(buyer)
    setProposalQty(String(buyer.matchedQuantity || buyer.quantity || ''))
    setProposalPrice(String(buyer.price || ''))
    setProposalNote('')
    setOfferStep(1)
  }

  const handleSubmitOffer = async () => {
    if (!selectedBuyer || Number(proposalPrice) <= 0 || Number(proposalQty) <= 0) return
    setSubmittingOffer(true)
    try {
      await makeOffer({
        requirement_id: selectedBuyer.id,
        crop_id: selectedCropId ? Number(selectedCropId) : undefined,
        buyer_id: selectedBuyer.buyerId,
        offered_price: Number(proposalPrice),
        quantity: Number(proposalQty),
        transport_cost: 0,
        other_cost: 0,
        message: proposalNote.trim() || `Offer for ${selectedBuyer.crop}`
      })
      alert(isTamil ? 'விற்பனை சலுகை வெற்றிகரமாக அனுப்பப்பட்டது!' : 'Selling offer sent! Track its status in the Buyer Offers tab.')
      setSelectedBuyer(null)
      fetchOffers()
    } catch (err) {
      alert(err.message || 'Failed to send offer.')
    } finally {
      setSubmittingOffer(false)
    }
  }

  const handleOfferDecision = async (offerId, status) => {
    try {
      const res = await updateOfferStatus(offerId, status)
      if (status === 'Accepted') {
        alert(isTamil ? `சலுகை ஏற்கப்பட்டது! ஆர்டர்: ${res.order_number || ''}` : `Offer accepted! Order ${res.order_number || ''} created.`)
      }
      fetchOffers()
    } catch (err) {
      alert(err.message || 'Failed to update offer.')
    }
  }

  const pendingCount = offers.filter((o) => o.status === 'Pending' || o.status === 'Countered').length
  const anyExpanded = recommendedList.some((b) => b.withinRadius === false)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="agri-alert agri-alert-info" style={{ marginBottom: 0 }}>
        <Info size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
        <span>
          {isTamil
            ? 'உங்கள் பயிரைத் தேர்ந்தெடுத்து அருகிலுள்ள வாங்குபவர்களைக் கண்டறியுங்கள். காட்டப்படும் விலைகள் வாங்குபவர்களின் உத்தேசத் தேவை விலைகள் மட்டுமே; வாங்குபவரைத் தேர்வு செய்த பிறகு விநியோக விவரங்களைப் பார்க்கலாம்.'
            : 'Select your crop to discover nearby matching buyers. Prices shown are indicative buyer requests — pickup or delivery arrangements appear once you select a buyer.'}
        </span>
      </div>

      {/* Tabs */}
      <div className="fb-tabs">
        <button type="button" className={`fb-tab-btn ${activeTab === 'recommended' ? 'active' : ''}`} onClick={() => setActiveTab('recommended')}>
          <Compass size={16} /> {isTamil ? 'பொருந்தும் வாங்குபவர்கள்' : 'Recommended Buyers'}
          {recommendedList.length > 0 && <span className="fb-tab-pill">{recommendedList.length}</span>}
        </button>

        <button type="button" className={`fb-tab-btn ${activeTab === 'browse' ? 'active' : ''}`} onClick={() => setActiveTab('browse')}>
          <Search size={16} /> {isTamil ? 'அனைத்து வாங்குபவர்களும்' : 'Browse All Buyers'}
        </button>

        <button type="button" className={`fb-tab-btn ${activeTab === 'offers' ? 'active' : ''}`} onClick={() => setActiveTab('offers')}>
          <Tag size={16} /> {isTamil ? 'சலுகைகள்' : 'Buyer Offers'}
          {pendingCount > 0 && <span className="fb-tab-pill">{pendingCount}</span>}
        </button>
      </div>

      {/* TAB 1: LOCATION-BASED BUYER DISCOVERY */}
      {activeTab === 'recommended' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="agri-card" style={{ padding: '16px 18px' }}>
            <div className="agri-form-grid-2">
              <AgriFormField label={isTamil ? '1. உங்கள் பயிரைத் தேர்ந்தெடுக்கவும்' : '1. Select Your Active Crop'}>
                <select value={selectedCropId} onChange={(e) => setSelectedCropId(e.target.value)}>
                  {myCrops.length === 0 && (
                    <option value="">{isTamil ? 'செயலில் உள்ள பயிர் இல்லை' : 'No active crops listed'}</option>
                  )}
                  {myCrops.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.cropName} ({c.availableQuantity} {c.unit} @ ₹{c.price}/{c.unit})
                    </option>
                  ))}
                </select>
              </AgriFormField>

              <AgriFormField label={isTamil ? 'தேடல் தூரம் (Search Radius)' : 'Search Radius'}>
                <select value={radiusKm} onChange={(e) => setRadiusKm(e.target.value)}>
                  <option value="25">{isTamil ? '25 கி.மீ சுற்றளவு' : 'Within 25 km'}</option>
                  <option value="50">{isTamil ? '50 கி.மீ சுற்றளவு' : 'Within 50 km'}</option>
                  <option value="150">{isTamil ? '150 கி.மீ சுற்றளவு' : 'Within 150 km'}</option>
                  <option value="500">{isTamil ? 'தமிழ்நாடு முழுவதும்' : 'All Tamil Nadu'}</option>
                </select>
              </AgriFormField>
            </div>
          </div>

          {anyExpanded && (
            <div className="agri-alert agri-alert-warn" style={{ marginBottom: 0 }}>
              <Info size={16} />
              <span>
                {isTamil
                  ? `குறிப்பிட்ட ${radiusKm} கி.மீ சுற்றளவில் வாங்குபவர்கள் குறைவாக உள்ளதால், அருகிலுள்ள பிற மாவட்ட வாங்குபவர்களும் காட்டப்படுகின்றனர்.`
                  : `Few matches found within ${radiusKm} km, so nearby buyers in an expanded radius are shown.`}
              </span>
            </div>
          )}

          {recError && <div className="agri-alert agri-alert-error"><AlertCircle size={18} /><span>{recError}</span></div>}

          {recLoading ? (
            <div className="agri-loading-state"><p>{isTamil ? 'பொருந்தும் வாங்குபவர்கள் தேடப்படுகிறார்கள்...' : 'Finding nearby buyers matching your crop...'}</p></div>
          ) : recommendedList.length === 0 ? (
            <div className="agri-empty-state">
              <Building2 size={40} color="#668343" />
              <h3>{isTamil ? 'இந்த பயிருக்குப் பொருந்தும் வாங்குபவர்கள் இல்லை' : 'No Matching Buyers Found'}</h3>
              <p>
                {isTamil
                  ? 'தற்போது உங்கள் பயிரைத் தேடும் வாங்குபவர்கள் இல்லை. அனைத்து வாங்குபவர்களையும் பார்க்கவும் அல்லது பிறகு முயற்சிக்கவும்.'
                  : 'No active buyer requirements currently match your selected crop. You can check Browse All Buyers or try again later.'}
              </p>
              <button type="button" className="agri-btn-secondary" onClick={() => setActiveTab('browse')}>
                {isTamil ? 'அனைத்து வாங்குபவர்களையும் பார்' : 'Browse All Buyers'}
              </button>
            </div>
          ) : (
            <div className="fb-cards-grid">
              {recommendedList.map((buyer, idx) => {
                const existing = getExistingOfferForRequirement(buyer.id, buyer.buyerId)
                return (
                  <div className="fb-buyer-card" key={buyer.id || idx}>
                    <div className="fb-card-header">
                      <div>
                        <span className="fb-category-tag"><Building2 size={12} /> {buyer.buyerType}</span>
                        <h3 className="fb-buyer-name">{buyer.name}</h3>
                      </div>
                      {existing && (
                        <span className="fb-match-badge" style={{ background: '#F1E8D2', color: '#294B2D' }}>
                          {isTamil ? `சலுகை: ${existing.status}` : `Offer: ${existing.status}`}
                        </span>
                      )}
                    </div>

                    <div className="fb-location-row">
                      <MapPin size={15} color="#668343" />
                      <span>{buyer.location}</span>
                      {buyer.distance > 0 && <span>• <strong>{buyer.distance} km</strong></span>}
                    </div>

                    <div className="fb-demand-row">
                      <div className="fb-demand-cell">
                        <span>{isTamil ? 'தேவைப்படும் பயிர்' : 'Crop Needed'}</span>
                        <strong>{buyer.crop}</strong>
                      </div>
                      <div className="fb-demand-cell">
                        <span>{isTamil ? 'அளவு' : 'Required Qty'}</span>
                        <strong>{Number(buyer.quantity).toLocaleString('en-IN')} kg</strong>
                      </div>
                      <div className="fb-demand-cell">
                        <span>{isTamil ? 'உத்தேச விலை' : 'Indicative Price'}</span>
                        <strong className="price">₹{buyer.price}/kg</strong>
                      </div>
                    </div>

                    <div style={{ fontSize: '12px', color: '#92400E', background: '#FFFBEB', padding: '6px 10px', borderRadius: '6px' }}>
                      {isTamil ? 'உத்தேசத் தேவை விலை மட்டுமே (உறுதியான சலுகை அல்ல).' : 'Indicative price only — not a confirmed buyer offer.'}
                    </div>

                    <button type="button" className="agri-btn-primary" style={{ width: '100%', marginTop: 'auto' }} onClick={() => openOfferModal(buyer)}>
                      <Send size={15} /> {isTamil ? 'வாங்குபவரைத் தேர்ந்தெடுத்து சலுகை அனுப்பு' : 'Select Buyer & Send Offer'}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BROWSE ALL BUYERS */}
      {activeTab === 'browse' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="agri-card" style={{ padding: '16px' }}>
            <div className="agri-form-grid-2">
              <AgriFormField label={isTamil ? 'பயிர் அல்லது வாங்குபவர்' : 'Search Crop or Buyer'}>
                <input
                  type="text"
                  placeholder={isTamil ? 'பயிர் அல்லது வாங்குபவர்...' : 'Search crop or buyer...'}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </AgriFormField>
              <AgriFormField label={isTamil ? 'மாவட்டம்' : 'District'}>
                <select value={selectedDistrict} onChange={(e) => setSelectedDistrict(e.target.value)}>
                  {TAMIL_NADU_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </AgriFormField>
            </div>
            <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="agri-btn-primary" onClick={fetchAllReqs}>
                <Search size={14} /> {isTamil ? 'தேடு' : 'Search Buyers'}
              </button>
            </div>
          </div>

          {browseError && <div className="agri-alert agri-alert-error"><AlertCircle size={18} /><span>{browseError}</span></div>}

          {browseLoading ? (
            <div className="agri-loading-state"><p>{isTamil ? 'தேவைகள் ஏற்றப்படுகின்றன...' : 'Loading buyer requirements...'}</p></div>
          ) : allRequirements.length === 0 ? (
            <div className="agri-empty-state"><Search size={36} color="#668343" /><p>{isTamil ? 'வாங்குபவர் தேவைகள் எதுவும் இல்லை.' : 'No buyer requirements found.'}</p></div>
          ) : (
            <div className="fb-cards-grid">
              {allRequirements.map((item, idx) => (
                <div className="fb-buyer-card" key={item.id || idx}>
                  <div className="fb-card-header">
                    <div>
                      <span className="fb-category-tag"><Building2 size={12} /> {item.buyerType}</span>
                      <h3 className="fb-buyer-name">{item.businessName}</h3>
                    </div>
                  </div>
                  <div className="fb-location-row"><MapPin size={14} color="#668343" /> <span>{item.district}</span></div>
                  <div className="fb-demand-row">
                    <div className="fb-demand-cell"><span>{isTamil ? 'பயிர்' : 'Crop'}</span><strong>{item.crop}</strong></div>
                    <div className="fb-demand-cell"><span>{isTamil ? 'அளவு' : 'Qty'}</span><strong>{item.quantity} kg</strong></div>
                    <div className="fb-demand-cell"><span>{isTamil ? 'உத்தேச விலை' : 'Indicative Rate'}</span><strong className="price">₹{item.price}/kg</strong></div>
                  </div>
                  <button type="button" className="agri-btn-primary" style={{ width: '100%', marginTop: 'auto' }} onClick={() => openOfferModal(item)}>
                    <Send size={15} /> {isTamil ? 'வாங்குபவரைத் தேர்ந்தெடுத்து சலுகை அனுப்பு' : 'Select Buyer & Send Offer'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: OFFERS */}
      {activeTab === 'offers' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {offersError && <div className="agri-alert agri-alert-error"><AlertCircle size={18} /><span>{offersError}</span></div>}

          {offersLoading ? (
            <div className="agri-loading-state"><p>{isTamil ? 'சலுகைகள் ஏற்றப்படுகின்றன...' : 'Loading offers...'}</p></div>
          ) : offers.length === 0 ? (
            <div className="agri-empty-state">
              <Tag size={40} color="#668343" />
              <h3>{isTamil ? 'சலுகைகள் ஏதுமில்லை' : 'No Offers Yet'}</h3>
              <p>{isTamil ? 'நீங்கள் அனுப்பிய சலுகைகள் மற்றும் வாங்குபவர் சலுகைகள் இங்கே தோன்றும்.' : 'Sent selling offers and incoming buyer offers will appear here.'}</p>
            </div>
          ) : (
            <div className="bo-grid">
              {offers.map((offer) => {
                const isSentByFarmer = offer.senderRole === 'farmer'
                const canRespond = (offer.status === 'Pending' && !isSentByFarmer) || (offer.status === 'Countered' && offer.senderRole === 'buyer')
                return (
                  <div className="bo-card" key={offer.id}>
                    <div className="bo-card-head">
                      <div>
                        <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#668343' }}>
                          {isSentByFarmer ? (isTamil ? 'நீங்கள் அனுப்பியது' : 'Sent by You') : (isTamil ? 'வாங்குபவரிடமிருந்து வந்தது' : 'Buyer Offer')}
                        </span>
                        <h2 className="bo-buyer-name"><Building2 size={17} color="#294B2D" /><span>{offer.buyer}</span></h2>
                      </div>
                      <span className={`bo-status ${(offer.status || 'pending').toLowerCase()}`}>{offer.status}</span>
                    </div>

                    <div className="bo-details-list">
                      <div className="bo-detail-row"><span className="bo-detail-label"><Sprout size={14} /> {isTamil ? 'பயிர்' : 'Crop'}</span><span className="bo-detail-val">{offer.crop}</span></div>
                      <div className="bo-detail-row"><span className="bo-detail-label"><Scale size={14} /> {isTamil ? 'அளவு' : 'Quantity'}</span><span className="bo-detail-val">{offer.quantity} kg</span></div>
                      <div className="bo-detail-row"><span className="bo-detail-label"><IndianRupee size={14} /> {isTamil ? 'விலை' : 'Price'}</span><span className="bo-detail-val">₹{offer.price} / kg</span></div>
                    </div>

                    <div className="bo-calc-summary">
                      <div className="bo-calc-total">
                        <span>{isTamil ? 'மொத்த சலுகைத் தொகை' : 'Offer Total Value'}</span>
                        <strong>₹{Number(offer.gross).toLocaleString('en-IN')}</strong>
                      </div>
                    </div>

                    {canRespond && (
                      <div className="bo-actions">
                        <button type="button" className="bo-btn-accept" onClick={() => handleOfferDecision(offer.id, 'Accepted')}>
                          <CheckCircle2 size={15} /> {isTamil ? 'ஏற்கவும்' : 'Accept'}
                        </button>
                        <button type="button" className="bo-btn-reject" onClick={() => handleOfferDecision(offer.id, 'Rejected')}>
                          <XCircle size={15} /> {isTamil ? 'நிராகரி' : 'Reject'}
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Buyer Selection Modal — Shows Buyer Pickup/Delivery Preference ONLY Here */}
      {selectedBuyer && (
        <div className="modal-overlay" onClick={() => setSelectedBuyer(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                <Send size={18} />{' '}
                {offerStep === 1
                  ? (isTamil ? 'விற்பனை சலுகை & விநியோக விவரம்' : 'Send Offer & Buyer Arrangement')
                  : (isTamil ? 'சலுகையைச் சரிபார்க்கவும்' : 'Review & Send Offer')}
              </h3>
              <button className="modal-close" onClick={() => setSelectedBuyer(null)}><X size={18} /></button>
            </div>

            {offerStep === 1 ? (
              <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ background: '#F1E8D2', padding: '12px', borderRadius: '8px', fontSize: '13.5px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <strong>{selectedBuyer.name || selectedBuyer.businessName} • {selectedBuyer.crop}</strong>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#294B2D' }}>
                    <Truck size={14} /> {isTamil ? 'வாங்குபவர் விநியோக விருப்பம்:' : 'Buyer Delivery Preference:'}{' '}
                    <strong>{selectedBuyer.deliveryPreference || 'Pickup or Delivery'}</strong>
                  </span>
                  {selectedBuyer.requiredDate && (
                    <span style={{ fontSize: '12.5px', color: '#52634F' }}>
                      {isTamil ? 'தேவைப்படும் தேதி:' : 'Needed by:'} {selectedBuyer.requiredDate}
                    </span>
                  )}
                </div>

                <AgriFormField label={isTamil ? 'வழங்கக்கூடிய அளவு (kg)' : 'Quantity to Supply (kg)'} required>
                  <input type="number" min="1" step="any" value={proposalQty} onChange={(e) => setProposalQty(e.target.value)} required />
                </AgriFormField>

                <AgriFormField label={isTamil ? 'உங்கள் விலை (₹ / kg)' : 'Your Proposed Price (₹ / kg)'} required>
                  <input type="number" min="1" step="any" value={proposalPrice} onChange={(e) => setProposalPrice(e.target.value)} required />
                </AgriFormField>

                <AgriFormField label={isTamil ? 'விநியோகம் / பயிர் குறிப்பு (விருப்பம்)' : 'Note / Pickup Arrangement (Optional)'}>
                  <textarea rows={2} value={proposalNote} onChange={(e) => setProposalNote(e.target.value)} placeholder={isTamil ? 'எ.கா. பண்ணையில் இருந்து எடுத்துக்கொள்ளலாம்' : 'e.g. Ready for farm pickup tomorrow morning'} />
                </AgriFormField>

                <div className="modal-footer">
                  <button type="button" className="agri-btn-secondary" onClick={() => setSelectedBuyer(null)}>{isTamil ? 'ரத்து' : 'Cancel'}</button>
                  <button
                    type="button"
                    className="agri-btn-primary"
                    onClick={() => {
                      if (Number(proposalQty) <= 0 || Number(proposalPrice) <= 0) {
                        alert(isTamil ? 'சரியான அளவு மற்றும் விலையை உள்ளிடவும்.' : 'Enter valid quantity and price.')
                        return
                      }
                      setOfferStep(2)
                    }}
                  >
                    {isTamil ? 'மதிப்பாய்வு' : 'Review Offer'} <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ background: '#F1E8D2', padding: '14px', borderRadius: '10px', display: 'grid', gap: '6px', fontSize: '14px' }}>
                  <div><strong>{isTamil ? 'வாங்குபவர்:' : 'Buyer:'}</strong> {selectedBuyer.name || selectedBuyer.businessName}</div>
                  <div><strong>{isTamil ? 'பயிர் & அளவு:' : 'Crop & Quantity:'}</strong> {selectedBuyer.crop} • {proposalQty} kg</div>
                  <div><strong>{isTamil ? 'உங்கள் விலை:' : 'Your Price:'}</strong> ₹{proposalPrice} / kg</div>
                  <div><strong>{isTamil ? 'விநியோக விருப்பம்:' : 'Arrangement:'}</strong> {selectedBuyer.deliveryPreference || 'Pickup or Delivery'}</div>
                  <div style={{ color: '#294B2D', fontWeight: 800 }}>
                    {isTamil ? 'மொத்த சலுகைத் தொகை:' : 'Offer Value:'} ₹{Math.round((Number(proposalQty) || 0) * (Number(proposalPrice) || 0)).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="agri-btn-secondary" onClick={() => setOfferStep(1)}>
                    <ArrowLeft size={14} /> {isTamil ? 'திருத்து' : 'Edit'}
                  </button>
                  <button type="button" className="agri-btn-primary" onClick={handleSubmitOffer} disabled={submittingOffer}>
                    <Send size={14} /> {submittingOffer ? '...' : (isTamil ? 'சலுகையை அனுப்பு' : 'Send Offer')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default FindBuyers
