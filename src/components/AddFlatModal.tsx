import React, { useState, useRef } from 'react';
import { X, Plus, Check, Upload, Image as ImageIcon, Trash2, Star, Link as LinkIcon, Calendar, User as UserIcon, Phone, Mail, Crown } from 'lucide-react';
import { PropertyType, NewFlatInput, User } from '../types';
import { AMENITIES_LIST } from '../data/mockFlats';

interface AddFlatModalProps {
  onClose: () => void;
  onAddFlat: (flat: NewFlatInput) => void;
  currentUser?: User | null;
  onOpenSubscriptionModal?: () => void;
}

const PRESET_REALISTIC_IMAGES = [
  {
    label: 'Modern Living Room',
    url: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1000&q=80',
  },
  {
    label: 'Sunlit Living Area',
    url: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=80',
  },
  {
    label: 'Master Bedroom',
    url: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1000&q=80',
  },
  {
    label: 'Modular Kitchen',
    url: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1000&q=80',
  },
  {
    label: 'Private Balcony',
    url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1000&q=80',
  },
  {
    label: 'Sleek Bathroom',
    url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1000&q=80',
  },
  {
    label: 'High-Rise Apartment Exterior',
    url: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=80',
  },
];

export const AddFlatModal: React.FC<AddFlatModalProps> = ({
  onClose,
  onAddFlat,
  currentUser,
  onOpenSubscriptionModal,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [customUrlInput, setCustomUrlInput] = useState('');

  const [formData, setFormData] = useState<NewFlatInput>({
    title: '',
    city: 'Bengaluru',
    neighborhood: 'Indiranagar',
    fullAddress: '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038',
    pricePerMonth: 35000,
    securityDeposit: 140000,
    maintenanceFee: 2500,
    propertyType: '2 BHK',
    bedrooms: 2,
    bathrooms: 2,
    areaSqFt: 1150,
    amenities: ['WiFi', 'Air Conditioning', 'Parking', 'Power Backup', 'Security', 'Balcony'],
    description: 'Spacious & well-ventilated flat with modern fittings, modular kitchen, power backup, and round-the-clock security.',
    images: [PRESET_REALISTIC_IMAGES[0].url, PRESET_REALISTIC_IMAGES[2].url],
    availableFrom: 'Immediate',
    floor: '3rd Floor',
    ownerName: currentUser?.name || 'Property Owner',
    ownerPhone: currentUser?.phone || '+91 98765 43210',
    ownerEmail: currentUser?.email || 'owner@aashiyana.in',
  });

  // Auto calculate security deposit when rent changes if user hasn't modified deposit manually
  const handleRentChange = (rent: number) => {
    setFormData((prev) => ({
      ...prev,
      pricePerMonth: rent,
      // Default security deposit roughly 4x rent unless user explicitly changes it
      securityDeposit: prev.securityDeposit === prev.pricePerMonth * 4 ? rent * 4 : prev.securityDeposit,
      maintenanceFee: prev.maintenanceFee === Math.round(prev.pricePerMonth * 0.07) ? Math.round(rent * 0.07) : prev.maintenanceFee,
    }));
  };

  const toggleAmenity = (amenityId: string) => {
    setFormData((prev) => {
      const exists = prev.amenities.includes(amenityId);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((a) => a !== amenityId)
          : [...prev.amenities, amenityId],
      };
    });
  };

  // Handle uploading photos from device / gallery using FileReader
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const result = uploadEvent.target?.result as string;
        if (result) {
          setFormData((prev) => ({
            ...prev,
            images: [...prev.images, result],
          }));
        }
      };
      reader.readAsDataURL(file);
    }

    // Reset input so same file can be re-selected if needed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Add photo from URL input
  const handleAddUrlImage = () => {
    if (!customUrlInput.trim()) return;
    setFormData((prev) => ({
      ...prev,
      images: [...prev.images, customUrlInput.trim()],
    }));
    setCustomUrlInput('');
  };

  // Toggle preset photo selection
  const togglePresetImage = (url: string) => {
    setFormData((prev) => {
      const exists = prev.images.includes(url);
      if (exists) {
        if (prev.images.length === 1) return prev; // Keep at least one image
        return { ...prev, images: prev.images.filter((img) => img !== url) };
      } else {
        return { ...prev, images: [...prev.images, url] };
      }
    });
  };

  // Set selected photo as cover (move to index 0)
  const handleSetCover = (index: number) => {
    setFormData((prev) => {
      const newImages = [...prev.images];
      const [selected] = newImages.splice(index, 1);
      return { ...prev, images: [selected, ...newImages] };
    });
  };

  // Remove photo by index
  const handleRemoveImage = (index: number) => {
    setFormData((prev) => {
      if (prev.images.length <= 1) return prev; // Must have at least 1 image
      return {
        ...prev,
        images: prev.images.filter((_, i) => i !== index),
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) return;
    if (formData.images.length === 0) {
      alert('Please add at least 1 photo for your flat listing.');
      return;
    }
    onAddFlat(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-200 p-5 sm:p-7 space-y-6 relative">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-200 sticky top-0 bg-white z-10 pt-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center font-bold">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-black text-black tracking-tight">Post New Flat Listing</h2>
              <p className="text-xs text-gray-500 font-medium">Add a flat with rent, security deposit, and photos</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full bg-gray-100 hover:bg-black hover:text-white text-gray-700 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5 text-xs font-medium text-gray-700">
          {currentUser?.role === 'owner' && (
            <div className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
              currentUser.subscription?.isActive
                ? 'bg-amber-50 border-amber-200 text-amber-950'
                : 'bg-gray-50 border-gray-200 text-gray-800'
            }`}>
              <div className="flex items-center gap-2">
                <Crown className={`w-4 h-4 shrink-0 ${currentUser.subscription?.isActive ? 'text-amber-600' : 'text-gray-500'}`} />
                <span className="text-[11px] font-bold">
                  {currentUser.subscription?.isActive
                    ? `${currentUser.subscription.planName} active: This flat will appear on the front page with a Highly Viewed badge.`
                    : 'Want your flat featured on the front page with a Highly Viewed badge?'}
                </span>
              </div>
              {!currentUser.subscription?.isActive && onOpenSubscriptionModal && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSubscriptionModal();
                  }}
                  className="text-[11px] font-extrabold text-black underline cursor-pointer shrink-0 self-start sm:self-center"
                >
                  Get Owner Membership &rarr;
                </button>
              )}
            </div>
          )}
          
          {/* Title */}
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1">
              Flat Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Spacious 2 BHK Flat near Manyata Tech Park"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-black focus:outline-none focus:border-black"
            />
          </div>

          {/* City & Neighborhood */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1">
                City *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Bengaluru, Mumbai, Delhi NCR"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-black focus:outline-none focus:border-black"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1">
                Neighborhood / Locality *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Indiranagar, Bandra West, Cyber City"
                value={formData.neighborhood}
                onChange={(e) => setFormData({ ...formData, neighborhood: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-black focus:outline-none focus:border-black"
              />
            </div>
          </div>

          {/* Full Address */}
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1">
              Full Address
            </label>
            <input
              type="text"
              placeholder="Street address, building name, landmark..."
              value={formData.fullAddress}
              onChange={(e) => setFormData({ ...formData, fullAddress: e.target.value })}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-black focus:outline-none focus:border-black"
            />
          </div>

          {/* OWNER DETAILS SECTION */}
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
            <span className="block text-[10px] uppercase tracking-widest text-black font-extrabold border-b border-gray-200 pb-1.5 flex items-center gap-1.5">
              <UserIcon className="w-3.5 h-3.5 text-black" />
              Property Owner Details
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">
                  Owner Full Name *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-400 font-bold">
                    <UserIcon className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Aarav Sharma"
                    value={formData.ownerName || ''}
                    onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                    className="w-full pl-8 pr-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-black focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">
                  Owner Phone *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-400 font-bold">
                    <Phone className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. +91 98765 43210"
                    value={formData.ownerPhone || ''}
                    onChange={(e) => setFormData({ ...formData, ownerPhone: e.target.value })}
                    className="w-full pl-8 pr-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-black focus:outline-none focus:border-black font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">
                  Owner Email *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-400 font-bold">
                    <Mail className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="email"
                    required
                    placeholder="e.g. owner@aashiyana.in"
                    value={formData.ownerEmail || ''}
                    onChange={(e) => setFormData({ ...formData, ownerEmail: e.target.value })}
                    className="w-full pl-8 pr-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-black focus:outline-none focus:border-black font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* PRICING SECTION: Rent, Security Deposit, Maintenance Fee */}
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
            <span className="block text-[10px] uppercase tracking-widest text-black font-extrabold border-b border-gray-200 pb-1.5">
              Financials & Rent Details (₹)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">
                  Monthly Rent (₹) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-400 font-bold text-xs">₹</span>
                  <input
                    type="number"
                    required
                    min={2000}
                    max={1000000}
                    step={500}
                    value={formData.pricePerMonth}
                    onChange={(e) => handleRentChange(Number(e.target.value))}
                    className="w-full pl-7 pr-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-mono font-bold text-black focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">
                  Security Deposit (₹) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-400 font-bold text-xs">₹</span>
                  <input
                    type="number"
                    required
                    min={0}
                    max={5000000}
                    step={1000}
                    value={formData.securityDeposit}
                    onChange={(e) => setFormData({ ...formData, securityDeposit: Number(e.target.value) })}
                    className="w-full pl-7 pr-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-mono font-bold text-black focus:outline-none focus:border-black"
                  />
                </div>
                <span className="text-[9px] text-gray-400 font-medium">Refundable deposit</span>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">
                  Maintenance Fee (₹/mo)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-400 font-bold text-xs">₹</span>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    step={250}
                    value={formData.maintenanceFee}
                    onChange={(e) => setFormData({ ...formData, maintenanceFee: Number(e.target.value) })}
                    className="w-full pl-7 pr-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-mono font-bold text-black focus:outline-none focus:border-black"
                  />
                </div>
                <span className="text-[9px] text-gray-400 font-medium">Society charges</span>
              </div>
            </div>
          </div>

          {/* Property Type, Bedrooms, Bathrooms, SqFt */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1">
                Type *
              </label>
              <select
                value={formData.propertyType}
                onChange={(e) => setFormData({ ...formData, propertyType: e.target.value as PropertyType })}
                className="w-full px-2.5 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold text-black focus:outline-none focus:border-black cursor-pointer"
              >
                <option value="Studio">Studio</option>
                <option value="1 BHK">1 BHK</option>
                <option value="2 BHK">2 BHK</option>
                <option value="3 BHK">3 BHK</option>
                <option value="Penthouse">Penthouse</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1">
                Bedrooms
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={formData.bedrooms}
                onChange={(e) => setFormData({ ...formData, bedrooms: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-black"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1">
                Bathrooms
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={formData.bathrooms}
                onChange={(e) => setFormData({ ...formData, bathrooms: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-black"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1">
                Area (Sq Ft)
              </label>
              <input
                type="number"
                min={200}
                max={10000}
                value={formData.areaSqFt}
                onChange={(e) => setFormData({ ...formData, areaSqFt: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-black"
              />
            </div>
          </div>

          {/* Availability & Floor Details */}
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
            <span className="block text-[10px] uppercase tracking-widest text-black font-extrabold border-b border-gray-200 pb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-black" />
              Availability & Possession Date
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">
                  Available From *
                </label>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, availableFrom: 'Immediate' })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                        formData.availableFrom === 'Immediate'
                          ? 'bg-black text-white border-black shadow-2xs'
                          : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                      }`}
                    >
                      Immediate (Ready to Move)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (formData.availableFrom === 'Immediate') {
                          const future = new Date();
                          future.setDate(future.getDate() + 14);
                          setFormData({ ...formData, availableFrom: future.toISOString().split('T')[0] });
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                        formData.availableFrom !== 'Immediate'
                          ? 'bg-black text-white border-black shadow-2xs'
                          : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                      }`}
                    >
                      Select Date
                    </button>
                  </div>
                  {formData.availableFrom !== 'Immediate' && (
                    <input
                      type="date"
                      required
                      value={formData.availableFrom}
                      onChange={(e) => setFormData({ ...formData, availableFrom: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-mono font-semibold text-black focus:outline-none focus:border-black"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">
                  Floor Level / Number *
                </label>
                <select
                  value={formData.floor || '3rd Floor'}
                  onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-bold text-black focus:outline-none focus:border-black cursor-pointer"
                >
                  <option value="Ground Floor">Ground Floor</option>
                  <option value="1st Floor">1st Floor</option>
                  <option value="2nd Floor">2nd Floor</option>
                  <option value="3rd Floor">3rd Floor</option>
                  <option value="4th Floor">4th Floor</option>
                  <option value="5th Floor">5th Floor</option>
                  <option value="6th Floor">6th Floor</option>
                  <option value="High Floor (7th-15th)">High Floor (7th-15th)</option>
                  <option value="Penthouse (Top Floor)">Penthouse (Top Floor)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Amenities Selector */}
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-2">
              Select Flat Amenities
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto p-2 bg-gray-50 rounded-lg border border-gray-200">
              {AMENITIES_LIST.map((amenity) => {
                const isSelected = formData.amenities.includes(amenity.id);
                return (
                  <button
                    type="button"
                    key={amenity.id}
                    onClick={() => toggleAmenity(amenity.id)}
                    className={`flex items-center gap-1.5 p-2 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-black border-black text-white font-bold'
                        : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 text-white shrink-0" />}
                    <span className="truncate">{amenity.id}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PHOTOS & GALLERY SECTION */}
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-200 pb-2">
              <span className="block text-[10px] uppercase tracking-widest text-black font-extrabold flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-black" />
                Flat Photos & Gallery ({formData.images.length} Selected)
              </span>
              <span className="text-[10px] text-gray-400 font-bold">
                Cover photo is shown first
              </span>
            </div>

            {/* Hidden native file input for phone gallery / computer file upload */}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />

            {/* Upload Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 px-4 py-2.5 bg-black hover:bg-gray-800 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Photos from Gallery / Device</span>
              </button>

              <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-gray-200 flex-1">
                <LinkIcon className="w-3.5 h-3.5 text-gray-400 ml-2 shrink-0" />
                <input
                  type="url"
                  placeholder="Or paste image URL (https://...)"
                  value={customUrlInput}
                  onChange={(e) => setCustomUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddUrlImage();
                    }
                  }}
                  className="w-full text-xs bg-transparent focus:outline-none py-1 text-black font-mono"
                />
                <button
                  type="button"
                  onClick={handleAddUrlImage}
                  className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-black font-bold text-[10px] uppercase rounded-md shrink-0 cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>

            {/* High-Res Realistic Preset Gallery Pickers */}
            <div>
              <span className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-2">
                Or pick realistic photos from sample gallery:
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
                {PRESET_REALISTIC_IMAGES.map((preset, idx) => {
                  const isSelected = formData.images.includes(preset.url);
                  return (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => togglePresetImage(preset.url)}
                      className={`relative rounded-lg overflow-hidden border-2 aspect-4/3 transition-all cursor-pointer group ${
                        isSelected
                          ? 'border-black ring-2 ring-black/30'
                          : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                      title={preset.label}
                    >
                      <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                      {isSelected && (
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                          <Check className="w-4 h-4 text-white drop-shadow-sm" />
                        </div>
                      )}
                      <span className="absolute bottom-0 inset-x-0 bg-black/70 text-[8px] text-white font-medium p-0.5 truncate text-center">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Currently Selected Images List Preview */}
            {formData.images.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-gray-200">
                <span className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold">
                  Selected Photos ({formData.images.length})
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {formData.images.map((imgUrl, index) => {
                    const isCover = index === 0;
                    return (
                      <div
                        key={index}
                        className="relative rounded-xl overflow-hidden border border-gray-200 bg-white group shadow-2xs"
                      >
                        <div className="aspect-4/3 relative">
                          <img src={imgUrl} alt={`Flat ${index + 1}`} className="w-full h-full object-cover" />
                          {isCover && (
                            <span className="absolute top-1.5 left-1.5 bg-black text-white text-[9px] font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider flex items-center gap-1 shadow-sm">
                              <Star className="w-2.5 h-2.5 fill-white" />
                              Cover Photo
                            </span>
                          )}
                        </div>

                        <div className="p-1.5 flex items-center justify-between gap-1 bg-gray-50 border-t border-gray-100">
                          {!isCover && (
                            <button
                              type="button"
                              onClick={() => handleSetCover(index)}
                              className="text-[9px] font-bold text-gray-700 hover:text-black hover:underline cursor-pointer"
                            >
                              Set as Cover
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(index)}
                            disabled={formData.images.length <= 1}
                            className={`p-1 text-red-500 hover:bg-red-50 rounded-md transition-colors cursor-pointer ${
                              formData.images.length <= 1 ? 'opacity-30 cursor-not-allowed' : ''
                            }`}
                            title="Remove photo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1">
              Listing Description
            </label>
            <textarea
              rows={3}
              placeholder="Describe the flat, landmark proximity, modular kitchen specs, Vastu compliance..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-black focus:outline-none focus:border-black"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full py-3.5 bg-black hover:bg-gray-800 text-white font-extrabold uppercase tracking-widest rounded-xl text-xs transition-colors cursor-pointer shadow-md mt-3"
          >
            Publish Flat Listing
          </button>

        </form>

      </div>
    </div>
  );
};
