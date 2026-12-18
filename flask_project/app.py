"""
Aashiyana - Indian Flat Rental Platform
Python Flask Backend & REST API
"""

import os
import json
import uuid
import re
from flask import Flask, render_template, request, jsonify, session
from flask_cors import CORS

app = Flask(__name__, template_folder='templates', static_folder='static')
app.secret_key = os.environ.get('SECRET_KEY', 'aashiyana-secret-key-2026')
CORS(app)

DATA_FILE = os.path.join(os.path.dirname(__file__), 'flats_data.json')
USERS_FILE = os.path.join(os.path.dirname(__file__), 'users_data.json')

def load_flats():
    if os.path.exists(DATA_FILE):
        try:
            with open(DATA_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception:
            return []
    return []

def save_flats(flats):
    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(flats, f, indent=2, ensure_ascii=False)

def load_users():
    if os.path.exists(USERS_FILE):
        try:
            with open(USERS_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception:
            return {}
    return {}

def save_users(users):
    with open(USERS_FILE, 'w', encoding='utf-8') as f:
        json.dump(users, f, indent=2, ensure_ascii=False)

import datetime

MERCHANT_UPI_ID = "mehulbhor10@okicici"
PLAN_PRICES = {"free": 0, "pro": 499, "elite": 999}

def is_valid_utr(utr):
    cleaned = re.sub(r'[^a-zA-Z0-9]', '', str(utr or ''))
    return len(cleaned) >= 6

def build_subscription(plan='free', transaction_id=None, upi_id=MERCHANT_UPI_ID):
    now = datetime.datetime.utcnow()
    expires = now + datetime.timedelta(days=30)
    if plan == 'pro':
        return {
            "isActive": True,
            "plan": "pro",
            "planName": "Member Pro",
            "activatedAt": now.isoformat(),
            "expiresAt": expires.isoformat(),
            "amountPaid": PLAN_PRICES["pro"],
            "upiId": upi_id or MERCHANT_UPI_ID,
            "transactionId": (transaction_id or "").strip() or None,
            "paymentMethod": "upi",
            "paymentStatus": "paid"
        }
    if plan == 'elite':
        return {
            "isActive": True,
            "plan": "elite",
            "planName": "Prime Elite",
            "activatedAt": now.isoformat(),
            "expiresAt": expires.isoformat(),
            "amountPaid": PLAN_PRICES["elite"],
            "upiId": upi_id or MERCHANT_UPI_ID,
            "transactionId": (transaction_id or "").strip() or None,
            "paymentMethod": "upi",
            "paymentStatus": "paid"
        }
    return {
        "isActive": False,
        "plan": "free",
        "planName": "Standard Free",
        "amountPaid": 0,
        "paymentMethod": "free",
        "paymentStatus": "free"
    }


# Frontend Route
@app.route('/')
def index():
    return render_template('index.html')


# REST API Endpoints

@app.route('/api/flats', methods=['GET'])
def get_flats():
    flats = load_flats()
    
    # Query parameters
    q = request.args.get('q', '').strip().lower()
    city = request.args.get('city', '').strip()
    min_price = request.args.get('min_price', type=int)
    max_price = request.args.get('max_price', type=int)
    prop_types = request.args.getlist('property_type')
    if not prop_types and request.args.get('property_types'):
        prop_types = [p.strip() for p in request.args.get('property_types').split(',') if p.strip()]
        
    amenities = request.args.getlist('amenity')
    if not amenities and request.args.get('amenities'):
        amenities = [a.strip() for a in request.args.get('amenities').split(',') if a.strip()]
        
    min_bedrooms = request.args.get('min_bedrooms', default=0, type=int)
    sort_by = request.args.get('sort_by', 'featured')

    results = []
    for flat in flats:
        # Search query (Title, City, Neighborhood, Address)
        if q:
            matches_q = (
                q in flat.get('city', '').lower() or
                q in flat.get('neighborhood', '').lower() or
                q in flat.get('title', '').lower() or
                q in flat.get('fullAddress', '').lower()
            )
            if not matches_q:
                continue

        # City filter
        if city and city != 'All Locations':
            flat_city = flat.get('city', '').lower()
            flat_neigh = flat.get('neighborhood', '').lower()
            if city.lower() not in flat_city and city.lower() not in flat_neigh:
                continue

        # Price range filter
        price = flat.get('pricePerMonth', 0)
        if min_price is not None and price < min_price:
            continue
        if max_price is not None and price > max_price:
            continue

        # Property type filter
        if prop_types and flat.get('propertyType') not in prop_types:
            continue

        # Bedrooms filter
        if min_bedrooms > 0 and flat.get('bedrooms', 0) < min_bedrooms:
            continue

        # Amenities filter: flat must have ALL requested amenities
        if amenities:
            flat_amenities = flat.get('amenities', [])
            has_all = all(am in flat_amenities for am in amenities)
            if not has_all:
                continue

        results.append(flat)

    # Sorting
    if sort_by == 'price-asc':
        results.sort(key=lambda x: x.get('pricePerMonth', 0))
    elif sort_by == 'price-desc':
        results.sort(key=lambda x: x.get('pricePerMonth', 0), reverse=True)
    elif sort_by == 'most-viewed':
        results.sort(key=lambda x: x.get('viewsCount', 0), reverse=True)
    elif sort_by == 'newest':
        results.sort(key=lambda x: x.get('id', ''), reverse=True)
    else: # featured (member listings strictly on front)
        def featured_key(x):
            is_member = 1 if x.get('isMemberListing', False) else 0
            tier_rank = 2 if x.get('memberTier') == 'elite' else (1 if is_member else 0)
            is_feat = 1 if x.get('isFeatured', False) else 0
            views = x.get('viewsCount', 0)
            return (-is_member, -tier_rank, -is_feat, -views)
        results.sort(key=featured_key)

    return jsonify({
        "success": True,
        "count": len(results),
        "flats": results
    })


@app.route('/api/flats/<flat_id>', methods=['GET'])
def get_flat(flat_id):
    flats = load_flats()
    for flat in flats:
        if flat.get('id') == flat_id:
            return jsonify({"success": True, "flat": flat})
    return jsonify({"success": False, "error": "Flat not found"}), 404


@app.route('/api/flats/<flat_id>/view', methods=['POST'])
def increment_flat_view(flat_id):
    flats = load_flats()
    for flat in flats:
        if flat.get('id') == flat_id:
            flat['viewsCount'] = int(flat.get('viewsCount', 180)) + 1
            save_flats(flats)
            return jsonify({"success": True, "viewsCount": flat['viewsCount']})
    return jsonify({"success": False, "error": "Flat not found"}), 404


@app.route('/api/flats/<flat_id>', methods=['DELETE'])
def delete_flat(flat_id):
    flats = load_flats()
    original_len = len(flats)
    flats = [f for f in flats if f.get('id') != flat_id]
    if len(flats) == original_len:
        return jsonify({"success": False, "error": "Flat not found"}), 404
    save_flats(flats)
    return jsonify({"success": True, "message": "Flat listing deleted successfully"})


@app.route('/api/flats', methods=['POST'])
def add_flat():
    data = request.get_json() or {}
    
    # Required validation
    required_fields = ['title', 'city', 'neighborhood', 'pricePerMonth']
    for f in required_fields:
        if not data.get(f):
            return jsonify({"success": False, "error": f"Field '{f}' is required"}), 400

    flats = load_flats()
    new_id = f"flat-{len(flats) + 1}-{uuid.uuid4().hex[:6]}"
    owner_email = (data.get('ownerEmail') or 'owner@aashiyana.in').strip().lower()
    users = load_users()
    owner_record = users.get(owner_email)
    sub = (owner_record or {}).get('subscription') or {}
    is_member = bool(sub.get('isActive'))
    member_tier = sub.get('plan') if is_member else None
    initial_views = 2850 if member_tier == 'elite' else (1450 if is_member else 45)
    
    new_flat = {
        "id": new_id,
        "title": data.get('title'),
        "city": data.get('city'),
        "neighborhood": data.get('neighborhood'),
        "fullAddress": data.get('fullAddress', f"{data.get('neighborhood')}, {data.get('city')}"),
        "pricePerMonth": int(data.get('pricePerMonth', 25000)),
        "securityDeposit": int(data.get('securityDeposit', int(data.get('pricePerMonth', 25000)) * 3)),
        "maintenanceFee": int(data.get('maintenanceFee', 2000)),
        "bedrooms": int(data.get('bedrooms', 2)),
        "bathrooms": int(data.get('bathrooms', 2)),
        "areaSqFt": int(data.get('areaSqFt', 1000)),
        "propertyType": data.get('propertyType', '2 BHK'),
        "amenities": data.get('amenities', ['WiFi', 'Power Backup']),
        "images": data.get('images', [
            'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80'
        ]),
        "rating": 5.0,
        "reviewsCount": 1,
        "description": data.get('description', 'Newly posted modern apartment on Aashiyana.'),
        "host": {
            "name": data.get('ownerName', 'Property Owner'),
            "phone": data.get('ownerPhone', '+91 98765 43210'),
            "email": owner_email,
            "avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
            "isSuperhost": member_tier == 'elite',
            "isMember": is_member
        },
        "availableFrom": data.get('availableFrom', 'Available Immediately'),
        "floor": data.get('floor', '1st Floor'),
        "isFeatured": True,
        "isMemberListing": is_member,
        "viewsCount": initial_views
    }
    if member_tier:
        new_flat["memberTier"] = member_tier
    if owner_record and owner_record.get("id"):
        new_flat["ownerId"] = owner_record["id"]

    flats.insert(0, new_flat)
    save_flats(flats)

    return jsonify({"success": True, "flat": new_flat}), 201


# User Authentication APIs

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    confirm_password = data.get('confirmPassword', '')
    name = data.get('name', '').strip()
    phone = data.get('phone', '').strip()
    role = data.get('role', 'tenant')
    plan = (data.get('plan') or 'free').strip().lower()
    if plan not in ['free', 'pro', 'elite']:
        plan = 'free'
    payment_details = data.get('paymentDetails') or {}
    transaction_id = (data.get('transactionId') or payment_details.get('transactionId') or '').strip()

    if not email or not password or not name:
        return jsonify({"success": False, "error": "Name, email and password are required"}), 400

    # 10-digit mobile number validation
    phone_digits = re.sub(r'\D', '', phone)
    if len(phone_digits) == 12 and phone_digits.startswith('91'):
        phone_digits = phone_digits[2:]
    elif len(phone_digits) == 11 and phone_digits.startswith('0'):
        phone_digits = phone_digits[1:]

    if len(phone_digits) != 10:
        return jsonify({"success": False, "error": f"Mobile number must be exactly 10 digits. Currently entered: {len(phone_digits)} digits."}), 400

    if confirm_password and password != confirm_password:
        return jsonify({"success": False, "error": "Password and Confirm Password do not match"}), 400

    chosen_plan = plan if role == 'owner' else 'free'
    if role == 'owner' and chosen_plan in ['pro', 'elite']:
        if not is_valid_utr(transaction_id):
            return jsonify({
                "success": False,
                "error": f"To become a Prime Member during signup, please pay ₹{PLAN_PRICES[chosen_plan]} to UPI ID {MERCHANT_UPI_ID} and enter your valid UPI Transaction / UTR ID."
            }), 400

    initial_sub = build_subscription(chosen_plan, transaction_id) if chosen_plan != 'free' else build_subscription('free')

    users = load_users()
    for u in users.values():
        if u.get('email', '').lower() == email:
            u['name'] = name
            u['password'] = password
            u['phone'] = f"+91 {phone_digits}"
            u['role'] = role
            if role == 'owner' and chosen_plan != 'free':
                u['subscription'] = initial_sub
            save_users(users)
            safe_user = {k: v for k, v in u.items() if k != 'password'}
            return jsonify({"success": True, "user": safe_user}), 200

    new_user = {
        "id": f"user-{uuid.uuid4().hex[:8]}",
        "name": name,
        "email": email,
        "phone": f"+91 {phone_digits}",
        "password": password,
        "role": role,
        "avatar": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80",
        "subscription": initial_sub
    }

    users[email] = new_user
    save_users(users)

    safe_user = {k: v for k, v in new_user.items() if k != 'password'}
    return jsonify({"success": True, "user": safe_user}), 201


@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    identifier = (data.get('email') or data.get('identifier', '')).strip().lower()
    password = data.get('password', '')

    if not identifier or not password:
        return jsonify({"success": False, "error": "Email/mobile and password are required"}), 400

    id_digits = re.sub(r'\D', '', identifier)
    if '@' not in identifier:
        if len(id_digits) == 12 and id_digits.startswith('91'):
            id_digits = id_digits[2:]
        elif len(id_digits) == 11 and id_digits.startswith('0'):
            id_digits = id_digits[1:]
        if len(id_digits) != 10:
            return jsonify({"success": False, "error": f"Mobile number must be exactly 10 digits. Currently entered: {len(id_digits)} digits."}), 400

    users = load_users()
    user = None
    for u in users.values():
        if u.get('email', '').lower() == identifier:
            user = u
            break
        if len(id_digits) == 10 and re.sub(r'\D', '', u.get('phone', '')).endswith(id_digits):
            user = u
            break

    if not user:
        return jsonify({"success": False, "error": "No account found with this email or mobile number. Please sign up."}), 404

    if user.get('password') != password:
        return jsonify({"success": False, "error": "Incorrect password. Please verify and try again."}), 401

    safe_user = {k: v for k, v in user.items() if k != 'password'}
    return jsonify({"success": True, "user": safe_user})


@app.route('/api/auth/profile', methods=['POST'])
def update_profile():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()

    users = load_users()
    if email not in users:
        return jsonify({"success": False, "error": "User not found"}), 404

    user = users[email]
    if 'name' in data and data['name'].strip():
        user['name'] = data['name'].strip()
    if 'phone' in data and data['phone'].strip():
        user['phone'] = data['phone'].strip()
    if 'role' in data and data['role'] in ['tenant', 'owner']:
        user['role'] = data['role']

    save_users(users)
    safe_user = {k: v for k, v in user.items() if k != 'password'}
    return jsonify({"success": True, "user": safe_user})


@app.route('/api/subscription', methods=['POST'])
def update_subscription():
    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    plan = (data.get('plan') or 'free').strip().lower()
    payment_details = data.get('paymentDetails') or {}
    transaction_id = (data.get('transactionId') or payment_details.get('transactionId') or '').strip()

    if plan not in ['free', 'pro', 'elite']:
        return jsonify({"success": False, "error": "Invalid subscription plan"}), 400

    users = load_users()
    user = users.get(email)
    if not user:
        return jsonify({"success": False, "error": "Owner account not found"}), 404
    if user.get('role') != 'owner':
        return jsonify({"success": False, "error": "Subscription is available for Flat Owners only"}), 403

    existing_sub = user.get('subscription') or {}
    already_paid_same = (
        existing_sub.get('isActive') and
        existing_sub.get('plan') == plan and
        existing_sub.get('paymentStatus') == 'paid' and
        existing_sub.get('transactionId')
    )

    if plan in ['pro', 'elite'] and not already_paid_same:
        if not is_valid_utr(transaction_id):
            return jsonify({
                "success": False,
                "error": f"Please complete UPI payment of ₹{PLAN_PRICES[plan]} to {MERCHANT_UPI_ID} and enter a valid UPI Transaction / UTR ID."
            }), 400

    subscription = existing_sub if (already_paid_same and not transaction_id) else build_subscription(plan, transaction_id)
    user['subscription'] = subscription
    save_users(users)

    is_member = subscription['isActive']
    min_views = 3200 if plan == 'elite' else (1650 if plan == 'pro' else 0)
    flats = load_flats()
    for flat in flats:
        host_email = (flat.get('host', {}).get('email') or '').strip().lower()
        if flat.get('ownerId') == user.get('id') or host_email == email:
            flat['isMemberListing'] = is_member
            flat['isFeatured'] = True if is_member else flat.get('isFeatured', False)
            if is_member:
                flat['memberTier'] = plan
                flat['viewsCount'] = max(int(flat.get('viewsCount', 150)), min_views)
            else:
                flat.pop('memberTier', None)
            flat.setdefault('host', {})['isMember'] = is_member
            if plan == 'elite':
                flat['host']['isSuperhost'] = True
    save_flats(flats)

    safe_user = {k: v for k, v in user.items() if k != 'password'}
    return jsonify({"success": True, "user": safe_user, "flats": flats})


if __name__ == '__main__':
    # Runs local development server on port 5000
    print("Starting Aashiyana Flask Server on http://localhost:5000 ...")
    app.run(host='0.0.0.0', port=5000, debug=True)
