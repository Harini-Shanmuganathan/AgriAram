import React, { useState, useEffect } from 'react'
import './MyCrops.css'
import { getMyCrops, updateCrop, deleteCrop } from './api'
import UnsoldRecoveryModal from './UnsoldRecoveryModal'
import {
  Package,
  Eye,
  Edit2,
  Trash2,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowLeft,
  X,
  Save,
  Tag,
  ShieldAlert
} from 'lucide-react'

function MyCrops({ language, crops: initialCrops = [], onBack, onDeleteCrop, onUpdateCrop }) {
  const isTamil = language === 'ta'

  const [cropsList, setCropsList] = useState(initialCrops)
  const [loading, setLoading] = useState(false)
  const [activeFilter, setActiveFilter] = useState('All')

  // Modals
  const [viewingCrop, setViewingCrop] = useState(null)
  const [editingCrop, setEditingCrop] = useState(null)
  const [showRecoveryModal, setShowRecoveryModal] = useState(false)
  const [recoveryCropName, setRecoveryCropName] = useState('tomato')

  const t = {
    title: isTamil ? 'எனது விளைபொருட்கள்' : 'My Crop Listings',
    subtitle: isTamil
      ? 'விற்பனைக்கு உள்ள, முன்பதிவு செய்யப்பட்ட மற்றும் விற்கப்பட்ட விளைபொருட்களை நிர்வகிக்கவும்.'
      : 'Manage available harvest, buyer reservations, sold batches, and surplus recovery.',
    back: isTamil ? 'முகப்புக்குச் செல்ல' : 'Back to Dashboard',
    filterAll: isTamil ? 'அனைத்தும்' : 'All Crops',
    filterAvailable: isTamil ? 'விற்பனைக்கு உள்ளது' : 'Available for Sale',
    filterInterest: isTamil ? 'ஆர்வக் கோரிக்கைகள்' : 'Interest Received',
    filterReserved: isTamil ? 'முன்பதிவு செய்யப்பட்டது' : 'Reserved',
    filterSold: isTamil ? 'விற்கப்பட்டது' : 'Sold',
    filterUnsold: isTamil ? 'மீதமுள்ளவை / காலம் முடிந்தது' : 'Unsold / Expired',
    quantity: isTamil ? 'அளவு' : 'Quantity',
    price: isTamil ? 'விற்பனை விலை' : 'Expected Price',
    status: isTamil ? 'நிலை' : 'Status',
    actions: isTamil ? 'செயல்கள்' : 'Actions',
    viewDetails: isTamil ? 'விவரம் பார்க்க' : 'View Details',
    edit: isTamil ? 'திருத்து' : 'Edit',
    delete: isTamil ? 'நீக்கு' : 'Delete',
    manageStatus: isTamil ? 'நிலை மாற்றம்' : 'Change Status',
    recoveryBtn: isTamil ? 'மீட்பு வழிகாட்டல்' : 'Recovery Suggestions',
    noCrops: isTamil ? 'இந்த பிரிவில் விளைபொருட்கள் ஏதுமில்லை.' : 'No crops found under this status.',
    detailsTitle: isTamil ? 'விளைபொருள் முழு விவரங்கள்' : 'Crop Listing Details',
    editTitle: isTamil ? 'விளைபொருள் விவரங்களைத் திருத்து' : 'Edit Crop Details',
    saveBtn: isTamil ? 'சேமிக்கவும்' : 'Save Changes',
    cancelBtn: isTamil ? 'ரத்து' : 'Cancel',
    confirmDelete: isTamil ? 'இந்த விளைபொருளை நீக்க விரும்புகிறீர்களா?' : 'Are you sure you want to delete this crop listing?'
  }

  const statusOptions = [
    { value: 'Available', labelEn: 'Available for Sale', labelTa: 'விற்பனைக்கு உள்ளது' },
    { value: 'Interest Received', labelEn: 'Buyer Interest Received', labelTa: 'வாங்குபவர் விருப்பம் வந்துள்ளது' },
    { value: 'Reserved', labelEn: 'Reserved', labelTa: 'முன்பதிவு செய்யப்பட்டது' },
    { value: 'Sold', labelEn: 'Sold', labelTa: 'விற்கப்பட்டது' },
    { value: 'Unsold', labelEn: 'Unsold / Expired', labelTa: 'மீதமுள்ளவை / காலம் முடிந்தது' }
  ]

  const fetchCrops = async () => {
    setLoading(true)
    try {
      const data = await getMyCrops()
      if (Array.isArray(data) && data.length > 0) {
        setCropsList(data)
      } else if (initialCrops && initialCrops.length > 0) {
        setCropsList(initialCrops)
      }
    } catch (err) {
      console.warn('Using local crops fallback:', err)
      if (initialCrops) setCropsList(initialCrops)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCrops()
  }, [])

  const handleDelete = async (id) => {
    if (window.confirm(t.confirmDelete)) {
      try {
        await deleteCrop(id)
      } catch (err) {
        console.warn('API delete error, proceeding with state update:', err)
      }
      setCropsList((prev) => prev.filter((c) => c.id !== id))
      if (onDeleteCrop) onDeleteCrop(id)
    }
  }

  const handleStatusChange = async (cropId, newStatus) => {
    try {
      await updateCrop(cropId, { status: newStatus })
    } catch (err) {
      console.warn('Status update API error:', err)
    }

    setCropsList((prev) =>
      prev.map((c) => (c.id === cropId ? { ...c, status: newStatus } : c))
    )
  }

  const handleEditSave = async (e) => {
    e.preventDefault()
    if (!editingCrop.cropName?.trim() || Number(editingCrop.quantity) <= 0 || Number(editingCrop.price) <= 0) {
      alert(isTamil ? 'சரியான விவரங்களை உள்ளிடவும்.' : 'Please enter valid details.')
      return
    }

    try {
      await updateCrop(editingCrop.id, {
        crop_name: editingCrop.cropName.trim(),
        variety: editingCrop.variety?.trim(),
        quantity: Number(editingCrop.quantity),
        price: Number(editingCrop.price),
        status: editingCrop.status || 'Available'
      })
    } catch (err) {
      console.warn('API update error:', err)
    }

    setCropsList((prev) =>
      prev.map((c) => (c.id === editingCrop.id ? editingCrop : c))
    )
    if (onUpdateCrop) onUpdateCrop(editingCrop)
    setEditingCrop(null)
  }

  // Filter logic
  const filteredCrops = cropsList.filter((c) => {
    if (activeFilter === 'All') return true
    if (activeFilter === 'Available') return c.status === 'Available' || !c.status
    if (activeFilter === 'Interest') return c.status === 'Interest Received' || c.status === 'Buyer Interest Received'
    if (activeFilter === 'Reserved') return c.status === 'Reserved'
    if (activeFilter === 'Sold') return c.status === 'Sold' || c.status === 'Sold Out'
    if (activeFilter === 'Unsold') return c.status === 'Unsold' || c.status === 'Expired'
    return true
  })

  return (
    <div className="my-crops-container">
      {/* Header */}
      <div className="my-crops-header">
        <div>
          <h1 className="my-crops-title">
            <Package className="title-icon" size={28} />
            {t.title}
          </h1>
          <p className="my-crops-subtitle">{t.subtitle}</p>
        </div>
        {onBack && (
          <button className="btn-back" onClick={onBack}>
            <ArrowLeft size={16} />
            {t.back}
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="status-filter-tabs">
        <button
          className={`filter-tab ${activeFilter === 'All' ? 'active' : ''}`}
          onClick={() => setActiveFilter('All')}
        >
          {t.filterAll} ({cropsList.length})
        </button>
        <button
          className={`filter-tab ${activeFilter === 'Available' ? 'active' : ''}`}
          onClick={() => setActiveFilter('Available')}
        >
          {t.filterAvailable}
        </button>
        <button
          className={`filter-tab ${activeFilter === 'Interest' ? 'active' : ''}`}
          onClick={() => setActiveFilter('Interest')}
        >
          {t.filterInterest}
        </button>
        <button
          className={`filter-tab ${activeFilter === 'Reserved' ? 'active' : ''}`}
          onClick={() => setActiveFilter('Reserved')}
        >
          {t.filterReserved}
        </button>
        <button
          className={`filter-tab ${activeFilter === 'Sold' ? 'active' : ''}`}
          onClick={() => setActiveFilter('Sold')}
        >
          {t.filterSold}
        </button>
        <button
          className={`filter-tab ${activeFilter === 'Unsold' ? 'active' : ''}`}
          onClick={() => setActiveFilter('Unsold')}
        >
          {t.filterUnsold}
        </button>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="loading-state">
          <RefreshCw className="spin-icon" size={24} />
          <p>{isTamil ? 'விளைபொருட்கள் ஏற்றப்படுகின்றன...' : 'Loading crop listings...'}</p>
        </div>
      ) : filteredCrops.length === 0 ? (
        <div className="empty-state-card">
          <Package size={40} className="empty-icon" />
          <p>{t.noCrops}</p>
        </div>
      ) : (
        <div className="crops-card-grid">
          {filteredCrops.map((crop) => {
            const isUnsoldOrExpired = crop.status === 'Unsold' || crop.status === 'Expired'

            return (
              <div key={crop.id} className="crop-item-card">
                <div className="crop-card-image-wrap">
                  {crop.mainPhoto ? (
                    <img src={crop.mainPhoto} alt={crop.cropName} className="crop-photo" />
                  ) : (
                    <div className="crop-placeholder-photo">
                      <Package size={36} />
                    </div>
                  )}

                  {/* Status Pill */}
                  <span className={`status-pill status-${(crop.status || 'available').toLowerCase().replace(/\s+/g, '-')}`}>
                    {crop.status || 'Available'}
                  </span>

                  {crop.qualityGrade && (
                    <span className="quality-pill">
                      <Sparkles size={12} />
                      {crop.qualityGrade} ({crop.qualityScore || 85}%)
                    </span>
                  )}
                </div>

                <div className="crop-card-body">
                  <div className="crop-primary-info">
                    <h3 className="crop-name">{crop.cropName}</h3>
                    {crop.variety && <span className="crop-variety">{crop.variety}</span>}
                  </div>

                  <div className="crop-details-metrics">
                    <div className="metric-col">
                      <span className="metric-label">{t.quantity}</span>
                      <strong className="metric-val">{crop.quantity} {crop.unit || 'kg'}</strong>
                    </div>
                    <div className="metric-col">
                      <span className="metric-label">{t.price}</span>
                      <strong className="metric-val price">₹{crop.price} / {crop.unit || 'kg'}</strong>
                    </div>
                  </div>

                  {/* Manage Availability Selector */}
                  <div className="availability-row">
                    <label className="avail-label">{t.manageStatus}:</label>
                    <select
                      className="status-dropdown"
                      value={crop.status || 'Available'}
                      onChange={(e) => handleStatusChange(crop.id, e.target.value)}
                    >
                      {statusOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {isTamil ? opt.labelTa : opt.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Unsold Recovery Action */}
                  {isUnsoldOrExpired && (
                    <button
                      className="btn-recovery-alert"
                      onClick={() => {
                        setRecoveryCropName(crop.cropName?.toLowerCase() || 'tomato')
                        setShowRecoveryModal(true)
                      }}
                    >
                      <ShieldAlert size={14} />
                      {t.recoveryBtn}
                    </button>
                  )}

                  {/* Action Buttons */}
                  <div className="crop-card-actions">
                    <button
                      className="btn-action btn-view"
                      onClick={() => setViewingCrop(crop)}
                      title={t.viewDetails}
                    >
                      <Eye size={15} />
                      {t.viewDetails}
                    </button>
                    <button
                      className="btn-action btn-edit"
                      onClick={() => setEditingCrop(crop)}
                      title={t.edit}
                    >
                      <Edit2 size={15} />
                      {t.edit}
                    </button>
                    <button
                      className="btn-action btn-delete"
                      onClick={() => handleDelete(crop.id)}
                      title={t.delete}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* VIEW DETAILS MODAL */}
      {viewingCrop && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h3>
                <Package size={20} />
                {t.detailsTitle}
              </h3>
              <button className="modal-close" onClick={() => setViewingCrop(null)}>✕</button>
            </div>
            <div className="crop-detail-view-body">
              {viewingCrop.mainPhoto && (
                <img src={viewingCrop.mainPhoto} alt={viewingCrop.cropName} className="modal-crop-img" />
              )}
              <h2 className="modal-crop-title">{viewingCrop.cropName} ({viewingCrop.variety})</h2>

              <div className="detail-rows-list">
                <div className="detail-row">
                  <span>{t.quantity}:</span>
                  <strong>{viewingCrop.quantity} {viewingCrop.unit || 'kg'}</strong>
                </div>
                <div className="detail-row">
                  <span>{t.price}:</span>
                  <strong className="text-price">₹{viewingCrop.price} / {viewingCrop.unit || 'kg'}</strong>
                </div>
                <div className="detail-row">
                  <span>{t.status}:</span>
                  <span className="status-pill status-available">{viewingCrop.status || 'Available'}</span>
                </div>
                {viewingCrop.qualityGrade && (
                  <div className="detail-row">
                    <span>{isTamil ? 'AI தரம்:' : 'AI Quality:'}</span>
                    <span>{viewingCrop.qualityGrade} ({viewingCrop.qualityScore || 85}%)</span>
                  </div>
                )}
                {viewingCrop.capturedAt && (
                  <div className="detail-row">
                    <span>{isTamil ? 'பதிவிட்ட தேதி:' : 'Date Listed:'}</span>
                    <span>{new Date(viewingCrop.capturedAt).toLocaleDateString()}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editingCrop && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h3>
                <Edit2 size={20} />
                {t.editTitle}
              </h3>
              <button className="modal-close" onClick={() => setEditingCrop(null)}>✕</button>
            </div>
            <form onSubmit={handleEditSave} className="edit-crop-form">
              <div className="form-group">
                <label>{isTamil ? 'பயிரின் பெயர்' : 'Crop Name'}</label>
                <input
                  type="text"
                  value={editingCrop.cropName || ''}
                  onChange={(e) => setEditingCrop({ ...editingCrop, cropName: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>{isTamil ? 'பயிர் வகை' : 'Variety'}</label>
                <input
                  type="text"
                  value={editingCrop.variety || ''}
                  onChange={(e) => setEditingCrop({ ...editingCrop, variety: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>{t.quantity}</label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={editingCrop.quantity || ''}
                    onChange={(e) => setEditingCrop({ ...editingCrop, quantity: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>{t.price} (₹)</label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={editingCrop.price || ''}
                    onChange={(e) => setEditingCrop({ ...editingCrop, price: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>{t.status}</label>
                <select
                  value={editingCrop.status || 'Available'}
                  onChange={(e) => setEditingCrop({ ...editingCrop, status: e.target.value })}
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {isTamil ? opt.labelTa : opt.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setEditingCrop(null)}
                >
                  {t.cancelBtn}
                </button>
                <button type="submit" className="btn-primary">
                  <Save size={16} />
                  {t.saveBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Unsold Recovery Modal */}
      {showRecoveryModal && (
        <UnsoldRecoveryModal
          language={language}
          onClose={() => setShowRecoveryModal(false)}
        />
      )}
    </div>
  )
}

export default MyCrops
