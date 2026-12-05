import React, { useState } from 'react'
import './PostRequirement.css'
import { postRequirement } from './api'
import { CheckCircle2, ArrowLeft, ArrowRight, ClipboardCheck, AlertCircle } from 'lucide-react'

const DISTRICTS = [
  'Vellore', 'Tirupattur', 'Ranipet', 'Salem', 'Coimbatore',
  'Madurai', 'Thanjavur', 'Chennai', 'Tiruchirappalli', 'Erode'
]

function PostRequirement({ language, onSave }) {
  const isTamil = language === 'ta'

  const [step, setStep] = useState(1) // 1: Form, 2: Review before publishing
  const [cropName, setCropName] = useState('')
  const [variety, setVariety] = useState('')
  const [quantity, setQuantity] = useState('')
  const [expectedPrice, setExpectedPrice] = useState('')
  const [expectedPriceMax, setExpectedPriceMax] = useState('')
  const [requiredDate, setRequiredDate] = useState('')
  const [deliveryPreference, setDeliveryPreference] = useState('Pickup or Delivery')
  const [district, setDistrict] = useState('Vellore')
  const [location, setLocation] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleReviewNext = (e) => {
    e.preventDefault()
    setError('')
    if (!cropName.trim() || Number(quantity) <= 0 || Number(expectedPrice) <= 0 || !location.trim()) {
      setError(isTamil ? 'தேவையான அனைத்து தகவல்களையும் சரியாக உள்ளிடவும்.' : 'Please enter crop name, quantity, expected price, and location.')
      return
    }
    setStep(2)
  }

  const handlePublish = async () => {
    setSubmitting(true)
    setError('')
    try {
      const payload = {
        crop_name: cropName.trim(),
        variety: variety.trim() || undefined,
        quantity: Number(quantity),
        expected_price: Number(expectedPrice),
        expected_price_max: expectedPriceMax ? Number(expectedPriceMax) : undefined,
        required_date: requiredDate || undefined,
        delivery_preference: deliveryPreference,
        location: location.trim(),
        district,
        notes: notes.trim() || undefined
      }

      const res = await postRequirement(payload)
      alert(isTamil ? 'உங்கள் தேவை வெற்றிகரமாகப் பதிவு செய்யப்பட்டது!' : 'Your requirement has been published to farmers!')
      if (onSave) {
        onSave({
          id: res.requirement_id || Date.now(),
          cropName: payload.crop_name,
          quantity: payload.quantity,
          expectedPrice: payload.expected_price,
          location: payload.location,
          district: payload.district,
          createdAt: new Date().toISOString()
        })
      }
    } catch (err) {
      setError(err.message || 'Failed to submit requirement.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ maxWidth: '760px', margin: '0 auto' }}>
      {error && (
        <div className="agri-alert agri-alert-error">
          <AlertCircle size={18} /> <span>{error}</span>
        </div>
      )}

      {step === 1 ? (
        <form className="agri-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }} onSubmit={handleReviewNext}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
            <div className="form-group">
              <label>{isTamil ? 'தேவைப்படும் பயிர் *' : 'Crop Needed *'}</label>
              <input type="text" placeholder={isTamil ? 'எ.கா. தக்காளி, நெல்' : 'e.g. Tomato, Paddy'} value={cropName} onChange={(e) => setCropName(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>{isTamil ? 'ரகம் (விருப்பம்)' : 'Preferred Variety (Optional)'}</label>
              <input type="text" placeholder={isTamil ? 'எ.கா. நாட்டு, சன்ன ரகம்' : 'e.g. Country, Hybrid'} value={variety} onChange={(e) => setVariety(e.target.value)} />
            </div>
            <div className="form-group">
              <label>{isTamil ? 'தேவைப்படும் அளவு (kg) *' : 'Required Quantity (kg) *'}</label>
              <input type="number" min="1" step="any" placeholder="e.g. 500" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>{isTamil ? 'தேவைப்படும் தேதி' : 'Required By Date'}</label>
              <input type="date" value={requiredDate} onChange={(e) => setRequiredDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label>{isTamil ? 'எதிர்பார்க்கும் விலை (₹ / kg) *' : 'Target Price Min (₹ / kg) *'}</label>
              <input type="number" min="1" step="0.5" placeholder="e.g. 28" value={expectedPrice} onChange={(e) => setExpectedPrice(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>{isTamil ? 'அதிகபட்ச விலை வரம்பு (விருப்பம்)' : 'Target Price Max (Optional ₹/kg)'}</label>
              <input type="number" min="1" step="0.5" placeholder="e.g. 34" value={expectedPriceMax} onChange={(e) => setExpectedPriceMax(e.target.value)} />
            </div>
            <div className="form-group">
              <label>{isTamil ? 'விநியோக விருப்பம்' : 'Delivery / Pickup Preference'}</label>
              <select value={deliveryPreference} onChange={(e) => setDeliveryPreference(e.target.value)}>
                <option value="Pickup or Delivery">{isTamil ? 'பண்ணை அல்லது விநியோகம் (இரண்டும்)' : 'Pickup or Delivery'}</option>
                <option value="Pickup from Farm">{isTamil ? 'பண்ணையில் இருந்து நேரடியாக எடுத்துக்கொள்வேன்' : 'Pickup from Farm'}</option>
                <option value="Seller Delivery">{isTamil ? 'விவசாயி விநியோகம் தேவை' : 'Farmer Delivery Preferred'}</option>
              </select>
            </div>
            <div className="form-group">
              <label>{isTamil ? 'மாவட்டம் *' : 'District *'}</label>
              <select value={district} onChange={(e) => setDistrict(e.target.value)}>
                {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label>{isTamil ? 'கடை / கொள்முதல் இடம் *' : 'Market / Delivery Location *'}</label>
              <input type="text" placeholder={isTamil ? 'எ.கா. வேலூர் மொத்த சந்தை' : 'e.g. Vellore Main Mandi'} value={location} onChange={(e) => setLocation(e.target.value)} required />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label>{isTamil ? 'கூடுதல் குறிப்புகள்' : 'Additional Notes'}</label>
              <textarea rows={2} placeholder={isTamil ? 'தரம் அல்லது பேக்கிங் தொடர்பான விவரங்கள்...' : 'e.g. Sorted Grade A required, immediate cash payment'} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="agri-btn-primary">
              {isTamil ? 'மதிப்பாய்வுக்குச் செல்ல' : 'Review Requirement'} <ArrowRight size={16} />
            </button>
          </div>
        </form>
      ) : (
        <div className="agri-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h2 style={{ margin: 0, fontSize: '19px', color: '#294B2D', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ClipboardCheck size={20} /> {isTamil ? 'வெளியிடும் முன் சரிபார்க்கவும்' : 'Review Your Requirement'}
          </h2>
          <div style={{ background: '#F9F5EB', padding: '16px', borderRadius: '10px', display: 'grid', gap: '8px', fontSize: '14.5px' }}>
            <div><strong>{isTamil ? 'பயிர்:' : 'Crop:'}</strong> {cropName}{variety ? ` (${variety})` : ''}</div>
            <div><strong>{isTamil ? 'அளவு:' : 'Quantity:'}</strong> {quantity} kg</div>
            <div><strong>{isTamil ? 'விலை வரம்பு:' : 'Target Price:'}</strong> ₹{expectedPrice}{expectedPriceMax ? ` - ₹${expectedPriceMax}` : ''} / kg</div>
            <div><strong>{isTamil ? 'தேவைப்படும் தேதி:' : 'Required By:'}</strong> {requiredDate || (isTamil ? 'குறிப்பிடப்படவில்லை' : 'Flexible')}</div>
            <div><strong>{isTamil ? 'விநியோக விருப்பம்:' : 'Preference:'}</strong> {deliveryPreference}</div>
            <div><strong>{isTamil ? 'இடம்:' : 'Location:'}</strong> {location}, {district}</div>
            {notes && <div><strong>{isTamil ? 'குறிப்பு:' : 'Notes:'}</strong> {notes}</div>}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
            <button type="button" className="agri-btn-secondary" onClick={() => setStep(1)}>
              <ArrowLeft size={15} /> {isTamil ? 'திருத்து' : 'Back to Edit'}
            </button>
            <button type="button" className="agri-btn-primary" onClick={handlePublish} disabled={submitting}>
              <CheckCircle2 size={16} /> {submitting ? '...' : (isTamil ? 'தேவையை வெளியிடு' : 'Publish Requirement')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default PostRequirement
