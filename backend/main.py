import os
import re
import json
import random
import asyncio
import jwt
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone, date
from dotenv import load_dotenv

from fastapi import FastAPI, HTTPException, Depends, Query, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from mysql.connector import Error, IntegrityError
from pwdlib import PasswordHash

from database import get_db_connection
from sms_service import generate_otp, send_sms_otp
from quality_ai import analyze_crop_image
from price_forecasting import get_all_market_prices, get_crop_forecast
from location_service import lookup_pincode, estimate_district_distance, estimate_transport_cost, reverse_geocode_coords, calculate_haversine_distance
from voice_service import process_voice_query
from ai_service import generate_ai_chat_response, synthesize_speech_base64, DEFAULT_VOICES

_backend_dir = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(_backend_dir, ".env"))

SECRET_KEY = os.getenv("SECRET_KEY", "-Qr6bnVzXLDj7TsszlAb-7e6lzTIhf0hczIN6iQFa_4")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))

security = HTTPBearer()
password_hash = PasswordHash.recommended()


def ensure_schema_columns():
    """Safely add additive nullable columns needed by enhanced Farmer & Buyer pages."""
    additions = [
        ("users", "profile_photo", "LONGTEXT NULL"),
        ("users", "preferred_language", "VARCHAR(10) DEFAULT 'ta'"),
        ("users", "is_phone_verified", "TINYINT(1) DEFAULT 0"),
        ("farmer_profiles", "main_crops", "VARCHAR(255) NULL"),
        ("farmer_profiles", "farming_type", "VARCHAR(100) NULL"),
        ("crops", "crop_category", "VARCHAR(100) NULL"),
        ("crops", "harvest_date", "DATE NULL"),
        ("crops", "available_until", "DATE NULL"),
        ("crops", "notes", "TEXT NULL"),
        ("crops", "unsold_notified_at", "DATETIME NULL"),
        ("crops", "pickup_door_no", "VARCHAR(50) NULL"),
        ("crops", "pickup_street", "VARCHAR(150) NULL"),
        ("crops", "pickup_village", "VARCHAR(120) NULL"),
        ("crops", "pickup_taluk", "VARCHAR(120) NULL"),
        ("crops", "pickup_pincode", "VARCHAR(20) NULL"),
        ("crops", "pickup_landmark", "VARCHAR(150) NULL"),
        ("crops", "pickup_instructions", "TEXT NULL"),
        ("crops", "location_source", "VARCHAR(30) NULL"),
        ("requirements", "required_date", "DATE NULL"),
        ("requirements", "delivery_preference", "VARCHAR(50) NULL"),
        ("requirements", "expected_price_max", "DECIMAL(10,2) NULL"),
    ]
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        for table_name, col_name, col_def in additions:
            cur.execute(
                """
                SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = %s AND COLUMN_NAME = %s
                """,
                (table_name, col_name)
            )
            exists = cur.fetchone()[0] > 0
            if not exists:
                cur.execute(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_def}")
        conn.commit()
    except Exception as e:
        print(f"Schema check warning: {e}")
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


def check_unsold_and_expiring_crops():
    """
    Monitors active/partially-sold crops for approaching or passed available_until dates.
    Sends deduplicated notifications without ever altering prices or selling without consent.
    """
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)
        today = date.today()
        soon_cutoff = today + timedelta(days=2)

        cur.execute(
            """
            SELECT c.crop_id, c.farmer_id, c.crop_name, c.available_quantity, c.price,
                   c.available_until, c.status, c.unsold_notified_at
            FROM crops c
            WHERE c.available_quantity > 0
              AND c.available_until IS NOT NULL
              AND c.status IN ('Available', 'Active', 'Partially Sold', 'Needs Attention', 'Expired')
            """
        )
        rows = cur.fetchall()
        for row in rows:
            avail_until = row["available_until"]
            if isinstance(avail_until, datetime):
                avail_until = avail_until.date()

            last_notified = row.get("unsold_notified_at")
            notified_recently = bool(last_notified and (datetime.now() - last_notified) < timedelta(hours=20))

            if avail_until < today:
                if row["status"] in ("Available", "Active", "Partially Sold"):
                    cur.execute("UPDATE crops SET status = 'Needs Attention' WHERE crop_id = %s", (row["crop_id"],))
                if not notified_recently:
                    qty = float(row["available_quantity"])
                    add_notification(
                        cur,
                        row["farmer_id"],
                        f"Unsold crop needs attention: {row['crop_name']}",
                        f"Your {qty:g} kg of {row['crop_name']} passed its Available Until date ({avail_until}). Open My Crops to review matching buyers or revise your price.",
                        "unsold_recovery",
                        "myCrops"
                    )
                    cur.execute("UPDATE crops SET unsold_notified_at = NOW() WHERE crop_id = %s", (row["crop_id"],))
            elif avail_until <= soon_cutoff and not notified_recently:
                qty = float(row["available_quantity"])
                add_notification(
                    cur,
                    row["farmer_id"],
                    f"Crop availability ending soon: {row['crop_name']}",
                    f"Your {qty:g} kg of {row['crop_name']} is available until {avail_until}. Check Find Buyers or My Crops to connect with buyers in time.",
                    "crop_expiring",
                    "myCrops"
                )
                cur.execute("UPDATE crops SET unsold_notified_at = NOW() WHERE crop_id = %s", (row["crop_id"],))
        conn.commit()
    except Exception as e:
        print(f"Unsold crop scheduler warning: {e}")
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


_scheduler_task = None


async def _unsold_scheduler_loop():
    while True:
        try:
            check_unsold_and_expiring_crops()
        except Exception:
            pass
        await asyncio.sleep(6 * 3600)


@asynccontextmanager
async def lifespan(app_instance: FastAPI):
    ensure_schema_columns()
    check_unsold_and_expiring_crops()
    global _scheduler_task
    _scheduler_task = asyncio.create_task(_unsold_scheduler_loop())
    try:
        yield
    finally:
        if _scheduler_task:
            _scheduler_task.cancel()


app = FastAPI(
    title="AgriAram API",
    description="Smart Farmer-Buyer Marketplace with Tamil Voice Assistance & MySQL backend",
    version="2.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------- UTILITY & AUTH HELPERS ----------------

def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=JWT_ALGORITHM)


def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[JWT_ALGORITHM])
        user_id = int(payload.get("sub"))
        role = payload.get("role")
        return {"user_id": user_id, "role": role}
    except (jwt.InvalidTokenError, KeyError, ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token. Please login again."
        )


def require_farmer(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user["role"] != "farmer":
        raise HTTPException(status_code=403, detail="Access restricted to Farmer accounts.")
    return current_user


def require_buyer(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user["role"] != "buyer":
        raise HTTPException(status_code=403, detail="Access restricted to Buyer accounts.")
    return current_user


def add_notification(cursor, user_id: int, title: str, message: str, notif_type: str = "general", link: str = None):
    try:
        cursor.execute(
            """
            INSERT INTO notifications (user_id, title, message, type, link)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (user_id, title, message, notif_type, link)
        )
    except Exception as e:
        print(f"Error adding notification: {e}")


# ---------------- SYSTEM & DATABASE CHECK ----------------

@app.get("/")
def home():
    return {
        "status": "online",
        "app": "AgriAram",
        "message": "AgriAram Smart Farmer-Buyer Marketplace Backend is running successfully!",
        "version": "2.0.0"
    }


@app.get("/db-test")
def test_database():
    conn = None
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("SELECT DATABASE()")
        db_name = cur.fetchone()[0]
        cur.execute("SHOW TABLES")
        tables = [t[0] for t in cur.fetchall()]
        cur.close()
        return {
            "status": "connected",
            "message": "MySQL connected successfully!",
            "database": db_name,
            "table_count": len(tables),
            "tables": tables
        }
    except Error as e:
        raise HTTPException(status_code=500, detail=f"Database connection error: {str(e)}")
    finally:
        if conn and conn.is_connected():
            conn.close()


# ---------------- LOCATION & PINCODE ----------------

@app.get("/location/pincode/{pincode}")
def get_pincode_details(pincode: str):
    res = lookup_pincode(pincode)
    if not res.get("success"):
        raise HTTPException(status_code=404, detail="Pincode not found or lookup failed.")
    return res


@app.get("/location/reverse-geocode")
def reverse_geocode_endpoint(lat: float, lon: float):
    res = reverse_geocode_coords(lat, lon)
    if not res.get("success"):
        raise HTTPException(status_code=503, detail=res.get("detail") or "Unable to resolve address from coordinates.")
    return res


# ---------------- OTP & PHONE VERIFICATION ----------------

class SendOTPRequest(BaseModel):
    phone_or_email: str
    purpose: str = "registration"


class VerifyOTPRequest(BaseModel):
    phone_or_email: str
    otp_code: str
    purpose: str = "registration"


class ForgotPasswordRequest(BaseModel):
    phone_or_email: str
    otp_code: str
    new_password: str = Field(min_length=8)


@app.post("/auth/send-otp")
def send_otp_endpoint(req: SendOTPRequest):
    target = req.phone_or_email.strip()
    if not target:
        raise HTTPException(status_code=400, detail="Phone number or email is required.")

    otp_code = generate_otp()
    expires_at = datetime.now() + timedelta(minutes=10)

    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO otp_verifications (phone_or_email, otp_code, purpose, expires_at)
            VALUES (%s, %s, %s, %s)
            """,
            (target, otp_code, req.purpose, expires_at)
        )
        conn.commit()

        # Send actual SMS if phone number
        sms_result = send_sms_otp(target, otp_code, req.purpose)

        return {
            "success": True,
            "message": "OTP sent successfully to " + target,
            "dev_otp": sms_result.get("dev_otp"),
            "provider": sms_result.get("provider")
        }
    except Error as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate OTP: {str(e)}")
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.post("/auth/verify-otp")
def verify_otp_endpoint(req: VerifyOTPRequest):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)
        cur.execute(
            """
            SELECT otp_id, otp_code, expires_at, is_verified
            FROM otp_verifications
            WHERE phone_or_email = %s AND purpose = %s
            ORDER BY otp_id DESC LIMIT 1
            """,
            (req.phone_or_email.strip(), req.purpose)
        )
        row = cur.fetchone()

        if not row:
            raise HTTPException(status_code=400, detail="No OTP requested for this phone or email.")

        if row["is_verified"]:
            return {"success": True, "message": "OTP already verified."}

        if datetime.now() > row["expires_at"]:
            raise HTTPException(status_code=400, detail="OTP has expired. Please request a new one.")

        if row["otp_code"] != req.otp_code.strip():
            raise HTTPException(status_code=400, detail="Incorrect OTP. Please check and try again.")

        cur.execute("UPDATE otp_verifications SET is_verified = 1 WHERE otp_id = %s", (row["otp_id"],))
        conn.commit()

        return {"success": True, "message": "OTP verified successfully!"}
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.post("/auth/forgot-password")
def forgot_password_endpoint(req: ForgotPasswordRequest):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        # Verify OTP
        cur.execute(
            """
            SELECT otp_id, expires_at, is_verified, otp_code
            FROM otp_verifications
            WHERE phone_or_email = %s AND purpose = 'forgot_password'
            ORDER BY otp_id DESC LIMIT 1
            """,
            (req.phone_or_email.strip(),)
        )
        otp_row = cur.fetchone()

        if not otp_row or otp_row["otp_code"] != req.otp_code.strip():
            raise HTTPException(status_code=400, detail="Invalid OTP code.")

        if datetime.now() > otp_row["expires_at"]:
            raise HTTPException(status_code=400, detail="OTP has expired.")

        # Update user password
        new_hash = password_hash.hash(req.new_password)
        cur.execute(
            """
            UPDATE users
            SET password_hash = %s
            WHERE email = %s OR phone = %s
            """,
            (new_hash, req.phone_or_email.strip(), req.phone_or_email.strip())
        )

        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="No user found matching this email or phone.")

        cur.execute("UPDATE otp_verifications SET is_verified = 1 WHERE otp_id = %s", (otp_row["otp_id"],))
        conn.commit()

        return {"success": True, "message": "Password reset successfully! Please login with your new password."}
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


# ---------------- USER REGISTRATION & LOGIN ----------------

class UserBase(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: str | None = Field(default=None, max_length=255)
    phone: str = Field(min_length=10, max_length=20)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("full_name")
    @classmethod
    def validate_name(cls, value):
        val = str(value).strip()
        if len(val) < 2:
            raise ValueError("Full Name must contain at least 2 characters")
        return val

    @field_validator("email")
    @classmethod
    def validate_email(cls, value):
        if not value or not str(value).strip():
            return None
        val = str(value).strip().lower()
        if "@" not in val or "." not in val.split("@")[-1]:
            raise ValueError("Enter a valid email address")
        return val

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value):
        if not value or not str(value).strip():
            raise ValueError("Mobile number is required")
        cleaned = re.sub(r"[\s\-\+\(\)]", "", str(value).strip())
        if len(cleaned) > 10 and cleaned.startswith("91"):
            cleaned = cleaned[2:]
        if len(cleaned) != 10 or not cleaned.isdigit():
            raise ValueError("Enter a valid 10-digit mobile number")
        return cleaned


class FarmerRegistration(UserBase):
    # Essential Farm Location (Approximate discovery location)
    area_village: str = Field(min_length=1, max_length=100)
    pincode: str = Field(min_length=6, max_length=10)
    district: str = Field(min_length=1, max_length=100)
    state: str = Field(default="Tamil Nadu", min_length=1, max_length=100)
    country: str = Field(default="India", max_length=50)
    # Optional Farm & Detailed Pickup Fields (can also be added later via My Profile)
    farm_name: str | None = Field(default=None, max_length=150)
    land_area: float | None = Field(default=None)
    land_unit: str | None = Field(default="acres", max_length=20)
    door_no: str | None = Field(default=None, max_length=50)
    street: str | None = Field(default=None, max_length=150)
    taluk: str | None = Field(default=None, max_length=100)
    village: str | None = None
    building_name: str | None = None
    landmark: str | None = None
    location_instructions: str | None = None
    latitude: float | None = None
    longitude: float | None = None

    @field_validator("pincode")
    @classmethod
    def validate_pincode(cls, value):
        if not value or not str(value).strip():
            raise ValueError("Pincode is required")
        val = str(value).strip()
        if not re.match(r"^\d{6}$", val):
            raise ValueError("Enter a valid 6-digit Indian Pincode")
        return val

    @field_validator("land_area", mode="before")
    @classmethod
    def validate_land_area(cls, value):
        if value is None or str(value).strip() == "":
            return None
        try:
            val = float(value)
            if val <= 0:
                raise ValueError("Farm area must be greater than 0")
            return val
        except (TypeError, ValueError):
            raise ValueError("Total farm area must be a valid positive number")

    @field_validator("farm_name", "door_no", "street", "taluk", "building_name", "landmark", "location_instructions", mode="before")
    @classmethod
    def normalize_optional_str(cls, value):
        if value is None:
            return None
        s = str(value).strip()
        return s or None


class BuyerRegistration(UserBase):
    business_name: str = Field(min_length=1, max_length=150)
    buyer_type: str = Field(min_length=1, max_length=100)
    # Delivery Address (Compulsory)
    door_no: str = Field(min_length=1, max_length=50)
    street: str = Field(min_length=1, max_length=150)
    area_village: str = Field(min_length=1, max_length=100)
    pincode: str = Field(min_length=6, max_length=10)
    taluk: str = Field(min_length=1, max_length=100)
    district: str = Field(min_length=1, max_length=100)
    state: str = Field(default="Tamil Nadu", min_length=1, max_length=100)
    country: str = Field(default="India", max_length=50)
    # Optional Fields
    alternate_phone: str | None = None
    building_name: str | None = None
    landmark: str | None = None
    delivery_instructions: str | None = None
    business_address: str | None = None
    latitude: float | None = None
    longitude: float | None = None

    @field_validator("pincode")
    @classmethod
    def validate_pincode(cls, value):
        if not value or not str(value).strip():
            raise ValueError("Pincode is required")
        val = str(value).strip()
        if not re.match(r"^\d{6}$", val):
            raise ValueError("Enter a valid 6-digit Indian Pincode")
        return val

    @field_validator("alternate_phone")
    @classmethod
    def validate_alt_phone(cls, value):
        if not value or not str(value).strip():
            return None
        cleaned = re.sub(r"[\s\-\+\(\)]", "", str(value).strip())
        if len(cleaned) > 10 and cleaned.startswith("91"):
            cleaned = cleaned[2:]
        return cleaned or None


@app.post("/register/farmer", status_code=201)
def register_farmer(farmer: FarmerRegistration):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        conn.start_transaction()
        cur = conn.cursor()

        # Check duplicate mobile number
        cur.execute("SELECT user_id FROM users WHERE phone = %s", (farmer.phone,))
        if cur.fetchone():
            raise HTTPException(status_code=409, detail="Mobile number is already registered.")

        # Check duplicate email only if email is provided
        if farmer.email:
            cur.execute("SELECT user_id FROM users WHERE email = %s", (farmer.email,))
            if cur.fetchone():
                raise HTTPException(status_code=409, detail="Email address is already registered.")

        hashed_password = password_hash.hash(farmer.password)

        cur.execute(
            """
            INSERT INTO users (full_name, email, phone, password_hash, role)
            VALUES (%s, %s, %s, %s, 'farmer')
            """,
            (farmer.full_name, farmer.email or None, farmer.phone, hashed_password)
        )
        user_id = cur.lastrowid

        village_value = farmer.village or farmer.area_village or None

        cur.execute(
            """
            INSERT INTO farmer_profiles (
                user_id, farm_name, village, district, state, pincode, land_area, land_unit,
                latitude, longitude, door_no, building_name, street, area_village, landmark, taluk, country,
                location_instructions
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                user_id,
                farmer.farm_name,
                village_value,
                farmer.district,
                farmer.state,
                farmer.pincode,
                farmer.land_area,
                farmer.land_unit,
                farmer.latitude,
                farmer.longitude,
                farmer.door_no,
                farmer.building_name,
                farmer.street,
                farmer.area_village or village_value,
                farmer.landmark,
                farmer.taluk,
                farmer.country or "India",
                farmer.location_instructions
            )
        )

        add_notification(
            cur,
            user_id,
            "Welcome to AgriAram! / அக்ரிஆரத்திற்கு வரவேற்கிறோம்!",
            "Your farmer account has been created. Start listing your crops to connect with buyers directly.",
            "general"
        )

        conn.commit()

        return {
            "message": "Farmer registered successfully!",
            "user_id": user_id,
            "role": "farmer"
        }
    except IntegrityError as ie:
        if conn: conn.rollback()
        raise HTTPException(status_code=409, detail="Mobile number or email already registered.")
    except HTTPException:
        if conn: conn.rollback()
        raise
    except Error as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Farmer registration failed: {str(e)}")
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.post("/register/buyer", status_code=201)
def register_buyer(buyer: BuyerRegistration):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        conn.start_transaction()
        cur = conn.cursor()

        # Check duplicate mobile number
        cur.execute("SELECT user_id FROM users WHERE phone = %s", (buyer.phone,))
        if cur.fetchone():
            raise HTTPException(status_code=409, detail="Mobile number is already registered.")

        # Check duplicate email only if email is provided
        if buyer.email:
            cur.execute("SELECT user_id FROM users WHERE email = %s", (buyer.email,))
            if cur.fetchone():
                raise HTTPException(status_code=409, detail="Email address is already registered.")

        hashed_password = password_hash.hash(buyer.password)

        cur.execute(
            """
            INSERT INTO users (full_name, email, phone, password_hash, role)
            VALUES (%s, %s, %s, %s, 'buyer')
            """,
            (buyer.full_name, buyer.email or None, buyer.phone, hashed_password)
        )
        user_id = cur.lastrowid

        # Compute business_address (complete delivery address) if not directly provided
        address_parts = [p for p in [buyer.door_no, buyer.building_name, buyer.street, buyer.area_village, buyer.taluk, buyer.district, buyer.state, buyer.pincode] if p]
        composed_address = buyer.business_address or (", ".join(address_parts) if address_parts else None)

        cur.execute(
            """
            INSERT INTO buyer_profiles (
                user_id, business_name, buyer_type, business_address, district, state, pincode,
                latitude, longitude, door_no, building_name, street, area_village, landmark, taluk, country,
                delivery_instructions, alternate_phone
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                user_id,
                buyer.business_name,
                buyer.buyer_type,
                composed_address,
                buyer.district,
                buyer.state,
                buyer.pincode,
                buyer.latitude,
                buyer.longitude,
                buyer.door_no,
                buyer.building_name,
                buyer.street,
                buyer.area_village,
                buyer.landmark,
                buyer.taluk,
                buyer.country or "India",
                buyer.delivery_instructions,
                buyer.alternate_phone
            )
        )

        add_notification(
            cur,
            user_id,
            "Welcome to AgriAram! / அக்ரிஆரத்திற்கு வரவேற்கிறோம்!",
            "Your buyer account is ready. Browse fresh crops or post your specific purchasing requirements.",
            "general"
        )

        conn.commit()

        return {
            "message": "Buyer registered successfully!",
            "user_id": user_id,
            "role": "buyer"
        }
    except IntegrityError as ie:
        if conn: conn.rollback()
        raise HTTPException(status_code=409, detail="Mobile number or email already registered.")
    except HTTPException:
        if conn: conn.rollback()
        raise
    except Error as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Buyer registration failed: {str(e)}")
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


class UserLogin(BaseModel):
    email: str | None = None
    phone: str | None = None
    identifier: str | None = None
    password: str
    role: str | None = None

    @field_validator("email", "phone", "identifier")
    @classmethod
    def normalize_fields(cls, value):
        if value is None:
            return None
        val = str(value).strip()
        return val if val else None


@app.post("/login")
def login(user: UserLogin):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        # Extract login identifier from phone, identifier, or email
        raw_ident = ""
        for candidate in [user.phone, user.identifier, user.email]:
            if candidate is not None and str(candidate).strip():
                raw_ident = str(candidate).strip()
                break

        if not raw_ident:
            raise HTTPException(status_code=401, detail="Mobile number or email is required")

        ident = raw_ident
        ident_lower = ident.lower()

        # Clean digits for phone matching (supports 10-digit, +91, 91, leading 0, spaces, dashes)
        digits = re.sub(r"\D", "", ident)
        cleaned_phone = digits
        if len(cleaned_phone) == 11 and cleaned_phone.startswith("0"):
            cleaned_phone = cleaned_phone[1:]
        elif len(cleaned_phone) > 10 and cleaned_phone.startswith("91"):
            cleaned_phone = cleaned_phone[2:]

        # Build safe query conditions ensuring NULL / empty strings never match
        query_conditions = []
        params = []

        if len(cleaned_phone) == 10:
            query_conditions.append("(phone IS NOT NULL AND phone != '' AND (phone = %s OR phone = %s))")
            params.extend([cleaned_phone, ident])

        if "@" in ident:
            query_conditions.append("(email IS NOT NULL AND email != '' AND (email = %s OR email = %s))")
            params.extend([ident_lower, ident])
        else:
            query_conditions.append("(email IS NOT NULL AND email != '' AND (email = %s OR email = %s))")
            params.extend([ident_lower, ident])
            if len(cleaned_phone) != 10 and digits:
                query_conditions.append("(phone IS NOT NULL AND phone != '' AND phone = %s)")
                params.append(digits)

        where_clause = " OR ".join(query_conditions)
        cur.execute(
            f"""
            SELECT user_id, full_name, email, phone, password_hash, role, is_active,
                   profile_photo, preferred_language, is_phone_verified
            FROM users
            WHERE {where_clause}
            """,
            tuple(params)
        )
        db_user = cur.fetchone()

        # Check user existence and verify password
        pw_ok = False
        if db_user and db_user.get("password_hash"):
            try:
                pw_ok = password_hash.verify(user.password, db_user["password_hash"])
                if not pw_ok and user.password != user.password.strip():
                    pw_ok = password_hash.verify(user.password.strip(), db_user["password_hash"])
            except Exception:
                pw_ok = False

        if not db_user or not pw_ok:
            raise HTTPException(status_code=401, detail="Invalid email/phone or password")

        if not db_user["is_active"]:
            raise HTTPException(status_code=403, detail="Your account is inactive")

        # Optional portal/role check: warn user with clear message if account is of different role
        if user.role and str(user.role).strip():
            req_role = str(user.role).strip().lower()
            user_role = (db_user["role"] or "").strip().lower()
            if req_role != user_role:
                portal_label = "Farmer" if req_role == "farmer" else "Buyer"
                account_label = "Farmer" if user_role == "farmer" else "Buyer"
                raise HTTPException(
                    status_code=403,
                    detail=f"This account is registered as a {account_label}. Please switch to the {account_label} portal to log in."
                )

        # Fetch extra profile info including full address
        profile_info = {}
        if db_user["role"] == "farmer":
            cur.execute("""
                SELECT farm_name, village, district, state, pincode, land_area, land_unit,
                       latitude, longitude, door_no, building_name, street, area_village, landmark, taluk, country,
                       location_instructions, main_crops, farming_type
                FROM farmer_profiles WHERE user_id = %s
            """, (db_user["user_id"],))
            profile_info = cur.fetchone() or {}
        elif db_user["role"] == "buyer":
            cur.execute("""
                SELECT business_name, buyer_type, business_address, district, state, pincode,
                       latitude, longitude, door_no, building_name, street, area_village, landmark, taluk, country,
                       delivery_instructions, alternate_phone
                FROM buyer_profiles WHERE user_id = %s
            """, (db_user["user_id"],))
            profile_info = cur.fetchone() or {}

        profile_info["profile_photo"] = db_user.get("profile_photo")
        profile_info["preferred_language"] = db_user.get("preferred_language") or "en"
        profile_info["is_phone_verified"] = bool(db_user.get("is_phone_verified"))

        token = create_access_token({
            "sub": str(db_user["user_id"]),
            "role": db_user["role"],
            "name": db_user["full_name"]
        })

        return {
            "message": "Login successful!",
            "access_token": token,
            "token_type": "bearer",
            "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            "user_id": db_user["user_id"],
            "full_name": db_user["full_name"],
            "role": db_user["role"],
            "profile_photo": db_user.get("profile_photo"),
            "preferred_language": db_user.get("preferred_language") or "en",
            "is_phone_verified": bool(db_user.get("is_phone_verified")),
            "profile": profile_info
        }
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/me")
def get_current_user_profile(current_user: dict = Depends(get_current_user)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)
        cur.execute(
            """
            SELECT user_id, full_name, email, phone, role, profile_photo, preferred_language, is_phone_verified, created_at
            FROM users
            WHERE user_id = %s
            """,
            (current_user["user_id"],)
        )
        u = cur.fetchone()
        if not u:
            raise HTTPException(status_code=404, detail="User not found.")

        profile_data = {}
        if u["role"] == "farmer":
            cur.execute("SELECT * FROM farmer_profiles WHERE user_id = %s", (u["user_id"],))
            profile_data = cur.fetchone() or {}
        elif u["role"] == "buyer":
            cur.execute("SELECT * FROM buyer_profiles WHERE user_id = %s", (u["user_id"],))
            profile_data = cur.fetchone() or {}

        profile_data["profile_photo"] = u.get("profile_photo")
        profile_data["preferred_language"] = u.get("preferred_language") or "en"
        profile_data["is_phone_verified"] = bool(u.get("is_phone_verified"))

        return {
            "user_id": u["user_id"],
            "full_name": u["full_name"],
            "email": u["email"],
            "phone": u["phone"],
            "role": u["role"],
            "profile_photo": u.get("profile_photo"),
            "preferred_language": u.get("preferred_language") or "en",
            "is_phone_verified": bool(u.get("is_phone_verified")),
            "profile": profile_data
        }
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


class ProfileUpdate(BaseModel):
    full_name: str | None = None
    email: str | None = None
    profile_photo: str | None = None
    preferred_language: str | None = None
    farm_name: str | None = None
    land_area: float | None = None
    land_unit: str | None = None
    main_crops: str | None = None
    farming_type: str | None = None
    location_instructions: str | None = None
    business_name: str | None = None
    buyer_type: str | None = None
    delivery_instructions: str | None = None
    alternate_phone: str | None = None
    door_no: str | None = None
    building_name: str | None = None
    street: str | None = None
    area_village: str | None = None
    village: str | None = None
    landmark: str | None = None
    taluk: str | None = None
    district: str | None = None
    state: str | None = None
    pincode: str | None = None


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=6)


@app.post("/me/change-password")
def change_password(body: ChangePasswordRequest, current_user: dict = Depends(get_current_user)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)
        user_id = current_user["user_id"]

        cur.execute("SELECT password_hash FROM users WHERE user_id = %s", (user_id,))
        row = cur.fetchone()
        if not row or not row.get("password_hash"):
            raise HTTPException(status_code=404, detail="User account not found.")

        if not password_hash.verify(body.current_password, row["password_hash"]):
            raise HTTPException(status_code=400, detail="Current password is incorrect.")

        if body.current_password == body.new_password:
            raise HTTPException(status_code=400, detail="New password must be different from current password.")

        new_hash = password_hash.hash(body.new_password)
        cur.execute("UPDATE users SET password_hash = %s WHERE user_id = %s", (new_hash, user_id))
        conn.commit()
        return {"success": True, "message": "Password changed successfully!"}
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.put("/me")
def update_current_user_profile(body: ProfileUpdate, current_user: dict = Depends(get_current_user)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)
        user_id = current_user["user_id"]

        # Update users table fields
        u_updates = []
        u_params = []
        if body.full_name and len(body.full_name.strip()) >= 2:
            u_updates.append("full_name = %s")
            u_params.append(body.full_name.strip())

        if body.email is not None and "@" in body.email:
            u_updates.append("email = %s")
            u_params.append(body.email.strip().lower())

        if body.profile_photo is not None:
            u_updates.append("profile_photo = %s")
            u_params.append(body.profile_photo if body.profile_photo.strip() else None)

        if body.preferred_language is not None and body.preferred_language.strip().lower() in ("en", "ta"):
            u_updates.append("preferred_language = %s")
            u_params.append(body.preferred_language.strip().lower())

        if u_updates:
            u_params.append(user_id)
            cur.execute(f"UPDATE users SET {', '.join(u_updates)} WHERE user_id = %s", tuple(u_params))

        # Check role
        cur.execute("SELECT role FROM users WHERE user_id = %s", (user_id,))
        user_row = cur.fetchone()
        role = user_row["role"] if user_row else "farmer"

        if role == "farmer":
            f_updates = []
            f_params = []
            if body.farm_name is not None:
                f_updates.append("farm_name = %s")
                f_params.append(body.farm_name.strip())
            if body.land_area is not None and body.land_area > 0:
                f_updates.append("land_area = %s")
                f_params.append(float(body.land_area))
            if body.land_unit is not None:
                f_updates.append("land_unit = %s")
                f_params.append(body.land_unit.strip())
            if body.main_crops is not None:
                f_updates.append("main_crops = %s")
                f_params.append(body.main_crops.strip() or None)
            if body.farming_type is not None:
                f_updates.append("farming_type = %s")
                f_params.append(body.farming_type.strip() or None)
            if body.door_no is not None:
                f_updates.append("door_no = %s")
                f_params.append(body.door_no.strip())
            if body.building_name is not None:
                f_updates.append("building_name = %s")
                f_params.append(body.building_name.strip() or None)
            if body.street is not None:
                f_updates.append("street = %s")
                f_params.append(body.street.strip())
            if body.area_village is not None:
                f_updates.append("area_village = %s")
                f_params.append(body.area_village.strip())
            if body.village is not None:
                f_updates.append("village = %s")
                f_params.append(body.village.strip())
            if body.landmark is not None:
                f_updates.append("landmark = %s")
                f_params.append(body.landmark.strip() or None)
            if body.taluk is not None:
                f_updates.append("taluk = %s")
                f_params.append(body.taluk.strip())
            if body.district is not None:
                f_updates.append("district = %s")
                f_params.append(body.district.strip())
            if body.state is not None:
                f_updates.append("state = %s")
                f_params.append(body.state.strip())
            if body.pincode is not None:
                f_updates.append("pincode = %s")
                f_params.append(body.pincode.strip())
            if body.location_instructions is not None:
                f_updates.append("location_instructions = %s")
                f_params.append(body.location_instructions.strip() or None)

            if f_updates:
                f_params.append(user_id)
                cur.execute(f"UPDATE farmer_profiles SET {', '.join(f_updates)} WHERE user_id = %s", tuple(f_params))

        elif role == "buyer":
            b_updates = []
            b_params = []
            if body.business_name is not None:
                b_updates.append("business_name = %s")
                b_params.append(body.business_name.strip())
            if body.buyer_type is not None:
                b_updates.append("buyer_type = %s")
                b_params.append(body.buyer_type.strip())
            if body.alternate_phone is not None:
                b_updates.append("alternate_phone = %s")
                b_params.append(body.alternate_phone.strip() or None)
            if body.door_no is not None:
                b_updates.append("door_no = %s")
                b_params.append(body.door_no.strip())
            if body.building_name is not None:
                b_updates.append("building_name = %s")
                b_params.append(body.building_name.strip() or None)
            if body.street is not None:
                b_updates.append("street = %s")
                b_params.append(body.street.strip())
            if body.area_village is not None:
                b_updates.append("area_village = %s")
                b_params.append(body.area_village.strip())
            if body.landmark is not None:
                b_updates.append("landmark = %s")
                b_params.append(body.landmark.strip() or None)
            if body.taluk is not None:
                b_updates.append("taluk = %s")
                b_params.append(body.taluk.strip())
            if body.district is not None:
                b_updates.append("district = %s")
                b_params.append(body.district.strip())
            if body.state is not None:
                b_updates.append("state = %s")
                b_params.append(body.state.strip())
            if body.pincode is not None:
                b_updates.append("pincode = %s")
                b_params.append(body.pincode.strip())
            if body.delivery_instructions is not None:
                b_updates.append("delivery_instructions = %s")
                b_params.append(body.delivery_instructions.strip() or None)

            if b_updates:
                b_params.append(user_id)
                cur.execute(f"UPDATE buyer_profiles SET {', '.join(b_updates)} WHERE user_id = %s", tuple(b_params))

        conn.commit()
        return {"message": "Profile updated successfully!", "success": True}
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/farmer/dashboard")
def farmer_dashboard(current_user: dict = Depends(require_farmer)):
    return {
        "message": "Welcome to Farmer Dashboard",
        "user_id": current_user["user_id"],
        "role": current_user["role"]
    }


@app.get("/buyer/dashboard")
def buyer_dashboard(current_user: dict = Depends(require_buyer)):
    return {
        "message": "Welcome to Buyer Dashboard",
        "user_id": current_user["user_id"],
        "role": current_user["role"]
    }


# ---------------- DASHBOARD ANALYTICS ----------------

@app.get("/analytics/farmer-summary")
def get_farmer_summary(current_user: dict = Depends(require_farmer)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        user_id = current_user["user_id"]

        # Crops count (total and active available listings)
        cur.execute(
            """
            SELECT
                COUNT(*) AS total_crops,
                SUM(CASE WHEN status IN ('Available', 'Active', 'Partially Sold', 'Needs Attention') AND available_quantity > 0 THEN 1 ELSE 0 END) AS active_listings,
                COALESCE(SUM(available_quantity), 0) AS total_kg
            FROM crops
            WHERE farmer_id = %s
            """,
            (user_id,)
        )
        crop_stats = cur.fetchone() or {"total_crops": 0, "active_listings": 0, "total_kg": 0}

        # Pending Offers count
        cur.execute("SELECT COUNT(*) AS active_offers FROM offers WHERE farmer_id = %s AND status = 'Pending'", (user_id,))
        offers_stat = cur.fetchone() or {"active_offers": 0}

        # Orders count (total, in-progress/to-track, and completed sales earnings ONLY)
        cur.execute(
            """
            SELECT
                COUNT(*) AS total_orders,
                SUM(CASE WHEN status NOT IN ('Completed', 'Delivered', 'Cancelled') THEN 1 ELSE 0 END) AS orders_to_track,
                SUM(CASE WHEN status != 'Cancelled' AND (status = 'Completed' OR (status = 'Delivered' AND payment_status = 'Completed') OR payment_status = 'Completed') THEN 1 ELSE 0 END) AS completed_orders,
                COALESCE(SUM(
                    CASE WHEN status != 'Cancelled' AND (status = 'Completed' OR (status = 'Delivered' AND payment_status = 'Completed') OR payment_status = 'Completed')
                    THEN net_farmer_amount ELSE 0 END
                ), 0) AS total_earnings
            FROM orders
            WHERE farmer_id = %s
            """,
            (user_id,)
        )
        orders_stat = cur.fetchone() or {"total_orders": 0, "orders_to_track": 0, "completed_orders": 0, "total_earnings": 0}

        # Unread notifications
        cur.execute("SELECT COUNT(*) AS unread_notifications FROM notifications WHERE user_id = %s AND is_read = 0", (user_id,))
        notif_stat = cur.fetchone() or {"unread_notifications": 0}

        return {
            "total_crops": crop_stats["total_crops"] or 0,
            "active_listings": int(crop_stats["active_listings"] or 0),
            "total_crop_kg": float(crop_stats["total_kg"] or 0),
            "active_offers": offers_stat["active_offers"] or 0,
            "total_orders": orders_stat["total_orders"] or 0,
            "orders_to_track": int(orders_stat["orders_to_track"] or 0),
            "completed_orders": int(orders_stat["completed_orders"] or 0),
            "total_earnings": float(orders_stat["total_earnings"] or 0),
            "unread_notifications": notif_stat["unread_notifications"] or 0
        }
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/analytics/buyer-summary")
def get_buyer_summary(current_user: dict = Depends(require_buyer)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        user_id = current_user["user_id"]

        # Available crops count
        cur.execute("SELECT COUNT(*) AS available_crops FROM crops WHERE status IN ('Available', 'Active', 'Partially Sold') AND available_quantity > 0")
        crops_stat = cur.fetchone() or {"available_crops": 0}

        # Active requirements
        cur.execute("SELECT COUNT(*) AS active_requirements FROM requirements WHERE buyer_id = %s AND status = 'Active'", (user_id,))
        req_stat = cur.fetchone() or {"active_requirements": 0}

        # Sent offers
        cur.execute("SELECT COUNT(*) AS sent_offers FROM offers WHERE buyer_id = %s AND sender_role = 'buyer'", (user_id,))
        offers_stat = cur.fetchone() or {"sent_offers": 0}

        # Orders count & Purchases
        cur.execute("SELECT COUNT(*) AS total_orders, COALESCE(SUM(total_amount), 0) AS total_spent FROM orders WHERE buyer_id = %s", (user_id,))
        orders_stat = cur.fetchone() or {"total_orders": 0, "total_spent": 0}

        # Unread notifications
        cur.execute("SELECT COUNT(*) AS unread_notifications FROM notifications WHERE user_id = %s AND is_read = 0", (user_id,))
        notif_stat = cur.fetchone() or {"unread_notifications": 0}

        return {
            "available_crops": crops_stat["available_crops"] or 0,
            "active_requirements": req_stat["active_requirements"] or 0,
            "sent_offers": offers_stat["sent_offers"] or 0,
            "total_orders": orders_stat["total_orders"] or 0,
            "total_spent": float(orders_stat["total_spent"] or 0),
            "unread_notifications": notif_stat["unread_notifications"] or 0
        }
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


# ---------------- CROPS & AI QUALITY ESTIMATION ----------------

class QualityEstimateRequest(BaseModel):
    photo: str
    crop_name: str = ""


@app.post("/crops/estimate-quality")
def estimate_quality_endpoint(req: QualityEstimateRequest):
    if not req.photo:
        raise HTTPException(status_code=400, detail="Image data is required.")
    return analyze_crop_image(req.photo, req.crop_name)


class CropCreate(BaseModel):
    crop_name: str = Field(min_length=2, max_length=100)
    crop_category: str = Field(default="", max_length=100)
    variety: str = Field(default="", max_length=100)
    quantity: float = Field(gt=0)
    price: float = Field(gt=0)
    unit: str = "kg"
    main_photo: str
    latitude: float | None = None
    longitude: float | None = None
    location_address: str | None = None
    pickup_door_no: str | None = None
    pickup_street: str | None = None
    pickup_village: str | None = None
    pickup_taluk: str | None = None
    district: str | None = None
    state: str | None = None
    pickup_pincode: str | None = None
    pickup_landmark: str | None = None
    pickup_instructions: str | None = None
    location_source: str | None = None
    quality_grade: str | None = None
    quality_score: int | None = None
    harvest_date: str | None = None
    available_until: str | None = None
    notes: str | None = None
    captured_at: str | None = None


@app.post("/crops", status_code=201)
def add_crop(crop: CropCreate, current_user: dict = Depends(require_farmer)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        user_id = current_user["user_id"]

        # Run AI Quality analysis on photo
        quality = analyze_crop_image(crop.main_photo, crop.crop_name) if crop.main_photo else {"success": False}
        if quality.get("success") and quality.get("quality_grade"):
            grade = quality.get("quality_grade")
            score = quality.get("quality_score")
        else:
            grade = None
            score = None

        # Get farmer district if not provided
        district = crop.district
        state = crop.state
        if not district:
            cur.execute("SELECT district, state FROM farmer_profiles WHERE user_id = %s", (user_id,))
            prof = cur.fetchone()
            if prof:
                district = prof.get("district")
                state = prof.get("state")

        captured_dt = None
        if crop.captured_at:
            try:
                captured_dt = datetime.fromisoformat(crop.captured_at.replace("Z", "+00:00"))
            except Exception:
                captured_dt = datetime.now()
        else:
            captured_dt = datetime.now()

        harvest_dt = None
        if crop.harvest_date:
            try:
                harvest_dt = datetime.fromisoformat(crop.harvest_date[:10]).date()
            except Exception:
                harvest_dt = None

        avail_until_dt = None
        if crop.available_until:
            try:
                avail_until_dt = datetime.fromisoformat(crop.available_until[:10]).date()
            except Exception:
                avail_until_dt = None

        approx_addr = crop.location_address or ", ".join(
            p for p in [crop.pickup_village, crop.pickup_taluk, district, state] if p
        ) or None

        cur.execute(
            """
            INSERT INTO crops (
                farmer_id, crop_name, crop_category, variety, quantity, available_quantity,
                price, unit, main_photo, latitude, longitude, location_address,
                pickup_door_no, pickup_street, pickup_village, pickup_taluk, pickup_pincode,
                pickup_landmark, pickup_instructions, location_source,
                district, state, quality_grade, quality_score, quality_details,
                harvest_date, available_until, notes,
                verification_status, status, captured_at
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'Available', %s)
            """,
            (
                user_id,
                crop.crop_name.strip(),
                crop.crop_category.strip() or None,
                crop.variety.strip(),
                crop.quantity,
                crop.quantity,
                crop.price,
                crop.unit,
                crop.main_photo,
                crop.latitude,
                crop.longitude,
                approx_addr,
                crop.pickup_door_no.strip() if crop.pickup_door_no else None,
                crop.pickup_street.strip() if crop.pickup_street else None,
                crop.pickup_village.strip() if crop.pickup_village else None,
                crop.pickup_taluk.strip() if crop.pickup_taluk else None,
                crop.pickup_pincode.strip() if crop.pickup_pincode else None,
                crop.pickup_landmark.strip() if crop.pickup_landmark else None,
                crop.pickup_instructions.strip() if crop.pickup_instructions else None,
                crop.location_source or ("gps" if crop.latitude is not None else "manual"),
                district,
                state,
                grade,
                score,
                json.dumps(quality),
                harvest_dt,
                avail_until_dt,
                crop.notes.strip() if crop.notes else None,
                "GPS Verified" if crop.latitude is not None else "Self Reported",
                captured_dt
            )
        )
        crop_id = cur.lastrowid

        grade_note = f" தரம்: {grade}." if grade else ""
        add_notification(
            cur,
            user_id,
            f"விளைபொருள் பதிவிடப்பட்டது: {crop.crop_name}",
            f"{crop.crop_name} ({crop.quantity} {crop.unit}) ₹{crop.price}/{crop.unit} விலைக்கு வெற்றிகரமாகச் சேர்க்கப்பட்டது.{grade_note}",
            "crop"
        )

        conn.commit()

        return {
            "message": "Crop listed successfully!",
            "crop_id": crop_id,
            "quality": quality
        }
    except Error as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to add crop: {str(e)}")
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


def _compute_crop_lifecycle_status(row: dict) -> str:
    qty = float(row.get("quantity") or 0)
    avail = float(row.get("availableQuantity") or 0)
    raw_status = (row.get("status") or "").strip()
    avail_until = row.get("availableUntil")

    if raw_status in ("Sold Out", "Sold") or avail <= 0:
        return "Sold"

    if avail_until:
        try:
            expiry_date = avail_until if isinstance(avail_until, datetime) else datetime.fromisoformat(str(avail_until)[:10])
            days_left = (expiry_date.date() - datetime.now().date()).days
            if days_left < 0:
                return "Expired"
            if days_left <= 2:
                return "Needs Attention"
        except Exception:
            pass

    if raw_status == "Expired":
        return "Expired"
    if raw_status == "Needs Attention":
        return "Needs Attention"
    if avail < qty and avail > 0:
        return "Partially Sold"
    return "Active"


@app.get("/crops/my")
def get_my_crops(current_user: dict = Depends(require_farmer)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        cur.execute(
            """
            SELECT
                crop_id AS id,
                crop_name AS cropName,
                crop_category AS cropCategory,
                variety,
                quantity,
                available_quantity AS availableQuantity,
                price,
                unit,
                main_photo AS mainPhoto,
                latitude,
                longitude,
                location_address AS locationAddress,
                district,
                quality_grade AS qualityGrade,
                quality_score AS qualityScore,
                harvest_date AS harvestDate,
                available_until AS availableUntil,
                notes,
                verification_status AS verificationStatus,
                status,
                captured_at AS capturedAt,
                created_at AS createdAt
            FROM crops
            WHERE farmer_id = %s
            ORDER BY crop_id DESC
            """,
            (current_user["user_id"],)
        )
        crops = cur.fetchall()

        formatted = []
        for c in crops:
            loc = None
            if c["latitude"] is not None and c["longitude"] is not None:
                loc = {
                    "latitude": float(c["latitude"]),
                    "longitude": float(c["longitude"]),
                    "accuracy": 10
                }
            qty = float(c["quantity"])
            avail = float(c["availableQuantity"])
            sold_qty = max(0.0, round(qty - avail, 2))
            lifecycle = _compute_crop_lifecycle_status(c)
            formatted.append({
                **c,
                "quantity": qty,
                "availableQuantity": avail,
                "soldQuantity": sold_qty,
                "lifecycleStatus": lifecycle,
                "price": float(c["price"]),
                "location": loc,
                "harvestDate": str(c["harvestDate"])[:10] if c.get("harvestDate") else None,
                "availableUntil": str(c["availableUntil"])[:10] if c.get("availableUntil") else None,
                "capturedAt": c["capturedAt"].isoformat() if c["capturedAt"] else None,
                "createdAt": c["createdAt"].isoformat() if c["createdAt"] else None
            })

        return formatted
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


class CropUpdate(BaseModel):
    crop_name: str | None = None
    crop_category: str | None = None
    variety: str | None = None
    quantity: float | None = None
    available_quantity: float | None = None
    price: float | None = None
    harvest_date: str | None = None
    available_until: str | None = None
    notes: str | None = None
    status: str | None = None


@app.put("/crops/{crop_id}")
def update_crop(crop_id: int, update: CropUpdate, current_user: dict = Depends(require_farmer)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        cur.execute("SELECT quantity, available_quantity FROM crops WHERE crop_id = %s AND farmer_id = %s", (crop_id, current_user["user_id"]))
        existing = cur.fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Crop not found or permission denied.")

        updates = []
        params = []
        if update.crop_name is not None:
            updates.append("crop_name = %s")
            params.append(update.crop_name.strip())
        if update.crop_category is not None:
            updates.append("crop_category = %s")
            params.append(update.crop_category.strip() or None)
        if update.variety is not None:
            updates.append("variety = %s")
            params.append(update.variety.strip())
        if update.available_quantity is not None and update.quantity is None:
            new_avail = max(0.0, float(update.available_quantity))
            updates.append("available_quantity = %s")
            params.append(new_avail)
            if new_avail > float(existing["quantity"]):
                updates.append("quantity = %s")
                params.append(new_avail)
            if new_avail <= 0:
                updates.append("status = 'Sold Out'")
            elif update.status is None:
                updates.append("status = 'Available'")
        elif update.quantity is not None:
            new_q = max(0.0, float(update.quantity))
            sold = max(0.0, float(existing["quantity"]) - float(existing["available_quantity"]))
            new_avail = max(0.0, round(new_q - sold, 2)) if update.available_quantity is None else max(0.0, float(update.available_quantity))
            updates.append("quantity = %s")
            updates.append("available_quantity = %s")
            params.append(new_q)
            params.append(new_avail)
        if update.price is not None:
            updates.append("price = %s")
            params.append(update.price)
        if update.harvest_date is not None:
            updates.append("harvest_date = %s")
            params.append(update.harvest_date[:10] if update.harvest_date else None)
        if update.available_until is not None:
            updates.append("available_until = %s")
            params.append(update.available_until[:10] if update.available_until else None)
        if update.notes is not None:
            updates.append("notes = %s")
            params.append(update.notes.strip() or None)
        if update.status is not None:
            updates.append("status = %s")
            params.append(update.status)

        if not updates:
            return {"message": "No changes requested."}

        params.extend([crop_id, current_user["user_id"]])
        cur.execute(
            f"UPDATE crops SET {', '.join(updates)} WHERE crop_id = %s AND farmer_id = %s",
            tuple(params)
        )

        conn.commit()
        return {"message": "Crop updated successfully!"}
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.delete("/crops/{crop_id}")
def delete_crop(crop_id: int, current_user: dict = Depends(require_farmer)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("DELETE FROM crops WHERE crop_id = %s AND farmer_id = %s", (crop_id, current_user["user_id"]))

        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Crop not found or permission denied.")

        conn.commit()
        return {"message": "Crop deleted successfully!"}
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/crops/browse")
def browse_crops(
    search: str = "",
    district: str = "",
    quality: str = "",
    category: str = "",
    min_price: float = 0.0,
    max_price: float = 100000.0,
    min_quantity: float = 0.0
):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        query = """
            SELECT
                c.crop_id AS id,
                c.farmer_id AS farmerId,
                u.full_name AS farmerName,
                u.profile_photo AS farmerPhoto,
                fp.farm_name AS farmName,
                fp.village,
                fp.taluk,
                fp.state,
                fp.farming_type AS farmingType,
                fp.main_crops AS mainCrops,
                c.crop_name AS cropName,
                c.crop_category AS cropCategory,
                c.variety,
                c.quantity,
                c.available_quantity AS availableQuantity,
                c.price,
                c.unit,
                c.main_photo AS mainPhoto,
                COALESCE(c.district, fp.district) AS district,
                c.quality_grade AS qualityGrade,
                c.quality_score AS qualityScore,
                c.harvest_date AS harvestDate,
                c.available_until AS availableUntil,
                c.notes,
                c.verification_status AS verificationStatus,
                c.status,
                c.created_at AS createdAt
            FROM crops c
            JOIN users u ON c.farmer_id = u.user_id
            LEFT JOIN farmer_profiles fp ON u.user_id = fp.user_id
            WHERE c.status IN ('Available', 'Active', 'Partially Sold', 'Needs Attention')
              AND c.available_quantity > 0
              AND c.price >= %s AND c.price <= %s
        """
        params = [min_price, max_price]

        if search.strip():
            query += " AND (c.crop_name LIKE %s OR c.variety LIKE %s OR c.crop_category LIKE %s)"
            params.append(f"%{search.strip()}%")
            params.append(f"%{search.strip()}%")
            params.append(f"%{search.strip()}%")

        if district.strip():
            query += " AND (c.district LIKE %s OR fp.district LIKE %s OR fp.village LIKE %s)"
            params.append(f"%{district.strip()}%")
            params.append(f"%{district.strip()}%")
            params.append(f"%{district.strip()}%")

        if quality.strip():
            query += " AND c.quality_grade = %s"
            params.append(quality.strip())

        if category.strip():
            query += " AND c.crop_category LIKE %s"
            params.append(f"%{category.strip()}%")

        if min_quantity and float(min_quantity) > 0:
            query += " AND c.available_quantity >= %s"
            params.append(float(min_quantity))

        query += " ORDER BY c.crop_id DESC"

        cur.execute(query, tuple(params))
        rows = cur.fetchall()

        formatted = []
        for r in rows:
            approx_loc = ", ".join(p for p in [r.get("village"), r.get("taluk"), r.get("district")] if p) or "Tamil Nadu"
            formatted.append({
                **r,
                "locationAddress": approx_loc,
                "quantity": float(r["quantity"]),
                "availableQuantity": float(r["availableQuantity"]),
                "soldQuantity": max(0.0, round(float(r["quantity"]) - float(r["availableQuantity"]), 2)),
                "price": float(r["price"]),
                "harvestDate": str(r["harvestDate"])[:10] if r.get("harvestDate") else None,
                "availableUntil": str(r["availableUntil"])[:10] if r.get("availableUntil") else None,
                "createdAt": r["createdAt"].isoformat() if r["createdAt"] else None
            })

        return formatted
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/farmers/{farmer_id}/profile")
def get_farmer_profile_view(farmer_id: int):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        cur.execute(
            """
            SELECT u.user_id, u.full_name, u.profile_photo, u.is_phone_verified,
                   fp.farm_name, fp.village, fp.taluk, fp.district, fp.state, fp.land_area, fp.land_unit,
                   fp.main_crops, fp.farming_type
            FROM users u
            LEFT JOIN farmer_profiles fp ON u.user_id = fp.user_id
            WHERE u.user_id = %s AND u.role = 'farmer'
            """,
            (farmer_id,)
        )
        farmer = cur.fetchone()
        if not farmer:
            raise HTTPException(status_code=404, detail="Farmer not found.")

        cur.execute(
            """
            SELECT crop_id AS id, crop_name AS cropName, crop_category AS cropCategory,
                   variety, available_quantity AS quantity, price, unit, main_photo AS mainPhoto, quality_grade AS qualityGrade
            FROM crops
            WHERE farmer_id = %s AND status IN ('Available', 'Active', 'Partially Sold') AND available_quantity > 0
            """,
            (farmer_id,)
        )
        active_crops = cur.fetchall()

        return {
            "farmer": farmer,
            "active_crops": active_crops
        }
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


# ---------------- BUYER REQUIREMENTS ----------------

class RequirementCreate(BaseModel):
    crop_name: str = Field(min_length=2, max_length=100)
    variety: str | None = None
    quantity: float = Field(gt=0)
    expected_price: float = Field(gt=0)
    expected_price_max: float | None = None
    required_date: str | None = None
    delivery_preference: str | None = "Pickup or Delivery"
    location: str = Field(min_length=2, max_length=150)
    district: str | None = None
    notes: str | None = None


@app.post("/requirements", status_code=201)
def post_requirement(req: RequirementCreate, current_user: dict = Depends(require_buyer)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor()

        district = req.district or req.location
        req_date = None
        if req.required_date:
            try:
                req_date = datetime.fromisoformat(req.required_date[:10]).date()
            except Exception:
                req_date = None

        cur.execute(
            """
            INSERT INTO requirements (
                buyer_id, crop_name, variety, quantity, expected_price,
                expected_price_max, required_date, delivery_preference,
                location, district, notes
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                current_user["user_id"],
                req.crop_name.strip(),
                req.variety.strip() if req.variety else None,
                req.quantity,
                req.expected_price,
                req.expected_price_max,
                req_date,
                req.delivery_preference or "Pickup or Delivery",
                req.location.strip(),
                district.strip() if district else None,
                req.notes
            )
        )
        req_id = cur.lastrowid

        add_notification(
            cur,
            current_user["user_id"],
            f"தேவை பதிவு செய்யப்பட்டது: {req.crop_name}",
            f"{req.crop_name} ({req.quantity} kg @ ₹{req.expected_price}/kg) தேவை பதிவு செய்யப்பட்டது.",
            "requirement"
        )

        conn.commit()
        return {"message": "Requirement posted successfully!", "requirement_id": req_id}
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/requirements/my")
def get_my_requirements(current_user: dict = Depends(require_buyer)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        cur.execute(
            """
            SELECT
                r.requirement_id AS id,
                r.crop_name AS cropName,
                r.variety,
                r.quantity,
                r.expected_price AS expectedPrice,
                r.expected_price_max AS expectedPriceMax,
                r.required_date AS requiredDate,
                r.delivery_preference AS deliveryPreference,
                r.location,
                r.district,
                r.status,
                r.notes,
                r.created_at AS createdAt,
                COUNT(o.offer_id) AS offersCount
            FROM requirements r
            LEFT JOIN offers o ON r.requirement_id = o.requirement_id
            WHERE r.buyer_id = %s
            GROUP BY r.requirement_id
            ORDER BY r.requirement_id DESC
            """,
            (current_user["user_id"],)
        )
        rows = cur.fetchall()

        formatted = []
        for r in rows:
            formatted.append({
                **r,
                "quantity": float(r["quantity"]),
                "expectedPrice": float(r["expectedPrice"]),
                "expectedPriceMax": float(r["expectedPriceMax"]) if r.get("expectedPriceMax") is not None else None,
                "requiredDate": str(r["requiredDate"])[:10] if r.get("requiredDate") else None,
                "createdAt": r["createdAt"].isoformat() if r["createdAt"] else None
            })

        return formatted
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.delete("/requirements/{requirement_id}")
def delete_requirement(requirement_id: int, current_user: dict = Depends(require_buyer)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("DELETE FROM requirements WHERE requirement_id = %s AND buyer_id = %s", (requirement_id, current_user["user_id"]))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Requirement not found.")
        conn.commit()
        return {"message": "Requirement deleted successfully!"}
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/requirements/browse")
def browse_requirements(
    crop: str | None = None,
    district: str | None = None,
    search: str | None = None,
    min_quantity: float | None = None
):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        query = """
            SELECT
                r.requirement_id AS id,
                r.buyer_id AS buyerId,
                r.crop_name AS crop,
                r.variety,
                r.quantity,
                r.expected_price AS price,
                r.expected_price_max AS priceMax,
                r.required_date AS requiredDate,
                r.delivery_preference AS deliveryPreference,
                r.location,
                COALESCE(r.district, bp.district, 'Tamil Nadu') AS district,
                r.status,
                r.notes,
                r.created_at AS createdAt,
                bp.business_name AS businessName,
                bp.buyer_type AS buyerType,
                u.full_name AS buyerName,
                u.phone AS buyerPhone
            FROM requirements r
            JOIN users u ON r.buyer_id = u.user_id
            LEFT JOIN buyer_profiles bp ON u.user_id = bp.user_id
            WHERE r.status = 'Active'
        """
        params = []

        if crop and crop.strip():
            query += " AND LOWER(r.crop_name) LIKE %s"
            params.append(f"%{crop.lower().strip()}%")

        if district and district.strip() and district != "All":
            query += " AND (LOWER(r.district) = %s OR LOWER(bp.district) = %s)"
            params.extend([district.lower().strip(), district.lower().strip()])

        if search and search.strip():
            query += " AND (LOWER(r.crop_name) LIKE %s OR LOWER(bp.business_name) LIKE %s OR LOWER(r.location) LIKE %s)"
            s = f"%{search.lower().strip()}%"
            params.extend([s, s, s])

        if min_quantity and float(min_quantity) > 0:
            query += " AND r.quantity >= %s"
            params.append(float(min_quantity))

        query += " ORDER BY r.requirement_id DESC"
        cur.execute(query, tuple(params))
        reqs = cur.fetchall()

        formatted = []
        for r in reqs:
            formatted.append({
                **r,
                "quantity": float(r["quantity"]),
                "price": float(r["price"]),
                "priceMax": float(r["priceMax"]) if r.get("priceMax") is not None else None,
                "requiredDate": str(r["requiredDate"])[:10] if r.get("requiredDate") else None,
                "businessName": r["businessName"] or r["buyerName"],
                "buyerType": r["buyerType"] or "Wholesaler",
                "createdAt": r["createdAt"].isoformat() if r["createdAt"] else None
            })

        return formatted
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


# ---------------- OFFERS & RECOMMENDED BUYERS ----------------

class OfferCreate(BaseModel):
    requirement_id: int | None = None
    crop_id: int | None = None
    farmer_id: int | None = None
    buyer_id: int | None = None
    offered_price: float = Field(gt=0)
    quantity: float = Field(gt=0)
    transport_cost: float = Field(default=0.0, ge=0)
    other_cost: float = Field(default=0.0, ge=0)
    message: str | None = None


@app.post("/offers", status_code=201)
def make_offer(offer: OfferCreate, current_user: dict = Depends(get_current_user)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        user_id = current_user["user_id"]
        role = current_user["role"]

        farmer_id = offer.farmer_id
        buyer_id = offer.buyer_id

        # Auto-resolve farmer and buyer from crop or requirement if omitted
        if offer.crop_id and not farmer_id:
            cur.execute("SELECT farmer_id FROM crops WHERE crop_id = %s", (offer.crop_id,))
            c = cur.fetchone()
            if c: farmer_id = c["farmer_id"]

        if offer.requirement_id and not buyer_id:
            cur.execute("SELECT buyer_id FROM requirements WHERE requirement_id = %s", (offer.requirement_id,))
            r = cur.fetchone()
            if r: buyer_id = r["buyer_id"]

        if role == "farmer":
            farmer_id = user_id
            if not buyer_id:
                raise HTTPException(status_code=400, detail="Buyer ID is required.")
        else:
            buyer_id = user_id
            if not farmer_id:
                raise HTTPException(status_code=400, detail="Farmer ID is required.")

        gross_amount = round(offer.quantity * offer.offered_price, 2)
        net_amount = round(gross_amount - offer.transport_cost - offer.other_cost, 2)

        cur.execute(
            """
            INSERT INTO offers (
                requirement_id, crop_id, farmer_id, buyer_id, sender_role,
                offered_price, quantity, transport_cost, other_cost,
                gross_amount, net_amount, status, message
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'Pending', %s)
            """,
            (
                offer.requirement_id,
                offer.crop_id,
                farmer_id,
                buyer_id,
                role,
                offer.offered_price,
                offer.quantity,
                offer.transport_cost,
                offer.other_cost,
                gross_amount,
                net_amount,
                offer.message
            )
        )
        offer_id = cur.lastrowid

        # Notify recipient
        recipient_id = buyer_id if role == "farmer" else farmer_id
        add_notification(
            cur,
            recipient_id,
            "புதிய சலுகை வந்துள்ளது! / New Offer Received",
            f"புதிய விலை சலுகை: {offer.quantity} kg @ ₹{offer.offered_price}/kg. மதிப்பிடப்பட்ட நிகர வருவாய்: ₹{net_amount}.",
            "offer"
        )

        conn.commit()
        return {
            "message": "Offer sent successfully!",
            "offer_id": offer_id,
            "gross_amount": gross_amount,
            "net_amount": net_amount
        }
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/offers/farmer")
def get_farmer_offers(current_user: dict = Depends(require_farmer)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        user_id = current_user["user_id"]
        cur.execute(
            """
            SELECT
                o.offer_id AS id,
                o.requirement_id AS requirementId,
                o.crop_id AS cropId,
                o.buyer_id AS buyerId,
                o.sender_role AS senderRole,
                u.full_name AS buyer,
                bp.business_name AS businessName,
                bp.buyer_type AS buyerType,
                bp.district AS buyerDistrict,
                COALESCE(c.crop_name, r.crop_name, 'Produce') AS crop,
                c.available_quantity AS cropAvailableQuantity,
                r.required_date AS requiredDate,
                r.delivery_preference AS deliveryPreference,
                o.quantity,
                o.offered_price AS price,
                o.transport_cost AS transport,
                o.other_cost AS other,
                o.gross_amount AS gross,
                o.net_amount AS net,
                o.status,
                o.message,
                o.created_at AS createdAt
            FROM offers o
            JOIN users u ON o.buyer_id = u.user_id
            LEFT JOIN buyer_profiles bp ON u.user_id = bp.user_id
            LEFT JOIN crops c ON o.crop_id = c.crop_id
            LEFT JOIN requirements r ON o.requirement_id = r.requirement_id
            WHERE o.farmer_id = %s
            ORDER BY o.offer_id DESC
            """,
            (user_id,)
        )
        offers = cur.fetchall()

        formatted = []
        for o in offers:
            formatted.append({
                **o,
                "buyer": o["businessName"] or o["buyer"],
                "quantity": float(o["quantity"]),
                "price": float(o["price"]),
                "transport": float(o["transport"]),
                "other": float(o["other"]),
                "gross": float(o["gross"]),
                "net": float(o["net"]),
                "cropAvailableQuantity": float(o["cropAvailableQuantity"]) if o.get("cropAvailableQuantity") is not None else None,
                "requiredDate": str(o["requiredDate"])[:10] if o.get("requiredDate") else None,
                "createdAt": o["createdAt"].isoformat() if o["createdAt"] else None
            })

        return formatted
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/offers/buyer")
def get_buyer_offers(current_user: dict = Depends(require_buyer)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        user_id = current_user["user_id"]
        cur.execute(
            """
            SELECT
                o.offer_id AS id,
                o.requirement_id AS requirementId,
                o.crop_id AS cropId,
                o.farmer_id AS farmerId,
                o.sender_role AS senderRole,
                u.full_name AS farmerName,
                fp.farm_name AS farmName,
                fp.district AS farmerDistrict,
                COALESCE(c.crop_name, r.crop_name, 'Produce') AS crop,
                o.quantity,
                o.offered_price AS price,
                o.transport_cost AS transport,
                o.other_cost AS other,
                o.gross_amount AS gross,
                o.net_amount AS net,
                o.status,
                o.message,
                o.created_at AS createdAt
            FROM offers o
            JOIN users u ON o.farmer_id = u.user_id
            LEFT JOIN farmer_profiles fp ON u.user_id = fp.user_id
            LEFT JOIN crops c ON o.crop_id = c.crop_id
            LEFT JOIN requirements r ON o.requirement_id = r.requirement_id
            WHERE o.buyer_id = %s
            ORDER BY o.offer_id DESC
            """,
            (user_id,)
        )
        offers = cur.fetchall()

        formatted = []
        for o in offers:
            formatted.append({
                **o,
                "seller": o["farmName"] or o["farmerName"],
                "quantity": float(o["quantity"]),
                "price": float(o["price"]),
                "transport": float(o["transport"]),
                "other": float(o["other"]),
                "gross": float(o["gross"]),
                "net": float(o["net"]),
                "createdAt": o["createdAt"].isoformat() if o["createdAt"] else None
            })

        return formatted
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


class OfferStatusUpdate(BaseModel):
    status: str # Accepted, Rejected, Countered
    counter_price: float | None = None
    counter_message: str | None = None


@app.patch("/offers/{offer_id}/status")
def update_offer_status(offer_id: int, body: OfferStatusUpdate, current_user: dict = Depends(get_current_user)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        conn.start_transaction()
        cur = conn.cursor(dictionary=True)

        user_id = current_user["user_id"]

        cur.execute(
            """
            SELECT o.*, c.crop_name AS crop_name_crop, r.crop_name AS crop_name_req,
                   u_buyer.full_name AS buyer_name, bp.business_address, bp.district AS buyer_district
            FROM offers o
            LEFT JOIN crops c ON o.crop_id = c.crop_id
            LEFT JOIN requirements r ON o.requirement_id = r.requirement_id
            LEFT JOIN users u_buyer ON o.buyer_id = u_buyer.user_id
            LEFT JOIN buyer_profiles bp ON o.buyer_id = bp.user_id
            WHERE o.offer_id = %s AND (o.farmer_id = %s OR o.buyer_id = %s)
            """,
            (offer_id, user_id, user_id)
        )
        offer = cur.fetchone()
        if not offer:
            raise HTTPException(status_code=404, detail="Offer not found.")

        new_status = body.status.strip()
        if new_status not in ("Accepted", "Rejected", "Countered"):
            raise HTTPException(status_code=400, detail="Invalid offer status. Allowed: Accepted, Rejected, Countered.")

        if offer["status"] in ("Accepted", "Rejected"):
            raise HTTPException(status_code=400, detail=f"Offer is already {offer['status']}.")

        if new_status == "Countered":
            new_price = float(body.counter_price) if body.counter_price and body.counter_price > 0 else float(offer["offered_price"])
            qty = float(offer["quantity"])
            gross = round(qty * new_price, 2)
            net = round(gross - float(offer["transport_cost"]) - float(offer["other_cost"]), 2)
            cur.execute(
                """
                UPDATE offers
                SET status = 'Countered', offered_price = %s, gross_amount = %s, net_amount = %s,
                    message = COALESCE(%s, message), sender_role = %s
                WHERE offer_id = %s
                """,
                (new_price, gross, net, body.counter_message, current_user["role"], offer_id)
            )
            other_party = offer["buyer_id"] if user_id == offer["farmer_id"] else offer["farmer_id"]
            add_notification(
                cur,
                other_party,
                "புதிய எதிர் விலை சலுகை / Counter Offer Received",
                f"விலை ₹{new_price}/kg என மாற்றி எதிர் சலுகை அனுப்பப்பட்டுள்ளது.",
                "offer"
            )
        else:
            cur.execute("UPDATE offers SET status = %s WHERE offer_id = %s", (new_status, offer_id))

        # If Accepted, automatically create an Order in `orders` table!
        order_number = None
        if new_status == "Accepted":
            crop_name = offer["crop_name_crop"] or offer["crop_name_req"] or "Produce"
            order_number = f"AGR{datetime.now().year}{offer_id:04d}"
            delivery_addr = offer["business_address"] or "Direct Delivery / Farm Pickup"
            district = offer["buyer_district"] or "Tamil Nadu"

            cur.execute(
                """
                INSERT INTO orders (
                    order_number, crop_id, farmer_id, buyer_id, crop_name,
                    quantity, unit_price, total_amount, transport_cost,
                    net_farmer_amount, delivery_address, delivery_district, status
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'Accepted')
                """,
                (
                    order_number,
                    offer["crop_id"],
                    offer["farmer_id"],
                    offer["buyer_id"],
                    crop_name,
                    offer["quantity"],
                    offer["offered_price"],
                    offer["gross_amount"],
                    offer["transport_cost"],
                    offer["net_amount"],
                    delivery_addr,
                    district
                )
            )

            # Deduct quantity from crop if crop_id is present
            if offer["crop_id"]:
                cur.execute(
                    """
                    UPDATE crops
                    SET available_quantity = GREATEST(0, available_quantity - %s),
                        status = CASE WHEN available_quantity - %s <= 0 THEN 'Sold Out' ELSE status END
                    WHERE crop_id = %s
                    """,
                    (offer["quantity"], offer["quantity"], offer["crop_id"])
                )

            # Notifications
            add_notification(
                cur,
                offer["buyer_id"],
                f"ஆர்டர் உறுதி செய்யப்பட்டது: {order_number}",
                f"{crop_name} சலுகை ஏற்றுக்கொள்ளப்பட்டு ஆர்டர் உருவாக்கப்பட்டது. ஆர்டர் எண்: {order_number}.",
                "order"
            )
            add_notification(
                cur,
                offer["farmer_id"],
                f"சலுகை ஏற்கப்பட்டது - ஆர்டர் எண் {order_number}",
                f"{crop_name} ஆர்டர் உறுதி செய்யப்பட்டது. விநியோக ஏற்பாடுகளைத் தொடங்குங்கள்.",
                "order"
            )

        conn.commit()

        return {
            "message": f"Offer {new_status.lower()} successfully!",
            "status": new_status,
            "order_number": order_number
        }
    except Error as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update offer status: {str(e)}")
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/farmer/recommended-buyers")
def get_recommended_buyers(
    crop_id: int | None = None,
    crop: str | None = None,
    radius_km: float = 50.0,
    current_user: dict = Depends(require_farmer)
):
    """
    Location-Based Buyer Matching Engine.
    Matches the farmer's selected crop with active buyer requirements using
    crop match, quantity fit, GPS coordinates (when available) or district proximity,
    expanding radius automatically when nearby matches are insufficient.
    Does not invent transportation charges.
    """
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        user_id = current_user["user_id"]

        cur.execute("SELECT district, state, latitude, longitude FROM farmer_profiles WHERE user_id = %s", (user_id,))
        farmer_prof = cur.fetchone() or {"district": "Vellore"}
        farmer_district = farmer_prof.get("district") or "Vellore"
        farmer_lat = farmer_prof.get("latitude")
        farmer_lon = farmer_prof.get("longitude")

        selected_crop_row = None
        if crop_id is not None:
            cur.execute(
                "SELECT crop_id, crop_name, available_quantity AS quantity, price, district, latitude, longitude FROM crops WHERE crop_id = %s AND farmer_id = %s",
                (crop_id, user_id)
            )
            selected_crop_row = cur.fetchone()
            if selected_crop_row:
                if selected_crop_row.get("district"):
                    farmer_district = selected_crop_row["district"]
                if selected_crop_row.get("latitude") is not None and selected_crop_row.get("longitude") is not None:
                    farmer_lat = selected_crop_row["latitude"]
                    farmer_lon = selected_crop_row["longitude"]

        cur.execute(
            "SELECT crop_id, crop_name, available_quantity AS quantity, price FROM crops WHERE farmer_id = %s AND status IN ('Available', 'Active', 'Partially Sold', 'Needs Attention') AND available_quantity > 0",
            (user_id,)
        )
        farmer_crops = cur.fetchall()
        farmer_crop_names = [c["crop_name"].lower().strip() for c in farmer_crops]

        target_crop_name = None
        target_qty = None
        if selected_crop_row:
            target_crop_name = selected_crop_row["crop_name"].lower().strip()
            target_qty = float(selected_crop_row["quantity"])
        elif crop and crop.strip():
            target_crop_name = crop.lower().strip()

        cur.execute(
            """
            SELECT
                r.requirement_id AS id,
                r.buyer_id AS buyerId,
                u.full_name AS buyerName,
                bp.business_name AS businessName,
                bp.buyer_type AS buyerType,
                bp.latitude AS buyerLat,
                bp.longitude AS buyerLon,
                COALESCE(r.district, bp.district, 'Tamil Nadu') AS buyerDistrict,
                r.crop_name AS crop,
                r.quantity,
                r.expected_price AS price,
                r.expected_price_max AS priceMax,
                r.required_date AS requiredDate,
                r.delivery_preference AS deliveryPreference,
                r.location,
                r.notes
            FROM requirements r
            JOIN users u ON r.buyer_id = u.user_id
            LEFT JOIN buyer_profiles bp ON u.user_id = bp.user_id
            WHERE r.status = 'Active'
            """
        )
        reqs = cur.fetchall()

        all_matches = []
        for r in reqs:
            req_crop_lower = r["crop"].lower().strip()
            if target_crop_name:
                crop_match = (target_crop_name in req_crop_lower) or (req_crop_lower in target_crop_name)
            else:
                crop_match = any(c_name in req_crop_lower or req_crop_lower in c_name for c_name in farmer_crop_names)

            if not crop_match:
                continue

            b_district = r["buyerDistrict"] or "Vellore"
            if farmer_lat is not None and farmer_lon is not None and r.get("buyerLat") is not None and r.get("buyerLon") is not None:
                distance_km = calculate_haversine_distance(float(farmer_lat), float(farmer_lon), float(r["buyerLat"]), float(r["buyerLon"]))
                distance_source = "gps"
            else:
                distance_km = estimate_district_distance(farmer_district, b_district)
                distance_source = "district"

            req_quantity = float(r["quantity"])
            calc_quantity = min(req_quantity, target_qty) if target_qty and target_qty > 0 else req_quantity
            price = float(r["price"])
            gross = round(calc_quantity * price, 2)

            reason_ta = (
                "பயிர் பொருத்தம் மற்றும் அருகிலுள்ள வாங்குபவர்"
                if distance_km <= radius_km
                else "உங்கள் பயிருக்குப் பொருந்தும் வாங்குபவர் (விரிவுபடுத்தப்பட்ட தேடல்)"
            )
            reason_en = (
                "Nearby buyer matching your crop and quantity"
                if distance_km <= radius_km
                else "Matching buyer found in expanded search radius"
            )

            all_matches.append({
                "id": r["id"],
                "buyerId": r["buyerId"],
                "name": r["businessName"] or r["buyerName"],
                "buyerType": r["buyerType"] or "Wholesale Buyer",
                "location": b_district,
                "distance": int(round(distance_km)),
                "distanceSource": distance_source,
                "withinRadius": distance_km <= radius_km,
                "searchRadiusKm": int(radius_km),
                "crop": r["crop"],
                "quantity": int(req_quantity),
                "matchedQuantity": int(calc_quantity),
                "price": price,
                "priceMax": float(r["priceMax"]) if r.get("priceMax") is not None else None,
                "requiredDate": str(r["requiredDate"])[:10] if r.get("requiredDate") else None,
                "deliveryPreference": r.get("deliveryPreference") or "Pickup or Delivery",
                "notes": r.get("notes") or "",
                "grossAmount": gross,
                "transport": 0,
                "other": 0,
                "netReturn": gross,
                "cropMatch": True,
                "isIndicative": True,
                "reason_ta": reason_ta,
                "reason_en": reason_en
            })

        # Configurable radius with automatic expansion if zero matches within initial radius
        within = [m for m in all_matches if m["distance"] <= radius_km]
        if within:
            results = within
        else:
            expanded = [m for m in all_matches if m["distance"] <= max(150.0, radius_km * 3)]
            results = expanded if expanded else all_matches

        results.sort(key=lambda x: (x["distance"], -x["price"]))
        return results
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


# ---------------- ORDERS & TRACKING ----------------

class OrderCreate(BaseModel):
    crop_id: int
    quantity: float = Field(gt=0)
    delivery_address: str = Field(min_length=5)
    delivery_district: str | None = None
    expected_delivery_date: str | None = None


@app.post("/orders", status_code=201)
def place_order(order: OrderCreate, current_user: dict = Depends(require_buyer)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        conn.start_transaction()
        cur = conn.cursor(dictionary=True)

        user_id = current_user["user_id"]

        cur.execute("SELECT * FROM crops WHERE crop_id = %s FOR UPDATE", (order.crop_id,))
        crop = cur.fetchone()
        if not crop:
            raise HTTPException(status_code=404, detail="Crop listing not found.")

        if float(crop["available_quantity"]) < order.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Requested quantity ({order.quantity} kg) exceeds available quantity ({crop['available_quantity']} kg)."
            )

        unit_price = float(crop["price"])
        total_amount = round(order.quantity * unit_price, 2)
        transport = estimate_transport_cost(15.0, order.quantity)
        net_farmer = round(total_amount - transport, 2)

        rand_num = random.randint(1000, 9999)
        order_number = f"AGR{datetime.now().year}{rand_num}"

        cur.execute(
            """
            INSERT INTO orders (
                order_number, crop_id, farmer_id, buyer_id, crop_name,
                quantity, unit_price, total_amount, transport_cost,
                net_farmer_amount, delivery_address, delivery_district, status
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'New Request')
            """,
            (
                order_number,
                order.crop_id,
                crop["farmer_id"],
                user_id,
                crop["crop_name"],
                order.quantity,
                unit_price,
                total_amount,
                transport,
                net_farmer,
                order.delivery_address,
                order.delivery_district or crop["district"]
            )
        )
        order_id = cur.lastrowid

        # Update available quantity
        new_avail = float(crop["available_quantity"]) - order.quantity
        new_status = "Sold Out" if new_avail <= 0 else crop["status"]
        cur.execute("UPDATE crops SET available_quantity = %s, status = %s WHERE crop_id = %s", (new_avail, new_status, order.crop_id))

        # Add notifications
        add_notification(
            cur,
            crop["farmer_id"],
            f"புதிய ஆர்டர் பெறப்பட்டது: {order_number}",
            f"{crop['crop_name']} {order.quantity} kg க்கான புதிய ஆர்டர் வந்துள்ளது. மொத்தம்: ₹{total_amount}.",
            "order"
        )
        add_notification(
            cur,
            user_id,
            f"ஆர்டர் பதிவு செய்யப்பட்டது: {order_number}",
            f"{crop['crop_name']} ({order.quantity} kg) ஆர்டர் வெற்றிகரமாகப் பதிவு செய்யப்பட்டது.",
            "order"
        )

        conn.commit()

        return {
            "message": "Order request placed successfully!",
            "order_id": order_id,
            "order_number": order_number,
            "status": "New Request",
            "total_amount": total_amount
        }
    except Error as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to place order: {str(e)}")
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/orders/farmer")
def get_farmer_orders(current_user: dict = Depends(require_farmer)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        cur.execute(
            """
            SELECT
                o.order_id AS id,
                o.order_number AS orderNumber,
                o.crop_name AS crop,
                o.quantity,
                o.unit_price AS price,
                o.total_amount AS amount,
                o.transport_cost AS transport,
                o.net_farmer_amount AS netAmount,
                o.status,
                o.payment_status AS paymentStatus,
                o.delivery_address AS deliveryAddress,
                o.delivery_district AS location,
                u.full_name AS buyer,
                u.phone AS buyerPhone,
                bp.business_name AS businessName,
                bp.delivery_instructions AS deliveryInstructions,
                bp.alternate_phone AS alternatePhone,
                o.created_at AS createdAt
            FROM orders o
            JOIN users u ON o.buyer_id = u.user_id
            LEFT JOIN buyer_profiles bp ON u.user_id = bp.user_id
            WHERE o.farmer_id = %s
            ORDER BY o.order_id DESC
            """,
            (current_user["user_id"],)
        )
        orders = cur.fetchall()

        formatted = []
        for o in orders:
            formatted.append({
                **o,
                "buyer": o["businessName"] or o["buyer"],
                "quantity": float(o["quantity"]),
                "price": float(o["price"]),
                "amount": float(o["amount"]),
                "netAmount": float(o["netAmount"]),
                "deliveryAddress": o["deliveryAddress"],
                "deliveryInstructions": o.get("deliveryInstructions") or "",
                "buyerPhone": o.get("buyerPhone") or "",
                "alternatePhone": o.get("alternatePhone") or "",
                "location": o["location"] or "Tamil Nadu",
                "paymentStatus": o.get("paymentStatus") or "Pending",
                "createdAt": o["createdAt"].isoformat() if o["createdAt"] else None
            })

        return formatted
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/orders/buyer")
def get_buyer_orders(current_user: dict = Depends(require_buyer)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        cur.execute(
            """
            SELECT
                o.order_id AS id,
                o.order_number AS orderNumber,
                o.crop_name AS crop,
                o.quantity,
                o.unit_price AS price,
                o.total_amount AS total,
                o.status,
                o.payment_status AS paymentStatus,
                o.delivery_address AS deliveryAddress,
                o.delivery_district AS location,
                u.full_name AS seller,
                u.phone AS sellerPhone,
                fp.farm_name AS farmName,
                fp.village,
                fp.district,
                CONCAT_WS(', ', fp.door_no, fp.building_name, fp.street, fp.area_village, fp.taluk, fp.district, fp.pincode) AS farmAddress,
                fp.location_instructions AS farmInstructions,
                o.created_at AS createdAt
            FROM orders o
            JOIN users u ON o.farmer_id = u.user_id
            LEFT JOIN farmer_profiles fp ON u.user_id = fp.user_id
            WHERE o.buyer_id = %s
            ORDER BY o.order_id DESC
            """,
            (current_user["user_id"],)
        )
        orders = cur.fetchall()

        formatted = []
        for o in orders:
            st_lower = (o["status"] or "").strip().lower()
            is_confirmed_tx = st_lower in ("accepted", "preparing", "processing", "ready for pickup", "dispatched", "in-transit", "delivered", "completed")
            formatted.append({
                **o,
                "seller": o["farmName"] or o["seller"],
                "farmAddress": (o.get("farmAddress") or o["location"] or "Tamil Nadu") if is_confirmed_tx else (o["location"] or "Tamil Nadu"),
                "farmInstructions": (o.get("farmInstructions") or "") if is_confirmed_tx else "",
                "deliveryAddress": o["deliveryAddress"],
                "sellerPhone": (o.get("sellerPhone") or "") if is_confirmed_tx else "",
                "quantity": f"{float(o['quantity']):g} kg",
                "price": f"₹{float(o['price']):g}/kg",
                "total": f"₹{float(o['total']):,.0f}",
                "location": o["location"] or "Tamil Nadu",
                "status": st_lower,
                "paymentStatus": o.get("paymentStatus") or "Pending",
                "createdAt": o["createdAt"].isoformat() if o["createdAt"] else None
            })

        return formatted
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


class OrderStatusUpdate(BaseModel):
    status: str | None = None
    payment_status: str | None = None


_CANONICAL_ORDER_STATUSES = {
    "new request": "New Request",
    "new_request": "New Request",
    "accepted": "Accepted",
    "processing": "Preparing",
    "preparing": "Preparing",
    "ready for pickup": "Ready for Pickup",
    "ready_for_pickup": "Ready for Pickup",
    "in-transit": "Dispatched",
    "dispatched": "Dispatched",
    "delivered": "Completed",
    "completed": "Completed",
    "cancelled": "Cancelled",
    "disputed": "Disputed",
}

_ALLOWED_ORDER_TRANSITIONS = {
    "New Request": {"Accepted", "Cancelled", "Disputed"},
    "Accepted": {"Preparing", "Ready for Pickup", "Cancelled", "Disputed"},
    "Preparing": {"Ready for Pickup", "Dispatched", "Cancelled", "Disputed"},
    "Ready for Pickup": {"Dispatched", "Completed", "Cancelled", "Disputed"},
    "Dispatched": {"Completed", "Disputed"},
    "Completed": {"Disputed"},
    "Cancelled": set(),
    "Disputed": {"Accepted", "Preparing", "Completed", "Cancelled"},
}


@app.patch("/orders/{order_id}/status")
def update_order_status(order_id: int, body: OrderStatusUpdate, current_user: dict = Depends(get_current_user)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        conn.start_transaction()
        cur = conn.cursor(dictionary=True)

        user_id = current_user["user_id"]
        cur.execute("SELECT * FROM orders WHERE order_id = %s AND (farmer_id = %s OR buyer_id = %s) FOR UPDATE", (order_id, user_id, user_id))
        order = cur.fetchone()
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")

        order_updates = []
        order_params = []
        current_norm = _CANONICAL_ORDER_STATUSES.get((order["status"] or "").strip().lower(), order["status"])
        new_status = current_norm
        new_payment = order["payment_status"]

        if body.status and body.status.strip():
            requested_norm = _CANONICAL_ORDER_STATUSES.get(body.status.strip().lower())
            if not requested_norm:
                raise HTTPException(status_code=400, detail=f"Unsupported order status: {body.status}")

            if requested_norm != current_norm:
                allowed = _ALLOWED_ORDER_TRANSITIONS.get(current_norm, set())
                if requested_norm not in allowed:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Cannot change order status from '{current_norm}' to '{requested_norm}'."
                    )
                new_status = requested_norm
                order_updates.append("status = %s")
                order_params.append(new_status)

                if new_status == "Completed" and not body.payment_status:
                    new_payment = "Completed"
                    order_updates.append("payment_status = %s")
                    order_params.append(new_payment)

                # Restore crop quantity if cancelled
                if new_status == "Cancelled" and order.get("crop_id"):
                    cur.execute(
                        """
                        UPDATE crops
                        SET available_quantity = LEAST(quantity, available_quantity + %s),
                            status = 'Available'
                        WHERE crop_id = %s
                        """,
                        (order["quantity"], order["crop_id"])
                    )

        if body.payment_status and body.payment_status.strip():
            new_payment = body.payment_status.strip()
            order_updates.append("payment_status = %s")
            order_params.append(new_payment)

        if order_updates:
            order_params.append(order_id)
            cur.execute(f"UPDATE orders SET {', '.join(order_updates)} WHERE order_id = %s", tuple(order_params))

            # Notify other party
            recipient = order["buyer_id"] if user_id == order["farmer_id"] else order["farmer_id"]
            add_notification(
                cur,
                recipient,
                f"ஆர்டர் நிலை மாற்றம்: {order['order_number']}",
                f"{order['crop_name']} ஆர்டர் நிலை '{new_status}' (கட்டணம்: '{new_payment}') என மாற்றப்பட்டுள்ளது.",
                "order"
            )

        conn.commit()
        return {
            "message": "Order updated successfully!",
            "status": new_status,
            "payment_status": new_payment
        }
    except Error as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update order status: {str(e)}")
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


# ---------------- DISPUTE MANAGEMENT ----------------

class DisputeCreate(BaseModel):
    order_id: int
    issue_type: str = Field(min_length=3)
    description: str = Field(min_length=5)


@app.post("/disputes", status_code=201)
def create_dispute(dispute: DisputeCreate, current_user: dict = Depends(get_current_user)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        user_id = current_user["user_id"]
        cur.execute("SELECT * FROM orders WHERE order_id = %s AND (farmer_id = %s OR buyer_id = %s)", (dispute.order_id, user_id, user_id))
        order = cur.fetchone()
        if not order:
            raise HTTPException(status_code=404, detail="Order not found or permission denied.")

        against_user = order["buyer_id"] if user_id == order["farmer_id"] else order["farmer_id"]

        cur.execute(
            """
            INSERT INTO disputes (order_id, raised_by_user_id, against_user_id, issue_type, description, status)
            VALUES (%s, %s, %s, %s, %s, 'Open')
            """,
            (dispute.order_id, user_id, against_user, dispute.issue_type, dispute.description)
        )
        dispute_id = cur.lastrowid

        add_notification(
            cur,
            against_user,
            f"ஆர்டர் புகார் பதிவு: {order['order_number']}",
            f"ஆர்டர் {order['order_number']} தொடர்பாக '{dispute.issue_type}' புகார் அளிக்கப்பட்டுள்ளது.",
            "dispute"
        )

        conn.commit()
        return {"message": "Dispute reported successfully. Our support team is investigating.", "dispute_id": dispute_id}
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/disputes/my")
def get_my_disputes(current_user: dict = Depends(get_current_user)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        cur.execute(
            """
            SELECT d.*, o.order_number, o.crop_name
            FROM disputes d
            JOIN orders o ON d.order_id = o.order_id
            WHERE d.raised_by_user_id = %s OR d.against_user_id = %s
            ORDER BY d.dispute_id DESC
            """,
            (current_user["user_id"], current_user["user_id"])
        )
        return cur.fetchall()
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


# ---------------- GROUP DEALS & UNSOLD RECOVERY & ADVANCE ORDERS ----------------

@app.get("/market/price-forecast")
def get_price_forecast_endpoint(crop: str = ""):
    crop_str = str(crop or "").strip()
    if crop_str:
        return get_crop_forecast(crop_str)
    return {
        "success": True,
        "prices": get_all_market_prices(),
        "markets": ["Koyambedu (Chennai)", "Vellore Mandi", "Salem Market", "Madurai Central", "Coimbatore Market"],
        "last_updated": datetime.now().strftime("%Y-%m-%d %H:%M")
    }


@app.get("/farmer/unsold-recovery")
def get_farmer_unsold_recovery(current_user: dict = Depends(require_farmer)):
    """
    Identifies farmer's expiring, expired, or slow-moving crops from MySQL,
    pairs them with real active buyer requirements and verified mandi reference prices,
    and returns non-destructive, consent-required recovery options.
    """
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)
        user_id = current_user["user_id"]

        cur.execute("SELECT district FROM farmer_profiles WHERE user_id = %s", (user_id,))
        f_prof = cur.fetchone() or {}
        f_district = f_prof.get("district") or "Vellore"

        cur.execute(
            """
            SELECT crop_id, crop_name, quantity, available_quantity, price, unit,
                   available_until, harvest_date, district, status, created_at
            FROM crops
            WHERE farmer_id = %s AND available_quantity > 0 AND status NOT IN ('Sold Out', 'Sold', 'Removed')
            ORDER BY crop_id DESC
            """,
            (user_id,)
        )
        crops = cur.fetchall()

        cur.execute(
            """
            SELECT r.requirement_id, r.buyer_id, r.crop_name, r.quantity, r.expected_price,
                   COALESCE(r.district, bp.district, 'Tamil Nadu') AS district,
                   bp.business_name, u.full_name, bp.buyer_type
            FROM requirements r
            JOIN users u ON r.buyer_id = u.user_id
            LEFT JOIN buyer_profiles bp ON u.user_id = bp.user_id
            WHERE r.status = 'Active'
            """
        )
        reqs = cur.fetchall()

        today = datetime.now().date()
        at_risk = []
        for c in crops:
            avail_until = c.get("available_until")
            days_left = None
            is_risk = False
            risk_reason_en = ""
            risk_reason_ta = ""

            if avail_until:
                try:
                    exp_d = avail_until if isinstance(avail_until, date) else datetime.fromisoformat(str(avail_until)[:10]).date()
                    days_left = (exp_d - today).days
                    if days_left < 0:
                        is_risk = True
                        risk_reason_en = f"Availability date passed {abs(days_left)} day(s) ago"
                        risk_reason_ta = f"விற்பனை கடைசி தேதி {abs(days_left)} நாட்களுக்கு முன் முடிந்துவிட்டது"
                    elif days_left <= 3:
                        is_risk = True
                        risk_reason_en = f"Expiring in {days_left} day(s)"
                        risk_reason_ta = f"{days_left} நாட்களில் விற்பனை தேதி முடிவடைகிறது"
                except Exception:
                    pass

            if not is_risk and c.get("created_at"):
                try:
                    age_days = (today - c["created_at"].date()).days
                    if age_days >= 5:
                        is_risk = True
                        risk_reason_en = f"Listed {age_days} days ago with {float(c['available_quantity']):g} {c['unit']} remaining"
                        risk_reason_ta = f"{age_days} நாட்களாக {float(c['available_quantity']):g} {c['unit']} இன்னும் விற்கப்படாமல் உள்ளது"
                except Exception:
                    pass

            if not is_risk:
                continue

            crop_lower = c["crop_name"].lower().strip()
            forecast = get_crop_forecast(crop_lower)
            market_ref = forecast.get("current_price") if forecast.get("available") else None
            current_price = float(c["price"])

            # Find matching active buyer requirements for this crop
            matched_buyers = []
            for r in reqs:
                r_crop = (r["crop_name"] or "").lower().strip()
                if crop_lower in r_crop or r_crop in crop_lower:
                    dist_km = estimate_district_distance(c.get("district") or f_district, r["district"])
                    matched_buyers.append({
                        "requirementId": r["requirement_id"],
                        "buyerId": r["buyer_id"],
                        "buyerName": r["business_name"] or r["full_name"],
                        "buyerType": r["buyer_type"] or "Wholesale Buyer",
                        "district": r["district"],
                        "distanceKm": int(dist_km),
                        "quantityRequested": float(r["quantity"]),
                        "indicativePrice": float(r["expected_price"])
                    })
            matched_buyers.sort(key=lambda x: (-x["indicativePrice"], x["distanceKm"]))

            # Conservative farmer-approved price suggestion based on real market reference or buyer bid (never applied without consent)
            suggested_price = None
            if market_ref and market_ref < current_price:
                suggested_price = round(market_ref, 2)
            elif current_price > 2:
                suggested_price = round(current_price * 0.9, 2)

            avail_qty_num = float(c["available_quantity"])
            best_buyer = matched_buyers[0] if matched_buyers else None
            ref_price_for_calc = suggested_price or current_price
            est_transport = int(estimate_transport_cost(best_buyer["distanceKm"] if best_buyer else 15.0, avail_qty_num))
            est_net_amount = max(0.0, round(avail_qty_num * ref_price_for_calc - est_transport, 2))

            at_risk.append({
                "cropId": c["crop_id"],
                "cropName": c["crop_name"],
                "availableQuantity": avail_qty_num,
                "unit": c["unit"],
                "currentPrice": current_price,
                "availableUntil": str(avail_until)[:10] if avail_until else None,
                "daysLeft": days_left,
                "hasExpiryPassed": days_left is not None and days_left < 0,
                "isApproachingExpiry": days_left is not None and 0 <= days_left <= 3,
                "riskReasonEn": risk_reason_en,
                "riskReasonTa": risk_reason_ta,
                "marketReferencePrice": market_ref,
                "suggestedPriceForReview": suggested_price,
                "estimatedTransport": est_transport,
                "expectedNetAmount": est_net_amount,
                "matchingBuyers": matched_buyers[:3],
                "requiresFarmerApproval": True
            })

        return {
            "success": True,
            "at_risk_crops": at_risk,
            "requires_farmer_approval": True
        }
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


class ApplyRecoveryRequest(BaseModel):
    action: str # extend_date, update_price, convert_bulk_note, remove_listing
    new_price: float | None = Field(default=None, gt=0)
    new_available_until: str | None = None
    notes: str | None = None


@app.post("/crops/{crop_id}/apply-recovery")
def apply_unsold_recovery(crop_id: int, body: ApplyRecoveryRequest, current_user: dict = Depends(require_farmer)):
    """Explicit farmer-approved recovery action on a crop listing (never runs automatically)."""
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)
        cur.execute("SELECT * FROM crops WHERE crop_id = %s AND farmer_id = %s", (crop_id, current_user["user_id"]))
        crop = cur.fetchone()
        if not crop:
            raise HTTPException(status_code=404, detail="Crop listing not found.")

        updates = []
        params = []
        if body.new_price is not None:
            updates.append("price = %s")
            params.append(round(float(body.new_price), 2))
        if body.new_available_until:
            updates.append("available_until = %s")
            params.append(body.new_available_until[:10])
            updates.append("status = 'Available'")
        if body.notes is not None:
            updates.append("notes = %s")
            params.append(body.notes.strip() or None)
        if body.action == "remove_listing":
            updates.append("status = 'Removed'")

        if not updates:
            raise HTTPException(status_code=400, detail="No approved recovery change provided.")

        params.extend([crop_id, current_user["user_id"]])
        cur.execute(f"UPDATE crops SET {', '.join(updates)} WHERE crop_id = %s AND farmer_id = %s", tuple(params))
        conn.commit()
        return {"success": True, "message": "Crop listing updated with your approval."}
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/unsold-recovery")
def get_unsold_recovery_options(crop: str = "tomato"):
    """Real buyer demand & price-forecast based guidance for an unsold crop."""
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)
        cur.execute(
            """
            SELECT r.requirement_id, r.crop_name, r.quantity, r.expected_price,
                   COALESCE(r.district, bp.district, 'Tamil Nadu') AS district,
                   bp.business_name, u.full_name, bp.buyer_type
            FROM requirements r
            JOIN users u ON r.buyer_id = u.user_id
            LEFT JOIN buyer_profiles bp ON u.user_id = bp.user_id
            WHERE r.status = 'Active' AND LOWER(r.crop_name) LIKE %s
            ORDER BY r.expected_price DESC
            LIMIT 5
            """,
            (f"%{crop.lower().strip()}%",)
        )
        buyers = cur.fetchall()
        forecast = get_crop_forecast(crop)
        return {
            "success": True,
            "crop": crop,
            "market_reference": forecast if forecast.get("available") else None,
            "active_buyers": buyers,
            "requires_farmer_approval": True
        }
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


class GroupDealCreate(BaseModel):
    deal_type: str # selling_pool or buying_pool
    title: str
    crop_name: str
    target_quantity: float
    target_price: float
    district: str | None = None
    deadline_days: int = 14


@app.post("/group-deals", status_code=201)
def create_group_deal(deal: GroupDealCreate, current_user: dict = Depends(get_current_user)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor()

        deadline = datetime.now().date() + timedelta(days=deal.deadline_days)
        cur.execute(
            """
            INSERT INTO group_deals (deal_type, creator_id, title, crop_name, target_quantity, current_quantity, target_price, district, deadline, status)
            VALUES (%s, %s, %s, %s, %s, 0.0, %s, %s, %s, 'Open')
            """,
            (
                deal.deal_type,
                current_user["user_id"],
                deal.title,
                deal.crop_name,
                deal.target_quantity,
                deal.target_price,
                deal.district or "Vellore",
                deadline
            )
        )
        group_id = cur.lastrowid
        conn.commit()
        return {"message": "Group deal created successfully!", "group_id": group_id}
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.get("/group-deals")
def list_group_deals(deal_type: str = ""):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        query = """
            SELECT gd.*, u.full_name AS creatorName,
                   (SELECT COUNT(*) FROM group_deal_members WHERE group_id = gd.group_id) AS membersCount
            FROM group_deals gd
            JOIN users u ON gd.creator_id = u.user_id
            WHERE gd.status = 'Open'
        """
        params = []
        if deal_type:
            query += " AND gd.deal_type = %s"
            params.append(deal_type)

        query += " ORDER BY gd.group_id DESC"
        cur.execute(query, tuple(params))
        rows = cur.fetchall()

        return rows
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


class JoinGroupRequest(BaseModel):
    quantity: float = Field(gt=0)


@app.post("/group-deals/{group_id}/join")
def join_group_deal(group_id: int, req: JoinGroupRequest, current_user: dict = Depends(get_current_user)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        conn.start_transaction()
        cur = conn.cursor(dictionary=True)

        user_id = current_user["user_id"]
        cur.execute("SELECT * FROM group_deals WHERE group_id = %s FOR UPDATE", (group_id,))
        deal = cur.fetchone()
        if not deal:
            raise HTTPException(status_code=404, detail="Group deal not found.")

        cur.execute(
            """
            INSERT INTO group_deal_members (group_id, user_id, quantity, role)
            VALUES (%s, %s, %s, %s)
            """,
            (group_id, user_id, req.quantity, current_user["role"])
        )

        new_qty = float(deal["current_quantity"]) + req.quantity
        new_status = "Filled" if new_qty >= float(deal["target_quantity"]) else deal["status"]

        cur.execute("UPDATE group_deals SET current_quantity = %s, status = %s WHERE group_id = %s", (new_qty, new_status, group_id))
        conn.commit()

        return {"message": "Joined group pool successfully!", "current_quantity": new_qty, "status": new_status}
    except Error as e:
        if conn: conn.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to join group deal: {str(e)}")
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


# ---------------- NOTIFICATIONS ----------------

@app.get("/notifications")
def get_user_notifications(current_user: dict = Depends(get_current_user)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        cur.execute(
            """
            SELECT notification_id AS id, title, message, type, is_read AS isRead, created_at AS createdAt
            FROM notifications
            WHERE user_id = %s
            ORDER BY notification_id DESC
            LIMIT 50
            """,
            (current_user["user_id"],)
        )
        notifs = cur.fetchall()

        formatted = []
        for n in notifs:
            formatted.append({
                **n,
                "isRead": bool(n["isRead"]),
                "createdAt": n["createdAt"].isoformat() if n["createdAt"] else None
            })

        return formatted
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


@app.patch("/notifications/{notification_id}/read")
def mark_notification_read(notification_id: int, current_user: dict = Depends(get_current_user)):
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("UPDATE notifications SET is_read = 1 WHERE notification_id = %s AND user_id = %s", (notification_id, current_user["user_id"]))
        conn.commit()
        return {"message": "Notification marked as read."}
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()


# ---------------- CENTRALIZED AI ASSISTANT & VOICE SYSTEM ----------------

async def get_optional_user(request: Request) -> dict | None:
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None
    token = auth_header.split(" ", 1)[1].strip()
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[JWT_ALGORITHM])
        return {"user_id": int(payload.get("sub")), "role": payload.get("role")}
    except Exception:
        return None


class AIChatRequest(BaseModel):
    message: str
    language: str = "ta"
    role: str = "visitor"
    voice: str = "female"
    speed: float = 1.0


@app.post("/ai/chat")
async def ai_chat_endpoint(req: AIChatRequest, request: Request):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message is required.")

    user = await get_optional_user(request)
    user_id = user["user_id"] if user else None
    effective_role = user["role"] if user else req.role

    result = await generate_ai_chat_response(
        query=req.message.strip(),
        user_id=user_id,
        role=effective_role,
        language=req.language,
        voice_pref=req.voice,
        speed=req.speed
    )
    return result


class TTSRequest(BaseModel):
    text: str
    voice: str = "ta-IN-PallaviNeural"
    rate: str = "+0%"


@app.post("/ai/tts")
async def ai_tts_endpoint(req: TTSRequest):
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Text is required.")
    try:
        audio_b64 = await synthesize_speech_base64(req.text.strip(), voice_name=req.voice, rate=req.rate)
        return {"success": True, "audio_base64": audio_b64, "voice": req.voice}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"TTS synthesis error: {str(e)}")


class VoiceProcessRequest(BaseModel):
    query: str
    role: str = "farmer"
    language: str = "ta"


@app.post("/voice/process")
async def voice_process_endpoint(req: VoiceProcessRequest, request: Request):
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Query text is required.")
    user = await get_optional_user(request)
    user_id = user["user_id"] if user else None
    effective_role = user["role"] if user else req.role

    return await generate_ai_chat_response(
        query=req.query.strip(),
        user_id=user_id,
        role=effective_role,
        language=req.language
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
