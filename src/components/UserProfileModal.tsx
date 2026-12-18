import React, { useState } from 'react';
import { X, User as UserIcon, Mail, Phone, ShieldCheck, Edit3, Save, CheckCircle2, LogOut, Heart, Building2, RefreshCw, Trash2, Crown } from 'lucide-react';
import { User } from '../types';
import { syncUserProfile, normalizeMobileNumber, saveLocalAccount, getLocalAccounts } from '../lib/firebase';

interface UserProfileModalProps {
  user: User;
  onClose: () => void;
  onUpdateUser: (updatedUser: User) => void;
  onLogout: () => void;
  savedCount: number;
  onOpenAddFlat: () => void;
  onOpenManageFlats?: () => void;
  onOpenSubscriptionModal?: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  user,
  onClose,
  onUpdateUser,
  onLogout,
  savedCount,
  onOpenAddFlat,
  onOpenManageFlats,
  onOpenSubscriptionModal,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(() => normalizeMobileNumber(user.phone || ''));
  const [role, setRole] = useState<'tenant' | 'owner'>(user.role);
  const [isSaving, setIsSaving] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [phoneError, setPhoneError] = useState('');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError('');

    const phoneDigits = normalizeMobileNumber(phone);
    if (phoneDigits.length !== 10) {
      setPhoneError(`Mobile number must be exactly 10 digits. Currently entered: ${phoneDigits.length}/10 digits.`);
      return;
    }

    setIsSaving(true);
    const formattedPhone = `+91 ${phoneDigits}`;
    const updated: User = {
      ...user,
      name,
      email,
      phone: formattedPhone,
      role,
    };
    
    const localAccounts = getLocalAccounts();
    const existingLocal = localAccounts[user.email.toLowerCase().trim()] || {};
    saveLocalAccount({
      ...existingLocal,
      ...updated,
      phoneDigits
    });

    await syncUserProfile(updated);
    onUpdateUser(updated);
    setIsSaving(false);
    setIsEditing(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleQuickRoleSwitch = async () => {
    const newRole = role === 'tenant' ? 'owner' : 'tenant';
    setRole(newRole);
    const updated: User = {
      ...user,
      role: newRole,
    };
    const localAccounts = getLocalAccounts();
    const existingLocal = localAccounts[user.email.toLowerCase().trim()] || {};
    saveLocalAccount({
      ...existingLocal,
      ...updated,
      phoneDigits: normalizeMobileNumber(updated.phone || '')
    });
    await syncUserProfile(updated);
    onUpdateUser(updated);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-gray-200 overflow-hidden relative">
        
        {/* Header banner */}
        <div className="bg-black text-white p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-4">
            <img
              src={user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'}
              alt={user.name}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-white shadow-md"
            />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-white">{user.name}</h2>
                <span className="bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                  Verified
                </span>
              </div>
              <p className="text-xs text-gray-300 font-mono mt-0.5">{user.email}</p>
              <div className="mt-2 flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 bg-white/10 text-white px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  {user.role === 'owner' ? 'Property Owner / Landlord' : 'Tenant (Flat Seeker)'}
                </span>
                {user.role === 'owner' && user.subscription?.isActive && (
                  <span className="inline-flex items-center gap-1 bg-amber-400 text-black px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider">
                    <Crown className="w-3 h-3" />
                    {user.subscription.planName}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6">

          {saveSuccess && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Profile updated successfully!</span>
            </div>
          )}

          {/* Quick Action Bar */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-3 flex items-center justify-between">
              <div>
                <span className="block text-[10px] uppercase font-bold text-gray-400">Saved Flats</span>
                <span className="text-lg font-black text-black">{savedCount}</span>
              </div>
              <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
            </div>

            <button
              onClick={() => {
                onClose();
                onOpenAddFlat();
              }}
              className="bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-2xl p-3 flex items-center justify-between text-left transition-colors cursor-pointer group"
            >
              <div>
                <span className="block text-[10px] uppercase font-bold text-gray-400">Post a Flat</span>
                <span className="text-xs font-bold text-black group-hover:underline">List Property</span>
              </div>
              <Building2 className="w-5 h-5 text-black" />
            </button>
          </div>

          {/* Owner-Only: Subscription Membership & Remove Flat Listings Actions */}
          {user.role === 'owner' && onOpenSubscriptionModal && (
            <button
              onClick={() => {
                onClose();
                onOpenSubscriptionModal();
              }}
              className="w-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-950 rounded-2xl p-3 flex items-center justify-between text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-400 text-black flex items-center justify-center shrink-0">
                  <Crown className="w-4 h-4" />
                </div>
                <div>
                  <span className="block text-[9px] uppercase font-extrabold text-amber-700 tracking-wider">
                    Owner Membership Plan
                  </span>
                  <span className="text-xs font-bold text-black block">
                    {user.subscription?.isActive
                      ? `${user.subscription.planName} Active (Front Page Priority)`
                      : 'Upgrade to Prime Member for Front Page & Highly Viewed'}
                  </span>
                  {user.subscription?.isActive && user.subscription?.transactionId && (
                    <span className="block text-[10px] font-mono text-amber-800 mt-0.5">
                      Paid via UPI ({user.subscription.upiId || 'mehulbhor10@okicici'}) • UTR: {user.subscription.transactionId}
                    </span>
                  )}
                </div>
              </div>
              <span className="text-[11px] font-bold text-amber-800 underline shrink-0">
                {user.subscription?.isActive ? 'Manage' : 'Pay & Join'} &rarr;
              </span>
            </button>
          )}

          {user.role === 'owner' && onOpenManageFlats && (
            <button
              onClick={() => {
                onClose();
                onOpenManageFlats();
              }}
              className="w-full bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 rounded-2xl p-3 flex items-center justify-between text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-red-100 text-red-600 flex items-center justify-center">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <span className="block text-[9px] uppercase font-extrabold text-red-400 tracking-wider">Flat Owner Only</span>
                  <span className="text-xs font-bold text-red-900">Remove Flat Listings from System</span>
                </div>
              </div>
              <span className="text-[11px] font-bold text-red-600 underline">Manage &rarr;</span>
            </button>
          )}

          {/* Profile Details Form or Display */}
          {isEditing ? (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">Edit Profile Information</h3>
              
              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Full Name</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-black focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Email ID</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-black focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[10px] uppercase font-bold text-gray-500">Mobile Number (10 Digits) *</label>
                  <span className={`text-[10px] font-mono font-bold ${normalizeMobileNumber(phone).length === 10 ? 'text-emerald-600' : 'text-gray-400'}`}>
                    {normalizeMobileNumber(phone).length}/10 digits
                  </span>
                </div>
                <div className="relative flex items-center">
                  <div className="absolute left-3 flex items-center gap-1 text-gray-500 font-bold text-xs pointer-events-none z-10 border-r border-gray-300 pr-2">
                    <Phone className="w-3.5 h-3.5 text-gray-400" />
                    <span>+91</span>
                  </div>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="9876543210"
                    value={normalizeMobileNumber(phone).slice(0, 10)}
                    onChange={(e) => {
                      const clean = normalizeMobileNumber(e.target.value).slice(0, 10);
                      setPhone(clean);
                      setPhoneError('');
                    }}
                    className="w-full pl-20 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold text-black focus:outline-none focus:border-black tracking-wider"
                  />
                  {normalizeMobileNumber(phone).length === 10 && (
                    <span className="absolute right-3 text-emerald-600 text-xs font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                    </span>
                  )}
                </div>
                {phoneError && (
                  <p className="text-[10px] text-red-600 font-bold mt-1">{phoneError}</p>
                )}
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Account Role</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('tenant')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      role === 'tenant' ? 'bg-black text-white border-black' : 'bg-gray-50 text-gray-700 border-gray-200'
                    }`}
                  >
                    Tenant
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('owner')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      role === 'owner' ? 'bg-black text-white border-black' : 'bg-gray-50 text-gray-700 border-gray-200'
                    }`}
                  >
                    Flat Owner
                  </button>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-2 py-2.5 bg-black hover:bg-gray-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">Account Information</h3>
                <button
                  onClick={() => setIsEditing(true)}
                  className="text-xs font-bold text-black hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>
              </div>

              <div className="bg-gray-50 rounded-2xl p-4 border border-gray-200 space-y-3">
                <div className="flex items-center gap-3">
                  <UserIcon className="w-4 h-4 text-gray-400 shrink-0" />
                  <div>
                    <span className="block text-[10px] text-gray-400 font-bold uppercase">Name</span>
                    <span className="text-xs font-bold text-black">{user.name}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 border-t border-gray-200/60 pt-2.5">
                  <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                  <div>
                    <span className="block text-[10px] text-gray-400 font-bold uppercase">Email</span>
                    <span className="text-xs font-bold text-black font-mono">{user.email}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 border-t border-gray-200/60 pt-2.5">
                  <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                  <div>
                    <span className="block text-[10px] text-gray-400 font-bold uppercase">Phone Number</span>
                    <span className="text-xs font-bold text-black font-mono">{user.phone}</span>
                  </div>
                </div>
              </div>

              {/* Quick Role Toggle Bar */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center justify-between">
                <div>
                  <span className="block text-xs font-bold text-emerald-950">Current Role: {user.role === 'owner' ? 'Owner / Landlord' : 'Tenant'}</span>
                  <span className="text-[10px] text-emerald-700 block">Switch role to post flats or browse listings</span>
                </div>
                <button
                  onClick={handleQuickRoleSwitch}
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-xs"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Switch Role</span>
                </button>
              </div>
            </div>
          )}

          {/* Logout Section with Confirmation */}
          <div className="pt-4 border-t border-gray-100">
            {showLogoutConfirm ? (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-center space-y-3 animate-in fade-in">
                <span className="block text-xs font-black text-red-900">Are you sure you want to log out?</span>
                <p className="text-[11px] text-red-700">Your session will end and you can log back in anytime with Mobile OTP or Email.</p>
                <div className="flex gap-2 justify-center">
                  <button
                    onClick={() => setShowLogoutConfirm(false)}
                    className="px-4 py-2 bg-white border border-gray-300 text-gray-700 font-bold rounded-xl text-xs cursor-pointer hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      onClose();
                      onLogout();
                    }}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-xl text-xs cursor-pointer shadow-sm flex items-center gap-1"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Yes, Log Out</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowLogoutConfirm(true)}
                className="w-full py-3 bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 font-bold rounded-2xl text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out of Aashiyana</span>
              </button>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
