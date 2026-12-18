import React, { useState } from 'react';
import { X, Copy, Check, FileCode, Terminal, Layers } from 'lucide-react';

interface FlaskCodeModalProps {
  onClose: () => void;
}

export const FlaskCodeModal: React.FC<FlaskCodeModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'app_py' | 'index_html' | 'app_js' | 'style_css' | 'requirements'>('app_py');
  const [copied, setCopied] = useState(false);

  const files = {
    app_py: {
      name: 'app.py (Flask Backend)',
      lang: 'python',
      code: `"""
Aashiyana - Indian Flat Rental Platform
Python Flask Backend & REST API
"""
import os
import json
import uuid
from flask import Flask, render_template, request, jsonify
from flask_cors import CORS

app = Flask(__name__, template_folder='templates', static_folder='static')
app.secret_key = os.environ.get('SECRET_KEY', 'aashiyana-secret-key-2026')
CORS(app)

DATA_FILE = os.path.join(os.path.dirname(__file__), 'flats_data.json')
USERS_FILE = os.path.join(os.path.dirname(__file__), 'users_data.json')

def load_flats():
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    return []

def save_flats(flats):
    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(flats, f, indent=2, ensure_ascii=False)

def load_users():
    if os.path.exists(USERS_FILE):
        with open(USERS_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    return {}

def save_users(users):
    with open(USERS_FILE, 'w', encoding='utf-8') as f:
        json.dump(users, f, indent=2, ensure_ascii=False)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/flats', methods=['GET'])
def get_flats():
    flats = load_flats()
    q = request.args.get('q', '').strip().lower()
    city = request.args.get('city', '').strip()
    min_price = request.args.get('min_price', type=int)
    max_price = request.args.get('max_price', type=int)
    prop_types = request.args.getlist('property_type')
    amenities = request.args.getlist('amenity')
    sort_by = request.args.get('sort_by', 'featured')

    results = []
    for flat in flats:
        if q:
            matches_q = (
                q in flat.get('city', '').lower() or
                q in flat.get('neighborhood', '').lower() or
                q in flat.get('title', '').lower()
            )
            if not matches_q:
                continue

        if city and city != 'All Locations':
            if city.lower() not in flat.get('city', '').lower() and city.lower() not in flat.get('neighborhood', '').lower():
                continue

        price = flat.get('pricePerMonth', 0)
        if min_price is not None and price < min_price:
            continue
        if max_price is not None and price > max_price:
            continue

        if prop_types and flat.get('propertyType') not in prop_types:
            continue

        if amenities:
            flat_amenities = flat.get('amenities', [])
            if not all(am in flat_amenities for am in amenities):
                continue

        results.append(flat)

    if sort_by == 'price-asc':
        results.sort(key=lambda x: x.get('pricePerMonth', 0))
    elif sort_by == 'price-desc':
        results.sort(key=lambda x: x.get('pricePerMonth', 0), reverse=True)
    elif sort_by == 'rating':
        results.sort(key=lambda x: x.get('rating', 0), reverse=True)
    else:
        results.sort(key=lambda x: (not x.get('isFeatured', False), -x.get('rating', 0)))

    return jsonify({"success": True, "count": len(results), "flats": results})

@app.route('/api/flats/<flat_id>', methods=['DELETE'])
def delete_flat(flat_id):
    flats = load_flats()
    flats = [f for f in flats if f.get('id') != flat_id]
    save_flats(flats)
    return jsonify({"success": True, "message": "Flat removed"})

@app.route('/api/flats', methods=['POST'])
def add_flat():
    data = request.get_json() or {}
    flats = load_flats()
    new_id = f"flat-{len(flats) + 1}-{uuid.uuid4().hex[:6]}"
    new_flat = {
        "id": new_id,
        "title": data.get('title'),
        "city": data.get('city'),
        "neighborhood": data.get('neighborhood'),
        "fullAddress": data.get('fullAddress'),
        "pricePerMonth": int(data.get('pricePerMonth', 25000)),
        "securityDeposit": int(data.get('securityDeposit', 75000)),
        "maintenanceFee": int(data.get('maintenanceFee', 2000)),
        "bedrooms": int(data.get('bedrooms', 2)),
        "bathrooms": int(data.get('bathrooms', 2)),
        "areaSqFt": int(data.get('areaSqFt', 1000)),
        "propertyType": data.get('propertyType', '2 BHK'),
        "amenities": data.get('amenities', ['WiFi', 'Power Backup']),
        "images": data.get('images', ['https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80']),
        "rating": 5.0,
        "reviewsCount": 1,
        "description": data.get('description', ''),
        "host": {
            "name": data.get('ownerName', 'Property Landlord'),
            "phone": data.get('ownerPhone', '+91 98765 43210'),
            "email": data.get('ownerEmail', 'owner@aashiyana.in'),
            "avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
            "isSuperhost": False
        },
        "isFeatured": True
    }
    flats.insert(0, new_flat)
    save_flats(flats)
    return jsonify({"success": True, "flat": new_flat}), 201

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    confirm_password = data.get('confirmPassword', '')
    name = data.get('name', '').strip()
    role = data.get('role', 'tenant')

    if password != confirm_password:
        return jsonify({"success": False, "error": "Passwords do not match"}), 400

    users = load_users()
    if email in users:
        return jsonify({"success": False, "error": "Email already exists"}), 400

    new_user = {
        "id": f"user-{uuid.uuid4().hex[:8]}",
        "name": name,
        "email": email,
        "phone": data.get('phone', '+91 98000 00000'),
        "password": password,
        "role": role,
        "avatar": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80"
    }
    users[email] = new_user
    save_users(users)
    return jsonify({"success": True, "user": {k: v for k, v in new_user.items() if k != 'password'}}), 201

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    users = load_users()
    user = users.get(email)
    if not user or user.get('password') != password:
        return jsonify({"success": False, "error": "Invalid email or password"}), 401
    return jsonify({"success": True, "user": {k: v for k, v in user.items() if k != 'password'}})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)`
    },
    index_html: {
      name: 'templates/index.html (HTML Frontend)',
      lang: 'html',
      code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Aashiyana - Flat Rental Platform</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/lucide@latest"></script>
  <link rel="stylesheet" href="/static/css/style.css">
</head>
<body class="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-900">
  <!-- Header with Logo, Find Flat, Saved, Guide, Post Flat, Login -->
  <header class="sticky top-0 z-30 bg-white border-b border-gray-200">
    <div class="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
      <div class="flex items-center gap-2.5 cursor-pointer" id="btn-brand-logo">
        <div class="w-9 h-9 bg-black rounded-lg flex items-center justify-center">
          <div class="w-4 h-4 border-2 border-white rounded-xs"></div>
        </div>
        <div>
          <span class="text-xl font-black text-black block leading-none">AASHIYANA</span>
          <span class="text-[10px] uppercase tracking-widest text-gray-400 font-bold block mt-0.5">Indian Flat Rentals</span>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <button id="nav-browse-btn" class="px-3.5 py-2 rounded-full text-xs font-semibold bg-black text-white">Find a Flat</button>
        <button id="nav-saved-btn" class="px-3.5 py-2 rounded-full text-xs font-semibold text-gray-500">Saved (<span id="nav-saved-count">0</span>)</button>
        <button id="btn-open-add-flat" class="px-4 py-2 rounded-full text-xs font-semibold bg-black text-white">+ List Your Flat</button>
        <div id="auth-logged-out">
          <button id="btn-open-login" class="px-3 py-1.5 text-xs font-bold text-black">Log In</button>
          <button id="btn-open-signup" class="px-3 py-1.5 text-xs font-bold border border-black rounded-full">Sign Up</button>
        </div>
      </div>
    </div>
  </header>

  <!-- Main Body: Hero Banner, Filter Bar, Flats Grid -->
  <main class="max-w-7xl mx-auto px-4 py-8 flex-1 space-y-6">
    <!-- Filter Bar: Search, Quick City Pills, Price Range, BHK, Amenities -->
    <div class="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
      <input type="text" id="search-input" placeholder="Search by city (Mumbai, Bengaluru), neighborhood..." class="w-full px-4 py-2.5 bg-gray-50 border rounded-xl text-xs">
      <input type="range" id="price-range-slider" min="16500" max="110000" step="2500" class="w-full">
    </div>
    <div id="flats-container" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"></div>
  </main>
  <script src="/static/js/app.js"></script>
</body>
</html>`
    },
    app_js: {
      name: 'static/js/app.js (JavaScript Logic)',
      lang: 'javascript',
      code: `// Fetch flats from Flask API and handle real-time UI filtering
const state = {
  flats: [],
  savedFlatIds: JSON.parse(localStorage.getItem('aashiyana_saved_ids') || '[]'),
  filters: { q: '', city: 'All Locations', maxPrice: 110000, propertyTypes: [], selectedAmenities: [] }
};

async function fetchFlats() {
  const res = await fetch('/api/flats');
  const data = await res.json();
  if (data.success) {
    state.flats = data.flats;
    renderFlats();
  }
}

function renderFlats() {
  const container = document.getElementById('flats-container');
  container.innerHTML = '';
  const filtered = state.flats.filter(f => {
    if (state.filters.q && !f.city.toLowerCase().includes(state.filters.q) && !f.title.toLowerCase().includes(state.filters.q)) return false;
    if (f.pricePerMonth > state.filters.maxPrice) return false;
    return true;
  });

  filtered.forEach(flat => {
    const card = document.createElement('div');
    card.className = "bg-white rounded-2xl border border-gray-200 overflow-hidden p-4 shadow-sm";
    card.innerHTML = \`
      <img src="\${flat.images[0]}" class="w-full aspect-16/10 object-cover rounded-xl mb-3">
      <div class="flex justify-between items-start">
        <h3 class="font-bold text-sm">\${flat.title}</h3>
        <span class="font-black">₹\${flat.pricePerMonth.toLocaleString('en-IN')}/mo</span>
      </div>
      <p class="text-xs text-gray-500 mt-1">\${flat.neighborhood}, \${flat.city}</p>
    \`;
    container.appendChild(card);
  });
}

document.addEventListener('DOMContentLoaded', fetchFlats);`
    },
    style_css: {
      name: 'static/css/style.css (Custom CSS)',
      lang: 'css',
      code: `@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap');

body {
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
  background-color: #f9fafb;
}

input[type="range"] {
  accent-color: #000000;
}

.modal-backdrop {
  background-color: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(4px);
}`
    },
    requirements: {
      name: 'requirements.txt',
      lang: 'text',
      code: `Flask>=2.3.0
flask-cors>=4.0.0
gunicorn>=21.2.0`
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(files[activeTab].code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-gray-200 overflow-hidden relative">
        
        {/* Header */}
        <div className="p-5 border-b border-gray-200 flex items-center justify-between bg-black text-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-400/40 flex items-center justify-center font-bold">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">Python (Flask) & HTML/CSS/JS Project</h2>
              <p className="text-xs text-gray-300">Complete standalone frontend & backend code files in <code className="text-emerald-300 font-mono">/flask_project/</code></p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-200 bg-gray-50 overflow-x-auto p-1.5 gap-1 text-xs">
          {(Object.keys(files) as Array<keyof typeof files>).map((tabKey) => (
            <button
              key={tabKey}
              onClick={() => setActiveTab(tabKey)}
              className={`px-3 py-2 rounded-lg font-bold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                activeTab === tabKey
                  ? 'bg-black text-white shadow-xs'
                  : 'text-gray-600 hover:bg-gray-200'
              }`}
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>{files[tabKey].name}</span>
            </button>
          ))}
        </div>

        {/* Code Content View */}
        <div className="relative flex-1 p-4 bg-gray-950 overflow-y-auto">
          <button
            onClick={handleCopy}
            className="absolute top-6 right-6 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-white/20"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied!' : 'Copy File'}</span>
          </button>

          <pre className="font-mono text-xs text-gray-200 leading-relaxed overflow-x-auto pr-24 pt-2">
            <code>{files[activeTab].code}</code>
          </pre>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-gray-600">
            <Layers className="w-4 h-4 text-black" />
            <span>Files are saved in your project root at <strong>/flask_project</strong> (run with <code className="bg-gray-200 px-1 py-0.5 rounded text-black font-mono">python app.py</code>)</span>
          </div>
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2 bg-black hover:bg-gray-800 text-white font-extrabold rounded-lg uppercase tracking-wider text-xs transition-colors cursor-pointer"
          >
            Close Viewer
          </button>
        </div>

      </div>
    </div>
  );
};
