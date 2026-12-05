import React, { useState, useEffect } from 'react'
import './MyCrops.css'
import {
  getMyCrops,
  updateCrop,
  deleteCrop,
  getFarmerUnsoldRecovery,
  applyUnsoldRecovery
} from './api'
import {
  Package,
  Eye,
  Edit2,
  Trash2,
  Sprout,
  AlertTriangle,
  Calendar,
  X,
  Save,
  MoreVertical,
  ArrowRight,
  Clock,
  CheckCircle2
} from 'lucide-react'

function MyCrops({ language, onAddCrop, onFindBuyers }) {
  const isTamil = language === 'ta'

  const [cropsList, setCropsList] = useState([])
  const [recoveryByCropId, setRecoveryByCropId] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeFilter, setActiveFilter] = useState('All')
  const [openMenuId, setOpenMenuId] = useState(null)
  const [expandedRecoveryId, setExpandedRecoveryId] = useState(null)
  const [applyingCropId, setApplyingCropId] = useState(null)

  // Modals
  const [viewingCrop, setViewingCrop] = useState(null)
  const [editingCrop, setEditingCrop] = useState(null)
  const [editSaving, setEditSaving] = useState(false)

  const loadAll = async () => {
    setLoading(true)
    setError('')
    try {
      const [cropsRes, recRes] = await Promise.all([
        getMyCrops(),
        getFarmerUnsoldRecovery().catch(() => ({ at_risk_crops: [] }))
      ])
      const list = Array.isArray(cropsRes) ? cropsRes : []
      setCropsList(list)

      const recMap = {}
      const risks = Array.isArray(recRes?.at_risk_crops) ? recRes.at_risk_crops : []
      risks.forEach((r) => {
        // Deduplicate & only attach to active/unsold crops with remaining stock
        if (!recMap[r.cropId] && Number(r.availableQuantity) > 0) {
          recMap[r.cropId] = r
        }
      })
      setRecoveryByCropId(recMap)
    } catch (err) {
      setError(err.message || (isTamil ? 'பயிர் பட்டியலைப் பெற முடியவில்லை.' : 'Failed to load crop listings.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const getStatusDisplay = (crop) => {
    const s = crop.lifecycleStatus || crop.status || 'Active'
    const map = {
      Active: { ta: 'விற்பனையில் உள்ளது', en: 'Active', color: '#294B2D', bg: '#DCE8B9' },
      'Partially Sold': { ta: 'பகுதி விற்கப்பட்டது', en: 'Partially Sold', color: '#668343', bg: '#F1E8D2' },
      Sold: { ta: 'முழுவதும் விற்கப்பட்டது', en: 'Sold', color: '#1F2937', bg: '#E5E7EB' },
      Expired: { ta: 'விற்பனை தேதி முடிந்தது', en: 'Expired', color: '#B91C1C', bg: '#FEF2F2' },
      'Needs Attention': { ta: 'விற்பனை தேதி நெருங்குகிறது', en: 'Selling Date Approaching', color: '#92400E', bg: '#FFFBEB' }
    }
    return map[s] || map.Active
  }

  const handleDelete = async (crop) => {
    setOpenMenuId(null)
    const ok = window.confirm(
      isTamil
        ? `'${crop.cropName}' பதிவை நிரந்தரமாக நீக்க விரும்புகிறீர்களா?`
        : `Remove '${crop.cropName}' from your crop listings?`
    )
    if (!ok) return
    try {
      await deleteCrop(crop.id)
      loadAll()
    } catch (err) {
      alert(err.message || 'Failed to remove crop listing.')
    }
  }

  const handleQuickQuantityUpdate = async (crop) => {
    setOpenMenuId(null)
    const nextVal = window.prompt(
      isTamil
        ? `${crop.cropName} — புதிய மீதமுள்ள அளவை (${crop.unit}) உள்ளிடவும்:`
        : `Enter updated remaining quantity (${crop.unit}) for ${crop.cropName}:`,
      String(crop.availableQuantity)
    )
    if (nextVal === null) return
    const num = Number(nextVal)
    if (isNaN(num) || num < 0) {
      alert(isTamil ? 'சரியான அளவை உள்ளிடவும்.' : 'Please enter a valid quantity.')
      return
    }
    try {
      await updateCrop(crop.id, { available_quantity: num })
      loadAll()
    } catch (err) {
      alert(err.message || 'Failed to update quantity.')
    }
  }

  const handleQuickPriceUpdate = async (crop) => {
    setOpenMenuId(null)
    const nextVal = window.prompt(
      isTamil
        ? `${crop.cropName} — புதிய விலையை (₹ / ${crop.unit}) உள்ளிடவும்:`
        : `Enter updated selling price (₹ / ${crop.unit}) for ${crop.cropName}:`,
      String(crop.price)
    )
    if (nextVal === null) return
    const num = Number(nextVal)
    if (isNaN(num) || num <= 0) {
      alert(isTamil ? 'சரியான விலையை உள்ளிடவும்.' : 'Please enter a valid positive price.')
      return
    }
    try {
      await updateCrop(crop.id, { price: num })
      loadAll()
    } catch (err) {
      alert(err.message || 'Failed to update price.')
    }
  }

  const handleEditSave = async (e) => {
    e.preventDefault()
    if (!editingCrop.cropName?.trim() || Number(editingCrop.availableQuantity) < 0 || Number(editingCrop.price) <= 0) {
      alert(isTamil ? 'சரியான விவரங்களை உள்ளிடவும்.' : 'Please enter valid details.')
      return
    }
    setEditSaving(true)
    try {
      await updateCrop(editingCrop.id, {
        crop_name: editingCrop.cropName.trim(),
        variety: editingCrop.variety?.trim(),
        available_quantity: Number(editingCrop.availableQuantity),
        price: Number(editingCrop.price),
        available_until: editingCrop.availableUntil || undefined
      })
      setEditingCrop(null)
      loadAll()
    } catch (err) {
      alert(err.message || 'Failed to save changes.')
    } finally {
      setEditSaving(false)
    }
  }

  const handleAcceptSuggestedPrice = async (risk) => {
    if (!risk.suggestedPriceForReview) return
    const ok = window.confirm(
      isTamil
        ? `${risk.cropName} விலையை ₹${risk.suggestedPriceForReview}/${risk.unit} என மாற்ற ஒப்புதல் அளிக்கிறீர்களா?`
        : `Confirm updating ${risk.cropName} price to ₹${risk.suggestedPriceForReview}/${risk.unit}?`
    )
    if (!ok) return
    setApplyingCropId(risk.cropId)
    try {
      await applyUnsoldRecovery(risk.cropId, {
        action: 'update_price',
        new_price: Number(risk.suggestedPriceForReview)
      })
      setExpandedRecoveryId(null)
      loadAll()
    } catch (err) {
      alert(err.message || 'Failed to update price.')
    } finally {
      setApplyingCropId(null)
    }
  }

  const handleExtendAvailability = async (risk) => {
    const nextDate = new Date()
    nextDate.setDate(nextDate.getDate() + 5)
    const defaultDate = nextDate.toISOString().split('T')[0]
    const chosen = window.prompt(
      isTamil
        ? `${risk.cropName} — புதிய கடைசி தேதியை (YYYY-MM-DD) உள்ளிடவும்:`
        : `Enter new availability date (YYYY-MM-DD) for ${risk.cropName}:`,
      defaultDate
    )
    if (!chosen) return
    setApplyingCropId(risk.cropId)
    try {
      await applyUnsoldRecovery(risk.cropId, {
        action: 'extend_date',
        new_available_until: chosen.trim()
      })
      setExpandedRecoveryId(null)
      loadAll()
    } catch (err) {
      alert(err.message || 'Failed to extend availability.')
    } finally {
      setApplyingCropId(null)
    }
  }

  const handleRemoveViaRecovery = async (risk) => {
    const ok = window.confirm(
      isTamil
        ? `${risk.cropName} பதிவை விற்பனையிலிருந்து நீக்க விரும்புகிறீர்களா?`
        : `Remove ${risk.cropName} from active listings?`
    )
    if (!ok) return
    setApplyingCropId(risk.cropId)
    try {
      await applyUnsoldRecovery(risk.cropId, { action: 'remove_listing' })
      setExpandedRecoveryId(null)
      loadAll()
    } catch (err) {
      alert(err.message || 'Failed to remove listing.')
    } finally {
      setApplyingCropId(null)
    }
  }

  const visibleCrops = cropsList.filter((c) => {
    if (c.status === 'Removed') return false
    const st = c.lifecycleStatus || 'Active'
    if (activeFilter === 'All') return true
    return st === activeFilter
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {error && (
        <div className="agri-alert agri-alert-error">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Simple Status Filter & Add Crop CTA */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div className="status-filter-tabs" style={{ marginBottom: 0 }}>
          {[
            { key: 'All', en: 'All Crops', ta: 'அனைத்தும்' },
            { key: 'Active', en: 'Active', ta: 'விற்பனையில்' },
            { key: 'Partially Sold', en: 'Partially Sold', ta: 'பகுதி விற்றவை' },
            { key: 'Sold', en: 'Sold', ta: 'விற்கப்பட்டது' },
            { key: 'Expired', en: 'Expired', ta: 'காலம் முடிந்தது' }
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`filter-tab ${activeFilter === tab.key ? 'active' : ''}`}
              onClick={() => setActiveFilter(tab.key)}
            >
              {isTamil ? tab.ta : tab.en}
            </button>
          ))}
        </div>

        {onAddCrop && (
          <button type="button" className="agri-btn-primary" onClick={onAddCrop}>
            <Sprout size={16} />
            {isTamil ? '+ புதிய பயிர் சேர்க்க' : '+ Add Crop'}
          </button>
        )}
      </div>

      {/* Crop Cards */}
      {loading ? (
        <div className="agri-loading-state">
          <p>{isTamil ? 'உங்கள் பயிர்கள் ஏற்றப்படுகின்றன...' : 'Loading your crop listings...'}</p>
        </div>
      ) : visibleCrops.length === 0 ? (
        <div className="agri-empty-state">
          <Package size={42} color="#668343" />
          <h3>
            {cropsList.length === 0
              ? (isTamil ? 'நீங்கள் இன்னும் எந்தப் பயிரையும் சேர்க்கவில்லை' : 'No Crops Listed Yet')
              : (isTamil ? 'இந்த பிரிவில் பயிர்கள் இல்லை' : 'No Crops in This Status')}
          </h3>
          <p>
            {isTamil
              ? 'நீங்கள் இன்னும் எந்தப் பயிரையும் சேர்க்கவில்லை. வாங்குபவர்களுடன் இணைய உங்கள் முதல் பயிரைச் சேர்க்கவும்.'
              : 'You have not added any crops yet. Add your first crop to connect with buyers.'}
          </p>
          {onAddCrop && (
            <button type="button" className="agri-btn-primary" onClick={onAddCrop}>
              <Sprout size={16} />
              {isTamil ? 'முதல் பயிரைச் சேர்க்க' : 'Add Your First Crop'}
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(335px, 1fr))', gap: '18px' }}>
          {visibleCrops.map((crop) => {
            const stInfo = getStatusDisplay(crop)
            const isInactiveOrSold = crop.lifecycleStatus === 'Sold' || Number(crop.availableQuantity) <= 0
            const recovery = !isInactiveOrSold ? recoveryByCropId[crop.id] : null
            const isRecoveryOpen = expandedRecoveryId === crop.id

            return (
              <div
                key={crop.id}
                className="agri-card"
                style={{ overflow: 'visible', display: 'flex', flexDirection: 'column' }}
              >
                {/* BigBasket/Amazon-style Crop Photo Header */}
                <div style={{ position: 'relative', borderTopLeftRadius: '12px', borderTopRightRadius: '12px', overflow: 'hidden', background: '#DCE8B9' }}>
                  {crop.mainPhoto ? (
                    <img
                      src={crop.mainPhoto}
                      alt={crop.cropName}
                      style={{ width: '100%', height: '175px', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <div style={{ height: '140px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Sprout size={38} color="#294B2D" />
                    </div>
                  )}
                  <span
                    style={{
                      position: 'absolute',
                      top: '10px',
                      right: '10px',
                      fontSize: '12px',
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: '16px',
                      color: stInfo.color,
                      background: stInfo.bg,
                      boxShadow: '0 2px 6px rgba(0,0,0,0.12)'
                    }}
                  >
                    {isTamil ? stInfo.ta : stInfo.en}
                  </span>
                </div>

                {/* Card Body */}
                <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '18px', color: '#294B2D' }}>{crop.cropName}</h3>
                      {crop.variety && (
                        <span style={{ fontSize: '13px', color: 'var(--agri-text-muted)' }}>{crop.variety}</span>
                      )}
                    </div>
                    <strong style={{ fontSize: '18px', color: '#294B2D', whiteSpace: 'nowrap' }}>
                      ₹{crop.price} <span style={{ fontSize: '12.5px', fontWeight: 600 }}>/ {crop.unit || 'kg'}</span>
                    </strong>
                  </div>

                  {/* Clean Qty Breakdown */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', background: '#F9F5EB', padding: '10px 12px', borderRadius: '8px', fontSize: '13px' }}>
                    <div>
                      <span style={{ color: 'var(--agri-text-muted)', display: 'block', fontSize: '11.5px' }}>{isTamil ? 'மொத்தம்' : 'Listed'}</span>
                      <strong>{crop.quantity} {crop.unit}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--agri-text-muted)', display: 'block', fontSize: '11.5px' }}>{isTamil ? 'விற்றது' : 'Sold'}</span>
                      <strong>{crop.soldQuantity || 0} {crop.unit}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--agri-text-muted)', display: 'block', fontSize: '11.5px' }}>{isTamil ? 'மீதம்' : 'Remaining'}</span>
                      <strong style={{ color: '#668343' }}>{crop.availableQuantity} {crop.unit}</strong>
                    </div>
                  </div>

                  {/* Quality Estimate (if available) + Availability Date */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', fontSize: '12.5px', color: 'var(--agri-text-muted)' }}>
                    {crop.qualityGrade && (
                      <span>
                        {isTamil ? 'படம் மூலம் தரம்:' : 'Est. Quality:'} <strong>{crop.qualityGrade}</strong>
                      </span>
                    )}
                    {crop.availableUntil && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Calendar size={13} />
                        {isTamil ? 'கிடைக்கும் வரை:' : 'Available until:'} {crop.availableUntil}
                      </span>
                    )}
                  </div>

                  {/* Integrated Card-Level Unsold Crop Recovery Banner */}
                  {recovery && (
                    <div
                      style={{
                        background: recovery.hasExpiryPassed ? '#FEF2F2' : '#FFFBEB',
                        border: `1px solid ${recovery.hasExpiryPassed ? '#FECACA' : '#FDE68A'}`,
                        borderRadius: '10px',
                        padding: '10px 12px'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '12.5px', fontWeight: 700, color: recovery.hasExpiryPassed ? '#B91C1C' : '#92400E', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <Clock size={14} />
                          {recovery.hasExpiryPassed
                            ? (isTamil ? 'விற்கப்படாத அளவு – விற்பனைப் பரிந்துரைகள்' : 'Unsold quantity – get selling suggestions')
                            : (isTamil ? 'விற்பனை தேதி நெருங்குகிறது' : 'Selling date approaching')}
                        </span>
                        <button
                          type="button"
                          onClick={() => setExpandedRecoveryId(isRecoveryOpen ? null : crop.id)}
                          style={{ background: 'none', border: 'none', color: '#294B2D', fontWeight: 700, fontSize: '12px', cursor: 'pointer', textDecoration: 'underline' }}
                        >
                          {isRecoveryOpen ? (isTamil ? 'மூடு' : 'Hide') : (isTamil ? 'பரிந்துரை பார்' : 'View Suggestion')}
                        </button>
                      </div>

                      {isRecoveryOpen && (
                        <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed rgba(0,0,0,0.12)', fontSize: '12.5px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {recovery.suggestedPriceForReview && (
                            <div>
                              <strong>{isTamil ? 'பரிந்துரைக்கப்படும் விலை:' : 'Suggested Price:'}</strong> ₹{recovery.suggestedPriceForReview}/{recovery.unit}
                              {recovery.marketReferencePrice ? ` (${isTamil ? 'சந்தை விலை:' : 'Market Ref:'} ₹${recovery.marketReferencePrice}/kg)` : ''}
                            </div>
                          )}
                          {recovery.matchingBuyers?.length > 0 && (
                            <div>
                              <strong>{isTamil ? 'பொருந்தும் வாங்குபவர்:' : 'Matching Buyer:'}</strong>{' '}
                              {recovery.matchingBuyers[0].buyerName} ({recovery.matchingBuyers[0].district}, {recovery.matchingBuyers[0].distanceKm} km) — ₹{recovery.matchingBuyers[0].indicativePrice}/kg
                            </div>
                          )}
                          <div>
                            <strong>{isTamil ? 'மதிப்பிடப்பட்ட போக்குவரத்து:' : 'Est. Transport Cost:'}</strong> ₹{recovery.estimatedTransport} •{' '}
                            <strong>{isTamil ? 'கிடைக்கக்கூடிய தொகை:' : 'Est. You Receive:'}</strong>{' '}
                            <span style={{ color: '#294B2D', fontWeight: 800 }}>₹{Number(recovery.expectedNetAmount || 0).toLocaleString('en-IN')}</span>
                          </div>
                          <div style={{ fontSize: '11.5px', color: 'var(--agri-text-muted)' }}>
                            {isTamil ? 'உங்கள் ஒப்புதல் இன்றி விலை மாற்றப்படாது.' : 'Your approval is required before any change.'}
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                            {recovery.suggestedPriceForReview && (
                              <button
                                type="button"
                                className="agri-btn-primary"
                                style={{ padding: '6px 10px', fontSize: '12px' }}
                                disabled={applyingCropId === crop.id}
                                onClick={() => handleAcceptSuggestedPrice(recovery)}
                              >
                                <CheckCircle2 size={13} /> {isTamil ? 'பரிந்துரை விலையை ஏற்றுக்கொள்' : 'Accept Suggested Price'}
                              </button>
                            )}
                            <button
                              type="button"
                              className="agri-btn-secondary"
                              style={{ padding: '6px 10px', fontSize: '12px' }}
                              disabled={applyingCropId === crop.id}
                              onClick={() => handleExtendAvailability(recovery)}
                            >
                              {isTamil ? 'தேதியை நீட்டி' : 'Extend Availability'}
                            </button>
                            <button
                              type="button"
                              className="agri-btn-secondary"
                              style={{ padding: '6px 10px', fontSize: '12px', color: '#B91C1C', borderColor: '#FECACA' }}
                              disabled={applyingCropId === crop.id}
                              onClick={() => handleRemoveViaRecovery(recovery)}
                            >
                              {isTamil ? 'பதிவை நீக்கு' : 'Remove Listing'}
                            </button>
                            {recovery.matchingBuyers?.length > 0 && onFindBuyers && (
                              <button
                                type="button"
                                className="agri-btn-secondary"
                                style={{ padding: '6px 10px', fontSize: '12px' }}
                                onClick={() => onFindBuyers(crop.id)}
                              >
                                {isTamil ? 'வாங்குபவரைப் பார்' : 'Contact Buyer'} <ArrowRight size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Organized Actions Bar (View, Edit, More Menu) */}
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid var(--agri-border)', position: 'relative' }}>
                    <button type="button" className="agri-btn-secondary" style={{ flex: 1, padding: '8px 10px', fontSize: '13px' }} onClick={() => setViewingCrop(crop)}>
                      <Eye size={14} /> {isTamil ? 'பார்க்க' : 'View'}
                    </button>
                    <button type="button" className="agri-btn-primary" style={{ flex: 1, padding: '8px 10px', fontSize: '13px' }} onClick={() => setEditingCrop({ ...crop })}>
                      <Edit2 size={14} /> {isTamil ? 'திருத்து' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      className="agri-btn-secondary"
                      style={{ padding: '8px 10px' }}
                      aria-label="More actions"
                      onClick={() => setOpenMenuId(openMenuId === crop.id ? null : crop.id)}
                    >
                      <MoreVertical size={16} />
                    </button>

                    {openMenuId === crop.id && (
                      <div
                        style={{
                          position: 'absolute',
                          right: 0,
                          bottom: '44px',
                          background: '#FFFFFF',
                          border: '1px solid var(--agri-border-strong)',
                          borderRadius: '10px',
                          boxShadow: '0 8px 24px rgba(41,75,45,0.14)',
                          padding: '6px',
                          zIndex: 40,
                          minWidth: '175px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px'
                        }}
                      >
                        <button type="button" className="agri-btn-secondary" style={{ justifyContent: 'flex-start', border: 'none', padding: '7px 10px', fontSize: '13px' }} onClick={() => handleQuickQuantityUpdate(crop)}>
                          {isTamil ? 'அளவைப் புதுப்பி' : 'Update Quantity'}
                        </button>
                        <button type="button" className="agri-btn-secondary" style={{ justifyContent: 'flex-start', border: 'none', padding: '7px 10px', fontSize: '13px' }} onClick={() => handleQuickPriceUpdate(crop)}>
                          {isTamil ? 'விலையைப் புதுப்பி' : 'Update Price'}
                        </button>
                        <button type="button" className="agri-btn-secondary" style={{ justifyContent: 'flex-start', border: 'none', padding: '7px 10px', fontSize: '13px', color: '#B91C1C' }} onClick={() => handleDelete(crop)}>
                          <Trash2 size={13} /> {isTamil ? 'நீக்கு' : 'Remove'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* View Details Modal */}
      {viewingCrop && (
        <div className="modal-overlay" onClick={() => setViewingCrop(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{viewingCrop.cropName}</h3>
              <button className="modal-close" onClick={() => setViewingCrop(null)}><X size={18} /></button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14px' }}>
              {viewingCrop.mainPhoto && <img src={viewingCrop.mainPhoto} alt={viewingCrop.cropName} style={{ width: '100%', maxHeight: '220px', objectFit: 'cover', borderRadius: '10px' }} />}
              <div><strong>{isTamil ? 'ரகம்:' : 'Variety:'}</strong> {viewingCrop.variety || '—'}</div>
              <div><strong>{isTamil ? 'மொத்த அளவு:' : 'Listed Qty:'}</strong> {viewingCrop.quantity} {viewingCrop.unit}</div>
              <div><strong>{isTamil ? 'விற்ற அளவு:' : 'Sold Qty:'}</strong> {viewingCrop.soldQuantity || 0} {viewingCrop.unit}</div>
              <div><strong>{isTamil ? 'மீதமுள்ள அளவு:' : 'Remaining Qty:'}</strong> {viewingCrop.availableQuantity} {viewingCrop.unit}</div>
              <div><strong>{isTamil ? 'விலை:' : 'Expected Price:'}</strong> ₹{viewingCrop.price} / {viewingCrop.unit}</div>
              <div><strong>{isTamil ? 'அறுவடை தேதி:' : 'Harvest Date:'}</strong> {viewingCrop.harvestDate || '—'}</div>
              <div><strong>{isTamil ? 'கிடைக்கும் கடைசி தேதி:' : 'Available Until:'}</strong> {viewingCrop.availableUntil || '—'}</div>
              <div><strong>{isTamil ? 'குறிப்பு:' : 'Notes:'}</strong> {viewingCrop.notes || '—'}</div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Listing Modal */}
      {editingCrop && (
        <div className="modal-overlay" onClick={() => setEditingCrop(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{isTamil ? 'பயிர் விவரம் திருத்து' : 'Edit Crop Listing'}</h3>
              <button className="modal-close" onClick={() => setEditingCrop(null)}><X size={18} /></button>
            </div>
            <form onSubmit={handleEditSave} style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-group">
                <label>{isTamil ? 'பயிர் பெயர்' : 'Crop Name'}</label>
                <input type="text" value={editingCrop.cropName || ''} onChange={(e) => setEditingCrop({ ...editingCrop, cropName: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>{isTamil ? 'ரகம்' : 'Variety'}</label>
                <input type="text" value={editingCrop.variety || ''} onChange={(e) => setEditingCrop({ ...editingCrop, variety: e.target.value })} />
              </div>
              <div className="form-group">
                <label>{isTamil ? `மீதமுள்ள அளவு (${editingCrop.unit})` : `Remaining Quantity (${editingCrop.unit})`}</label>
                <input type="number" min="0" step="any" value={editingCrop.availableQuantity} onChange={(e) => setEditingCrop({ ...editingCrop, availableQuantity: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>{isTamil ? `விலை (₹ / ${editingCrop.unit})` : `Expected Price (₹ / ${editingCrop.unit})`}</label>
                <input type="number" min="1" step="any" value={editingCrop.price} onChange={(e) => setEditingCrop({ ...editingCrop, price: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>{isTamil ? 'விற்பனை கடைசி தேதி' : 'Available Until'}</label>
                <input type="date" value={editingCrop.availableUntil || ''} onChange={(e) => setEditingCrop({ ...editingCrop, availableUntil: e.target.value })} />
              </div>
              <div className="modal-footer">
                <button type="button" className="agri-btn-secondary" onClick={() => setEditingCrop(null)}>{isTamil ? 'ரத்து' : 'Cancel'}</button>
                <button type="submit" className="agri-btn-primary" disabled={editSaving}><Save size={15} /> {editSaving ? '...' : (isTamil ? 'சேமி' : 'Save')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default MyCrops
