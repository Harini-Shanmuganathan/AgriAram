import React, { useState, useEffect } from 'react'
import './BuyerProfile.css'
import { getCurrentUser, updateProfile } from './api'
import {
  User,
  MapPin,
  Building2,
  Phone,
  Mail,
  ShieldCheck,
  Edit2,
  Save,
  X,
  Compass,
  CheckCircle2,
  AlertCircle
} from 'lucide-react'

function BuyerProfile({ language, onBack }) {
  const isTamil = language === 'ta'
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ text: '', type: '' })

  // Form fields
  const [fullName, setFullName] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [buyerType, setBuyerType] = useState('Retailer')
  const [alternatePhone, setAlternatePhone] = useState('')
  const [doorNo, setDoorNo] = useState('')
  const [buildingName, setBuildingName] = useState('')
  const [street, setStreet] = useState('')
  const [areaVillage, setAreaVillage] = useState('')
  const [landmark, setLandmark] = useState('')
  const [taluk, setTaluk] = useState('')
  const [district, setDistrict] = useState('')
  const [state, setState] = useState('Tamil Nadu')
  const [pincode, setPincode] = useState('')
  const [deliveryInstructions, setDeliveryInstructions] = useState('')

  const t = {
    title: isTamil ? 'வாங்குபவர் சுயவிவரம் & விநியோக முகவரி' : 'Buyer Profile & Delivery Address',
    subtitle: isTamil
      ? 'வணிக விவரங்கள் மற்றும் ஆர்டர் டெலிவரி முகவரி.'
      : 'Business details and verified order delivery address.',
    back: isTamil ? 'முகப்புக்குச் செல்ல' : 'Back to Dashboard',
    personalSection: isTamil ? 'தனிப்பட்ட & வணிக விவரங்கள்' : 'Personal & Business Details',
    deliverySection: isTamil ? 'விநியோக முகவரி (ஆர்டர்கள் வந்து சேர வேண்டிய இடம்)' : 'Delivery Address (Where Orders are Delivered)',
    nameLabel: isTamil ? 'முழுப் பெயர்' : 'Full Name',
    bizNameLabel: isTamil ? 'வணிகம் / கடை பெயர்' : 'Business / Store Name',
    buyerTypeLabel: isTamil ? 'வாங்குபவர் வகை' : 'Buyer Category',
    phoneLabel: isTamil ? 'முதன்மை அலைபேசி' : 'Primary Mobile',
    altPhoneLabel: isTamil ? 'மாற்று அலைபேசி' : 'Alternate Mobile',
    emailLabel: isTamil ? 'மின்னஞ்சல்' : 'Email',
    doorLabel: isTamil ? 'கதவு / வீட்டு எண்' : 'Door / House No.',
    buildingLabel: isTamil ? 'கட்டிடம் / வளாகம்' : 'Building / Complex Name',
    streetLabel: isTamil ? 'தெரு பெயர்' : 'Street Name',
    areaLabel: isTamil ? 'பகுதி / கிராமம்' : 'Area / Village',
    landmarkLabel: isTamil ? 'அடையாளம்' : 'Landmark',
    talukLabel: isTamil ? 'வட்டம் / தாலுகா' : 'Taluk',
    districtLabel: isTamil ? 'மாவட்டம்' : 'District',
    stateLabel: isTamil ? 'மாநிலம்' : 'State',
    pincodeLabel: isTamil ? 'அஞ்சல் குறியீட்டு எண் (Pincode)' : 'Pincode',
    instructionsLabel: isTamil ? 'டெலிவரி வழிகாட்டுதல் குறிப்புகள்' : 'Delivery Instructions',
    editBtn: isTamil ? 'விவரங்களைத் திருத்து' : 'Edit Profile',
    saveBtn: isTamil ? 'மாற்றங்களைச் சேமி' : 'Save Changes',
    cancelBtn: isTamil ? 'ரத்து' : 'Cancel',
    loading: isTamil ? 'சுயவிவரம் ஏற்றப்படுகிறது...' : 'Loading buyer profile...',
    securityNote: isTamil
      ? 'கடவுச்சொல் ஒருபோதும் காட்சிப்படுத்தப்படாது. அனைத்து ஆர்டர்களுக்கும் உங்கள் டெலிவரி முகவரி விவசாயிகளுக்குப் பகிரப்படும்.'
      : 'Passwords are never displayed. Your delivery address is shared with farmers fulfilling your orders.',
    successSave: isTamil ? 'சுயவிவரம் வெற்றிகரமாகப் புதுப்பிக்கப்பட்டது!' : 'Profile updated successfully!'
  }

  const loadProfile = async () => {
    setLoading(true)
    try {
      const data = await getCurrentUser()
      setProfile(data)
      setFullName(data.full_name || '')
      setBusinessName(data.business_name || '')
      setBuyerType(data.buyer_type || 'Retailer')
      setAlternatePhone(data.alternate_phone || '')
      setDoorNo(data.door_no || '')
      setBuildingName(data.building_name || '')
      setStreet(data.street || '')
      setAreaVillage(data.area_village || '')
      setLandmark(data.landmark || '')
      setTaluk(data.taluk || '')
      setDistrict(data.district || '')
      setState(data.state || 'Tamil Nadu')
      setPincode(data.pincode || '')
      setDeliveryInstructions(data.delivery_instructions || '')
    } catch (err) {
      console.warn('Error loading buyer profile:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProfile()
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setMessage({ text: '', type: '' })
    setSaving(true)

    try {
      const payload = {
        full_name: fullName.trim(),
        business_name: businessName.trim(),
        buyer_type: buyerType,
        alternate_phone: alternatePhone.trim() || undefined,
        door_no: doorNo.trim(),
        building_name: buildingName.trim() || undefined,
        street: street.trim(),
        area_village: areaVillage.trim(),
        landmark: landmark.trim() || undefined,
        taluk: taluk.trim(),
        district: district.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        delivery_instructions: deliveryInstructions.trim() || undefined
      }

      await updateProfile(payload)
      setMessage({ text: t.successSave, type: 'success' })
      setEditing(false)
      loadProfile()
    } catch (err) {
      setMessage({ text: err.message || 'Failed to update profile.', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="buyer-profile-container">
        <p>{t.loading}</p>
      </div>
    )
  }

  return (
    <div className="buyer-profile-container">
      {/* Header */}
      <div className="buyer-profile-header">
        <div>
          <h1 className="buyer-profile-title">
            <Building2 className="title-icon" size={28} />
            {t.title}
          </h1>
          <p className="buyer-profile-subtitle">{t.subtitle}</p>
        </div>
        <div className="header-actions">
          {onBack && (
            <button className="btn-back" onClick={onBack}>
              {t.back}
            </button>
          )}
          {!editing ? (
            <button className="btn-edit-toggle" onClick={() => setEditing(true)}>
              <Edit2 size={16} />
              {t.editBtn}
            </button>
          ) : (
            <button className="btn-cancel-edit" onClick={() => setEditing(false)}>
              <X size={16} />
              {t.cancelBtn}
            </button>
          )}
        </div>
      </div>

      {message.text && (
        <div className={`profile-alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {message.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{message.text}</span>
        </div>
      )}

      {/* Security Note */}
      <div className="security-notice-card">
        <ShieldCheck size={20} className="shield-icon" />
        <p>{t.securityNote}</p>
      </div>

      {!editing ? (
        <div className="profile-content-grid">
          <div className="profile-section-card">
            <h2 className="section-card-title">
              <User size={20} />
              {t.personalSection}
            </h2>
            <div className="info-rows">
              <div className="info-row">
                <span className="info-label">{t.nameLabel}</span>
                <span className="info-value">{profile?.full_name}</span>
              </div>
              <div className="info-row">
                <span className="info-label">{t.bizNameLabel}</span>
                <span className="info-value font-highlight">{profile?.business_name || '—'}</span>
              </div>
              <div className="info-row">
                <span className="info-label">{t.buyerTypeLabel}</span>
                <span className="role-tag">{profile?.buyer_type || 'Retailer'}</span>
              </div>
              <div className="info-row">
                <span className="info-label">{t.phoneLabel}</span>
                <span className="info-value font-mono">{profile?.phone}</span>
              </div>
              {profile?.alternate_phone && (
                <div className="info-row">
                  <span className="info-label">{t.altPhoneLabel}</span>
                  <span className="info-value font-mono">{profile.alternate_phone}</span>
                </div>
              )}
              <div className="info-row">
                <span className="info-label">{t.emailLabel}</span>
                <span className="info-value">{profile?.email || '—'}</span>
              </div>
            </div>
          </div>

          <div className="profile-section-card">
            <h2 className="section-card-title">
              <MapPin size={20} />
              {t.deliverySection}
            </h2>
            <div className="info-rows">
              <div className="address-breakdown-box">
                <div className="address-line">
                  <strong>{profile?.door_no ? `${profile.door_no}, ` : ''}</strong>
                  {profile?.building_name ? `${profile.building_name}, ` : ''}
                  {profile?.street ? `${profile.street}, ` : ''}
                  {profile?.area_village}
                </div>
                <div className="address-line">
                  {profile?.taluk ? `${profile.taluk} Taluk, ` : ''}
                  {profile?.district ? `${profile.district} District, ` : ''}
                  {profile?.state || 'Tamil Nadu'} - {profile?.pincode}
                </div>
                {profile?.landmark && (
                  <div className="address-landmark">
                    <Compass size={14} />
                    <span>{t.landmarkLabel}: {profile.landmark}</span>
                  </div>
                )}
              </div>

              {profile?.delivery_instructions && (
                <div className="info-row instructions-row">
                  <span className="info-label">{t.instructionsLabel}</span>
                  <span className="info-value">{profile.delivery_instructions}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="profile-edit-form">
          <div className="profile-section-card">
            <h2 className="section-card-title">
              <User size={20} />
              {t.personalSection}
            </h2>
            <div className="form-grid">
              <div className="form-group">
                <label>{t.nameLabel} *</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>{t.bizNameLabel} *</label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>{t.buyerTypeLabel}</label>
                <select value={buyerType} onChange={(e) => setBuyerType(e.target.value)}>
                  <option value="Retailer">Retailer / சில்லறை விற்பனையாளர்</option>
                  <option value="Wholesaler">Wholesaler / மொத்த வியாபாரி</option>
                  <option value="Food Processor">Food Processor / உணவு பதப்படுத்துபவர்</option>
                  <option value="Exporter">Exporter / ஏற்றுமதியாளர்</option>
                  <option value="Hotel/Restaurant">Hotel / உணவகம்</option>
                </select>
              </div>
              <div className="form-group">
                <label>{t.altPhoneLabel}</label>
                <input
                  type="text"
                  value={alternatePhone}
                  onChange={(e) => setAlternatePhone(e.target.value)}
                  placeholder="Optional alternate mobile"
                />
              </div>
            </div>
          </div>

          <div className="profile-section-card">
            <h2 className="section-card-title">
              <MapPin size={20} />
              {t.deliverySection}
            </h2>
            <div className="form-grid">
              <div className="form-group">
                <label>{t.doorLabel} *</label>
                <input
                  type="text"
                  value={doorNo}
                  onChange={(e) => setDoorNo(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>{t.buildingLabel}</label>
                <input
                  type="text"
                  value={buildingName}
                  onChange={(e) => setBuildingName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>{t.streetLabel} *</label>
                <input
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>{t.areaLabel} *</label>
                <input
                  type="text"
                  value={areaVillage}
                  onChange={(e) => setAreaVillage(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>{t.landmarkLabel}</label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>{t.talukLabel} *</label>
                <input
                  type="text"
                  value={taluk}
                  onChange={(e) => setTaluk(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>{t.districtLabel} *</label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>{t.pincodeLabel} *</label>
                <input
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  required
                />
              </div>
              <div className="form-group full-width">
                <label>{t.instructionsLabel}</label>
                <textarea
                  rows={2}
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  placeholder="e.g. Near town market entrance, second warehouse on right"
                />
              </div>
            </div>
          </div>

          <div className="form-action-row">
            <button
              type="button"
              className="btn-cancel"
              onClick={() => setEditing(false)}
            >
              {t.cancelBtn}
            </button>
            <button
              type="submit"
              className="btn-save"
              disabled={saving}
            >
              <Save size={16} />
              {saving ? '...' : t.saveBtn}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default BuyerProfile
