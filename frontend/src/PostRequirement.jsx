import React, { useState } from 'react'
import './PostRequirement.css'
import Logo from './Logo'
import { postRequirement } from './api'

function PostRequirement({ language, onBack, onSave }) {
  const [cropName, setCropName] = useState('')
  const [quantity, setQuantity] = useState('')
  const [expectedPrice, setExpectedPrice] = useState('')
  const [location, setLocation] = useState('')
  const [district, setDistrict] = useState('Vellore')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const content = {
    ta: {
      title: 'விளைபொருள் தேவை பதிவு',
      subtitle: 'உங்களுக்குத் தேவையான விளைபொருள் விவரங்களைப் பதிவு செய்யுங்கள்',
      crop: 'விளைபொருளின் பெயர்',
      cropPlaceholder: 'உதாரணம்: தக்காளி',
      quantity: 'தேவையான அளவு (கிலோ)',
      price: 'எதிர்பார்க்கும் விலை (ஒரு கிலோ)',
      location: 'விநியோக இடம் / நகரம்',
      locationPlaceholder: 'உங்கள் ஊர் அல்லது கடை முகவரி',
      district: 'மாவட்டம்',
      notes: 'கூடுதல் குறிப்புகள் (விருப்பத்தேர்வு)',
      notesPlaceholder: 'உதாரணம்: உடனடியாக ரொக்க பணம் தருகிறோம் / தினசரி தேவை',
      submit: 'தேவையைப் பதிவு செய்க',
      submitting: 'பதிவு செய்யப்படுகிறது...',
      back: 'பின்செல்',
      required: 'அனைத்து விவரங்களையும் நிரப்பவும்',
      success: 'தேவை வெற்றிகரமாகப் பதிவு செய்யப்பட்டது!'
    },
    en: {
      title: 'Post Your Requirement',
      subtitle: 'Tell farmers what crops and quantities you need to purchase',
      crop: 'Crop Name',
      cropPlaceholder: 'Example: Tomato',
      quantity: 'Required Quantity (kg)',
      price: 'Expected Price (per kg)',
      location: 'Delivery Location / City',
      locationPlaceholder: 'Enter your shop or warehouse location',
      district: 'District',
      notes: 'Additional Notes (Optional)',
      notesPlaceholder: 'Example: Daily procurement / Immediate cash settlement',
      submit: 'Submit Requirement',
      submitting: 'Submitting...',
      back: 'Back',
      required: 'Please fill in all the details',
      success: 'Requirement submitted successfully to database!'
    }
  }

  const t = content[language] || content.en

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (
      !cropName.trim() ||
      !quantity ||
      Number(quantity) <= 0 ||
      !expectedPrice ||
      Number(expectedPrice) <= 0 ||
      !location.trim()
    ) {
      alert(t.required)
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        crop_name: cropName.trim(),
        quantity: Number(quantity),
        expected_price: Number(expectedPrice),
        location: location.trim(),
        district: district || location.trim(),
        notes: notes.trim() || null
      }

      const res = await postRequirement(payload)

      const requirement = {
        id: res.requirement_id || Date.now(),
        cropName: cropName.trim(),
        quantity: Number(quantity),
        expectedPrice: Number(expectedPrice),
        location: location.trim(),
        district: district,
        createdAt: new Date().toISOString()
      }

      onSave(requirement)
      alert(t.success)
    } catch (err) {
      alert(err.message || 'Failed to submit requirement.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="post-requirement-page">
      <header className="requirement-header">
        <Logo variant="dark" size="sm" />
        <button onClick={onBack}>{t.back}</button>
      </header>

      <main className="requirement-main">
        <div className="requirement-welcome">
          <h1>{t.title}</h1>
          <p>{t.subtitle}</p>
        </div>

        <form className="requirement-form" onSubmit={handleSubmit}>
          <div className="requirement-field">
            <label>{t.crop}</label>
            <input
              type="text"
              placeholder={t.cropPlaceholder}
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              required
            />
          </div>

          <div className="requirement-field">
            <label>{t.quantity}</label>
            <input
              type="number"
              min="1"
              placeholder="Example: 500"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />
          </div>

          <div className="requirement-field">
            <label>{t.price}</label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Example: 30"
              value={expectedPrice}
              onChange={(e) => setExpectedPrice(e.target.value)}
              required
            />
          </div>

          <div className="requirement-field">
            <label>{t.district}</label>
            <select
              value={district}
              onChange={e => setDistrict(e.target.value)}
              style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbdccf', fontSize: '15px' }}
            >
              <option value="Vellore">Vellore / வேலூர்</option>
              <option value="Tirupattur">Tirupattur / திருப்பத்தூர்</option>
              <option value="Ranipet">Ranipet / ராணிப்பேட்டை</option>
              <option value="Salem">Salem / சேலம்</option>
              <option value="Coimbatore">Coimbatore / கோயம்புத்தூர்</option>
              <option value="Madurai">Madurai / மதுரை</option>
              <option value="Thanjavur">Thanjavur / தஞ்சாவூர்</option>
              <option value="Chennai">Chennai / சென்னை</option>
              <option value="Tiruchirappalli">Tiruchirappalli / திருச்சி</option>
            </select>
          </div>

          <div className="requirement-field">
            <label>{t.location}</label>
            <input
              type="text"
              placeholder={t.locationPlaceholder}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
            />
          </div>

          <div className="requirement-field">
            <label>{t.notes}</label>
            <input
              type="text"
              placeholder={t.notesPlaceholder}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <button type="submit" className="requirement-submit" disabled={submitting}>
            {submitting ? t.submitting : t.submit}
          </button>
        </form>
      </main>
    </div>
  )
}

export default PostRequirement
