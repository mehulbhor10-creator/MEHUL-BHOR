# Aashiyana - Flat Rental Platform (Python Flask + HTML/CSS/JS Version)

Full-stack Indian flat rental application featuring real-time search, price range filtering, BHK multi-selection, amenities filtering, saving flats/shortlisting, landlord contact, user authentication (Login/Sign-up with Confirm Password), and flat posting.

## Project Structure

```
flask_project/
├── app.py                   # Python Flask server & REST API
├── flats_data.json          # Preloaded flats database (14 listings across top cities)
├── requirements.txt         # Python dependencies (Flask, Flask-CORS)
├── templates/
│   └── index.html           # Frontend HTML structure
└── static/
    ├── css/
    │   └── style.css        # Styles complementing Tailwind CSS
    └── js/
        └── app.js           # Client-side JavaScript logic & REST API integration
```

## Quick Start (How to Run)

### 1. Install Dependencies
Make sure Python 3.8+ is installed on your computer:
```bash
cd flask_project
pip install -r requirements.txt
```

### 2. Start the Flask Server
```bash
python app.py
```

### 3. Open in Browser
Visit: **http://localhost:5000** or **http://127.0.0.1:5000**

---

## REST API Documentation

### Flats
- `GET /api/flats`: Returns flat listings with support for query parameters:
  - `q`: Search substring (matches city, neighborhood, title, address)
  - `city`: Specific city filter (e.g. `Mumbai`, `Bengaluru`, `Pune`, `Delhi NCR`, `Hyderabad`)
  - `min_price` & `max_price`: Numeric price range in ₹
  - `property_type`: Filter by BHK (e.g. `1 BHK`, `2 BHK`, `3 BHK`, `Penthouse`, `Studio`)
  - `amenity`: Filter by required amenities (e.g. `WiFi`, `Parking`, `Balcony`, `Power Backup`)
  - `min_bedrooms`: Minimum bedroom count
  - `sort_by`: `featured`, `price-asc`, `price-desc`, `rating`, `newest`
- `GET /api/flats/<flat_id>`: Get individual flat details.
- `POST /api/flats`: Create and save a new flat listing.

### Authentication
- `POST /api/auth/register`: Create account with `name`, `email`, `phone`, `password`, `confirmPassword`, and `role` (`tenant` or `owner`).
- `POST /api/auth/login`: Authenticate with `email` and `password`.
- `POST /api/auth/profile`: Update user profile details.
