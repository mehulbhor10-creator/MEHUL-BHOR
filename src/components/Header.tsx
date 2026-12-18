import React, { useState, useRef, useEffect } from 'react';
import { Home, Heart, Plus, LogIn, LogOut, User as UserIcon, ChevronDown, ShieldCheck, Trash2, Crown } from 'lucide-react';
import { User } from '../types';

interface HeaderProps {
  activeTab: 'browse' | 'saved';
  setActiveTab: (tab: 'browse' | 'saved') => void;
  savedCount: number;
  onOpenAddModal: () => void;
  onOpenManageFlatsModal?: () => void;
  onOpenSubscriptionModal?: () => void;
  totalFlatsCount: number;
  user: User | null;
  onOpenAuthModal: (mode?: 'login' | 'signup') => void;
  onOpenProfileModal: () => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  savedCount,
  onOpenAddModal,
  onOpenManageFlatsModal,
  onOpenSubscriptionModal,
  totalFlatsCount,
  user,
  onOpenAuthModal,
  onOpenProfileModal,
  onLogout,
}) => {
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowUserDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-20 flex items-center justify-between gap-2">
        
        {/* Brand Logo - Aashiyana Clean Minimalism */}
        <div 
          onClick={() => setActiveTab('browse')}
          className="flex items-center gap-2.5 cursor-pointer group shrink-0"
        >
          <div className="w-9 h-9 bg-black rounded-lg flex items-center justify-center transition-transform group-hover:scale-105">
            <div className="w-4 h-4 border-2 border-white rounded-xs"></div>
          </div>
          <div>
            <span className="text-xl font-black tracking-wider text-black block leading-none">
              AASHIYANA
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[10px] uppercase tracking-widest text-gray-400 font-bold block">
                Indian Flat Rentals
              </span>
            </div>
          </div>
        </div>

        {/* Center / Right Nav Items */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          
          {/* Browse Tab */}
          <button
            id="btn-browse-flats"
            onClick={() => setActiveTab('browse')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold tracking-wide uppercase transition-all cursor-pointer ${
              activeTab === 'browse'
                ? 'bg-black text-white shadow-xs'
                : 'text-gray-500 hover:text-black hover:bg-gray-100'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Find a Flat</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full ${
              activeTab === 'browse' ? 'bg-gray-800 text-gray-200' : 'bg-gray-100 text-gray-600'
            }`}>
              {totalFlatsCount}
            </span>
          </button>

          {/* Saved Tab */}
          <button
            id="btn-saved-flats"
            onClick={() => setActiveTab('saved')}
            className={`relative flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold tracking-wide uppercase transition-all cursor-pointer ${
              activeTab === 'saved'
                ? 'bg-black text-white shadow-xs'
                : 'text-gray-500 hover:text-black hover:bg-gray-100'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${savedCount > 0 ? 'text-rose-500 fill-rose-500' : ''}`} />
            <span className="hidden md:inline">Saved</span>
            {savedCount > 0 && (
              <span className="bg-rose-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {savedCount}
              </span>
            )}
          </button>

          {/* Post Flat Button */}
          <button
            id="btn-post-flat"
            onClick={onOpenAddModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white bg-black hover:bg-gray-800 transition-colors shadow-xs cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">List Your Flat</span>
            <span className="sm:hidden">List</span>
          </button>

          {/* User Auth Section: Login / Logout */}
          <div className="relative border-l border-gray-200 pl-2 ml-1" ref={dropdownRef}>
            {user ? (
              /* Logged In State */
              <div>
                <button
                  onClick={() => setShowUserDropdown(!showUserDropdown)}
                  className="flex items-center gap-2 p-1.5 pr-2.5 rounded-full hover:bg-gray-100 transition-colors cursor-pointer border border-gray-200"
                >
                  <img
                    src={user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'}
                    alt={user.name}
                    className="w-7 h-7 rounded-full object-cover border border-black/20"
                  />
                  <span className="text-xs font-bold text-black hidden sm:inline max-w-[90px] truncate">
                    {user.name.split(' ')[0]}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
                </button>

                {/* User Dropdown Menu */}
                {showUserDropdown && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-200 py-2 z-50 animate-in fade-in duration-150">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <span className="block text-xs font-black text-black truncate">{user.name}</span>
                      <span className="block text-[10px] text-gray-500 truncate font-mono mt-0.5">{user.email}</span>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-[9px] font-bold uppercase tracking-wider text-black">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          <span>{user.role === 'owner' ? 'Property Owner' : 'Verified Tenant'}</span>
                        </div>
                        {user.role === 'owner' && user.subscription?.isActive && (
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-[9px] font-black uppercase tracking-wider text-amber-800 border border-amber-300">
                            <Crown className="w-2.5 h-2.5 text-amber-600" />
                            <span>{user.subscription.planName}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="py-1">
                      <button
                        onClick={() => {
                          setShowUserDropdown(false);
                          onOpenProfileModal();
                        }}
                        className="w-full text-left px-4 py-2 text-xs font-bold text-black hover:bg-gray-50 flex items-center gap-2 cursor-pointer"
                      >
                        <UserIcon className="w-3.5 h-3.5 text-black" />
                        <span>My Account & Profile</span>
                      </button>

                      <button
                        onClick={() => {
                          setShowUserDropdown(false);
                          setActiveTab('saved');
                        }}
                        className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 flex items-center gap-2 cursor-pointer"
                      >
                        <Heart className="w-3.5 h-3.5 text-rose-500" />
                        <span>Saved Flats ({savedCount})</span>
                      </button>

                      <button
                        onClick={() => {
                          setShowUserDropdown(false);
                          onOpenAddModal();
                        }}
                        className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 flex items-center gap-2 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-black" />
                        <span>Post a New Flat</span>
                      </button>

                      {/* FLAT OWNER EXCLUSIVE: Subscription & Remove Flat Listing options */}
                      {user.role === 'owner' && (
                        <>
                          {onOpenSubscriptionModal && (
                            <button
                              id="btn-owner-subscription"
                              onClick={() => {
                                setShowUserDropdown(false);
                                onOpenSubscriptionModal();
                              }}
                              className="w-full text-left px-4 py-2 text-xs font-bold text-amber-800 bg-amber-50/70 hover:bg-amber-100/80 flex items-center justify-between gap-2 cursor-pointer border-t border-amber-100 mt-1"
                            >
                              <span className="flex items-center gap-2">
                                <Crown className="w-3.5 h-3.5 text-amber-600" />
                                <span>Owner Subscription</span>
                              </span>
                              <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                                user.subscription?.isActive
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-200 text-amber-900'
                              }`}>
                                {user.subscription?.isActive ? 'Member' : 'Upgrade'}
                              </span>
                            </button>
                          )}

                          <button
                            id="btn-owner-remove-flats"
                            onClick={() => {
                              setShowUserDropdown(false);
                              if (onOpenManageFlatsModal) {
                                onOpenManageFlatsModal();
                              }
                            }}
                            className="w-full text-left px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer border-t border-gray-100 mt-1"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-red-500" />
                            <span>Remove Flat Listings</span>
                          </button>
                        </>
                      )}
                    </div>

                    <div className="border-t border-gray-100 pt-1">
                      <button
                        onClick={() => {
                          setShowUserDropdown(false);
                          onLogout();
                        }}
                        className="w-full text-left px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Log Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Logged Out State - Login & Signup Buttons */
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onOpenAuthModal('login')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-gray-800 hover:text-black hover:bg-gray-100 transition-colors cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-black" />
                  <span>Log In</span>
                </button>
                <button
                  onClick={() => onOpenAuthModal('signup')}
                  className="hidden sm:flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-black border border-black hover:bg-black hover:text-white transition-colors cursor-pointer"
                >
                  <span>Sign Up</span>
                </button>
              </div>
            )}
          </div>

        </div>

      </div>
    </header>
  );
};
