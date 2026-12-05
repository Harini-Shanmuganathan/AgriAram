import React, { useState, useEffect } from 'react'
import './BuyerProfile.css'
import { getCurrentUser, updateProfile, changePassword } from './api'
import {
  MapPin,
  Building2,
  Edit2,
  Save,
  X,
  Compass,
  CheckCircle2,
  AlertCircle,
  Camera,
  Lock
} from 'lucide-react'

function BuyerProfile({ language, onLanguageChange, onProfileUpdated }) {
  const isTamil = language === 'ta'
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ text: '', type: '' })

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [profilePhoto, setProfilePhoto] = useState('')
  const [preferredLang, setPreferredLang] = useState(language || 'ta')
  const [businessName, setBusinessName] = useState('')
  const [buyerType, setBuyerType] = useState('Wholesaler')
  const [alternatePhone, setAlternatePhone] = useState('')
  const [doorNo, setDoorNo] = useState('')
  const [buildingName, setBuildingName] = useState('')
  const [street, setStreet] = useState('')
  const [areaVillage, setAreaVillage] = useState('')
  const [landmark, setLandmark] = useState('')
  const [taluk, setTaluk] = useState('')
  const [district, setDistrict] = useState('')
  const [stateVal, setStateVal] = useState('Tamil Nadu')
  const [pincode, setPincode] = useState('')
  const [deliveryInstructions, setDeliveryInstructions] = useState('')

  // Change password
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [pwMessage, setPwMessage] = useState({ text: '', type: '' })
  const [pwSaving, setPwSaving] = useState(false)

  const loadProfile = async () => {
    setLoading(true)
    try {
      const res = await getCurrentUser()
      const flat = { ...res, ...(res.profile || {}) }
      setProfile(flat)
      setFullName(flat.full_name || '')
      setEmail(flat.email || '')
      setProfilePhoto(flat.profile_photo || '')
      setPreferredLang(flat.preferred_language || language || 'ta')
      setBusinessName(flat.business_name || '')
      setBuyerType(flat.buyer_type || 'Wholesaler')
      setAlternatePhone(flat.alternate_phone || '')
      setDoorNo(flat.door_no || '')
      setBuildingName(flat.building_name || '')
      setStreet(flat.street || '')
      setAreaVillage(flat.area_village || '')
      setLandmark(flat.landmark || '')
      setTaluk(flat.taluk || '')
      setDistrict(flat.district || '')
      setStateVal(flat.state || 'Tamil Nadu')
      setPincode(flat.pincode || '')
      setDeliveryInstructions(flat.delivery_instructions || '')
    } catch (err) {
      console.warn('Error loading buyer profile:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProfile()
  }, [])

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = async () => {
        const canvas = document.createElement('canvas')
        const maxDim = 320
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        const compressed = canvas.toDataURL('image/jpeg', 0.8)
        setProfilePhoto(compressed)
        if (!editing) {
          try {
            await updateProfile({ profile_photo: compressed })
            setMessage({ text: isTamil ? 'சுயவிவரப் புகைப்படம் புதுப்பிக்கப்பட்டது!' : 'Profile photograph updated!', type: 'success' })
            if (onProfileUpdated) onProfileUpdated({ profile_photo: compressed })
          } catch (err) {
            setMessage({ text: err.message || 'Failed to upload photo.', type: 'error' })
          }
        }
      }
      img.src = ev.target.result
    }
    reader.readAsDataURL(file)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setMessage({ text: '', type: '' })
    setSaving(true)
    try {
      await updateProfile({
        full_name: fullName.trim(),
        email: email.trim() || undefined,
        profile_photo: profilePhoto || undefined,
        preferred_language: preferredLang,
        business_name: businessName.trim(),
        buyer_type: buyerType,
        alternate_phone: alternatePhone.trim() || undefined,
        door_no: doorNo.trim(),
        building_name: buildingName.trim(),
        street: street.trim(),
        area_village: areaVillage.trim(),
        landmark: landmark.trim(),
        taluk: taluk.trim(),
        district: district.trim(),
        state: stateVal.trim(),
        pincode: pincode.trim(),
        delivery_instructions: deliveryInstructions.trim()
      })
      if (onLanguageChange && preferredLang !== language) {
        onLanguageChange(preferredLang)
      }
      if (onProfileUpdated) {
        onProfileUpdated({ full_name: fullName.trim(), profile_photo: profilePhoto })
      }
      setMessage({ text: isTamil ? 'சுயவிவரம் வெற்றிகரமாகப் புதுப்பிக்கப்பட்டது!' : 'Profile updated successfully!', type: 'success' })
      setEditing(false)
      loadProfile()
    } catch (err) {
      setMessage({ text: err.message || 'Failed to update profile.', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    setPwMessage({ text: '', type: '' })
    if (newPw.length < 6) {
      setPwMessage({ text: isTamil ? 'புதிய கடவுச்சொல் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்.' : 'Password must be at least 6 characters.', type: 'error' })
      return
    }
    if (newPw !== confirmPw) {
      setPwMessage({ text: isTamil ? 'புதிய கடவுச்சொற்கள் பொருந்தவில்லை.' : 'Passwords do not match.', type: 'error' })
      return
    }
    setPwSaving(true)
    try {
      await changePassword(currentPw, newPw)
      setPwMessage({ text: isTamil ? 'கடவுச்சொல் மாற்றப்பட்டது!' : 'Password changed successfully!', type: 'success' })
      setCurrentPw('')
      setNewPw('')
      setConfirmPw('')
    } catch (err) {
      setPwMessage({ text: err.message || 'Failed to change password.', type: 'error' })
    } finally {
      setPwSaving(false)
    }
  }

  if (loading) {
    return <div className="agri-loading-state"><p>{isTamil ? 'சுயவிவரம் ஏற்றப்படுகிறது...' : 'Loading buyer profile...'}</p></div>
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="agri-card" style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ width: '76px', height: '76px', borderRadius: '50%', border: '3px solid #668343', background: '#DCE8B9', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '26px', fontWeight: 800, color: '#294B2D' }}>
            {profilePhoto ? (
              <img src={profilePhoto} alt={profile?.full_name || 'Buyer'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span>{(profile?.full_name || 'B').charAt(0).toUpperCase()}</span>
            )}
          </div>
          <div>
            <h2 style={{ margin: '0 0 4px', fontSize: '20px', color: '#294B2D' }}>{profile?.full_name}</h2>
            <div style={{ fontSize: '13px', color: 'var(--agri-text-muted)' }}>
              {profile?.business_name || profile?.buyer_type} • {profile?.phone}
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', marginTop: '8px', fontSize: '12.5px', fontWeight: 700, color: '#668343', cursor: 'pointer' }}>
              <Camera size={14} /> {profilePhoto ? (isTamil ? 'புகைப்படத்தை மாற்று' : 'Replace Photo') : (isTamil ? 'புகைப்படம் சேர்க்க' : 'Upload Photo')}
              <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
            </label>
          </div>
        </div>

        {!editing ? (
          <button type="button" className="agri-btn-primary" onClick={() => setEditing(true)}>
            <Edit2 size={16} /> {isTamil ? 'விவரங்களைத் திருத்து' : 'Edit Profile'}
          </button>
        ) : (
          <button type="button" className="agri-btn-secondary" onClick={() => setEditing(false)}>
            <X size={16} /> {isTamil ? 'ரத்து' : 'Cancel'}
          </button>
        )}
      </div>

      {message.text && (
        <div className={`agri-alert ${message.type === 'success' ? 'agri-alert-info' : 'agri-alert-error'}`} style={{ marginBottom: 0 }}>
          {message.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{message.text}</span>
        </div>
      )}

      {!editing ? (
        <div className="profile-content-grid">
          <div className="profile-section-card">
            <h2 className="section-card-title"><Building2 size={20} /> {isTamil ? 'தனிப்பட்ட & வணிக விவரங்கள்' : 'Personal & Business Details'}</h2>
            <div className="info-rows">
              <div className="info-row"><span className="info-label">{isTamil ? 'பெயர்' : 'Full Name'}</span><span className="info-value">{profile?.full_name || '—'}</span></div>
              <div className="info-row"><span className="info-label">{isTamil ? 'வணிகம்' : 'Business Name'}</span><span className="info-value font-highlight">{profile?.business_name || '—'}</span></div>
              <div className="info-row"><span className="info-label">{isTamil ? 'வகை' : 'Buyer Category'}</span><span className="info-value">{profile?.buyer_type || '—'}</span></div>
              <div className="info-row"><span className="info-label">{isTamil ? 'அலைபேசி' : 'Mobile'}</span><span className="info-value font-mono">{profile?.phone || '—'}</span></div>
              <div className="info-row"><span className="info-label">{isTamil ? 'மின்னஞ்சல்' : 'Email'}</span><span className="info-value">{profile?.email || '—'}</span></div>
              <div className="info-row"><span className="info-label">{isTamil ? 'விருப்ப மொழி' : 'Preferred Language'}</span><span className="info-value">{preferredLang === 'ta' ? 'தமிழ் (Tamil)' : 'English'}</span></div>
            </div>
          </div>

          <div className="profile-section-card">
            <h2 className="section-card-title"><MapPin size={20} /> {isTamil ? 'விநியோக முகவரி' : 'Delivery Address'}</h2>
            <div className="info-rows">
              <div className="address-breakdown-box">
                <div className="address-line">
                  {profile?.door_no ? `${profile.door_no}, ` : ''}
                  {profile?.building_name ? `${profile.building_name}, ` : ''}
                  {profile?.street ? `${profile.street}, ` : ''}
                  {profile?.area_village || ''}
                </div>
                <div className="address-line">
                  {profile?.taluk ? `${profile.taluk}, ` : ''}
                  {profile?.district ? `${profile.district}, ` : ''}
                  {profile?.state || 'Tamil Nadu'} {profile?.pincode ? `- ${profile.pincode}` : ''}
                </div>
                {profile?.landmark && <div className="address-landmark"><Compass size={14} /> <span>{profile.landmark}</span></div>}
              </div>
              {profile?.delivery_instructions && (
                <div className="info-row instructions-row">
                  <span className="info-label">{isTamil ? 'விநியோக குறிப்புகள்' : 'Delivery Instructions'}</span>
                  <span className="info-value">{profile.delivery_instructions}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="profile-edit-form">
          <div className="profile-section-card">
            <h2 className="section-card-title"><Building2 size={20} /> {isTamil ? 'விவரங்களைத் திருத்துக' : 'Edit Buyer Profile'}</h2>
            <div className="form-grid">
              <div className="form-group"><label>{isTamil ? 'பெயர்' : 'Full Name'}</label><input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required /></div>
              <div className="form-group"><label>{isTamil ? 'மின்னஞ்சல்' : 'Email'}</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              <div className="form-group"><label>{isTamil ? 'வணிகம் / கடை பெயர்' : 'Business / Store Name'}</label><input type="text" value={businessName} onChange={(e) => setBusinessName(e.target.value)} /></div>
              <div className="form-group">
                <label>{isTamil ? 'வகை' : 'Buyer Category'}</label>
                <select value={buyerType} onChange={(e) => setBuyerType(e.target.value)}>
                  <option value="Wholesaler">Wholesaler</option>
                  <option value="Retailer">Retailer</option>
                  <option value="Food Processor">Food Processor</option>
                  <option value="Exporter">Exporter</option>
                </select>
              </div>
              <div className="form-group">
                <label>{isTamil ? 'விருப்ப மொழி' : 'Preferred Language'}</label>
                <select value={preferredLang} onChange={(e) => setPreferredLang(e.target.value)}>
                  <option value="ta">தமிழ் (Tamil)</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div className="form-group"><label>{isTamil ? 'மாற்று அலைபேசி' : 'Alternate Phone'}</label><input type="text" value={alternatePhone} onChange={(e) => setAlternatePhone(e.target.value)} /></div>
              <div className="form-group"><label>{isTamil ? 'தெரு' : 'Street'}</label><input type="text" value={street} onChange={(e) => setStreet(e.target.value)} /></div>
              <div className="form-group"><label>{isTamil ? 'பகுதி / நகரம்' : 'Area / Town'}</label><input type="text" value={areaVillage} onChange={(e) => setAreaVillage(e.target.value)} /></div>
              <div className="form-group"><label>{isTamil ? 'மாவட்டம்' : 'District'}</label><input type="text" value={district} onChange={(e) => setDistrict(e.target.value)} /></div>
              <div className="form-group"><label>{isTamil ? 'அஞ்சல் குறியீடு' : 'Pincode'}</label><input type="text" value={pincode} onChange={(e) => setPincode(e.target.value)} /></div>
              <div className="form-group full-width"><label>{isTamil ? 'விநியோக குறிப்பு' : 'Delivery Instructions'}</label><input type="text" value={deliveryInstructions} onChange={(e) => setDeliveryInstructions(e.target.value)} /></div>
            </div>
            <div style={{ marginTop: '16px', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button type="button" className="agri-btn-secondary" onClick={() => setEditing(false)}>{isTamil ? 'ரத்து' : 'Cancel'}</button>
              <button type="submit" className="agri-btn-primary" disabled={saving}><Save size={15} /> {saving ? '...' : (isTamil ? 'சேமி' : 'Save Changes')}</button>
            </div>
          </div>
        </form>
      )}

      {/* Change Password */}
      <div className="profile-section-card">
        <h2 className="section-card-title"><Lock size={19} /> {isTamil ? 'கடவுச்சொல்லை மாற்றுக' : 'Account Security — Change Password'}</h2>
        {pwMessage.text && (
          <div className={`agri-alert ${pwMessage.type === 'success' ? 'agri-alert-info' : 'agri-alert-error'}`}>
            <span>{pwMessage.text}</span>
          </div>
        )}
        <form onSubmit={handlePasswordChange} className="form-grid" style={{ alignItems: 'end' }}>
          <div className="form-group"><label>{isTamil ? 'தற்போதைய கடவுச்சொல்' : 'Current Password'}</label><input type="password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} required /></div>
          <div className="form-group"><label>{isTamil ? 'புதிய கடவுச்சொல்' : 'New Password'}</label><input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} required minLength={6} /></div>
          <div className="form-group"><label>{isTamil ? 'புதிய கடவுச்சொல்லை உறுதிப்படுத்து' : 'Confirm Password'}</label><input type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} required minLength={6} /></div>
          <div className="form-group"><button type="submit" className="agri-btn-primary" disabled={pwSaving}><Lock size={15} /> {pwSaving ? '...' : (isTamil ? 'கடவுச்சொல் மாற்று' : 'Update Password')}</button></div>
        </form>
      </div>
    </div>
  )
}

export default BuyerProfile
