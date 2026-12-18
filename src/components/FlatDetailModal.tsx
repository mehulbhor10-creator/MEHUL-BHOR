import React, { useState } from 'react';
import { 
  X, 
  Heart, 
  MapPin, 
  Bed, 
  Bath, 
  Maximize2, 
  Calendar, 
  Phone, 
  Mail,
  CheckCircle2, 
  UserCheck,
  ExternalLink,
  Trash2,
  Crown,
  Flame,
  Eye
} from 'lucide-react';
import { Flat } from '../types';

interface FlatDetailModalProps {
  flat: Flat;
  isSaved: boolean;
  onToggleSave: (flatId: string) => void;
  onClose: () => void;
  isOwner?: boolean;
  onDeleteFlat?: (flatId: string) => void;
}

export const FlatDetailModal: React.FC<FlatDetailModalProps> = ({
  flat,
  isSaved,
  onToggleSave,
  onClose,
  isOwner,
  onDeleteFlat,
}) => {
  const [selectedImgIndex, setSelectedImgIndex] = useState(0);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyPhone = () => {
    navigator.clipboard.writeText(flat.host.phone);
    setCopiedPhone(true);
    setTimeout(() => setCopiedPhone(false), 2000);
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(flat.host.email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      
      {/* Modal Container */}
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200 flex flex-col relative">
        
        {/* Sticky Header */}
        <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="bg-black text-white font-extrabold text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-md">
              {flat.propertyType}
            </span>
            {flat.isMemberListing && (
              <span className="bg-amber-400 text-black font-black text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-md flex items-center gap-1">
                <Crown className="w-3 h-3" />
                Priority Member Listing
              </span>
            )}
            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md flex items-center gap-1 font-mono ${
              flat.isMemberListing || (flat.viewsCount ?? 0) >= 1000
                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                : 'bg-gray-100 text-gray-600'
            }`}>
              {(flat.isMemberListing || (flat.viewsCount ?? 0) >= 1000) ? (
                <Flame className="w-3 h-3 text-amber-500 fill-amber-500" />
              ) : (
                <Eye className="w-3 h-3 text-gray-500" />
              )}
              <span>
                {(flat.viewsCount ?? 180).toLocaleString('en-IN')} views
                {(flat.isMemberListing || (flat.viewsCount ?? 0) >= 1000) ? ' • Highly Viewed' : ''}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Flat Owner Exclusive: Remove Flat Button */}
            {isOwner && onDeleteFlat && (
              <button
                onClick={() => {
                  if (window.confirm(`Are you sure you want to remove "${flat.title}" from the listings?`)) {
                    onDeleteFlat(flat.id);
                    onClose();
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 hover:border-red-600 text-xs font-bold transition-all cursor-pointer shadow-2xs"
                title="Remove listing (Owner only)"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Flat</span>
              </button>
            )}

            <button
              onClick={() => onToggleSave(flat.id)}
              className={`p-2 rounded-full border transition-all cursor-pointer ${
                isSaved
                  ? 'bg-rose-50 border-rose-200 text-rose-600'
                  : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
              }`}
              title={isSaved ? 'Saved' : 'Save Flat'}
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-full bg-gray-100 hover:bg-black hover:text-white text-gray-700 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6">
          
          {/* Main Photo Gallery */}
          <div className="space-y-3">
            <div className="relative h-72 sm:h-96 rounded-xl overflow-hidden bg-gray-100 border border-gray-200">
              <img
                src={flat.images[selectedImgIndex]}
                alt={flat.title}
                className="w-full h-full object-cover transition-all duration-300"
              />
              <div className="absolute bottom-3 right-3 bg-black/80 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-md font-mono">
                Photo {selectedImgIndex + 1} of {flat.images.length}
              </div>
            </div>

            {/* Gallery Thumbnails */}
            <div className="flex gap-3 overflow-x-auto pb-1">
              {flat.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImgIndex(idx)}
                  className={`relative w-20 h-16 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                    selectedImgIndex === idx
                      ? 'border-black ring-2 ring-black/20'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Title & Price Header */}
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-6 border-b border-gray-200">
            <div>
              <h2 className="text-2xl font-black text-black">
                {flat.title}
              </h2>

              <p className="text-sm font-medium text-gray-600 flex items-center gap-1.5 mt-2">
                <MapPin className="w-4 h-4 text-black shrink-0" />
                {flat.fullAddress}
              </p>
            </div>

            {/* Price Box */}
            <div className="bg-black text-white p-5 rounded-2xl shrink-0 min-w-[220px] text-right shadow-sm">
              <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-widest">Rent / Month</span>
              <div className="text-3xl font-black text-white font-mono mt-0.5">
                ₹{flat.pricePerMonth.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] font-mono text-gray-300 mt-2 pt-2 border-t border-gray-800 flex justify-between gap-2">
                <span>Deposit: ₹{flat.securityDeposit.toLocaleString('en-IN')}</span>
                <span>Maint: ₹{flat.maintenanceFee.toLocaleString('en-IN')}/mo</span>
              </div>
            </div>
          </div>

          {/* Quick Specifications Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200">
              <span className="text-[10px] uppercase tracking-widest text-gray-400 font-bold block">Bedrooms</span>
              <span className="text-lg font-bold text-black flex items-center gap-2 mt-0.5">
                <Bed className="w-5 h-5 text-black" />
                {flat.bedrooms} Bed{flat.bedrooms > 1 ? 's' : ''}
              </span>
            </div>

            <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200">
              <span className="text-[10px] uppercase tracking-widest text-gray-400 font-bold block">Bathrooms</span>
              <span className="text-lg font-bold text-black flex items-center gap-2 mt-0.5">
                <Bath className="w-5 h-5 text-black" />
                {flat.bathrooms} Bath{flat.bathrooms > 1 ? 's' : ''}
              </span>
            </div>

            <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200">
              <span className="text-[10px] uppercase tracking-widest text-gray-400 font-bold block">Total Area</span>
              <span className="text-lg font-bold text-black flex items-center gap-2 mt-0.5">
                <Maximize2 className="w-5 h-5 text-black" />
                {flat.areaSqFt} Sq Ft
              </span>
            </div>

            <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200">
              <span className="text-[10px] uppercase tracking-widest text-gray-400 font-bold block">Available From</span>
              <span className="text-sm font-bold text-black flex items-center gap-1.5 mt-1 font-mono">
                <Calendar className="w-4 h-4 text-black" />
                {flat.availableFrom}
              </span>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-2">
              Property Description
            </h3>
            <p className="text-sm text-gray-800 leading-relaxed bg-gray-50 p-4 rounded-xl border border-gray-200">
              {flat.description}
            </p>
          </div>

          {/* Amenities Grid */}
          <div>
            <h3 className="text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-3">
              Included Amenities ({flat.amenities.length})
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {flat.amenities.map((amenity) => (
                <div
                  key={amenity}
                  className="flex items-center gap-2.5 p-3 rounded-lg bg-gray-50 border border-gray-200 text-black text-xs font-semibold"
                >
                  <CheckCircle2 className="w-4 h-4 text-black shrink-0" />
                  <span>{amenity}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Landlord / Property Owner Contact Information */}
          <div className="bg-black text-white rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-gray-800">
              
              <div className="flex items-center gap-3">
                <img
                  src={flat.host.avatar}
                  alt={flat.host.name}
                  className="w-12 h-12 rounded-full object-cover ring-2 ring-gray-700"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base text-white">{flat.host.name}</span>
                    {flat.host.isSuperhost && (
                      <span className="bg-white text-black font-extrabold text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-full">
                        Superhost Owner
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-gray-400 block mt-0.5">Verified Property Owner</span>
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 bg-gray-900 border border-gray-800 px-3 py-1 rounded-full text-[10px] uppercase tracking-widest font-bold text-gray-300">
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Direct Owner Contact</span>
              </div>

            </div>

            {/* Direct Owner Phone & Email Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Phone Card */}
              <div className="bg-gray-900 border border-gray-800 p-4 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-gray-400 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-white" />
                    Owner Phone Number
                  </span>
                  <button
                    onClick={handleCopyPhone}
                    className="text-[10px] font-bold text-gray-300 hover:text-white underline cursor-pointer"
                  >
                    {copiedPhone ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <div className="text-base font-extrabold font-mono text-white tracking-wide">
                  {flat.host.phone}
                </div>
                <a
                  href={`tel:${flat.host.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg border border-white/20 transition-colors w-full justify-center"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Owner Now</span>
                </a>
              </div>

              {/* Email Card */}
              <div className="bg-gray-900 border border-gray-800 p-4 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-gray-400 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-white" />
                    Owner Email Address
                  </span>
                  <button
                    onClick={handleCopyEmail}
                    className="text-[10px] font-bold text-gray-300 hover:text-white underline cursor-pointer"
                  >
                    {copiedEmail ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <div className="text-sm font-bold font-mono text-white truncate">
                  {flat.host.email}
                </div>
                <a
                  href={`mailto:${flat.host.email}?subject=Inquiry regarding flat ${flat.title}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg border border-white/20 transition-colors w-full justify-center"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email Owner</span>
                </a>
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
