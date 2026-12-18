import React, { useState, useMemo, useEffect } from 'react';
import { Header } from './components/Header';
import { FilterBar } from './components/FilterBar';
import { ActiveFilterBadges } from './components/ActiveFilterBadges';
import { FlatCard } from './components/FlatCard';
import { FlatDetailModal } from './components/FlatDetailModal';
import { SavedFlatsView } from './components/SavedFlatsView';
import { AddFlatModal } from './components/AddFlatModal';
import { ManageFlatsModal } from './components/ManageFlatsModal';
import { FlaskCodeModal } from './components/FlaskCodeModal';
import { AuthModal } from './components/AuthModal';
import { UserProfileModal } from './components/UserProfileModal';
import { SubscriptionModal } from './components/SubscriptionModal';
import { MOCK_FLATS } from './data/mockFlats';
import { Flat, FilterState, NewFlatInput, SubscriptionPlan, UpiPaymentDetails, User } from './types';
import { SearchX, Sparkles, CheckCircle2, LogOut } from 'lucide-react';
import {
  subscribeToFlats,
  addFlatToDatabase,
  deleteFlatFromDatabase,
  syncUserProfile,
  logoutFirebase,
  updateOwnerSubscription,
  incrementFlatViews
} from './lib/firebase';

const SAVED_FLATS_KEY = 'flat_finder_saved_ids';
const SESSION_USER_KEY = 'aashiyana_session_user';
const LEGACY_USER_KEY = 'aashiyana_user';

function readInitialSessionUser(): User | null {
  try {
    // Clear legacy auto-login key from localStorage so opening the app never auto-logs in
    localStorage.removeItem(LEGACY_USER_KEY);
    const stored = sessionStorage.getItem(SESSION_USER_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch (e) {
    return null;
  }
}

export default function App() {
  // User Authentication State (strictly session-scoped; logged out when freshly opened)
  const [currentUser, setCurrentUser] = useState<User | null>(() => readInitialSessionUser());

  // Automatically open Login modal when app opens without an active session
  const [showAuthModal, setShowAuthModal] = useState<boolean>(() => !readInitialSessionUser());
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ type: 'login' | 'logout'; text: string } | null>(null);

  useEffect(() => {
    if (!currentUser) {
      logoutFirebase();
    }
  }, []);

  const showToast = (type: 'login' | 'logout', text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    try {
      sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(user));
      syncUserProfile(user);
    } catch (e) {
      console.error('Failed to save session user', e);
    }
    if (user.role === 'owner' && user.subscription?.isActive) {
      showToast('login', `Welcome, ${user.name}! ${user.subscription.planName} Prime Membership is active.`);
    } else {
      showToast('login', `Welcome back, ${user.name}! Logged in successfully.`);
    }
  };

  const handleLogout = () => {
    const prevName = currentUser?.name || 'User';
    setCurrentUser(null);
    try {
      sessionStorage.removeItem(SESSION_USER_KEY);
      localStorage.removeItem(LEGACY_USER_KEY);
      logoutFirebase();
    } catch (e) {
      console.error('Failed to remove user', e);
    }
    showToast('logout', `Logged out successfully. See you soon, ${prevName}!`);
  };

  const handleUpdateUser = (updatedUser: User) => {
    setCurrentUser(updatedUser);
    try {
      sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(updatedUser));
    } catch (e) {
      console.error('Failed to save updated user', e);
    }
  };

  const handleOpenAuthModal = (mode: 'login' | 'signup' = 'login') => {
    setAuthModalMode(mode);
    setShowAuthModal(true);
  };

  // 1. Initial State Setup - Sync from Firestore Database
  const [flats, setFlats] = useState<Flat[]>(MOCK_FLATS);

  // Subscribe to real-time updates from Firestore
  useEffect(() => {
    const unsubscribe = subscribeToFlats((dbFlats) => {
      if (dbFlats && dbFlats.length > 0) {
        setFlats(dbFlats);
      }
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const [savedFlatIds, setSavedFlatIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(SAVED_FLATS_KEY);
      return stored ? JSON.parse(stored) : ['flat-1', 'flat-2'];
    } catch (e) {
      return ['flat-1', 'flat-2'];
    }
  });

  // Calculate dynamic max and min price boundaries from data
  const { minPossiblePrice, maxPossiblePrice } = useMemo(() => {
    if (flats.length === 0) return { minPossiblePrice: 500, maxPossiblePrice: 5000 };
    const prices = flats.map((f) => f.pricePerMonth);
    return {
      minPossiblePrice: Math.min(...prices),
      maxPossiblePrice: Math.max(...prices),
    };
  }, [flats]);

  const defaultPriceRange: [number, number] = useMemo(
    () => [minPossiblePrice, maxPossiblePrice],
    [minPossiblePrice, maxPossiblePrice]
  );

  const [filters, setFilters] = useState<FilterState>({
    searchLocation: '',
    priceRange: [minPossiblePrice, maxPossiblePrice],
    propertyTypes: [],
    selectedAmenities: [],
    minBedrooms: 0,
    sortBy: 'featured',
  });

  // Sync price range when min/max changes
  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      priceRange: [minPossiblePrice, maxPossiblePrice],
    }));
  }, [minPossiblePrice, maxPossiblePrice]);

  // Persist Saved Flat IDs to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(SAVED_FLATS_KEY, JSON.stringify(savedFlatIds));
    } catch (e) {
      console.error('Failed to save flat IDs', e);
    }
  }, [savedFlatIds]);

  // Modals & Navigation state
  const [activeTab, setActiveTab] = useState<'browse' | 'saved'>('browse');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedFlat, setSelectedFlat] = useState<Flat | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showManageFlatsModal, setShowManageFlatsModal] = useState(false);
  const [showFlaskModal, setShowFlaskModal] = useState(false);

  // Toggle Save / Bookmark
  const handleToggleSave = (flatId: string) => {
    setSavedFlatIds((prev) =>
      prev.includes(flatId) ? prev.filter((id) => id !== flatId) : [...prev, flatId]
    );
  };

  // Open flat detail & increment view counter
  const handleSelectFlat = (flat: Flat) => {
    const updatedFlat: Flat = {
      ...flat,
      viewsCount: (flat.viewsCount ?? 180) + 1
    };
    setSelectedFlat(updatedFlat);
    setFlats((prev) =>
      prev.map((item) => (item.id === flat.id ? updatedFlat : item))
    );
    incrementFlatViews(flat.id);
  };

  // Activate or switch Flat Owner Subscription
  const handleSelectSubscriptionPlan = async (
    plan: SubscriptionPlan,
    paymentDetails?: Partial<UpiPaymentDetails>
  ) => {
    if (!currentUser || currentUser.role !== 'owner') return;
    const { updatedUser, updatedFlats } = await updateOwnerSubscription(
      currentUser,
      plan,
      flats,
      paymentDetails
    );
    handleUpdateUser(updatedUser);
    setFlats(updatedFlats);
    if (plan === 'free') {
      showToast('login', 'Switched to Standard Free plan.');
    } else {
      showToast(
        'login',
        `${updatedUser.subscription?.planName} Prime Membership activated! Your flats now appear on the front page with Highly Viewed badges.`
      );
    }
  };

  // Reset all filters
  const handleResetFilters = () => {
    setFilters({
      searchLocation: '',
      priceRange: defaultPriceRange,
      propertyTypes: [],
      selectedAmenities: [],
      minBedrooms: 0,
      sortBy: 'featured',
    });
  };

  // Add new flat - saves to Firestore Database
  const handleAddFlat = async (newFlatInput: NewFlatInput) => {
    const savedFlat = await addFlatToDatabase(newFlatInput, currentUser);
    setFlats((prev) => [savedFlat, ...prev.filter((f) => f.id !== savedFlat.id)]);
  };

  // Delete / Remove flat listing (Flat Owner only)
  const handleDeleteFlat = async (flatId: string) => {
    const flatToRemove = flats.find((f) => f.id === flatId);
    await deleteFlatFromDatabase(flatId);
    setFlats((prev) => prev.filter((f) => f.id !== flatId));
    setSavedFlatIds((prev) => prev.filter((id) => id !== flatId));
    showToast('logout', `Removed "${flatToRemove?.title || 'Flat listing'}" from system.`);
  };

  // CORE FILTERING & MEMBER PRIORITY SORTING ENGINE
  const filteredFlats = useMemo(() => {
    const currentEmail = currentUser?.email?.toLowerCase().trim();

    return flats
      .filter((flat) => {
        // 1. Location search matching
        if (filters.searchLocation.trim()) {
          const q = filters.searchLocation.toLowerCase().trim();
          const matchesLoc =
            flat.city.toLowerCase().includes(q) ||
            flat.neighborhood.toLowerCase().includes(q) ||
            flat.title.toLowerCase().includes(q) ||
            flat.fullAddress.toLowerCase().includes(q);
          if (!matchesLoc) return false;
        }

        // 2. Price Range filter
        const price = flat.pricePerMonth;
        if (price < filters.priceRange[0] || price > filters.priceRange[1]) {
          return false;
        }

        // 3. Property Type filter
        if (filters.propertyTypes.length > 0) {
          if (!filters.propertyTypes.includes(flat.propertyType)) {
            return false;
          }
        }

        // 4. Amenities Checklist filter (ALL selected amenities must be present)
        if (filters.selectedAmenities.length > 0) {
          const hasAllSelectedAmenities = filters.selectedAmenities.every((selectedAmenity) =>
            flat.amenities.includes(selectedAmenity)
          );
          if (!hasAllSelectedAmenities) return false;
        }

        // 5. Bedrooms Filter
        if (filters.minBedrooms > 0) {
          if (flat.bedrooms < filters.minBedrooms) return false;
        }

        return true;
      })
      .sort((a, b) => {
        switch (filters.sortBy) {
          case 'price-asc':
            return a.pricePerMonth - b.pricePerMonth;
          case 'price-desc':
            return b.pricePerMonth - a.pricePerMonth;
          case 'most-viewed':
            return (b.viewsCount ?? 0) - (a.viewsCount ?? 0);
          case 'newest':
            return b.id.localeCompare(a.id);
          case 'featured':
          default: {
            // Member listings strictly appear first on the front page
            const aIsMember = Boolean(a.isMemberListing);
            const bIsMember = Boolean(b.isMemberListing);
            if (aIsMember && !bIsMember) return -1;
            if (!aIsMember && bIsMember) return 1;

            if (aIsMember && bIsMember) {
              // Logged-in member's own flats appear at the very front if subscribed
              if (currentUser?.subscription?.isActive && currentEmail) {
                const aMine = a.ownerId === currentUser.id || a.host.email.toLowerCase().trim() === currentEmail;
                const bMine = b.ownerId === currentUser.id || b.host.email.toLowerCase().trim() === currentEmail;
                if (aMine && !bMine) return -1;
                if (!aMine && bMine) return 1;
              }
              const aTierRank = a.memberTier === 'elite' ? 2 : 1;
              const bTierRank = b.memberTier === 'elite' ? 2 : 1;
              if (aTierRank !== bTierRank) return bTierRank - aTierRank;
              return (b.viewsCount ?? 0) - (a.viewsCount ?? 0);
            }

            if (a.isFeatured && !b.isFeatured) return -1;
            if (!a.isFeatured && b.isFeatured) return 1;
            return (b.viewsCount ?? 0) - (a.viewsCount ?? 0);
          }
        }
      });
  }, [flats, filters, currentUser]);

  // Saved flats subset
  const savedFlatsList = useMemo(() => {
    return flats.filter((f) => savedFlatIds.includes(f.id));
  }, [flats, savedFlatIds]);

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 flex flex-col antialiased">
      
      {/* Navigation Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        savedCount={savedFlatIds.length}
        onOpenAddModal={() => setShowAddModal(true)}
        onOpenManageFlatsModal={() => setShowManageFlatsModal(true)}
        onOpenSubscriptionModal={() => setShowSubscriptionModal(true)}
        totalFlatsCount={flats.length}
        user={currentUser}
        onOpenAuthModal={handleOpenAuthModal}
        onOpenProfileModal={() => setShowProfileModal(true)}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        
        {/* TAB 1: BROWSE FLATS WITH FILTERS */}
        {activeTab === 'browse' && (
          <div className="space-y-6">
            
            {/* Title & Quick Stats Banner */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-black text-white p-6 sm:p-8 rounded-2xl shadow-xs relative overflow-hidden">
              <div className="relative z-10 space-y-2 max-w-xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white text-[10px] font-extrabold uppercase tracking-widest border border-white/20">
                  <Sparkles className="w-3 h-3" />
                  India's Premier Flat Rental Portal
                </div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                  Find Rental Flats Across India
                </h1>
                <p className="text-gray-300 text-xs sm:text-sm leading-relaxed font-medium">
                  Easily filter flats in Mumbai, Bengaluru, Delhi NCR, Pune, & Hyderabad by rent in ₹, location, and amenities.
                </p>
              </div>

              <div className="relative z-10 flex items-center gap-3 shrink-0">
                <div className="bg-gray-900 px-4 py-3 rounded-xl border border-gray-800 text-center font-mono">
                  <span className="text-2xl font-black text-white block">{filteredFlats.length}</span>
                  <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Matching Flats</span>
                </div>
                <div className="bg-gray-900 px-4 py-3 rounded-xl border border-gray-800 text-center font-mono">
                  <span className="text-2xl font-black text-white block">₹{filters.priceRange[1].toLocaleString('en-IN')}</span>
                  <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Max Rent/mo</span>
                </div>
              </div>
            </div>

            {/* Filter Bar Controls */}
            <FilterBar
              filters={filters}
              setFilters={setFilters}
              viewMode={viewMode}
              setViewMode={setViewMode}
              maxPossiblePrice={maxPossiblePrice}
              minPossiblePrice={minPossiblePrice}
            />

            {/* Active Filter Badges */}
            <ActiveFilterBadges
              filters={filters}
              setFilters={setFilters}
              defaultPriceRange={defaultPriceRange}
              onResetFilters={handleResetFilters}
              filteredCount={filteredFlats.length}
              totalCount={flats.length}
            />

            {/* Flat Listings Results */}
            {filteredFlats.length > 0 ? (
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                    : 'flex flex-col gap-4'
                }
              >
                {filteredFlats.map((flat) => (
                  <FlatCard
                    key={flat.id}
                    flat={flat}
                    isSaved={savedFlatIds.includes(flat.id)}
                    onToggleSave={handleToggleSave}
                    onSelectFlat={handleSelectFlat}
                    viewMode={viewMode}
                  />
                ))}
              </div>
            ) : (
              /* Empty State when no flats match filter */
              <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center max-w-md mx-auto my-6 space-y-4 shadow-2xs">
                <div className="w-16 h-16 bg-gray-100 rounded-xl flex items-center justify-center text-black mx-auto">
                  <SearchX className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-black text-black">
                  No Flats Match Your Filters
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed font-medium">
                  Try broadening your search by raising the maximum price, clearing amenity selections, or resetting location filters.
                </p>
                <button
                  onClick={handleResetFilters}
                  className="px-6 py-2.5 bg-black hover:bg-gray-800 text-white font-extrabold rounded-lg text-xs uppercase tracking-widest transition-colors cursor-pointer shadow-xs"
                >
                  Reset All Filters
                </button>
              </div>
            )}

          </div>
        )}

        {/* TAB 2: SAVED FLATS */}
        {activeTab === 'saved' && (
          <SavedFlatsView
            savedFlats={savedFlatsList}
            savedFlatIds={savedFlatIds}
            onToggleSave={handleToggleSave}
            onSelectFlat={handleSelectFlat}
            onBackToBrowse={() => setActiveTab('browse')}
          />
        )}

      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-6 mt-12 text-center text-xs text-gray-500 font-medium">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-black">
            <div className="w-4 h-4 bg-black rounded-xs"></div>
            <span>AASHIYANA Indian Flat Rentals</span>
          </div>
          <p>© 2026 Aashiyana • Easy Flat Rentals Across Top Indian Cities with Instant Filtering</p>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowFlaskModal(true)}
              className="text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 hover:bg-emerald-100 cursor-pointer text-[11px]"
            >
              Flask (Python) Code
            </button>
          </div>
        </div>
      </footer>

      {/* Detail Modal */}
      {selectedFlat && (
        <FlatDetailModal
          flat={selectedFlat}
          isSaved={savedFlatIds.includes(selectedFlat.id)}
          onToggleSave={handleToggleSave}
          onClose={() => setSelectedFlat(null)}
          isOwner={currentUser?.role === 'owner'}
          onDeleteFlat={handleDeleteFlat}
        />
      )}

      {/* Add Flat Modal */}
      {showAddModal && (
        <AddFlatModal
          onClose={() => setShowAddModal(false)}
          onAddFlat={handleAddFlat}
          currentUser={currentUser}
          onOpenSubscriptionModal={() => setShowSubscriptionModal(true)}
        />
      )}

      {/* Auth Modal (Log In / Sign Up) */}
      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onLogin={handleLogin}
          initialMode={authModalMode}
        />
      )}

      {/* User Profile & Account Modal */}
      {showProfileModal && currentUser && (
        <UserProfileModal
          user={currentUser}
          onClose={() => setShowProfileModal(false)}
          onUpdateUser={handleUpdateUser}
          onLogout={handleLogout}
          savedCount={savedFlatIds.length}
          onOpenAddFlat={() => setShowAddModal(true)}
          onOpenManageFlats={() => setShowManageFlatsModal(true)}
          onOpenSubscriptionModal={() => setShowSubscriptionModal(true)}
        />
      )}

      {/* Flat Owner Subscription / Membership Modal */}
      {showSubscriptionModal && currentUser?.role === 'owner' && (
        <SubscriptionModal
          user={currentUser}
          flats={flats}
          onClose={() => setShowSubscriptionModal(false)}
          onSelectPlan={handleSelectSubscriptionPlan}
          onOpenAddFlat={() => setShowAddModal(true)}
        />
      )}

      {/* Flat Owner Manage & Remove Listings Modal */}
      {showManageFlatsModal && currentUser?.role === 'owner' && (
        <ManageFlatsModal
          flats={flats}
          onClose={() => setShowManageFlatsModal(false)}
          onDeleteFlat={handleDeleteFlat}
          ownerEmail={currentUser.email}
        />
      )}

      {/* Flask Python Backend & HTML/JS Frontend Code Modal */}
      {showFlaskModal && (
        <FlaskCodeModal onClose={() => setShowFlaskModal(false)} />
      )}

      {/* Floating Toast Notification Banner */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className={`flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl border text-xs font-bold ${
            toastMessage.type === 'login'
              ? 'bg-black text-white border-gray-800'
              : 'bg-red-900 text-white border-red-800'
          }`}>
            {toastMessage.type === 'login' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <LogOut className="w-4 h-4 text-red-300 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

    </div>
  );
}
