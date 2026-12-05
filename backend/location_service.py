import json
import urllib.request
import math

# Approximate coordinates for Tamil Nadu districts for accurate road distance calculation
TN_DISTRICT_COORDS = {
    "vellore": (12.9165, 79.1325),
    "tirupattur": (12.4925, 78.5678),
    "ranipet": (12.9224, 79.3328),
    "salem": (11.6643, 78.1460),
    "chennai": (13.0827, 80.2707),
    "coimbatore": (11.0168, 76.9558),
    "madurai": (9.9252, 78.1198),
    "tiruchirappalli": (10.7905, 78.7047),
    "thanjavur": (10.7870, 79.1378),
    "erode": (11.3410, 77.7172),
    "tirunelveli": (8.7139, 77.7567),
    "dharmapuri": (12.1211, 78.1582),
    "krishnagiri": (12.5186, 78.2137),
    "dindigul": (10.3673, 77.9803),
    "theni": (10.0104, 77.4768),
    "kanchipuram": (12.8342, 79.7036),
    "chengalpattu": (12.6841, 79.9836),
    "tiruvallur": (13.1432, 79.9074),
    "cuddalore": (11.7480, 79.7714),
    "villupuram": (11.9401, 79.4861),
    "namakkal": (11.2189, 78.1674),
    "karur": (10.9601, 78.0766),
    "pudukkottai": (10.3797, 78.8208),
    "tiruppur": (11.1085, 77.3411),
    "nilgiris": (11.4102, 76.6950),
    "kanyakumari": (8.0883, 77.5385),
    "thoothukudi": (8.7642, 78.1348),
    "ramanathapuram": (9.3639, 78.8395),
    "sivaganga": (9.8433, 78.4809),
    "virudhunagar": (9.5680, 77.9624),
    "tenkasi": (8.9594, 77.3152),
    "kallakurichi": (11.7383, 78.9639),
    "mayiladuthurai": (11.1075, 79.6524),
    "nagapattinam": (10.7672, 79.8449),
    "tiruvarur": (10.7725, 79.6365),
    "perambalur": (11.2342, 78.8818),
    "ariyalur": (11.1401, 79.0786)
}

def calculate_haversine_distance(lat1, lon1, lat2, lon2) -> float:
    R = 6371.0 # Earth radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    road_factor = 1.25 # Road curvature factor
    return round(R * c * road_factor, 1)

def estimate_district_distance(district1: str, district2: str) -> float:
    d1 = district1.lower().strip() if district1 else ""
    d2 = district2.lower().strip() if district2 else ""
    if not d1 or not d2 or d1 == d2:
        return 8.0 # local intra-district transport avg 8km

    c1 = TN_DISTRICT_COORDS.get(d1)
    c2 = TN_DISTRICT_COORDS.get(d2)

    if c1 and c2:
        return calculate_haversine_distance(c1[0], c1[1], c2[0], c2[1])

    return 35.0 # default estimated distance between neighboring districts

def estimate_transport_cost(distance_km: float, quantity_kg: float) -> float:
    """
    Realistic rural transport calculation in Tamil Nadu:
    - Base loading/handling: ₹200
    - Local auto / small tempo (up to 500kg): ~₹12/km
    - Mini truck (up to 2000kg): ~₹18/km
    """
    quantity_kg = max(50.0, float(quantity_kg))
    if quantity_kg <= 500:
        rate_per_km = 10.0
        base_charge = 150.0
    elif quantity_kg <= 2000:
        rate_per_km = 16.0
        base_charge = 300.0
    else:
        rate_per_km = 24.0
        base_charge = 500.0

    total = base_charge + (distance_km * rate_per_km)
    return round(total, 0)

def lookup_pincode(pincode: str) -> dict:
    clean_pin = str(pincode).strip()
    if len(clean_pin) != 6 or not clean_pin.isdigit():
        return {"success": False, "message": "Invalid pincode"}

    try:
        url = f"https://api.postalpincode.in/pincode/{clean_pin}"
        headers = {"User-Agent": "AgriAram/1.0"}
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=5) as response:
            data = json.loads(response.read().decode('utf-8'))
            if data and isinstance(data, list) and data[0].get("Status") == "Success":
                post_offices = data[0].get("PostOffice", [])
                if post_offices:
                    first = post_offices[0]
                    villages = [po.get("Name") for po in post_offices if po.get("Name")]
                    return {
                        "success": True,
                        "district": first.get("District"),
                        "state": first.get("State"),
                        "villages": villages,
                        "pincode": clean_pin
                    }
    except Exception as e:
        print(f"Pincode lookup error: {e}")

    # Fallback for common Tamil Nadu pincodes
    tn_samples = {
        "632001": {"district": "Vellore", "state": "Tamil Nadu", "villages": ["Vellore Fort", "Kosapet", "Otteri"]},
        "632014": {"district": "Vellore", "state": "Tamil Nadu", "villages": ["Katpadi", "VIT Campus", "Kangeyanallur"]},
        "632602": {"district": "Vellore", "state": "Tamil Nadu", "villages": ["Gudiyatham", "Nellorepet", "Pernambut"]},
        "635601": {"district": "Tirupattur", "state": "Tamil Nadu", "villages": ["Tirupattur Town", "Jolarpet", "Natrampalli"]},
        "636001": {"district": "Salem", "state": "Tamil Nadu", "villages": ["Salem Town", "Shevapet", "Ammapet"]},
        "641001": {"district": "Coimbatore", "state": "Tamil Nadu", "villages": ["Town Hall", "Gandhipuram", "R S Puram"]},
        "625001": {"district": "Madurai", "state": "Tamil Nadu", "villages": ["Madurai Town", "Simmakkal", "Goripalayam"]},
        "600001": {"district": "Chennai", "state": "Tamil Nadu", "villages": ["George Town", "Parrys", "Koyambedu"]}
    }

    if clean_pin in tn_samples:
        return {
            "success": True,
            "district": tn_samples[clean_pin]["district"],
            "state": tn_samples[clean_pin]["state"],
            "villages": tn_samples[clean_pin]["villages"],
            "pincode": clean_pin
        }

    return {"success": False, "message": "Pincode not found"}


def reverse_geocode_coords(lat: float, lon: float) -> dict:
    """
    Converts GPS latitude/longitude into a readable Indian address using OpenStreetMap Nominatim.
    Never invents or silently substitutes an approximate address on failure.
    """
    try:
        url = (
            f"https://nominatim.openstreetmap.org/reverse?format=jsonv2"
            f"&lat={float(lat)}&lon={float(lon)}&addressdetails=1&accept-language=en"
        )
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "AgriAramSmartMarketplace/1.0 (contact@agriaram.local)"},
        )
        with urllib.request.urlopen(req, timeout=6) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            addr = data.get("address") or {}
            if not addr:
                return {"success": False, "detail": "No readable address returned for these coordinates."}

            door_no = addr.get("house_number") or ""
            street = addr.get("road") or addr.get("residential") or addr.get("neighbourhood") or ""
            village = (
                addr.get("village")
                or addr.get("suburb")
                or addr.get("town")
                or addr.get("hamlet")
                or addr.get("city")
                or ""
            )
            taluk = addr.get("county") or addr.get("state_district") or ""
            district = (addr.get("state_district") or addr.get("city_district") or addr.get("city") or "").replace(" District", "").strip()
            state = addr.get("state") or ""
            pincode = addr.get("postcode") or ""

            return {
                "success": True,
                "latitude": float(lat),
                "longitude": float(lon),
                "door_no": door_no,
                "street": street,
                "village": village,
                "taluk": taluk,
                "district": district,
                "state": state,
                "pincode": pincode,
                "display_name": data.get("display_name") or "",
            }
    except Exception as e:
        return {
            "success": False,
            "detail": f"Reverse geocoding unavailable ({str(e)}). Please enter your address manually.",
        }
