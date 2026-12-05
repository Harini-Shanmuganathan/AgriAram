const API_BASE_URL = 'http://127.0.0.1:8000';

export async function apiRequest(endpoint, method = 'GET', data = null) {
  const token = sessionStorage.getItem('access_token');

  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const options = {
    method,
    headers,
  };

  if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
    options.body = JSON.stringify(data);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, options);

  let result = {};
  try {
    result = await response.json();
  } catch (err) {
    result = { message: 'Unexpected response from server' };
  }

  if (!response.ok) {
    throw new Error(result.detail || result.message || 'Something went wrong');
  }

  return result;
}

// System
export const testBackend = () => apiRequest('/');
export const testDatabase = () => apiRequest('/db-test');

// Auth & Profiles
export const registerFarmer = (data) => apiRequest('/register/farmer', 'POST', data);
export const registerBuyer = (data) => apiRequest('/register/buyer', 'POST', data);

export const loginUser = async (identifier, password, role = null) => {
  const payload = {
    email: identifier,
    phone: identifier,
    identifier: identifier,
    password,
  };
  if (role) {
    payload.role = role;
  }
  const result = await apiRequest('/login', 'POST', payload);

  sessionStorage.setItem('access_token', result.access_token);
  sessionStorage.setItem('user_role', result.role);
  sessionStorage.setItem('user_id', result.user_id);
  sessionStorage.setItem('full_name', result.full_name);

  return result;
};

export const getCurrentUser = () => apiRequest('/me');
export const updateProfile = (data) => apiRequest('/me', 'PUT', data);
export const changePassword = (current_password, new_password) =>
  apiRequest('/me/change-password', 'POST', { current_password, new_password });
export const logoutUser = () => {
  sessionStorage.clear();
};

export const sendOtp = (phone_or_email, purpose = 'registration') =>
  apiRequest('/auth/send-otp', 'POST', { phone_or_email, purpose });

export const verifyOtp = (phone_or_email, otp_code, purpose = 'registration') =>
  apiRequest('/auth/verify-otp', 'POST', { phone_or_email, otp_code, purpose });

export const forgotPassword = (phone_or_email, otp_code, new_password) =>
  apiRequest('/auth/forgot-password', 'POST', { phone_or_email, otp_code, new_password });

// Location
export const lookupPincode = (pincode) =>
  apiRequest(`/location/pincode/${pincode}`);
export const reverseGeocode = (lat, lon) =>
  apiRequest(`/location/reverse-geocode?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`);

// Dashboard Summaries
export const getFarmerSummary = () => apiRequest('/analytics/farmer-summary');
export const getBuyerSummary = () => apiRequest('/analytics/buyer-summary');

// Crops & AI Quality
export const estimateCropQuality = (photo, crop_name = '') =>
  apiRequest('/crops/estimate-quality', 'POST', { photo, crop_name });

export const addCrop = (cropData) => apiRequest('/crops', 'POST', cropData);
export const getMyCrops = () => apiRequest('/crops/my');
export const updateCrop = (cropId, updateData) =>
  apiRequest(`/crops/${cropId}`, 'PUT', updateData);
export const deleteCrop = (cropId) => apiRequest(`/crops/${cropId}`, 'DELETE');

export const browseCrops = (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.search) params.append('search', filters.search);
  if (filters.district) params.append('district', filters.district);
  if (filters.quality) params.append('quality', filters.quality);
  if (filters.category) params.append('category', filters.category);
  if (filters.min_price) params.append('min_price', filters.min_price);
  if (filters.max_price) params.append('max_price', filters.max_price);
  if (filters.min_quantity) params.append('min_quantity', filters.min_quantity);
  const qs = params.toString();
  return apiRequest(`/crops/browse${qs ? `?${qs}` : ''}`);
};

export const getFarmerProfile = (farmerId) =>
  apiRequest(`/farmers/${farmerId}/profile`);

// Requirements
export const postRequirement = (reqData) =>
  apiRequest('/requirements', 'POST', reqData);
export const getMyRequirements = () => apiRequest('/requirements/my');
export const deleteRequirement = (reqId) =>
  apiRequest(`/requirements/${reqId}`, 'DELETE');
export const browseRequirements = (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.crop) params.append('crop', filters.crop);
  if (filters.district) params.append('district', filters.district);
  if (filters.search) params.append('search', filters.search);
  if (filters.min_quantity) params.append('min_quantity', filters.min_quantity);
  const qs = params.toString();
  return apiRequest(`/requirements/browse${qs ? `?${qs}` : ''}`);
};

// Offers & Recommendations
export const makeOffer = (offerData) => apiRequest('/offers', 'POST', offerData);
export const getFarmerOffers = () => apiRequest('/offers/farmer');
export const getBuyerOffers = () => apiRequest('/offers/buyer');
export const updateOfferStatus = (offerId, status, extra = {}) =>
  apiRequest(`/offers/${offerId}/status`, 'PATCH', { status, ...extra });
export const getRecommendedBuyers = (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.crop_id) params.append('crop_id', filters.crop_id);
  if (filters.crop) params.append('crop', filters.crop);
  if (filters.radius_km) params.append('radius_km', filters.radius_km);
  const qs = params.toString();
  return apiRequest(`/farmer/recommended-buyers${qs ? `?${qs}` : ''}`);
};

// Orders & Disputes
export const placeOrder = (orderData) =>
  apiRequest('/orders', 'POST', orderData);
export const getFarmerOrders = () => apiRequest('/orders/farmer');
export const getBuyerOrders = () => apiRequest('/orders/buyer');
export const updateOrderStatus = (orderId, statusOrPayload) => {
  const body = typeof statusOrPayload === 'string'
    ? { status: statusOrPayload }
    : statusOrPayload;
  return apiRequest(`/orders/${orderId}/status`, 'PATCH', body);
};

export const createDispute = (disputeData) =>
  apiRequest('/disputes', 'POST', disputeData);
export const getMyDisputes = () => apiRequest('/disputes/my');

// Market & Intelligence
export const getPriceForecast = (crop = '') =>
  apiRequest(`/market/price-forecast${crop ? `?crop=${encodeURIComponent(crop)}` : ''}`);
export const getUnsoldRecovery = (crop = 'tomato') =>
  apiRequest(`/unsold-recovery?crop=${encodeURIComponent(crop)}`);
export const getFarmerUnsoldRecovery = () => apiRequest('/farmer/unsold-recovery');
export const applyUnsoldRecovery = (cropId, payload) =>
  apiRequest(`/crops/${cropId}/apply-recovery`, 'POST', payload);

export const getGroupDeals = (dealType = '') =>
  apiRequest(`/group-deals${dealType ? `?deal_type=${dealType}` : ''}`);
export const createGroupDeal = (dealData) =>
  apiRequest('/group-deals', 'POST', dealData);
export const joinGroupDeal = (groupId, quantity) =>
  apiRequest(`/group-deals/${groupId}/join`, 'POST', { quantity });

// Notifications
export const getNotifications = () => apiRequest('/notifications');
export const markNotificationRead = (notificationId) =>
  apiRequest(`/notifications/${notificationId}/read`, 'PATCH');

// Tamil Voice Assistant (kept for backward compatibility)
export const processVoiceQuery = (query, role = 'farmer') =>
  apiRequest('/voice/process', 'POST', { query, role });

// ── Centralized AI Assistant ──────────────────────────────────────────────────
// Used by: Home Page AI Widget (visitor) and Farmer/Buyer Dashboard Modal
// role: 'visitor' | 'farmer' | 'buyer'
// voice: 'female' | 'male'
// language: 'ta' | 'en'
// speed: 0.75 | 1.0 | 1.25
export const aiChat = (message, language = 'ta', role = 'visitor', voice = 'female', speed = 1.0) =>
  apiRequest('/ai/chat', 'POST', { message, language, role, voice, speed });

// Standalone TTS — convert any text to Edge-TTS neural audio (base64)
// voice: e.g. 'ta-IN-PallaviNeural' | 'ta-IN-ValluvarNeural'
// rate: e.g. '+0%' | '+25%' | '-25%'
export const aiTts = (text, voice = 'ta-IN-PallaviNeural', rate = '+0%') =>
  apiRequest('/ai/tts', 'POST', { text, voice, rate });
