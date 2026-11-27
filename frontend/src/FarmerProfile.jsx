import React, { useState, useEffect } from 'react'
import './FarmerProfile.css'
import { getCurrentUser, updateProfile } from './api'
import {
  User,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  Edit2,
  Save,
  X,
  Compass,
  Layers,
  Home,
  CheckCircle2,
  AlertCircle
} from 'lucide-react'

function FarmerProfile({ language, onBack }) {
  const isTamil = language === 'ta'
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ text: '', type: '' })

  // Form edit fields
  const [fullName, setFullName] = useState('')
  const [farmName, setFarmName] = useState('')
  const [landArea, setLandArea] = useState('')
  const [doorNo, setDoorNo] = useState('')
  const [buildingName, setBuildingName] = useState('')
  const [street, setStreet] = useState('')
  const [areaVillage, setAreaVillage] = useState('')
  const [landmark, setLandmark] = useState('')
  const [taluk, setTaluk] = useState('')
  const [district, setDistrict] = useState('')
  const [state, setState] = useState('Tamil Nadu')
  const [pincode, setPincode] = useState('')
  const [instructions, setInstructions] = useState('')

  const t = {
    title: isTamil ? 'எனது சுயவிவரம் & பண்ணை விவரங்கள்' : 'My Profile & Farm Location',
    subtitle: isTamil
      ? 'பதிவுசெய்யப்பட்ட உழவர் விவரங்கள் மற்றும் விளைபொருட்கள் இருப்பிட முகவரி.'
      : 'Registered farmer credentials and verified harvest farm location.',
    back: isTamil ? 'முகப்புக்குச் செல்ல' : 'Back to Dashboard',
    personalSection: isTamil ? 'உழவர் தனிப்பட்ட விவரங்கள்' : 'Personal Information',
    farmSection: isTamil ? 'பண்ணை இருப்பிட விவரங்கள் (விளைபொருட்கள் இருக்கும் இடம்)' : 'Farm Location (Where Produce is Available)',
    nameLabel: isTamil ? 'முழுப் பெயர்' : 'Full Name',
    phoneLabel: isTamil ? 'அலைபேசி எண்' : 'Mobile Number',
    emailLabel: isTamil ? 'மின்னஞ்சல் முகவரி' : 'Email Address',
    roleLabel: isTamil ? 'கணக்கு வகை' : 'Account Role',
    notProvided: isTamil ? 'வழங்கப்படவில்லை (விரும்பினால்)' : 'Not provided (Optional)',
    farmNameLabel: isTamil ? 'பண்ணையின் பெயர்' : 'Farm / Land Name',
    landAreaLabel: isTamil ? 'மொத்த பண்ணை பரப்பளவு (ஏக்கர்)' : 'Total Farm Area (Acres)',
    doorLabel: isTamil ? 'கதவு / வீட்டு எண்' : 'Door / House No.',
    buildingLabel: isTamil ? 'பண்ணை / கட்டிட பெயர்' : 'Building / Farm Name',
    streetLabel: isTamil ? 'தெரு பெயர்' : 'Street Name',
    villageLabel: isTamil ? 'கிராமம் / பகுதி' : 'Village / Area',
    landmarkLabel: isTamil ? 'அருகிலுள்ள அடையாளம்' : 'Nearby Landmark',
    talukLabel: isTamil ? 'வட்டம் / தாலுகா' : 'Taluk',
    districtLabel: isTamil ? 'மாவட்டம்' : 'District',
    stateLabel: isTamil ? 'மாநிலம்' : 'State',
    pincodeLabel: isTamil ? 'அஞ்சல் குறியீட்டு எண் (Pincode)' : 'Pincode',
    countryLabel: isTamil ? 'நாடு' : 'Country',
    instructionsLabel: isTamil ? 'பண்ணை இருப்பிட வழிகாட்டுதல்' : 'Farm Pickup & Transport Instructions',
    editBtn: isTamil ? 'விவரங்களைத் திருத்து' : 'Edit Profile',
    saveBtn: isTamil ? 'மாற்றங்களைச் சேமி' : 'Save Changes',
    cancelBtn: isTamil ? 'ரத்து' : 'Cancel',
    loading: isTamil ? 'சுயவிவரம் ஏற்றப்படுகிறது...' : 'Loading farmer profile...',
    securityNote: isTamil
      ? 'பாதுகாப்பு காரணம் கருதி உங்கள் கடவுச்சொல் இங்கே ஒருபோதும் காண்பிக்கப்படாது. அலைபேசி எண் முதன்மை உள்நுழைவு அடையாளமாக உள்ளது.'
      : 'Passwords are never displayed. Your mobile number serves as your primary secure credential.',
    successSave: isTamil ? 'சுயவிவர விவரங்கள் வெற்றிகரமாகப் புதுப்பிக்கப்பட்டன!' : 'Profile details updated successfully!'
  }

  const loadProfile = async () => {
    setLoading(true)
    try {
      const data = await getCurrentUser()
      setProfile(data)
      // Populate edit states
      setFullName(data.full_name || '')
      setFarmName(data.farm_name || '')
      setLandArea(data.land_area || '')
      setDoorNo(data.door_no || '')
      setBuildingName(data.building_name || '')
      setStreet(data.street || '')
      setAreaVillage(data.area_village || data.village || '')
      setLandmark(data.landmark || '')
      setTaluk(data.taluk || '')
      setDistrict(data.district || '')
      setState(data.state || 'Tamil Nadu')
      setPincode(data.pincode || '')
      setInstructions(data.location_instructions || '')
    } catch (err) {
      console.warn('Error loading profile:', err)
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
        farm_name: farmName.trim(),
        land_area: landArea ? Number(landArea) : undefined,
        door_no: doorNo.trim(),
        building_name: buildingName.trim(),
        street: street.trim(),
        area_village: areaVillage.trim(),
        landmark: landmark.trim(),
        taluk: taluk.trim(),
        district: district.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        location_instructions: instructions.trim()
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
      <div className="farmer-profile-container">
        <div className="loading-state">
          <p>{t.loading}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="farmer-profile-container">
      {/* Header */}
      <div className="farmer-profile-header">
        <div>
          <h1 className="profile-main-title">
            <User className="title-icon" size={28} />
            {t.title}
          </h1>
          <p className="profile-subtitle">{t.subtitle}</p>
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
        /* READ-ONLY VIEW */
        <div className="profile-content-grid">
          {/* Personal Info Card */}
          <div className="profile-section-card">
            <h2 className="section-card-title">
              <User size={20} />
              {t.personalSection}
            </h2>
            <div className="info-rows">
              <div className="info-row">
                <span className="info-label">{t.nameLabel}</span>
                <span className="info-value">{profile?.full_name || '—'}</span>
              </div>
              <div className="info-row">
                <span className="info-label">{t.phoneLabel}</span>
                <span className="info-value font-mono">{profile?.phone || '—'}</span>
              </div>
              <div className="info-row">
                <span className="info-label">{t.emailLabel}</span>
                <span className="info-value">{profile?.email || t.notProvided}</span>
              </div>
              <div className="info-row">
                <span className="info-label">{t.roleLabel}</span>
                <span className="role-tag">
                  <CheckCircle2 size={13} />
                  {isTamil ? 'விவசாயி' : 'Farmer'}
                </span>
              </div>
            </div>
          </div>

          {/* Farm Address Card */}
          <div className="profile-section-card">
            <h2 className="section-card-title">
              <MapPin size={20} />
              {t.farmSection}
            </h2>
            <div className="info-rows">
              <div className="info-row">
                <span className="info-label">{t.farmNameLabel}</span>
                <span className="info-value font-highlight">{profile?.farm_name || '—'}</span>
              </div>
              <div className="info-row">
                <span className="info-label">{t.landAreaLabel}</span>
                <span className="info-value">
                  {profile?.land_area ? `${profile.land_area} ${profile.land_unit || 'Acres'}` : '—'}
                </span>
              </div>

              <div className="address-breakdown-box">
                <div className="address-line">
                  <strong>{profile?.door_no ? `${profile.door_no}, ` : ''}</strong>
                  {profile?.building_name ? `${profile.building_name}, ` : ''}
                  {profile?.street ? `${profile.street}, ` : ''}
                  {profile?.area_village || profile?.village || ''}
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

              {profile?.location_instructions && (
                <div className="info-row instructions-row">
                  <span className="info-label">{t.instructionsLabel}</span>
                  <span className="info-value">{profile.location_instructions}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* EDIT FORM */
        <form onSubmit={handleSave} className="profile-edit-form">
          <div className="profile-section-card">
            <h2 className="section-card-title">
              <User size={20} />
              {t.personalSection}
            </h2>
            <div className="form-grid">
              <div className="form-group">
                <label>{t.nameLabel}</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>{t.phoneLabel}</label>
                <input
                  type="text"
                  value={profile?.phone || ''}
                  disabled
                  className="input-disabled"
                />
                <small className="field-hint">
                  {isTamil ? 'அலைபேசி எண்ணை மாற்ற ஆதரவை அணுகவும்' : 'Primary phone cannot be changed directly'}
                </small>
              </div>
              <div className="form-group">
                <label>{t.emailLabel}</label>
                <input
                  type="text"
                  value={profile?.email || ''}
                  disabled
                  className="input-disabled"
                />
              </div>
            </div>
          </div>

          <div className="profile-section-card">
            <h2 className="section-card-title">
              <MapPin size={20} />
              {t.farmSection}
            </h2>
            <div className="form-grid">
              <div className="form-group">
                <label>{t.farmNameLabel} *</label>
                <input
                  type="text"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>{t.landAreaLabel} *</label>
                <input
                  type="number"
                  step="any"
                  min="0.1"
                  value={landArea}
                  onChange={(e) => setLandArea(e.target.value)}
                  required
                />
              </div>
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
                <label>{t.villageLabel} *</label>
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
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g. Near village water tank, 2km inside mud road from main highway"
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

export default FarmerProfile
