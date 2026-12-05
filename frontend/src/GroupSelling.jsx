import React, { useState, useEffect } from 'react'
import './GroupSelling.css'
import { getGroupDeals, joinGroupDeal, createGroupDeal } from './api'
import {
  Users,
  PlusCircle,
  TrendingUp,
  CheckCircle2,
  Layers,
  Scale,
  IndianRupee,
  Calendar,
  Sparkles,
  ArrowRight,
  Info
} from 'lucide-react'

function GroupSelling({ language, onBack, hideHeader = false }) {
  const isTamil = language === 'ta'
  const [pools, setPools] = useState([])
  const [loading, setLoading] = useState(false)
  const [joiningPool, setJoiningPool] = useState(null)
  const [joinQty, setJoinQty] = useState('')
  const [joiningLoading, setJoiningLoading] = useState(false)

  // Create Pool State
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newCrop, setNewCrop] = useState('Tomato')
  const [newTargetQty, setNewTargetQty] = useState('5000')
  const [newPrice, setNewPrice] = useState('32')
  const [creatingLoading, setCreatingLoading] = useState(false)

  const t = {
    title: isTamil ? 'விவசாயிகள் குழு விற்பனை' : 'Farmer Group Selling',
    subtitle: isTamil
      ? 'விளைபொருட்களை ஒன்றிணைத்து பெரிய வாங்குபவர்களிடம் அதிக விலைக்கு விற்று மொத்த போக்குவரத்து செலவை மிச்சப்படுத்துங்கள்.'
      : 'Combine crop quantities with fellow farmers to fulfill bulk wholesale contracts at premium rates.',
    back: isTamil ? 'முகப்புக்குச் செல்ல' : 'Back to Dashboard',
    createBtn: isTamil ? 'புதிய விற்பனைக் குழு தொடங்கு' : 'Start New Selling Pool',
    activePools: isTamil ? 'செயலில் உள்ள குழுக்கள்' : 'Active Selling Pools',
    targetQty: isTamil ? 'இலக்கு அளவு' : 'Target Volume',
    pooledQty: isTamil ? 'இதுவரை இணைந்த அளவு' : 'Currently Pooled',
    targetPrice: isTamil ? 'நிர்ணயிக்கப்பட்ட விலை' : 'Offered Rate',
    joinBtn: isTamil ? 'குழுவில் இணையவும்' : 'Join Pool',
    progress: isTamil ? 'முன்னேற்றம்' : 'Progress',
    noPools: isTamil ? 'தற்போது செயலில் உள்ள குழுக்கள் இல்லை. நீங்கள் புதிய குழுவைத் தொடங்கலாம்!' : 'No active selling pools right now. You can create the first pool!',
    joinModalTitle: isTamil ? 'குழுவில் இணைய விளைபொருள் அளவு' : 'Enter Quantity to Pool',
    enterQty: isTamil ? 'நீங்கள் பங்களிக்க விரும்பும் அளவு (கிலோ):' : 'Enter Quantity You Wish to Contribute (kg):',
    confirmJoin: isTamil ? 'இணைவதை உறுதிப்படுத்து' : 'Confirm Join',
    cancel: isTamil ? 'ரத்து' : 'Cancel',
    createTitle: isTamil ? 'புதிய விற்பனைக் குழுவை உருவாக்கு' : 'Create Group Selling Pool',
    poolTitleLabel: isTamil ? 'குழுவின் தலைப்பு / நோக்கம்' : 'Pool Title / Destination',
    cropLabel: isTamil ? 'பயிரின் பெயர்' : 'Crop Name',
    targetQtyLabel: isTamil ? 'இலக்கு மொத்த அளவு (கிலோ)' : 'Target Total Volume (kg)',
    priceLabel: isTamil ? 'எதிர்பார்க்கும் விலை (₹ / கிலோ)' : 'Target Price (₹ / kg)',
    submitCreate: isTamil ? 'குழுவை வெளியிடு' : 'Publish Pool',
    benefitsTitle: isTamil ? 'குழு விற்பனையின் நன்மைகள்' : 'Why Sell in Groups?',
    benefit1: isTamil ? 'மொத்த கொள்முதல் செய்யும் நிறுவனங்கள் மற்றும் சூப்பர் மார்க்கெட்களுக்கு நேரடியாக வழங்கலாம்.' : 'Fulfill bulk orders for major supermarket chains and institutional buyers.',
    benefit2: isTamil ? 'வாடகை லாரி செலவை பல விவசாயிகள் பகிர்வதால் போக்குவரத்து செலவு 40% வரை குறையும்.' : 'Share truck transport costs, saving up to 40% in logistics expense.',
    benefit3: isTamil ? 'சிறு விவசாயிகளுக்கும் பெரிய மொத்த விற்பனை விலையும் உத்தரவாதமும் கிடைக்கும்.' : 'Smallholder farmers achieve wholesale market bargaining power.'
  }

  const fetchPools = async () => {
    setLoading(true)
    try {
      const data = await getGroupDeals('selling_pool')
      if (Array.isArray(data)) {
        setPools(data)
      }
    } catch (err) {
      console.warn('Error fetching group deals:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPools()
  }, [])

  const handleJoinSubmit = async (e) => {
    e.preventDefault()
    if (!joinQty || Number(joinQty) <= 0) {
      alert(isTamil ? 'சரியான அளவை உள்ளிடவும்.' : 'Please enter a valid positive quantity.')
      return
    }

    setJoiningLoading(true)
    try {
      await joinGroupDeal(joiningPool.group_id || joiningPool.deal_id, Number(joinQty))
      alert(isTamil ? 'குழுவில் வெற்றிகரமாக இணைந்தீர்கள்!' : 'Successfully pooled your crop with the group!')
      setJoiningPool(null)
      setJoinQty('')
      fetchPools()
    } catch (err) {
      alert(err.message || 'Failed to join group deal.')
    } finally {
      setJoiningLoading(false)
    }
  }

  const handleCreateSubmit = async (e) => {
    e.preventDefault()
    if (!newTitle.trim() || Number(newTargetQty) <= 0 || Number(newPrice) <= 0) {
      alert(isTamil ? 'அனைத்து விவரங்களையும் சரியாக உள்ளிடவும்.' : 'Please fill all fields with valid positive numbers.')
      return
    }

    setCreatingLoading(true)
    try {
      await createGroupDeal({
        deal_type: 'selling_pool',
        title: newTitle.trim(),
        crop_name: newCrop.trim(),
        target_quantity: Number(newTargetQty),
        target_price: Number(newPrice)
      })
      alert(isTamil ? 'புதிய விற்பனைக் குழு உருவாக்கப்பட்டது!' : 'Group selling pool created successfully!')
      setShowCreateModal(false)
      setNewTitle('')
      fetchPools()
    } catch (err) {
      alert(err.message || 'Failed to create group selling pool.')
    } finally {
      setCreatingLoading(false)
    }
  }

  return (
    <div className="group-selling-container">
      {/* Header */}
      {!hideHeader ? (
        <div className="group-selling-header">
          <div>
            <h1 className="group-selling-title">
              <Users className="title-icon" size={28} />
              {t.title}
            </h1>
            <p className="group-selling-subtitle">{t.subtitle}</p>
          </div>
          <div className="header-actions">
            {onBack && (
              <button className="btn-back" onClick={onBack}>
                {t.back}
              </button>
            )}
            <button
              className="btn-create-pool"
              onClick={() => setShowCreateModal(true)}
            >
              <PlusCircle size={18} />
              {t.createBtn}
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
          <button
            type="button"
            className="agri-btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            <PlusCircle size={18} />
            {t.createBtn}
          </button>
        </div>
      )}

      {/* Value Proposition Cards */}
      <div className="benefits-banner">
        <div className="benefits-header">
          <Sparkles size={18} className="sparkle-icon" />
          <span>{t.benefitsTitle}</span>
        </div>
        <div className="benefits-grid">
          <div className="benefit-item">
            <CheckCircle2 size={18} className="check-icon" />
            <span>{t.benefit1}</span>
          </div>
          <div className="benefit-item">
            <TrendingUp size={18} className="check-icon" />
            <span>{t.benefit2}</span>
          </div>
          <div className="benefit-item">
            <Layers size={18} className="check-icon" />
            <span>{t.benefit3}</span>
          </div>
        </div>
      </div>

      {/* Pools Grid */}
      <div className="pools-section">
        <h2 className="section-heading">
          <Layers size={20} />
          {t.activePools} ({pools.length})
        </h2>

        {loading ? (
          <div className="loading-state">
            <p>{isTamil ? 'குழுக்கள் ஏற்றப்படுகின்றன...' : 'Loading selling pools...'}</p>
          </div>
        ) : pools.length === 0 ? (
          <div className="empty-pools-card">
            <Info size={40} className="empty-icon" />
            <p>{t.noPools}</p>
            <button
              className="btn-create-pool"
              onClick={() => setShowCreateModal(true)}
            >
              <PlusCircle size={18} />
              {t.createBtn}
            </button>
          </div>
        ) : (
          <div className="pools-grid">
            {pools.map((p) => {
              const target = Number(p.target_quantity) || 1
              const pooled = Number(p.current_quantity) || 0
              const percent = Math.min(100, Math.round((pooled / target) * 100))

              return (
                <div key={p.group_id || p.deal_id} className="pool-card">
                  <div className="pool-card-header">
                    <div>
                      <span className="pool-crop-tag">{p.crop_name}</span>
                      <h3 className="pool-title">{p.title}</h3>
                    </div>
                    <span className={`pool-status ${p.status === 'Completed' ? 'status-completed' : 'status-open'}`}>
                      {p.status || 'Active'}
                    </span>
                  </div>

                  <div className="pool-metrics">
                    <div className="metric-box">
                      <span className="metric-label">{t.targetPrice}</span>
                      <span className="metric-val price">
                        ₹{p.target_price} / kg
                      </span>
                    </div>
                    <div className="metric-box">
                      <span className="metric-label">{t.targetQty}</span>
                      <span className="metric-val">{target.toLocaleString()} kg</span>
                    </div>
                    <div className="metric-box">
                      <span className="metric-label">{t.pooledQty}</span>
                      <span className="metric-val pooled">{pooled.toLocaleString()} kg</span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="pool-progress-container">
                    <div className="progress-labels">
                      <span>{t.progress}</span>
                      <span className="progress-percent">{percent}%</span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${percent}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Join action */}
                  <button
                    className="btn-join-pool"
                    onClick={() => setJoiningPool(p)}
                    disabled={p.status === 'Completed'}
                  >
                    <Users size={16} />
                    {t.joinBtn}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Join Pool Modal */}
      {joiningPool && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-title-row">
              <h3>
                <Users size={20} />
                {t.joinModalTitle}
              </h3>
              <button
                className="modal-close-btn"
                onClick={() => setJoiningPool(null)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleJoinSubmit}>
              <div className="modal-pool-summary">
                <strong>{joiningPool.title}</strong>
                <span>
                  {joiningPool.crop_name} • ₹{joiningPool.target_price}/kg
                </span>
              </div>
              <div className="form-group">
                <label>{t.enterQty}</label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={joinQty}
                  onChange={(e) => setJoinQty(e.target.value)}
                  placeholder="e.g. 500"
                  required
                  autoFocus
                />
              </div>
              <div className="modal-action-row">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setJoiningPool(null)}
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={joiningLoading}
                >
                  {joiningLoading ? '...' : t.confirmJoin}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Pool Modal */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-title-row">
              <h3>
                <PlusCircle size={20} />
                {t.createTitle}
              </h3>
              <button
                className="modal-close-btn"
                onClick={() => setShowCreateModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label>{t.poolTitleLabel}</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Koyambedu Bulk Tomato Consignment"
                  required
                />
              </div>

              <div className="form-group">
                <label>{t.cropLabel}</label>
                <input
                  type="text"
                  value={newCrop}
                  onChange={(e) => setNewCrop(e.target.value)}
                  placeholder="e.g. Tomato, Onion, Potato"
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>{t.targetQtyLabel}</label>
                  <input
                    type="number"
                    min="50"
                    step="any"
                    value={newTargetQty}
                    onChange={(e) => setNewTargetQty(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>{t.priceLabel}</label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="modal-action-row">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={creatingLoading}
                >
                  {creatingLoading ? '...' : t.submitCreate}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default GroupSelling
