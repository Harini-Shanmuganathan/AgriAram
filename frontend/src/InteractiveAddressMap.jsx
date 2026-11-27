import React, { useState, useEffect, useRef } from 'react'
import './InteractiveAddressMap.css'

const TAMIL_NADU_DISTRICTS = [
  'Ariyalur', 'Chengalpattu', 'Chennai', 'Coimbatore', 'Cuddalore',
  'Dharmapuri', 'Dindigul', 'Erode', 'Kallakurichi', 'Kanchipuram',
  'Kanyakumari', 'Karur', 'Krishnagiri', 'Madurai', 'Mayiladuthurai',
  'Nagapattinam', 'Namakkal', 'Nilgiris', 'Perambalur', 'Pudukkottai',
  'Ramanathapuram', 'Ranipet', 'Salem', 'Sivaganga', 'Tenkasi',
  'Thanjavur', 'Theni', 'Thoothukudi', 'Tiruchirappalli', 'Tirunelveli',
  'Tirupattur', 'Tiruppur', 'Tiruvallur', 'Tiruvannamalai', 'Tiruvarur',
  'Vellore', 'Viluppuram', 'Virudhunagar'
]

const INDIAN_STATES = [
  'Tamil Nadu', 'Andhra Pradesh', 'Karnataka', 'Kerala', 'Telangana',
  'Maharashtra', 'Gujarat', 'Puducherry', 'Other'
]

export default function InteractiveAddressMap({
  initialAddress = {},
  language = 'ta',
  onAddressConfirmed,
  onChange,
  readOnly = false
}) {
  const isTa = language === 'ta'

  // Map state
  const mapContainerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markerInstanceRef = useRef(null)

  const [loadingGps, setLoadingGps] = useState(false)
  const [searchingPlace, setSearchingPlace] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [geocoding, setGeocoding] = useState(false)
  const [confirmed, setConfirmed] = useState(false)

  // Default coordinates: Center of Tamil Nadu (approx Trichy: 10.7905, 78.7047)
  const [coords, setCoords] = useState({
    lat: initialAddress.latitude || 10.7905,
    lng: initialAddress.longitude || 78.7047
  })

  // 10 Structured Address Fields
  const [address, setAddress] = useState({
    door_no: initialAddress.door_no || '',
    building_name: initialAddress.building_name || '',
    street: initialAddress.street || '',
    area_village: initialAddress.area_village || initialAddress.village || '',
    landmark: initialAddress.landmark || '',
    pincode: initialAddress.pincode || '',
    taluk: initialAddress.taluk || '',
    district: initialAddress.district || 'Vellore',
    state: initialAddress.state || 'Tamil Nadu',
    country: initialAddress.country || 'India'
  })

  // Initialize or update Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return

    // If window.L is not available yet, wait briefly
    if (typeof window.L === 'undefined') {
      const timer = setTimeout(() => {
        // Trigger re-render to pick up window.L
        setCoords(c => ({ ...c }))
      }, 500)
      return () => clearTimeout(timer)
    }

    const L = window.L

    if (!mapInstanceRef.current) {
      // Create map
      const map = L.map(mapContainerRef.current, {
        center: [coords.lat, coords.lng],
        zoom: initialAddress.latitude ? 14 : 9,
        zoomControl: true
      })

      // OpenStreetMap Tile Layer
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(map)

      // Add draggable Marker
      const marker = L.marker([coords.lat, coords.lng], {
        draggable: true,
        title: isTa ? 'இடத்தை மாற்ற மார்க்கரை நகர்த்தவும்' : 'Drag marker to refine location'
      }).addTo(map)

      marker.on('dragend', (e) => {
        const newPos = e.target.getLatLng()
        setCoords({ lat: newPos.lat, lng: newPos.lng })
        reverseGeocode(newPos.lat, newPos.lng)
      })

      // Click on map to move marker
      map.on('click', (e) => {
        marker.setLatLng(e.latlng)
        setCoords({ lat: e.latlng.lat, lng: e.latlng.lng })
        reverseGeocode(e.latlng.lat, e.latlng.lng)
      })

      mapInstanceRef.current = map
      markerInstanceRef.current = marker

      // Invalidate size to ensure proper tile layout
      setTimeout(() => {
        map.invalidateSize()
      }, 300)
    } else {
      // Update existing map view & marker
      mapInstanceRef.current.setView([coords.lat, coords.lng], mapInstanceRef.current.getZoom())
      if (markerInstanceRef.current) {
        markerInstanceRef.current.setLatLng([coords.lat, coords.lng])
      }
    }
  }, [coords.lat, coords.lng])

  // Reverse Geocode using OpenStreetMap Nominatim
  const reverseGeocode = async (lat, lon) => {
    setGeocoding(true)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&addressdetails=1`
      )
      const data = await res.json()
      if (data && data.address) {
        const a = data.address
        const detectedVillage = a.village || a.suburb || a.hamlet || a.neighbourhood || a.town || a.city || ''
        const detectedStreet = a.road || a.pedestrian || a.street || ''
        const detectedTaluk = a.county || a.taluk || a.subdistrict || ''
        const detectedDistrict = a.state_district || a.county || a.city || a.town || ''
        const detectedState = a.state || 'Tamil Nadu'
        const detectedPincode = a.postcode || ''
        const detectedCountry = a.country || 'India'
        const detectedHouseNo = a.house_number || ''

        // Update address state without clobbering user-typed door_no or landmark unless blank
        setAddress(prev => {
          const updated = {
            ...prev,
            door_no: prev.door_no || detectedHouseNo,
            street: prev.street || detectedStreet,
            area_village: detectedVillage || prev.area_village,
            taluk: detectedTaluk || prev.taluk,
            district: detectedDistrict || prev.district,
            state: detectedState || prev.state,
            pincode: detectedPincode || prev.pincode,
            country: detectedCountry || prev.country
          }
          if (onChange) {
            onChange({ ...updated, latitude: lat, longitude: lon })
          }
          return updated
        })

        setConfirmed(false)
      }
    } catch (err) {
      console.warn('Reverse geocoding error:', err)
    } finally {
      setGeocoding(false)
    }
  }

  // Handle "Use Current Location" (GPS)
  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert(isTa ? 'உங்கள் சாதனத்தில் GPS வசதி ஆதரிக்கப்படவில்லை.' : 'Geolocation is not supported by your browser.')
      return
    }

    setLoadingGps(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords
        setCoords({ lat: latitude, lng: longitude })
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView([latitude, longitude], 15)
        }
        reverseGeocode(latitude, longitude)
        setLoadingGps(false)
      },
      (err) => {
        setLoadingGps(false)
        console.warn('GPS Error:', err)
        alert(
          isTa
            ? 'இருப்பிட அனுமதி வழங்கப்படவில்லை அல்லது GPS பெற முடியவில்லை. கைமுறையாக உள்ளிடவும்.'
            : 'Location access denied or unavailable. Please select your location on the map or type your address.'
        )
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    )
  }

  // Handle Search for a place
  const handlePlaceSearch = async (e) => {
    e.preventDefault()
    if (!searchQuery.trim()) return

    setSearchingPlace(true)
    try {
      const q = encodeURIComponent(searchQuery.trim() + ', Tamil Nadu, India')
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${q}&limit=1`)
      const data = await res.json()
      if (data && data.length > 0) {
        const item = data[0]
        const lat = parseFloat(item.lat)
        const lon = parseFloat(item.lon)
        setCoords({ lat, lng: lon })
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView([lat, lon], 14)
        }
        reverseGeocode(lat, lon)
      } else {
        alert(isTa ? 'இடம் கிடைக்கவில்லை. வரைபடத்தில் தேர்ந்தெடுக்கவும்.' : 'Place not found. Please click on the map.')
      }
    } catch (err) {
      console.warn('Search error:', err)
    } finally {
      setSearchingPlace(false)
    }
  }

  // Update structured field
  const handleFieldChange = (field, val) => {
    setAddress(prev => {
      const updated = { ...prev, [field]: val }
      if (onChange) {
        onChange({ ...updated, latitude: coords.lat, longitude: coords.lng })
      }
      return updated
    })
    setConfirmed(false)
  }

  // Confirm and Save
  const handleConfirmAddress = (e) => {
    e.preventDefault()

    // Validate mandatory fields
    if (!address.area_village.trim()) {
      alert(isTa ? 'கிராமம் / பகுதி பெயரை உள்ளிடவும்.' : 'Please enter Area / Village name.')
      return
    }
    if (!address.district.trim()) {
      alert(isTa ? 'மாவட்டத்தைத் தேர்ந்தெடுக்கவும்.' : 'Please select District.')
      return
    }
    if (!address.pincode.trim() || !/^\d{6}$/.test(address.pincode.trim())) {
      alert(isTa ? 'சரியான 6 இலக்க அஞ்சல் குறியீட்டை உள்ளிடவும்.' : 'Please enter a valid 6-digit Pincode.')
      return
    }

    setConfirmed(true)
    const confirmedPayload = {
      ...address,
      latitude: coords.lat,
      longitude: coords.lng
    }
    if (onAddressConfirmed) {
      onAddressConfirmed(confirmedPayload)
    }
    if (onChange) {
      onChange(confirmedPayload)
    }
  }

  return (
    <div className="address-picker-card">
      <div className="address-picker-header">
        <div className="address-header-title">
          <span className="address-header-icon">🗺️</span>
          <div>
            <h4>{isTa ? 'முழுமையான முகவரி தேர்வு' : 'Complete Address Selection'}</h4>
            <span className="address-header-sub">
              {isTa ? 'வரைபடம் & GPS மூலம் உங்கள் முகவரியைத் தேர்வு செய்யவும்' : 'Select your precise location via GPS or Interactive Map'}
            </span>
          </div>
        </div>

        {/* Use Current Location Button */}
        <button
          type="button"
          className="address-gps-btn"
          onClick={handleUseCurrentLocation}
          disabled={loadingGps}
        >
          {loadingGps ? (
            <span>⏳ {isTa ? 'கண்டறிகிறது...' : 'Locating...'}</span>
          ) : (
            <span>📍 {isTa ? 'தற்போதைய GPS இருப்பிடத்தைப் பயன்படுத்து' : 'Use Current Location'}</span>
          )}
        </button>
      </div>

      {/* Place search bar */}
      <div className="address-search-row">
        <input
          type="text"
          className="address-search-input"
          placeholder={isTa ? 'ஊர், நகரம் அல்லது அஞ்சல் குறியீட்டைத் தேடவும்...' : 'Search city, town, village or pincode...'}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handlePlaceSearch(e) }}
        />
        <button
          type="button"
          className="address-search-btn"
          onClick={handlePlaceSearch}
          disabled={searchingPlace}
        >
          {searchingPlace ? '...' : (isTa ? 'தேடு' : 'Search')}
        </button>
      </div>

      {/* Interactive Map Box */}
      <div className="address-map-wrapper">
        <div ref={mapContainerRef} className="address-leaflet-map" />
        <div className="address-map-tip">
          💡 {isTa ? 'வரைபடத்தில் கிளிக் செய்யவும் அல்லது மார்க்கரை இழுத்து வைக்கவும்' : 'Click on the map or drag the marker to your farm/business location'}
        </div>
        {geocoding && (
          <div className="address-geocoding-badge">
            🔄 {isTa ? 'முகவரியைப் பெறுகிறது...' : 'Fetching address details...'}
          </div>
        )}
      </div>

      {/* Privacy Notice Banner */}
      <div className="address-privacy-note">
        <span className="privacy-lock-icon">🔒</span>
        <span>
          <strong>{isTa ? 'முகவரி பாதுகாப்பு:' : 'Address Privacy:'}</strong>{' '}
          {isTa
            ? 'உங்கள் வீடு / கதவு எண் பொது தளத்தில் காட்டப்படாது. பொதுப் பார்வையில் கிராமம் & மாவட்டம் மட்டுமே காட்டப்படும்.'
            : 'Your exact house number & street are kept confidential. Only your village and district appear on public listings.'}
        </span>
      </div>

      {/* 10 Structured Address Fields (Editable) */}
      <div className="structured-address-grid">
        {/* 1. Door / House Number */}
        <div className="address-field-group">
          <label>
            1. {isTa ? 'கதவு / வீடு எண்' : 'Door / House No.'} <span className="req">*</span>
          </label>
          <input
            type="text"
            placeholder={isTa ? 'எ.கா: 12/4B' : 'e.g. 12/4B'}
            value={address.door_no}
            onChange={(e) => handleFieldChange('door_no', e.target.value)}
          />
        </div>

        {/* 2. Building / Apartment Name */}
        <div className="address-field-group">
          <label>
            2. {isTa ? 'கட்டிடத்தின் பெயர் (விருப்பத்திற்குரியது)' : 'Building Name (Optional)'}
          </label>
          <input
            type="text"
            placeholder={isTa ? 'எ.கா: கிருஷ்ணா இல்லம்' : 'e.g. Green Meadows'}
            value={address.building_name}
            onChange={(e) => handleFieldChange('building_name', e.target.value)}
          />
        </div>

        {/* 3. Street Name */}
        <div className="address-field-group">
          <label>
            3. {isTa ? 'தெரு பெயர்' : 'Street Name'} <span className="req">*</span>
          </label>
          <input
            type="text"
            placeholder={isTa ? 'எ.கா: கோவில் தெரு, மெயின் ரோடு' : 'e.g. Temple Street, Main Road'}
            value={address.street}
            onChange={(e) => handleFieldChange('street', e.target.value)}
          />
        </div>

        {/* 4. Area / Village */}
        <div className="address-field-group">
          <label>
            4. {isTa ? 'கிராமம் / பகுதி' : 'Area / Village'} <span className="req">*</span>
          </label>
          <input
            type="text"
            placeholder={isTa ? 'எ.கா: காட்பாடி, அகரம்' : 'e.g. Katpadi, Agaram'}
            value={address.area_village}
            onChange={(e) => handleFieldChange('area_village', e.target.value)}
            required
          />
        </div>

        {/* 5. Landmark */}
        <div className="address-field-group">
          <label>
            5. {isTa ? 'அடையாளம் (Landmark - விருப்பத்திற்குரியது)' : 'Landmark (Optional)'}
          </label>
          <input
            type="text"
            placeholder={isTa ? 'எ.கா: பிள்ளையார் கோவில் அருகில்' : 'e.g. Near Pillayar Kovil'}
            value={address.landmark}
            onChange={(e) => handleFieldChange('landmark', e.target.value)}
          />
        </div>

        {/* 6. Pincode */}
        <div className="address-field-group">
          <label>
            6. {isTa ? 'அஞ்சல் குறியீடு (Pincode)' : 'Pincode (6 digits)'} <span className="req">*</span>
          </label>
          <input
            type="text"
            maxLength="6"
            placeholder="632014"
            value={address.pincode}
            onChange={(e) => handleFieldChange('pincode', e.target.value)}
            required
          />
        </div>

        {/* 7. Taluk */}
        <div className="address-field-group">
          <label>
            7. {isTa ? 'தாலுகா (Taluk)' : 'Taluk'} <span className="req">*</span>
          </label>
          <input
            type="text"
            placeholder={isTa ? 'எ.கா: காட்பாடி தாலுகா' : 'e.g. Katpadi Taluk'}
            value={address.taluk}
            onChange={(e) => handleFieldChange('taluk', e.target.value)}
          />
        </div>

        {/* 8. District */}
        <div className="address-field-group">
          <label>
            8. {isTa ? 'மாவட்டம்' : 'District'} <span className="req">*</span>
          </label>
          <select
            value={address.district}
            onChange={(e) => handleFieldChange('district', e.target.value)}
          >
            {TAMIL_NADU_DISTRICTS.map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        {/* 9. State */}
        <div className="address-field-group">
          <label>
            9. {isTa ? 'மாநிலம்' : 'State'} <span className="req">*</span>
          </label>
          <select
            value={address.state}
            onChange={(e) => handleFieldChange('state', e.target.value)}
          >
            {INDIAN_STATES.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {/* 10. Country */}
        <div className="address-field-group">
          <label>
            10. {isTa ? 'நாடு' : 'Country'}
          </label>
          <input
            type="text"
            value={address.country}
            onChange={(e) => handleFieldChange('country', e.target.value)}
          />
        </div>
      </div>

      {/* Review & Confirm Button */}
      <div className="address-confirm-box">
        <button
          type="button"
          className={`address-confirm-btn ${confirmed ? 'confirmed' : ''}`}
          onClick={handleConfirmAddress}
        >
          {confirmed
            ? (isTa ? '✓ முகவரி உறுதிசெய்யப்பட்டது' : '✓ Address Confirmed & Saved')
            : (isTa ? 'முகவரியை சரிபார்த்து உறுதிசெய்' : 'Review & Confirm Address')}
        </button>

        {confirmed && (
          <p className="address-confirmed-preview">
            📍 {[address.door_no, address.street, address.area_village, address.taluk, address.district, address.pincode].filter(Boolean).join(', ')}
          </p>
        )}
      </div>
    </div>
  )
}
