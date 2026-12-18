/**
 * Aashiyana Frontend Client Logic (HTML, CSS, JavaScript)
 * Interacts with Python Flask Backend REST API
 */

localStorage.removeItem('aashiyana_user');

// Application State
const state = {
  flats: [],
  filteredFlats: [],
  savedFlatIds: JSON.parse(localStorage.getItem('aashiyana_saved_ids') || '["flat-1", "flat-2"]'),
  currentUser: JSON.parse(sessionStorage.getItem('aashiyana_session_user') || 'null'),
  selectedSubscriptionPlan: 'pro',
  signupPlan: 'free',
  viewMode: 'grid',
  activeTab: 'browse',
  filters: {
    q: '',
    city: 'All Locations',
    maxPrice: 110000,
    minPrice: 16500,
    propertyTypes: [],
    selectedAmenities: [],
    minBedrooms: 0,
    sortBy: 'featured',
  },
  amenitiesList: [
    'WiFi', 'Parking', 'Air Conditioning', 'Balcony', 'Furnished',
    'Gym', 'Swimming Pool', 'Pet Friendly', 'Elevator', 'Security',
    'Washing Machine', 'Power Backup'
  ]
};

// DOM Elements
const elements = {
  flatsContainer: document.getElementById('flats-container'),
  savedFlatsContainer: document.getElementById('saved-flats-container'),
  emptyState: document.getElementById('empty-state'),
  savedEmptyState: document.getElementById('saved-empty-state'),
  browseView: document.getElementById('browse-view'),
  savedView: document.getElementById('saved-view'),
  navBrowseBtn: document.getElementById('nav-browse-btn'),
  navSavedBtn: document.getElementById('nav-saved-btn'),
  navTotalCount: document.getElementById('nav-total-count'),
  navSavedCount: document.getElementById('nav-saved-count'),
  heroMatchingCount: document.getElementById('hero-matching-count'),
  heroMaxRent: document.getElementById('hero-max-rent'),
  searchInput: document.getElementById('search-input'),
  priceSlider: document.getElementById('price-range-slider'),
  sliderPriceLabel: document.getElementById('slider-price-label'),
  sortSelect: document.getElementById('sort-select'),
  amenitiesDropdownPanel: document.getElementById('amenities-dropdown-panel'),
  amenitiesCheckboxList: document.getElementById('amenities-checkbox-list'),
  amenitiesSelectedBadge: document.getElementById('amenities-selected-badge'),
  activeFiltersContainer: document.getElementById('active-filters-container'),
  activeBadgesList: document.getElementById('active-badges-list'),
  
  // Modals
  modalFlatDetail: document.getElementById('modal-flat-detail'),
  flatDetailContent: document.getElementById('flat-detail-content'),
  btnCloseDetail: document.getElementById('btn-close-detail'),
  modalAddFlat: document.getElementById('modal-add-flat'),
  modalAuth: document.getElementById('modal-auth'),
  modalProfile: document.getElementById('modal-profile'),
  modalGuide: document.getElementById('modal-guide'),
  
  // Auth & Nav
  authLoggedOut: document.getElementById('auth-logged-out'),
  authLoggedIn: document.getElementById('auth-logged-in'),
  userDropdownMenu: document.getElementById('user-dropdown-menu'),
  headerUserName: document.getElementById('header-user-name'),
  headerUserAvatar: document.getElementById('header-user-avatar'),
  toastContainer: document.getElementById('toast-container')
};

// Initializer
document.addEventListener('DOMContentLoaded', () => {
  initAmenitiesCheckboxes();
  fetchFlats();
  updateAuthUI();
  setupEventListeners();
  updateSavedBadgeCount();
  if (!state.currentUser && elements.modalAuth) {
    elements.modalAuth.classList.remove('hidden');
  }
  lucide.createIcons();
});

// Toast notification helper
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `flex items-center gap-2 px-4 py-3 rounded-2xl shadow-2xl text-xs font-bold text-white transition-all transform animate-in fade-in duration-300 ${
    type === 'error' ? 'bg-red-900 border border-red-800' : 'bg-black border border-gray-800'
  }`;
  toast.innerHTML = `
    <i data-lucide="${type === 'error' ? 'alert-circle' : 'check-circle-2'}" class="w-4 h-4 text-emerald-400"></i>
    <span>${message}</span>
  `;
  elements.toastContainer.appendChild(toast);
  lucide.createIcons();
  setTimeout(() => {
    toast.remove();
  }, 4000);
}

// Fetch Flats from Flask REST API
async function fetchFlats() {
  try {
    const res = await fetch('/api/flats');
    const data = await res.json();
    if (data.success) {
      state.flats = data.flats;
      applyFilters();
    }
  } catch (err) {
    console.error('Error fetching flats from Flask API:', err);
  }
}

// Apply Client-Side & Filter logic
function applyFilters() {
  const { q, city, maxPrice, propertyTypes, selectedAmenities, minBedrooms, sortBy } = state.filters;
  
  let results = state.flats.filter(flat => {
    // 1. Text Search
    if (q) {
      const match = (
        flat.city.toLowerCase().includes(q) ||
        flat.neighborhood.toLowerCase().includes(q) ||
        flat.title.toLowerCase().includes(q) ||
        flat.fullAddress.toLowerCase().includes(q)
      );
      if (!match) return false;
    }

    // 2. City
    if (city && city !== 'All Locations') {
      const cityMatch = flat.city.toLowerCase().includes(city.toLowerCase()) || 
                         flat.neighborhood.toLowerCase().includes(city.toLowerCase());
      if (!cityMatch) return false;
    }

    // 3. Price
    if (flat.pricePerMonth > maxPrice) return false;

    // 4. Property Types (BHK)
    if (propertyTypes.length > 0 && !propertyTypes.includes(flat.propertyType)) {
      return false;
    }

    // 5. Bedrooms
    if (minBedrooms > 0 && flat.bedrooms < minBedrooms) return false;

    // 6. Amenities Checklist (ALL selected amenities must be present)
    if (selectedAmenities.length > 0) {
      const hasAll = selectedAmenities.every(a => flat.amenities.includes(a));
      if (!hasAll) return false;
    }

    return true;
  });

  // Sort
  const currentEmail = state.currentUser && state.currentUser.email ? state.currentUser.email.toLowerCase().trim() : '';
  results.sort((a, b) => {
    switch (sortBy) {
      case 'price-asc': return a.pricePerMonth - b.pricePerMonth;
      case 'price-desc': return b.pricePerMonth - a.pricePerMonth;
      case 'most-viewed': return (b.viewsCount || 0) - (a.viewsCount || 0);
      case 'newest': return b.id.localeCompare(a.id);
      default: {
        const aMember = Boolean(a.isMemberListing);
        const bMember = Boolean(b.isMemberListing);
        if (aMember && !bMember) return -1;
        if (!aMember && bMember) return 1;
        if (aMember && bMember) {
          if (state.currentUser && state.currentUser.subscription && state.currentUser.subscription.isActive && currentEmail) {
            const aMine = a.ownerId === state.currentUser.id || (a.host && a.host.email && a.host.email.toLowerCase().trim() === currentEmail);
            const bMine = b.ownerId === state.currentUser.id || (b.host && b.host.email && b.host.email.toLowerCase().trim() === currentEmail);
            if (aMine && !bMine) return -1;
            if (!aMine && bMine) return 1;
          }
          const aTier = a.memberTier === 'elite' ? 2 : 1;
          const bTier = b.memberTier === 'elite' ? 2 : 1;
          if (aTier !== bTier) return bTier - aTier;
          return (b.viewsCount || 0) - (a.viewsCount || 0);
        }
        if (a.isFeatured && !b.isFeatured) return -1;
        if (!a.isFeatured && b.isFeatured) return 1;
        return (b.viewsCount || 0) - (a.viewsCount || 0);
      }
    }
  });

  state.filteredFlats = results;
  renderFlats();
  renderActiveFilterBadges();
  updateStats();
}

// Render Flats into Cards
function renderFlats() {
  elements.flatsContainer.innerHTML = '';
  
  if (state.filteredFlats.length === 0) {
    elements.flatsContainer.classList.add('hidden');
    elements.emptyState.classList.remove('hidden');
    return;
  }

  elements.flatsContainer.classList.remove('hidden');
  elements.emptyState.classList.add('hidden');

  state.filteredFlats.forEach(flat => {
    const card = createFlatCardElement(flat);
    elements.flatsContainer.appendChild(card);
  });

  lucide.createIcons();
}

// Render Saved Flats
function renderSavedFlats() {
  elements.savedFlatsContainer.innerHTML = '';
  const savedList = state.flats.filter(f => state.savedFlatIds.includes(f.id));

  if (savedList.length === 0) {
    elements.savedFlatsContainer.classList.add('hidden');
    elements.savedEmptyState.classList.remove('hidden');
    return;
  }

  elements.savedFlatsContainer.classList.remove('hidden');
  elements.savedEmptyState.classList.add('hidden');

  savedList.forEach(flat => {
    const card = createFlatCardElement(flat);
    elements.savedFlatsContainer.appendChild(card);
  });

  lucide.createIcons();
}

// Create Flat Card Element
function createFlatCardElement(flat) {
  const isSaved = state.savedFlatIds.includes(flat.id);
  const views = flat.viewsCount || 180;
  const isHighlyViewed = Boolean(flat.isMemberListing || views >= 1000);
  const isPrime = flat.isMemberListing && flat.memberTier === 'elite';
  const card = document.createElement('div');
  
  if (state.viewMode === 'grid') {
    card.className = flat.isMemberListing
      ? "bg-white rounded-2xl border-2 border-amber-400/80 overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col group cursor-pointer"
      : "bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-2xs hover:shadow-lg transition-all duration-300 flex flex-col group cursor-pointer";
    card.innerHTML = `
      <!-- Card Image & Badges -->
      <div class="relative aspect-16/10 overflow-hidden bg-gray-100">
        <img src="${flat.images[0]}" alt="${flat.title}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy">
        <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20"></div>

        <div class="absolute top-3 left-3 flex flex-wrap gap-1.5 pr-12">
          ${flat.isMemberListing ? `
            <span class="bg-amber-400 text-black text-[10px] font-black uppercase px-2.5 py-1 rounded-md flex items-center gap-1 shadow-xs">
              <i data-lucide="crown" class="w-3 h-3"></i> ${isPrime ? 'Prime Member' : 'Member Spotlight'}
            </span>
          ` : flat.isFeatured ? `
            <span class="bg-black text-white text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-md shadow-xs">
              Featured
            </span>
          ` : ''}
          <span class="bg-white/90 backdrop-blur-xs text-black text-[10px] font-bold uppercase px-2.5 py-1 rounded-md">
            ${flat.propertyType}
          </span>
        </div>

        <button class="btn-toggle-save absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center transition-all hover:scale-110 shadow-md cursor-pointer" data-id="${flat.id}">
          <i data-lucide="heart" class="w-4 h-4 ${isSaved ? 'text-rose-500 fill-rose-500' : 'text-gray-700'}"></i>
        </button>

        <div class="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 text-white">
          <div class="flex items-baseline gap-1">
            <span class="text-xl font-black">₹${flat.pricePerMonth.toLocaleString('en-IN')}</span>
            <span class="text-[10px] text-gray-200 uppercase font-bold tracking-wider">/ mo</span>
          </div>
          ${isHighlyViewed ? `
            <span class="bg-black/85 text-amber-300 border border-amber-400/40 text-[10px] font-extrabold px-2 py-0.5 rounded-md flex items-center gap-1">
              <i data-lucide="flame" class="w-3 h-3 text-amber-400"></i> Highly Viewed • ${views.toLocaleString('en-IN')}
            </span>
          ` : `
            <span class="bg-black/65 text-white/90 text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1 font-mono">
              <i data-lucide="eye" class="w-3 h-3"></i> ${views.toLocaleString('en-IN')}
            </span>
          `}
        </div>
      </div>

      <!-- Card Content -->
      <div class="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div>
          <div class="flex items-center gap-1 text-[11px] font-bold text-gray-500 mb-1">
            <i data-lucide="map-pin" class="w-3 h-3 text-gray-400 shrink-0"></i>
            <span class="truncate">${flat.neighborhood}, ${flat.city}</span>
          </div>
          <h3 class="text-sm font-black text-black group-hover:text-gray-700 transition-colors line-clamp-1">
            ${flat.title}
          </h3>
          <p class="text-[11px] text-gray-500 line-clamp-2 mt-1 leading-relaxed">
            ${flat.description}
          </p>
        </div>

        <div class="pt-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600 font-medium">
          <div class="flex items-center gap-3 text-[11px]">
            <span class="flex items-center gap-1 font-bold text-black">
              <i data-lucide="bed" class="w-3.5 h-3.5 text-gray-400"></i> ${flat.bedrooms} Beds
            </span>
            <span class="flex items-center gap-1 font-bold text-black">
              <i data-lucide="bath" class="w-3.5 h-3.5 text-gray-400"></i> ${flat.bathrooms} Baths
            </span>
            <span class="flex items-center gap-1 font-bold text-black">
              <i data-lucide="maximize-2" class="w-3.5 h-3.5 text-gray-400"></i> ${flat.areaSqFt} sq ft
            </span>
          </div>
        </div>
      </div>
    `;
  } else {
    // List View
    card.className = "bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-2xs hover:shadow-lg transition-all flex flex-col sm:flex-row group cursor-pointer";
    card.innerHTML = `
      <div class="relative w-full sm:w-64 aspect-16/10 sm:aspect-auto shrink-0 bg-gray-100">
        <img src="${flat.images[0]}" alt="${flat.title}" class="w-full h-full object-cover">
        <button class="btn-toggle-save absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center transition-all hover:scale-110 shadow-md cursor-pointer" data-id="${flat.id}">
          <i data-lucide="heart" class="w-4 h-4 ${isSaved ? 'text-rose-500 fill-rose-500' : 'text-gray-700'}"></i>
        </button>
      </div>
      <div class="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div class="flex justify-between items-start gap-2">
            <div>
              <span class="text-[10px] uppercase font-bold text-gray-400">${flat.neighborhood}, ${flat.city}</span>
              <h3 class="text-sm font-black text-black group-hover:underline">${flat.title}</h3>
            </div>
            <div class="text-right">
              <span class="text-lg font-black text-black">₹${flat.pricePerMonth.toLocaleString('en-IN')}</span>
              <span class="text-[10px] text-gray-400 block font-bold">/ month</span>
            </div>
          </div>
          <p class="text-xs text-gray-500 line-clamp-2 mt-2">${flat.description}</p>
        </div>
        <div class="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
          <span class="text-gray-600 font-bold">${flat.bedrooms} Beds • ${flat.bathrooms} Baths • ${flat.areaSqFt} sq ft</span>
          <span class="text-black font-extrabold text-[11px] underline">View Details &rarr;</span>
        </div>
      </div>
    `;
  }

  // Click card to open details, unless bookmark button was clicked
  card.addEventListener('click', (e) => {
    if (e.target.closest('.btn-toggle-save')) {
      e.stopPropagation();
      toggleSaveFlat(flat.id);
    } else {
      openFlatDetailModal(flat);
    }
  });

  return card;
}

// Toggle Bookmark / Save
function toggleSaveFlat(flatId) {
  const idx = state.savedFlatIds.indexOf(flatId);
  if (idx > -1) {
    state.savedFlatIds.splice(idx, 1);
    showToast('Removed flat from saved list');
  } else {
    state.savedFlatIds.push(flatId);
    showToast('Saved flat to shortlist!');
  }
  localStorage.setItem('aashiyana_saved_ids', JSON.stringify(state.savedFlatIds));
  updateSavedBadgeCount();
  if (state.activeTab === 'saved') {
    renderSavedFlats();
  } else {
    renderFlats();
  }
}

function updateSavedBadgeCount() {
  const count = state.savedFlatIds.length;
  elements.navSavedCount.textContent = count;
  const icon = document.getElementById('nav-saved-icon');
  if (count > 0) {
    icon.classList.add('text-rose-500', 'fill-rose-500');
  } else {
    icon.classList.remove('text-rose-500', 'fill-rose-500');
  }
}

// Open Flat Detail Modal
function openFlatDetailModal(flat) {
  flat.viewsCount = (flat.viewsCount || 180) + 1;
  fetch(`/api/flats/${flat.id}/view`, { method: 'POST' }).catch(() => {});
  renderFlats();

  const isSaved = state.savedFlatIds.includes(flat.id);
  const views = flat.viewsCount;
  const isHighlyViewed = Boolean(flat.isMemberListing || views >= 1000);
  elements.flatDetailContent.innerHTML = `
    <!-- Gallery -->
    <div class="relative bg-black aspect-16/9 sm:aspect-21/9 overflow-hidden">
      <img src="${flat.images[0]}" alt="${flat.title}" class="w-full h-full object-cover">
      <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30"></div>
      <div class="absolute bottom-6 left-6 right-6 flex justify-between items-end text-white">
        <div>
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="bg-black/60 backdrop-blur-xs px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest text-emerald-300 border border-emerald-500/30">
              ${flat.propertyType} • Verified Flat
            </span>
            ${flat.isMemberListing ? `
              <span class="bg-amber-400 text-black px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                Priority Member Listing
              </span>
            ` : ''}
            <span class="bg-black/70 px-2.5 py-1 rounded-full text-[10px] font-bold text-amber-300 font-mono">
              ${views.toLocaleString('en-IN')} views${isHighlyViewed ? ' • Highly Viewed' : ''}
            </span>
          </div>
          <h2 class="text-xl sm:text-3xl font-black mt-2 text-white">${flat.title}</h2>
          <p class="text-xs text-gray-300 mt-1 flex items-center gap-1 font-medium">
            <i data-lucide="map-pin" class="w-3.5 h-3.5 text-gray-400"></i> ${flat.fullAddress}
          </p>
        </div>
        <div class="text-right">
          <span class="text-2xl sm:text-4xl font-black block leading-none">₹${flat.pricePerMonth.toLocaleString('en-IN')}</span>
          <span class="text-[10px] uppercase tracking-wider text-gray-300 font-bold">Monthly Rent</span>
        </div>
      </div>
    </div>

    <!-- Details Body -->
    <div class="p-6 sm:p-8 space-y-6">
      <!-- Quick Specs -->
      <div class="grid grid-cols-4 gap-3 bg-gray-50 border border-gray-200 rounded-2xl p-4 text-center">
        <div>
          <span class="block text-[10px] uppercase font-bold text-gray-400">Bedrooms</span>
          <span class="text-sm sm:text-base font-black text-black">${flat.bedrooms} BHK</span>
        </div>
        <div>
          <span class="block text-[10px] uppercase font-bold text-gray-400">Bathrooms</span>
          <span class="text-sm sm:text-base font-black text-black">${flat.bathrooms} Baths</span>
        </div>
        <div>
          <span class="block text-[10px] uppercase font-bold text-gray-400">Super Area</span>
          <span class="text-sm sm:text-base font-black text-black">${flat.areaSqFt} sq ft</span>
        </div>
        <div>
          <span class="block text-[10px] uppercase font-bold text-gray-400">Floor</span>
          <span class="text-sm sm:text-base font-black text-black">${flat.floor || '2nd Floor'}</span>
        </div>
      </div>

      <!-- Financial Breakdown -->
      <div class="bg-emerald-50/50 border border-emerald-200 rounded-2xl p-4 space-y-2">
        <h4 class="text-xs font-black uppercase tracking-wider text-emerald-950">Rental Financials</h4>
        <div class="grid grid-cols-3 gap-2 text-xs">
          <div>
            <span class="text-gray-500 block text-[10px]">Monthly Rent</span>
            <span class="font-black text-black">₹${flat.pricePerMonth.toLocaleString('en-IN')}</span>
          </div>
          <div>
            <span class="text-gray-500 block text-[10px]">Security Deposit</span>
            <span class="font-black text-black">₹${flat.securityDeposit.toLocaleString('en-IN')}</span>
          </div>
          <div>
            <span class="text-gray-500 block text-[10px]">Maintenance</span>
            <span class="font-black text-black">₹${flat.maintenanceFee.toLocaleString('en-IN')}/mo</span>
          </div>
        </div>
      </div>

      <!-- Description -->
      <div>
        <h4 class="text-xs font-black uppercase tracking-wider text-gray-400 mb-2">About This Home</h4>
        <p class="text-xs sm:text-sm text-gray-700 leading-relaxed font-medium">${flat.description}</p>
      </div>

      <!-- Amenities -->
      <div>
        <h4 class="text-xs font-black uppercase tracking-wider text-gray-400 mb-3">Society & Flat Amenities</h4>
        <div class="flex flex-wrap gap-2">
          ${flat.amenities.map(a => `
            <span class="px-3 py-1.5 rounded-xl bg-gray-100 text-xs font-bold text-gray-800 flex items-center gap-1.5 border border-gray-200">
              <i data-lucide="check" class="w-3.5 h-3.5 text-black"></i> ${a}
            </span>
          `).join('')}
        </div>
      </div>

      <!-- Landlord Host Card -->
      <div class="bg-gray-50 border border-gray-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <img src="${flat.host.avatar}" class="w-12 h-12 rounded-full object-cover border border-gray-300">
          <div>
            <h5 class="text-xs font-black text-black">${flat.host.name}</h5>
            <span class="text-[10px] text-gray-400 font-bold block">${flat.host.isSuperhost ? '★ Verified Superhost' : 'Property Landlord'}</span>
            <span class="text-[11px] font-mono text-gray-600">${flat.host.email}</span>
          </div>
        </div>
        <div class="flex items-center gap-2 w-full sm:w-auto">
          <a href="tel:${flat.host.phone}" class="flex-1 sm:flex-none px-4 py-2 bg-black hover:bg-gray-800 text-white rounded-xl text-xs font-bold text-center transition-colors shadow-xs">
            Call Landlord (${flat.host.phone})
          </a>
        </div>
      </div>
    </div>
  `;
  elements.modalFlatDetail.classList.remove('hidden');
  lucide.createIcons();
}

// Active Filter Badges
function renderActiveFilterBadges() {
  const { q, city, maxPrice, propertyTypes, selectedAmenities } = state.filters;
  const badges = [];

  if (q) badges.push({ label: `Search: "${q}"`, clear: () => { state.filters.q = ''; elements.searchInput.value = ''; } });
  if (city && city !== 'All Locations') badges.push({ label: `City: ${city}`, clear: () => setCityFilter('All Locations') });
  if (maxPrice < 110000) badges.push({ label: `Rent: ≤ ₹${maxPrice.toLocaleString('en-IN')}`, clear: () => setMaxPrice(110000) });
  
  propertyTypes.forEach(p => {
    badges.push({ label: p, clear: () => togglePropertyType(p) });
  });

  selectedAmenities.forEach(a => {
    badges.push({ label: a, clear: () => toggleAmenity(a) });
  });

  elements.activeBadgesList.innerHTML = '';
  if (badges.length === 0) {
    elements.activeFiltersContainer.classList.add('hidden');
    return;
  }

  elements.activeFiltersContainer.classList.remove('hidden');
  badges.forEach(b => {
    const chip = document.createElement('span');
    chip.className = "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-100 border border-gray-200 text-xs font-bold text-black";
    chip.innerHTML = `
      <span>${b.label}</span>
      <button class="hover:text-red-500 cursor-pointer text-gray-400"><i data-lucide="x" class="w-3 h-3"></i></button>
    `;
    chip.querySelector('button').addEventListener('click', () => {
      b.clear();
      applyFilters();
    });
    elements.activeBadgesList.appendChild(chip);
  });
  lucide.createIcons();
}

function updateStats() {
  elements.navTotalCount.textContent = state.flats.length;
  elements.heroMatchingCount.textContent = state.filteredFlats.length;
  elements.heroMaxRent.textContent = `₹${state.filters.maxPrice.toLocaleString('en-IN')}`;
}

// Amenities Checkbox Populator
function initAmenitiesCheckboxes() {
  elements.amenitiesCheckboxList.innerHTML = '';
  state.amenitiesList.forEach(amenity => {
    const label = document.createElement('label');
    label.className = "flex items-center gap-2 cursor-pointer p-1 hover:bg-gray-50 rounded-lg";
    label.innerHTML = `
      <input type="checkbox" value="${amenity}" class="rounded border-gray-300 text-black focus:ring-black">
      <span class="text-xs font-semibold text-gray-700">${amenity}</span>
    `;
    const checkbox = label.querySelector('input');
    checkbox.addEventListener('change', () => {
      toggleAmenity(amenity);
    });
    elements.amenitiesCheckboxList.appendChild(label);
  });
}

function toggleAmenity(amenity) {
  const idx = state.filters.selectedAmenities.indexOf(amenity);
  if (idx > -1) {
    state.filters.selectedAmenities.splice(idx, 1);
  } else {
    state.filters.selectedAmenities.push(amenity);
  }
  updateAmenitiesDropdownUI();
  applyFilters();
}

function updateAmenitiesDropdownUI() {
  const count = state.filters.selectedAmenities.length;
  if (count > 0) {
    elements.amenitiesSelectedBadge.textContent = count;
    elements.amenitiesSelectedBadge.classList.remove('hidden');
  } else {
    elements.amenitiesSelectedBadge.classList.add('hidden');
  }

  // Update check states in checkboxes
  const boxes = elements.amenitiesCheckboxList.querySelectorAll('input');
  boxes.forEach(box => {
    box.checked = state.filters.selectedAmenities.includes(box.value);
  });
}

function setCityFilter(city) {
  state.filters.city = city;
  const pills = document.querySelectorAll('.city-pill');
  pills.forEach(pill => {
    if (pill.getAttribute('data-city') === city) {
      pill.className = "city-pill px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer bg-black text-white";
    } else {
      pill.className = "city-pill px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer bg-gray-50 text-gray-600 hover:bg-gray-100";
    }
  });
  applyFilters();
}

function setMaxPrice(price) {
  state.filters.maxPrice = price;
  elements.priceSlider.value = price;
  elements.sliderPriceLabel.textContent = `Up to ₹${price.toLocaleString('en-IN')} / month`;
  
  // Highlight quick buttons
  document.querySelectorAll('.quick-budget-btn').forEach(btn => {
    if (parseInt(btn.getAttribute('data-budget')) === price) {
      btn.className = "quick-budget-btn px-2.5 py-1 rounded-lg text-[11px] font-bold border border-black bg-black text-white cursor-pointer";
    } else {
      btn.className = "quick-budget-btn px-2.5 py-1 rounded-lg text-[11px] font-bold border border-gray-200 hover:border-black cursor-pointer bg-gray-50";
    }
  });
  applyFilters();
}

function togglePropertyType(bhk) {
  const idx = state.filters.propertyTypes.indexOf(bhk);
  if (idx > -1) {
    state.filters.propertyTypes.splice(idx, 1);
  } else {
    state.filters.propertyTypes.push(bhk);
  }
  document.querySelectorAll('.bhk-pill').forEach(pill => {
    if (state.filters.propertyTypes.includes(pill.getAttribute('data-bhk'))) {
      pill.className = "bhk-pill px-2.5 py-1 rounded-lg text-xs font-bold border border-black bg-black text-white cursor-pointer";
    } else {
      pill.className = "bhk-pill px-2.5 py-1 rounded-lg text-xs font-bold border border-gray-200 text-gray-600 hover:bg-gray-100 cursor-pointer";
    }
  });
  applyFilters();
}

function resetAllFilters() {
  state.filters.q = '';
  elements.searchInput.value = '';
  setCityFilter('All Locations');
  setMaxPrice(110000);
  state.filters.propertyTypes = [];
  document.querySelectorAll('.bhk-pill').forEach(pill => {
    pill.className = "bhk-pill px-2.5 py-1 rounded-lg text-xs font-bold border border-gray-200 text-gray-600 hover:bg-gray-100 cursor-pointer";
  });
  state.filters.selectedAmenities = [];
  updateAmenitiesDropdownUI();
  state.filters.sortBy = 'featured';
  elements.sortSelect.value = 'featured';
  applyFilters();
}

// User Authentication State UI
function updateAuthUI() {
  const subBtn = document.getElementById('menu-btn-subscription');
  const subPill = document.getElementById('menu-subscription-pill');
  const memberBadge = document.getElementById('dropdown-user-member-badge');
  const memberPlanText = document.getElementById('dropdown-user-plan');
  const removeBtn = document.getElementById('menu-btn-remove-flats');

  if (state.currentUser) {
    elements.authLoggedOut.classList.add('hidden');
    elements.authLoggedIn.classList.remove('hidden');
    elements.headerUserName.textContent = state.currentUser.name.split(' ')[0];
    document.getElementById('dropdown-user-name').textContent = state.currentUser.name;
    document.getElementById('dropdown-user-email').textContent = state.currentUser.email;
    document.getElementById('dropdown-user-role').textContent = state.currentUser.role === 'owner' ? 'Property Owner' : 'Verified Tenant';

    const isOwner = state.currentUser.role === 'owner';
    const isSubActive = Boolean(isOwner && state.currentUser.subscription && state.currentUser.subscription.isActive);

    if (memberBadge && memberPlanText) {
      if (isSubActive) {
        memberPlanText.textContent = state.currentUser.subscription.planName || 'Member';
        memberBadge.classList.remove('hidden');
      } else {
        memberBadge.classList.add('hidden');
      }
    }

    if (subBtn) {
      if (isOwner) {
        subBtn.classList.remove('hidden');
        if (subPill) {
          subPill.textContent = isSubActive ? 'Member' : 'Upgrade';
          subPill.className = isSubActive
            ? 'text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800'
            : 'text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-200 text-amber-900';
        }
      } else {
        subBtn.classList.add('hidden');
      }
    }

    if (removeBtn) {
      if (isOwner) {
        removeBtn.classList.remove('hidden');
      } else {
        removeBtn.classList.add('hidden');
      }
    }
  } else {
    elements.authLoggedOut.classList.remove('hidden');
    elements.authLoggedIn.classList.add('hidden');
    if (removeBtn) removeBtn.classList.add('hidden');
    if (subBtn) subBtn.classList.add('hidden');
    if (memberBadge) memberBadge.classList.add('hidden');
  }
}

// Event Listeners Setup
function setupEventListeners() {
  // Brand Logo & Nav Tabs
  document.getElementById('btn-brand-logo').addEventListener('click', () => switchTab('browse'));
  elements.navBrowseBtn.addEventListener('click', () => switchTab('browse'));
  elements.navSavedBtn.addEventListener('click', () => switchTab('saved'));
  document.getElementById('btn-back-to-browse').addEventListener('click', () => switchTab('browse'));
  document.getElementById('btn-empty-saved-browse').addEventListener('click', () => switchTab('browse'));

  // Search input
  elements.searchInput.addEventListener('input', (e) => {
    state.filters.q = e.target.value.toLowerCase().trim();
    applyFilters();
  });

  // City Pills
  document.querySelectorAll('.city-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      setCityFilter(btn.getAttribute('data-city'));
    });
  });

  // Price Slider
  elements.priceSlider.addEventListener('input', (e) => {
    setMaxPrice(parseInt(e.target.value));
  });

  // Quick budget buttons
  document.querySelectorAll('.quick-budget-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setMaxPrice(parseInt(btn.getAttribute('data-budget')));
    });
  });

  // BHK Pills
  document.querySelectorAll('.bhk-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      togglePropertyType(pill.getAttribute('data-bhk'));
    });
  });

  // Amenities dropdown toggle
  document.getElementById('btn-toggle-amenities-dropdown').addEventListener('click', (e) => {
    e.stopPropagation();
    elements.amenitiesDropdownPanel.classList.toggle('hidden');
  });
  document.getElementById('btn-clear-amenities').addEventListener('click', () => {
    state.filters.selectedAmenities = [];
    updateAmenitiesDropdownUI();
    applyFilters();
  });
  document.addEventListener('click', (e) => {
    if (!elements.amenitiesDropdownPanel.contains(e.target) && !e.target.closest('#btn-toggle-amenities-dropdown')) {
      elements.amenitiesDropdownPanel.classList.add('hidden');
    }
  });

  // Sort Select
  elements.sortSelect.addEventListener('change', (e) => {
    state.filters.sortBy = e.target.value;
    applyFilters();
  });

  // View Mode Grid/List
  document.getElementById('btn-view-grid').addEventListener('click', () => {
    state.viewMode = 'grid';
    elements.flatsContainer.className = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6";
    document.getElementById('btn-view-grid').className = "p-1.5 text-black bg-white shadow-2xs cursor-pointer";
    document.getElementById('btn-view-list').className = "p-1.5 text-gray-400 hover:text-black cursor-pointer";
    renderFlats();
  });
  document.getElementById('btn-view-list').addEventListener('click', () => {
    state.viewMode = 'list';
    elements.flatsContainer.className = "flex flex-col gap-4";
    document.getElementById('btn-view-list').className = "p-1.5 text-black bg-white shadow-2xs cursor-pointer";
    document.getElementById('btn-view-grid').className = "p-1.5 text-gray-400 hover:text-black cursor-pointer";
    renderFlats();
  });

  // Reset filter buttons
  document.getElementById('btn-reset-all-filters').addEventListener('click', resetAllFilters);
  document.getElementById('btn-empty-reset').addEventListener('click', resetAllFilters);

  // Close Detail Modal
  elements.btnCloseDetail.addEventListener('click', () => {
    elements.modalFlatDetail.classList.add('hidden');
  });

  // Add Flat Modal
  document.getElementById('btn-open-add-flat').addEventListener('click', () => {
    elements.modalAddFlat.classList.remove('hidden');
  });
  document.getElementById('btn-close-add-modal').addEventListener('click', () => {
    elements.modalAddFlat.classList.add('hidden');
  });
  document.getElementById('add-flat-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const newFlat = {
      title: document.getElementById('add-title').value,
      city: document.getElementById('add-city').value,
      neighborhood: document.getElementById('add-neighborhood').value,
      fullAddress: document.getElementById('add-address').value,
      pricePerMonth: parseInt(document.getElementById('add-price').value),
      securityDeposit: parseInt(document.getElementById('add-deposit').value),
      maintenanceFee: parseInt(document.getElementById('add-maintenance').value),
      propertyType: document.getElementById('add-type').value,
      bedrooms: parseInt(document.getElementById('add-bedrooms').value),
      bathrooms: parseInt(document.getElementById('add-bathrooms').value),
      areaSqFt: parseInt(document.getElementById('add-area').value),
      description: document.getElementById('add-description').value,
      amenities: ['WiFi', 'Parking', 'Power Backup', 'Security'],
      ownerName: state.currentUser ? state.currentUser.name : 'Aashiyana Landlord',
      ownerEmail: state.currentUser ? state.currentUser.email : 'owner@aashiyana.in',
      ownerPhone: state.currentUser ? state.currentUser.phone : '+91 98765 43210'
    };

    try {
      const res = await fetch('/api/flats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newFlat)
      });
      const data = await res.json();
      if (data.success) {
        state.flats.unshift(data.flat);
        elements.modalAddFlat.classList.add('hidden');
        document.getElementById('add-flat-form').reset();
        showToast('Flat listing posted successfully!');
        applyFilters();
      }
    } catch (err) {
      showToast('Failed to post flat', 'error');
    }
  });

  // Flat Owner: Manage & Remove Flats Modal
  const modalManageFlats = document.getElementById('modal-manage-flats');
  const btnMenuRemoveFlats = document.getElementById('menu-btn-remove-flats');
  const btnCloseManageFlats = document.getElementById('btn-close-manage-flats');
  const btnManageFlatsClose = document.getElementById('btn-manage-flats-close');
  const manageFlatsList = document.getElementById('manage-flats-list');
  const manageSearchInput = document.getElementById('manage-search-input');
  const manageTotalCount = document.getElementById('manage-flats-total-count');

  function renderManageFlatsList(search = '') {
    if (!manageFlatsList) return;
    manageFlatsList.innerHTML = '';
    const filtered = state.flats.filter(f => {
      if (!search.trim()) return true;
      const s = search.toLowerCase().trim();
      return f.title.toLowerCase().includes(s) || f.city.toLowerCase().includes(s) || f.neighborhood.toLowerCase().includes(s);
    });

    if (manageTotalCount) manageTotalCount.textContent = state.flats.length;

    if (filtered.length === 0) {
      manageFlatsList.innerHTML = '<div class="py-8 text-center text-gray-400 text-xs font-semibold">No flats found.</div>';
      return;
    }

    filtered.forEach(flat => {
      const row = document.createElement('div');
      row.className = "bg-white border border-gray-200 rounded-2xl p-3 flex items-center justify-between gap-3 shadow-2xs";
      row.innerHTML = `
        <div class="flex items-center gap-3 min-w-0">
          <img src="${flat.images[0]}" class="w-14 h-14 rounded-xl object-cover shrink-0">
          <div class="min-w-0">
            <h4 class="text-xs font-bold text-black truncate">${flat.title}</h4>
            <p class="text-[11px] text-gray-500 truncate">${flat.neighborhood}, ${flat.city} • ₹${flat.pricePerMonth.toLocaleString('en-IN')}/mo</p>
          </div>
        </div>
        <button class="btn-delete-flat px-3 py-1.5 bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shrink-0" data-id="${flat.id}">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          <span>Remove</span>
        </button>
      `;

      row.querySelector('.btn-delete-flat').addEventListener('click', async () => {
        if (confirm(`Are you sure you want to remove "${flat.title}"?`)) {
          try {
            const res = await fetch(`/api/flats/${flat.id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
              state.flats = state.flats.filter(f => f.id !== flat.id);
              state.savedFlatIds = state.savedFlatIds.filter(id => id !== flat.id);
              localStorage.setItem('aashiyana_saved_ids', JSON.stringify(state.savedFlatIds));
              updateSavedBadgeCount();
              renderManageFlatsList(manageSearchInput ? manageSearchInput.value : '');
              applyFilters();
              showToast('Flat listing removed successfully!');
            }
          } catch (e) {
            showToast('Failed to remove listing', 'error');
          }
        }
      });

      manageFlatsList.appendChild(row);
    });
    lucide.createIcons();
  }

  if (btnMenuRemoveFlats) {
    btnMenuRemoveFlats.addEventListener('click', () => {
      elements.userDropdownMenu.classList.add('hidden');
      renderManageFlatsList();
      if (modalManageFlats) modalManageFlats.classList.remove('hidden');
    });
  }

  if (btnCloseManageFlats) btnCloseManageFlats.addEventListener('click', () => modalManageFlats.classList.add('hidden'));
  if (btnManageFlatsClose) btnManageFlatsClose.addEventListener('click', () => modalManageFlats.classList.add('hidden'));
  if (manageSearchInput) {
    manageSearchInput.addEventListener('input', (e) => renderManageFlatsList(e.target.value));
  }

  // Auth Modal
  let authMode = 'login';
  const openAuth = (mode = 'login') => {
    authMode = mode;
    updateAuthModalMode();
    elements.modalAuth.classList.remove('hidden');
  };

  document.getElementById('btn-open-login').addEventListener('click', () => openAuth('login'));
  document.getElementById('btn-open-signup').addEventListener('click', () => openAuth('signup'));
  document.getElementById('btn-close-auth').addEventListener('click', () => elements.modalAuth.classList.add('hidden'));
  
  document.getElementById('tab-auth-login').addEventListener('click', () => { authMode = 'login'; updateAuthModalMode(); });
  document.getElementById('tab-auth-signup').addEventListener('click', () => { authMode = 'signup'; updateAuthModalMode(); });

  const authPhoneInput = document.getElementById('auth-phone');
  const signupPhoneCounter = document.getElementById('signup-phone-counter');
  if (authPhoneInput && signupPhoneCounter) {
    authPhoneInput.addEventListener('input', (e) => {
      let digits = e.target.value.replace(/\D/g, '');
      if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
      if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
      e.target.value = digits.slice(0, 10);
      signupPhoneCounter.textContent = `${e.target.value.length}/10 digits`;
      if (e.target.value.length === 10) {
        signupPhoneCounter.className = "text-[10px] font-mono font-bold text-emerald-600";
      } else {
        signupPhoneCounter.className = "text-[10px] font-mono text-gray-400";
      }
    });
  }

  const MERCHANT_UPI_ID = 'mehulbhor10@okicici';
  const PLAN_PRICES = { free: 0, pro: 499, elite: 999 };
  const isValidUtr = (utr) => String(utr || '').replace(/[^a-zA-Z0-9]/g, '').length >= 6;
  const getUpiLink = (amount, planName) =>
    `upi://pay?pa=${encodeURIComponent(MERCHANT_UPI_ID)}&pn=${encodeURIComponent('Aashiyana Rentals')}&am=${amount}&cu=INR&tn=${encodeURIComponent(`Aashiyana ${planName} Membership`)}`;

  let signupRole = 'tenant';
  const groupSignupOwnerPlan = document.getElementById('group-signup-owner-plan');
  const signupBenefitsBox = document.getElementById('signup-prime-benefits-box');
  const btnToggleSignupBenefits = document.getElementById('btn-toggle-signup-benefits');
  const signupUpiBox = document.getElementById('signup-upi-payment-box');
  const signupUpiTitle = document.getElementById('signup-upi-title');
  const linkSignupUpiPay = document.getElementById('link-signup-upi-pay');
  const btnCopySignupUpi = document.getElementById('btn-copy-signup-upi');
  const authSignupUtr = document.getElementById('auth-signup-utr');
  const authSignupPaidCheck = document.getElementById('auth-signup-paid-check');

  function updateSignupOwnerPlanUI() {
    if (!groupSignupOwnerPlan) return;
    if (signupRole === 'owner') {
      groupSignupOwnerPlan.classList.remove('hidden');
    } else {
      groupSignupOwnerPlan.classList.add('hidden');
    }
    document.querySelectorAll('.signup-plan-btn').forEach(btn => {
      const p = btn.getAttribute('data-plan');
      btn.className = p === state.signupPlan
        ? (p === 'elite'
          ? 'signup-plan-btn p-2 rounded-xl border-2 border-amber-500 bg-amber-100/70 text-left cursor-pointer'
          : 'signup-plan-btn p-2 rounded-xl border-2 border-black bg-white text-left cursor-pointer')
        : 'signup-plan-btn p-2 rounded-xl border-2 border-gray-200 bg-white/80 text-left cursor-pointer';
    });
    if (signupUpiBox) {
      if (signupRole === 'owner' && state.signupPlan !== 'free') {
        const amt = PLAN_PRICES[state.signupPlan];
        const planLabel = state.signupPlan === 'elite' ? 'Prime Elite' : 'Member Pro';
        signupUpiBox.classList.remove('hidden');
        if (signupUpiTitle) signupUpiTitle.textContent = `Pay ₹${amt} via UPI to Activate ${planLabel}`;
        if (linkSignupUpiPay) linkSignupUpiPay.href = getUpiLink(amt, planLabel);
      } else {
        signupUpiBox.classList.add('hidden');
      }
    }
  }

  if (btnToggleSignupBenefits && signupBenefitsBox) {
    btnToggleSignupBenefits.addEventListener('click', () => {
      signupBenefitsBox.classList.toggle('hidden');
    });
  }

  if (btnCopySignupUpi) {
    btnCopySignupUpi.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(MERCHANT_UPI_ID);
        btnCopySignupUpi.textContent = 'Copied!';
        setTimeout(() => { btnCopySignupUpi.textContent = 'Copy'; }, 2000);
      } catch (e) {}
    });
  }

  document.querySelectorAll('.signup-plan-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.signupPlan = btn.getAttribute('data-plan');
      updateSignupOwnerPlanUI();
    });
  });

  document.querySelectorAll('.auth-role-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      signupRole = btn.getAttribute('data-role');
      document.querySelectorAll('.auth-role-btn').forEach(b => {
        if (b.getAttribute('data-role') === signupRole) {
          b.className = "auth-role-btn py-2 px-3 rounded-xl border text-xs font-bold bg-black text-white border-black cursor-pointer";
        } else {
          b.className = "auth-role-btn py-2 px-3 rounded-xl border text-xs font-bold bg-gray-50 text-gray-700 border-gray-200 cursor-pointer";
        }
      });
      updateSignupOwnerPlanUI();
    });
  });

  function updateAuthModalMode() {
    const errorAlert = document.getElementById('auth-error-alert');
    errorAlert.classList.add('hidden');
    if (authMode === 'login') {
      document.getElementById('auth-modal-title').textContent = 'Log In to Aashiyana';
      document.getElementById('tab-auth-login').className = "flex-1 py-3 text-xs font-extrabold text-black border-b-2 border-black transition-colors cursor-pointer";
      document.getElementById('tab-auth-signup').className = "flex-1 py-3 text-xs font-bold text-gray-400 hover:text-black border-b-2 border-transparent transition-colors cursor-pointer";
      document.getElementById('group-signup-name').classList.add('hidden');
      document.getElementById('group-signup-phone').classList.add('hidden');
      document.getElementById('group-signup-confirm').classList.add('hidden');
      document.getElementById('group-signup-role').classList.add('hidden');
      document.getElementById('btn-auth-submit').textContent = 'Log In';
    } else {
      document.getElementById('auth-modal-title').textContent = 'Create Aashiyana Account';
      document.getElementById('tab-auth-signup').className = "flex-1 py-3 text-xs font-extrabold text-black border-b-2 border-black transition-colors cursor-pointer";
      document.getElementById('tab-auth-login').className = "flex-1 py-3 text-xs font-bold text-gray-400 hover:text-black border-b-2 border-transparent transition-colors cursor-pointer";
      document.getElementById('group-signup-name').classList.remove('hidden');
      document.getElementById('group-signup-phone').classList.remove('hidden');
      document.getElementById('group-signup-confirm').classList.remove('hidden');
      document.getElementById('group-signup-role').classList.remove('hidden');
      updateSignupOwnerPlanUI();
      document.getElementById('btn-auth-submit').textContent = 'Create Account';
    }
  }

  // Auth Form Submit (Login / Register)
  document.getElementById('auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorAlert = document.getElementById('auth-error-alert');
    errorAlert.classList.add('hidden');

    const email = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value;

    if (authMode === 'signup') {
      const name = document.getElementById('auth-name').value.trim();
      const phone = document.getElementById('auth-phone').value.trim();
      const confirmPassword = document.getElementById('auth-confirm-password').value;

      const phoneDigits = phone.replace(/\D/g, '');
      if (phoneDigits.length !== 10) {
        errorAlert.textContent = `Mobile number must be exactly 10 digits (currently ${phoneDigits.length}/10 digits).`;
        errorAlert.classList.remove('hidden');
        return;
      }

      if (password !== confirmPassword) {
        errorAlert.textContent = 'Password and Confirm Password do not match.';
        errorAlert.classList.remove('hidden');
        return;
      }

      const isPaidOwnerSignup = signupRole === 'owner' && state.signupPlan !== 'free';
      const utrVal = authSignupUtr ? authSignupUtr.value.trim() : '';
      if (isPaidOwnerSignup) {
        if (!isValidUtr(utrVal)) {
          errorAlert.textContent = `Please pay ₹${PLAN_PRICES[state.signupPlan]} to UPI ID ${MERCHANT_UPI_ID} and enter your valid UPI Transaction / UTR ID.`;
          errorAlert.classList.remove('hidden');
          return;
        }
        if (authSignupPaidCheck && !authSignupPaidCheck.checked) {
          errorAlert.textContent = 'Please tick the confirmation box after completing your UPI payment.';
          errorAlert.classList.remove('hidden');
          return;
        }
      }

      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            email,
            phone: phoneDigits,
            password,
            confirmPassword,
            role: signupRole,
            plan: signupRole === 'owner' ? state.signupPlan : 'free',
            transactionId: isPaidOwnerSignup ? utrVal : ''
          })
        });
        const data = await res.json();
        if (data.success) {
          state.currentUser = data.user;
          sessionStorage.setItem('aashiyana_session_user', JSON.stringify(data.user));
          updateAuthUI();
          applyFilters();
          elements.modalAuth.classList.add('hidden');
          if (data.user.role === 'owner' && data.user.subscription && data.user.subscription.isActive) {
            showToast(`Welcome, ${data.user.name}! ${data.user.subscription.planName} Prime Membership activated!`);
          } else {
            showToast(`Welcome to Aashiyana, ${data.user.name}!`);
          }
        } else {
          errorAlert.textContent = data.error || 'Failed to sign up.';
          errorAlert.classList.remove('hidden');
        }
      } catch (err) {
        errorAlert.textContent = 'Network error. Please try again.';
        errorAlert.classList.remove('hidden');
      }

    } else {
      // Login
      const cleanDigits = email.replace(/\D/g, '');
      const isMobileAttempt = !email.includes('@');
      if (isMobileAttempt && cleanDigits.length !== 10) {
        errorAlert.textContent = `Mobile number must be exactly 10 digits (currently ${cleanDigits.length}/10 digits).`;
        errorAlert.classList.remove('hidden');
        return;
      }

      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (data.success) {
          state.currentUser = data.user;
          sessionStorage.setItem('aashiyana_session_user', JSON.stringify(data.user));
          updateAuthUI();
          applyFilters();
          elements.modalAuth.classList.add('hidden');
          showToast(`Welcome back, ${data.user.name}!`);
        } else {
          errorAlert.textContent = data.error || 'Invalid email or password.';
          errorAlert.classList.remove('hidden');
        }
      } catch (err) {
        errorAlert.textContent = 'Network error. Please try again.';
        errorAlert.classList.remove('hidden');
      }
    }
  });

  // User Dropdown
  document.getElementById('btn-user-dropdown').addEventListener('click', (e) => {
    e.stopPropagation();
    elements.userDropdownMenu.classList.toggle('hidden');
  });
  document.addEventListener('click', (e) => {
    if (!elements.userDropdownMenu.contains(e.target)) {
      elements.userDropdownMenu.classList.add('hidden');
    }
  });

  // Menu Profile
  document.getElementById('menu-btn-profile').addEventListener('click', () => {
    elements.userDropdownMenu.classList.add('hidden');
    openProfileModal();
  });
  document.getElementById('menu-btn-saved').addEventListener('click', () => {
    elements.userDropdownMenu.classList.add('hidden');
    switchTab('saved');
  });
  document.getElementById('menu-btn-post').addEventListener('click', () => {
    elements.userDropdownMenu.classList.add('hidden');
    elements.modalAddFlat.classList.remove('hidden');
  });
  document.getElementById('menu-btn-logout').addEventListener('click', logoutUser);
  document.getElementById('btn-profile-logout').addEventListener('click', logoutUser);

  // Profile Modal
  document.getElementById('btn-close-profile').addEventListener('click', () => elements.modalProfile.classList.add('hidden'));
  document.getElementById('btn-save-profile').addEventListener('click', async () => {
    const updatedName = document.getElementById('edit-profile-name').value.trim();
    const updatedPhone = document.getElementById('edit-profile-phone').value.trim();
    if (!state.currentUser) return;

    try {
      const res = await fetch('/api/auth/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: state.currentUser.email,
          name: updatedName,
          phone: updatedPhone
        })
      });
      const data = await res.json();
      if (data.success) {
        state.currentUser = data.user;
        sessionStorage.setItem('aashiyana_session_user', JSON.stringify(data.user));
        updateAuthUI();
        document.getElementById('profile-update-success').classList.remove('hidden');
        setTimeout(() => document.getElementById('profile-update-success').classList.add('hidden'), 3000);
      }
    } catch (err) {
      showToast('Failed to update profile', 'error');
    }
  });

  // Owner Subscription Modal
  const modalSub = document.getElementById('modal-subscription');
  const subUpiBox = document.getElementById('sub-upi-payment-box');
  const subPayableAmount = document.getElementById('sub-payable-amount');
  const subUpiLink = document.getElementById('sub-upi-link');
  const btnCopySubUpi = document.getElementById('btn-copy-sub-upi');
  const subUtrInput = document.getElementById('sub-utr-input');
  const subPaidCheckbox = document.getElementById('sub-paid-checkbox');
  const subErrorAlert = document.getElementById('sub-error-alert');
  const subReceiptBanner = document.getElementById('sub-receipt-banner');

  function updateSubscriptionModalUI() {
    if (subErrorAlert) subErrorAlert.classList.add('hidden');
    document.querySelectorAll('.sub-plan-card').forEach(card => {
      const p = card.getAttribute('data-plan');
      card.className = p === state.selectedSubscriptionPlan
        ? 'sub-plan-card rounded-2xl p-5 border-2 border-black bg-gray-50 cursor-pointer'
        : 'sub-plan-card rounded-2xl p-5 border-2 border-gray-200 bg-white cursor-pointer';
    });

    const userSub = state.currentUser && state.currentUser.subscription;
    const alreadyPaidSame = Boolean(
      userSub &&
      userSub.isActive &&
      userSub.plan === state.selectedSubscriptionPlan &&
      userSub.paymentStatus === 'paid' &&
      userSub.transactionId
    );

    if (subReceiptBanner) {
      if (alreadyPaidSame) {
        subReceiptBanner.textContent = `Prime Membership Active • Paid ₹${userSub.amountPaid || PLAN_PRICES[userSub.plan]} to ${userSub.upiId || MERCHANT_UPI_ID} • UTR: ${userSub.transactionId}`;
        subReceiptBanner.classList.remove('hidden');
      } else {
        subReceiptBanner.classList.add('hidden');
      }
    }

    if (subUpiBox) {
      if (state.selectedSubscriptionPlan !== 'free' && !alreadyPaidSame) {
        const amt = PLAN_PRICES[state.selectedSubscriptionPlan];
        const planName = state.selectedSubscriptionPlan === 'elite' ? 'Prime Elite' : 'Member Pro';
        subUpiBox.classList.remove('hidden');
        if (subPayableAmount) subPayableAmount.textContent = `Payable: ₹${amt}`;
        if (subUpiLink) {
          subUpiLink.href = getUpiLink(amt, planName);
          subUpiLink.textContent = `Pay ₹${amt} via UPI App`;
        }
      } else {
        subUpiBox.classList.add('hidden');
      }
    }
  }

  if (btnCopySubUpi) {
    btnCopySubUpi.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(MERCHANT_UPI_ID);
        btnCopySubUpi.textContent = 'Copied!';
        setTimeout(() => { btnCopySubUpi.textContent = 'Copy'; }, 2000);
      } catch (e) {}
    });
  }

  const openSubscriptionModal = () => {
    if (!state.currentUser || state.currentUser.role !== 'owner' || !modalSub) return;
    const currentPlan = (state.currentUser.subscription && state.currentUser.subscription.isActive)
      ? state.currentUser.subscription.plan
      : 'free';
    state.selectedSubscriptionPlan = currentPlan === 'free' ? 'elite' : currentPlan;
    const planLabel = document.getElementById('sub-current-plan-label');
    if (planLabel) {
      planLabel.textContent = (state.currentUser.subscription && state.currentUser.subscription.isActive)
        ? state.currentUser.subscription.planName
        : 'Standard Free';
    }
    if (subUtrInput) subUtrInput.value = '';
    if (subPaidCheckbox) subPaidCheckbox.checked = false;
    updateSubscriptionModalUI();
    modalSub.classList.remove('hidden');
    lucide.createIcons();
  };

  const menuBtnSub = document.getElementById('menu-btn-subscription');
  if (menuBtnSub) {
    menuBtnSub.addEventListener('click', () => {
      elements.userDropdownMenu.classList.add('hidden');
      openSubscriptionModal();
    });
  }
  const profileBtnSub = document.getElementById('profile-btn-subscription');
  if (profileBtnSub) {
    profileBtnSub.addEventListener('click', () => {
      elements.modalProfile.classList.add('hidden');
      openSubscriptionModal();
    });
  }
  const closeSubBtn = document.getElementById('btn-close-subscription');
  const cancelSubBtn = document.getElementById('btn-cancel-subscription');
  if (closeSubBtn) closeSubBtn.addEventListener('click', () => modalSub.classList.add('hidden'));
  if (cancelSubBtn) cancelSubBtn.addEventListener('click', () => modalSub.classList.add('hidden'));

  document.querySelectorAll('.sub-plan-card').forEach(card => {
    card.addEventListener('click', () => {
      state.selectedSubscriptionPlan = card.getAttribute('data-plan');
      updateSubscriptionModalUI();
    });
  });

  const confirmSubBtn = document.getElementById('btn-confirm-subscription');
  if (confirmSubBtn) {
    confirmSubBtn.addEventListener('click', async () => {
      if (!state.currentUser) return;
      if (subErrorAlert) subErrorAlert.classList.add('hidden');

      const userSub = state.currentUser.subscription;
      const alreadyPaidSame = Boolean(
        userSub &&
        userSub.isActive &&
        userSub.plan === state.selectedSubscriptionPlan &&
        userSub.paymentStatus === 'paid' &&
        userSub.transactionId
      );
      const needsPayment = state.selectedSubscriptionPlan !== 'free' && !alreadyPaidSame;
      const utrVal = subUtrInput ? subUtrInput.value.trim() : '';

      if (needsPayment) {
        if (!isValidUtr(utrVal)) {
          if (subErrorAlert) {
            subErrorAlert.textContent = `Please pay ₹${PLAN_PRICES[state.selectedSubscriptionPlan]} to ${MERCHANT_UPI_ID} and enter a valid UPI Transaction / UTR ID.`;
            subErrorAlert.classList.remove('hidden');
          }
          return;
        }
        if (subPaidCheckbox && !subPaidCheckbox.checked) {
          if (subErrorAlert) {
            subErrorAlert.textContent = 'Please tick the payment confirmation checkbox to become a Prime Member.';
            subErrorAlert.classList.remove('hidden');
          }
          return;
        }
      }

      try {
        const res = await fetch('/api/subscription', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: state.currentUser.email,
            plan: state.selectedSubscriptionPlan,
            transactionId: needsPayment ? utrVal : ''
          })
        });
        const data = await res.json();
        if (data.success) {
          state.currentUser = data.user;
          sessionStorage.setItem('aashiyana_session_user', JSON.stringify(data.user));
          if (data.flats) state.flats = data.flats;
          updateAuthUI();
          applyFilters();
          modalSub.classList.add('hidden');
          showToast(
            data.user.subscription && data.user.subscription.isActive
              ? `${data.user.subscription.planName} Prime Membership activated! Your flats now appear on the front page.`
              : 'Switched to Standard Free plan.'
          );
        } else {
          if (subErrorAlert) {
            subErrorAlert.textContent = data.error || 'Could not verify UPI payment';
            subErrorAlert.classList.remove('hidden');
          } else {
            showToast(data.error || 'Could not update subscription', 'error');
          }
        }
      } catch (err) {
        showToast('Network error updating subscription', 'error');
      }
    });
  }
}

function openProfileModal() {
  if (!state.currentUser) return;
  document.getElementById('profile-modal-name').textContent = state.currentUser.name;
  document.getElementById('profile-modal-email').textContent = state.currentUser.email;
  document.getElementById('edit-profile-name').value = state.currentUser.name;
  document.getElementById('edit-profile-phone').value = state.currentUser.phone || '';
  const profileSubBtn = document.getElementById('profile-btn-subscription');
  const profileSubStatus = document.getElementById('profile-subscription-status');
  if (profileSubBtn) {
    if (state.currentUser.role === 'owner') {
      profileSubBtn.classList.remove('hidden');
      if (profileSubStatus) {
        profileSubStatus.textContent = (state.currentUser.subscription && state.currentUser.subscription.isActive)
          ? `${state.currentUser.subscription.planName} Active (Front Page Priority)`
          : 'Upgrade to Member for Front Page & Highly Viewed';
      }
    } else {
      profileSubBtn.classList.add('hidden');
    }
  }
  elements.modalProfile.classList.remove('hidden');
}

function logoutUser() {
  state.currentUser = null;
  sessionStorage.removeItem('aashiyana_session_user');
  localStorage.removeItem('aashiyana_user');
  updateAuthUI();
  elements.userDropdownMenu.classList.add('hidden');
  elements.modalProfile.classList.add('hidden');
  showToast('Logged out successfully');
}

function switchTab(tab) {
  state.activeTab = tab;
  if (tab === 'browse') {
    elements.browseView.classList.remove('hidden');
    elements.savedView.classList.add('hidden');
    elements.navBrowseBtn.className = "flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold tracking-wide uppercase transition-all cursor-pointer bg-black text-white shadow-xs";
    elements.navSavedBtn.className = "relative flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold tracking-wide uppercase transition-all cursor-pointer text-gray-500 hover:text-black hover:bg-gray-100";
  } else {
    elements.browseView.classList.add('hidden');
    elements.savedView.classList.remove('hidden');
    elements.navSavedBtn.className = "relative flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold tracking-wide uppercase transition-all cursor-pointer bg-black text-white shadow-xs";
    elements.navBrowseBtn.className = "flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold tracking-wide uppercase transition-all cursor-pointer text-gray-500 hover:text-black hover:bg-gray-100";
    renderSavedFlats();
  }
}
