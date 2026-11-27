import React, { useState, useEffect } from 'react'
import './FindBuyers.css'
import { getRecommendedBuyers, browseRequirements, makeOffer } from './api'
import {
  Sparkles,
  Search,
  MapPin,
  Truck,
  TrendingUp,
  DollarSign,
  Send,
  Building2,
  Filter,
  CheckCircle2,
  Layers,
  ArrowRight
} from 'lucide-react'

const TAMIL_NADU_DISTRICTS = [
  'All',
  'Ariyalur', 'Chengalpattu', 'Chennai', 'Coimbatore', 'Cuddalore',
  'Dharmapuri', 'Dindigul', 'Erode', 'Kallakurichi', 'Kanchipuram',
  'Kanyakumari', 'Karur', 'Krishnagiri', 'Madurai', 'Mayiladuthurai',
  'Nagapattinam', 'Namakkal', 'Nilgiris', 'Perambalur', 'Pudukkottai',
  'Ramanathapuram', 'Ranipet', 'Salem', 'Sivaganga', 'Tenkasi',
  'Thanjavur', 'Theni', 'Thoothukudi', 'Tiruchirappalli', 'Tirunelveli',
  'Tirupathur', 'Tiruppur', 'Tiruvallur', 'Tiruvannamalai', 'Tiruvarur',
  'Vellore', 'Viluppuram', 'Virudhunagar'
]

function FindBuyers({ language, onBack, onNavigateToOrders }) {
  const isTamil = language === 'ta'
  const [activeTab, setActiveTab] = useState('recommended') // 'recommended' | 'browse'

  // AI Recommended state
  const [recommendedList, setRecommendedList] = useState([])
  const [recLoading, setRecLoading] = useState(false)

  // Browse All state
  const [allRequirements, setAllRequirements] = useState([])
  const [browseLoading, setBrowseLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDistrict, setSelectedDistrict] = useState('All')

  // Proposal modal
  const [selectedBuyer, setSelectedBuyer] = useState(null)
  const [proposalPrice, setProposalPrice] = useState('')
  const [proposalQty, setProposalQty] = useState('')
  const [proposalNote, setProposalNote] = useState('')
  const [submittingOffer, setSubmittingOffer] = useState(false)

  const t = {
    title: isTamil ? 'வாங்குபவர்களைக் கண்டறிதல்' : 'Find Buyers',
    subtitle: isTamil
      ? 'உங்கள் விளைபொருட்களை வாங்கத் தயாராக உள்ள மொத்த மற்றும் சில்லறை வர்த்தகர்கள்.'
      : 'Connect with verified buyers and commercial wholesale purchasers for your crops.',
    tabRecommended: isTamil ? 'பரிந்துரைக்கப்பட்ட வாங்குபவர்கள்' : 'Recommended Buyers',
    tabBrowse: isTamil ? 'அனைத்து வாங்குபவர்களையும் தேடுக' : 'Browse All Buyers',
    searchPlaceholder: isTamil ? 'பயிர் அல்லது வாங்குபவர் பெயர்...' : 'Search crop or buyer business...',
    filterDistrict: isTamil ? 'மாவட்டம்' : 'District',
    allDistricts: isTamil ? 'அனைத்து மாவட்டங்கள்' : 'All Districts',
    crop: isTamil ? 'விளைபொருள்' : 'Crop',
    quantity: isTamil ? 'தேவைப்படும் அளவு' : 'Required Quantity',
    offeredPrice: isTamil ? 'வாங்குபவர் விலை' : 'Buyer Price',
    distance: isTamil ? 'தூரம்' : 'Distance',
    transport: isTamil ? 'மதிப்பிடப்பட்ட போக்குவரத்து' : 'Estimated Freight',
    otherExpenses: isTamil ? 'ஏற்று கூலி / இதர' : 'Handling & Packaging',
    netReturn: isTamil ? 'நிகர விற்பனை வருவாய்' : 'Estimated Net Return',
    sendOffer: isTamil ? 'சலுகை அனுப்பு' : 'Send Offer',
    sendProposalTitle: isTamil ? 'விற்பனை சலுகை சமர்ப்பித்தல்' : 'Submit Sales Proposal',
    myPrice: isTamil ? 'உங்கள் விற்பனை விலை (₹ / கிலோ)' : 'Your Offer Price (₹ / kg)',
    myQty: isTamil ? 'வழங்கக்கூடிய அளவு (கிலோ)' : 'Quantity to Supply (kg)',
    note: isTamil ? 'கூடுதல் குறிப்பு' : 'Message to Buyer',
    cancel: isTamil ? 'ரத்து' : 'Cancel',
    submit: isTamil ? 'சலுகையை அனுப்பு' : 'Send Proposal',
    emptyRec: isTamil ? 'தற்போது பொருத்தமான நேரடி பரிந்துரைகள் இல்லை.' : 'No direct matches found. Try browsing all buyers.',
    emptyBrowse: isTamil ? 'வாங்குபவர்களின் தேவைகள் எதுவும் கிடைக்கவில்லை.' : 'No buyer requirements found for this search.',
    whyRecommended: isTamil ? 'ஏன் இந்த வாங்குபவர்?' : 'Why Recommended?',
    successOffer: isTamil ? 'சலுகை வெற்றிகரமாக அனுப்பப்பட்டது! வாங்குபவர் ஏற்றுக்கொண்டவுடன் ஆர்டர் உருவாகும்.' : 'Offer sent successfully! The buyer has been notified.',
    freeChoiceNote: isTamil
      ? 'விவசாயிகள் தங்கள் விருப்பப்படி எந்த வாங்குபவரையும் தேர்வு செய்யலாம். போக்குவரத்து தூரம் மற்றும் நிகர வருவாய் அடிப்படையிலான தகவல்கள் முடிவெடுக்க உதவுகின்றன.'
      : 'Farmers are completely free to choose any buyer. Distance, freight, and net return estimates are provided to guide profitable decisions.'
  }

  // Fetch Recommended Buyers
  const fetchRecommended = async () => {
    setRecLoading(true)
    try {
      const data = await getRecommendedBuyers()
      if (Array.isArray(data)) setRecommendedList(data)
    } catch (err) {
      console.warn('Error fetching recommended buyers:', err)
    } finally {
      setRecLoading(false)
    }
  }

  // Fetch All Requirements
  const fetchAllReqs = async () => {
    setBrowseLoading(true)
    try {
      const filters = {}
      if (searchTerm.trim()) filters.search = searchTerm.trim()
      if (selectedDistrict && selectedDistrict !== 'All') filters.district = selectedDistrict
      const data = await browseRequirements(filters)
      if (Array.isArray(data)) setAllRequirements(data)
    } catch (err) {
      console.warn('Error browsing requirements:', err)
    } finally {
      setBrowseLoading(false)
    }
  }

  useEffect(() => {
    fetchRecommended()
  }, [])

  useEffect(() => {
    if (activeTab === 'browse') {
      fetchAllReqs()
    }
  }, [activeTab, selectedDistrict])

  const handleOpenProposal = (item) => {
    setSelectedBuyer(item)
    setProposalPrice(item.price || item.expectedPrice || '')
    setProposalQty(item.quantity || '')
    setProposalNote('')
  }

  const handleSubmitProposal = async (e) => {
    e.preventDefault()
    if (!selectedBuyer || Number(proposalPrice) <= 0 || Number(proposalQty) <= 0) {
      alert(isTamil ? 'சரியான விலை மற்றும் அளவை உள்ளிடவும்.' : 'Please enter valid price and quantity.')
      return
    }

    setSubmittingOffer(true)
    try {
      await makeOffer({
        requirement_id: selectedBuyer.id,
        buyer_id: selectedBuyer.buyerId,
        offered_price: Number(proposalPrice),
        quantity: Number(proposalQty),
        transport_cost: selectedBuyer.transport || 0,
        other_cost: selectedBuyer.other || 0,
        message: proposalNote.trim() || `Offer from farmer for ${selectedBuyer.crop}`
      })
      alert(t.successOffer)
      setSelectedBuyer(null)
    } catch (err) {
      alert(err.message || 'Failed to submit proposal.')
    } finally {
      setSubmittingOffer(false)
    }
  }

  return (
    <div className="find-buyers-page">
      <div className="find-buyers-header">
        <div>
          <h2>{t.title}</h2>
          <p>{t.subtitle}</p>
        </div>
      </div>

      <div className="find-buyers-note-box">
        <Sparkles size={18} className="note-icon" />
        <span>{t.freeChoiceNote}</span>
      </div>

      {/* Discovery Mode Switcher */}
      <div className="find-buyers-tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'recommended' ? 'active' : ''}`}
          onClick={() => setActiveTab('recommended')}
        >
          <Sparkles size={16} />
          {t.tabRecommended}
          {recommendedList.length > 0 && <span className="tab-pill">{recommendedList.length}</span>}
        </button>

        <button
          type="button"
          className={`tab-btn ${activeTab === 'browse' ? 'active' : ''}`}
          onClick={() => setActiveTab('browse')}
        >
          <Search size={16} />
          {t.tabBrowse}
        </button>
      </div>

      {/* TAB 1: AI Recommended Buyers */}
      {activeTab === 'recommended' && (
        <div className="recommended-section">
          {recLoading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>{isTamil ? 'பொருத்தமான வாங்குபவர்கள் மதிப்பிடப்படுகிறார்கள்...' : 'Analyzing best matching buyers...'}</p>
            </div>
          ) : recommendedList.length === 0 ? (
            <div className="empty-state-card">
              <Building2 size={44} />
              <p>{t.emptyRec}</p>
              <button type="button" className="action-btn" onClick={() => setActiveTab('browse')}>
                {t.tabBrowse}
              </button>
            </div>
          ) : (
            <div className="buyers-cards-grid">
              {recommendedList.map((buyer, idx) => (
                <div className="buyer-match-card" key={buyer.id || idx}>
                  <div className="buyer-match-header">
                    <div>
                      <span className="buyer-category-tag">
                        <Building2 size={13} /> {buyer.buyerType || 'Wholesale Buyer'}
                      </span>
                      <h3>{buyer.name}</h3>
                    </div>
                    {buyer.cropMatch && (
                      <span className="crop-match-badge">
                        <CheckCircle2 size={13} /> {isTamil ? 'பயிர் பொருத்தம்' : 'Crop Match'}
                      </span>
                    )}
                  </div>

                  <div className="buyer-loc-row">
                    <MapPin size={15} />
                    <span>{buyer.location}</span>
                    <span className="dot-sep">•</span>
                    <span>{buyer.distance} km</span>
                  </div>

                  <div className="buyer-demand-box">
                    <div className="demand-item">
                      <span className="label">{t.crop}</span>
                      <strong className="val">{buyer.crop}</strong>
                    </div>
                    <div className="demand-item">
                      <span className="label">{t.quantity}</span>
                      <strong className="val">{buyer.quantity} kg</strong>
                    </div>
                    <div className="demand-item">
                      <span className="label">{t.offeredPrice}</span>
                      <strong className="val price-val">₹{buyer.price}/kg</strong>
                    </div>
                  </div>

                  {/* Profit breakdown */}
                  <div className="profit-breakdown-card">
                    <div className="profit-row">
                      <span><Truck size={14} /> {t.transport}</span>
                      <span>- ₹{buyer.transport}</span>
                    </div>
                    {buyer.other > 0 && (
                      <div className="profit-row">
                        <span><Layers size={14} /> {t.otherExpenses}</span>
                        <span>- ₹{buyer.other}</span>
                      </div>
                    )}
                    <div className="profit-row total-net-row">
                      <span><TrendingUp size={15} /> {t.netReturn}</span>
                      <strong className="net-number">₹{Number(buyer.netReturn).toLocaleString('en-IN')}</strong>
                    </div>
                  </div>

                  {/* Why Recommended Explanation */}
                  <div className="why-recommended-box">
                    <strong>{t.whyRecommended}</strong>
                    <p>{isTamil ? buyer.reason_ta || buyer.reason : buyer.reason_en || buyer.reason}</p>
                  </div>

                  <button
                    type="button"
                    className="send-offer-btn"
                    onClick={() => handleOpenProposal(buyer)}
                  >
                    <Send size={15} /> {t.sendOffer}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Browse All Buyers */}
      {activeTab === 'browse' && (
        <div className="browse-section">
          <div className="browse-filter-bar">
            <div className="search-input-wrap">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                placeholder={t.searchPlaceholder}
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && fetchAllReqs()}
              />
            </div>

            <div className="filter-select-wrap">
              <Filter size={16} className="filter-icon" />
              <select
                value={selectedDistrict}
                onChange={e => setSelectedDistrict(e.target.value)}
              >
                {TAMIL_NADU_DISTRICTS.map(d => (
                  <option key={d} value={d}>
                    {d === 'All' ? t.allDistricts : d}
                  </option>
                ))}
              </select>
            </div>

            <button type="button" className="filter-apply-btn" onClick={fetchAllReqs}>
              {isTamil ? 'தேடு' : 'Search'}
            </button>
          </div>

          {browseLoading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>{isTamil ? 'வாங்குபவர் தேவைகள் ஏற்றப்படுகின்றன...' : 'Loading buyer requirements...'}</p>
            </div>
          ) : allRequirements.length === 0 ? (
            <div className="empty-state-card">
              <Search size={44} />
              <p>{t.emptyBrowse}</p>
            </div>
          ) : (
            <div className="buyers-cards-grid">
              {allRequirements.map(item => (
                <div className="buyer-match-card" key={item.id}>
                  <div className="buyer-match-header">
                    <div>
                      <span className="buyer-category-tag">
                        <Building2 size={13} /> {item.buyerType}
                      </span>
                      <h3>{item.businessName}</h3>
                    </div>
                  </div>

                  <div className="buyer-loc-row">
                    <MapPin size={15} />
                    <span>{item.location || item.district}</span>
                    <span className="dot-sep">•</span>
                    <span>{item.district}</span>
                  </div>

                  <div className="buyer-demand-box">
                    <div className="demand-item">
                      <span className="label">{t.crop}</span>
                      <strong className="val">{item.crop} {item.variety ? `(${item.variety})` : ''}</strong>
                    </div>
                    <div className="demand-item">
                      <span className="label">{t.quantity}</span>
                      <strong className="val">{item.quantity} kg</strong>
                    </div>
                    <div className="demand-item">
                      <span className="label">{t.offeredPrice}</span>
                      <strong className="val price-val">₹{item.price}/kg</strong>
                    </div>
                  </div>

                  {item.notes && (
                    <div className="buyer-notes-box">
                      <small>{item.notes}</small>
                    </div>
                  )}

                  <button
                    type="button"
                    className="send-offer-btn"
                    onClick={() => handleOpenProposal(item)}
                  >
                    <Send size={15} /> {t.sendOffer}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Proposal Modal */}
      {selectedBuyer && (
        <div className="proposal-modal-overlay" onClick={() => setSelectedBuyer(null)}>
          <div className="proposal-modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{t.sendProposalTitle}</h3>
              <p>{selectedBuyer.businessName || selectedBuyer.name} ({selectedBuyer.crop})</p>
            </div>

            <form onSubmit={handleSubmitProposal}>
              <div className="modal-field">
                <label>{t.myPrice} *</label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  value={proposalPrice}
                  onChange={e => setProposalPrice(e.target.value)}
                  required
                />
              </div>

              <div className="modal-field">
                <label>{t.myQty} *</label>
                <input
                  type="number"
                  min="1"
                  value={proposalQty}
                  onChange={e => setProposalQty(e.target.value)}
                  required
                />
              </div>

              {Number(proposalPrice) > 0 && Number(proposalQty) > 0 && (
                <div className="modal-calc-preview">
                  <div className="calc-line">
                    <span>{isTamil ? 'மொத்த மதிப்பு' : 'Gross Value'}:</span>
                    <strong>₹{(Number(proposalPrice) * Number(proposalQty)).toLocaleString('en-IN')}</strong>
                  </div>
                </div>
              )}

              <div className="modal-field">
                <label>{t.note}</label>
                <textarea
                  rows="2"
                  value={proposalNote}
                  onChange={e => setProposalNote(e.target.value)}
                  placeholder={isTamil ? 'விளைபொருள் தரம் அல்லது விநியோகம் பற்றிய குறிப்பு...' : 'Quality, packing or availability note...'}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setSelectedBuyer(null)}>
                  {t.cancel}
                </button>
                <button type="submit" className="btn-primary" disabled={submittingOffer}>
                  {submittingOffer ? (isTamil ? 'அனுப்பப்படுகிறது...' : 'Sending...') : t.submit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default FindBuyers
