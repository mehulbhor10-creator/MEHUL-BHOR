import React from 'react';
import { 
  Heart, 
  MapPin, 
  Bed, 
  Bath, 
  Maximize2,
  Crown,
  Flame,
  Eye,
  ShieldCheck
} from 'lucide-react';
import { Flat } from '../types';

interface FlatCardProps {
  flat: Flat;
  isSaved: boolean;
  onToggleSave: (flatId: string) => void;
  onSelectFlat: (flat: Flat) => void;
  viewMode?: 'grid' | 'list';
}

export const FlatCard: React.FC<FlatCardProps> = ({
  flat,
  isSaved,
  onToggleSave,
  onSelectFlat,
  viewMode = 'grid',
}) => {
  const isListView = viewMode === 'list';
  const views = flat.viewsCount ?? 180;
  const isHighlyViewed = Boolean(flat.isMemberListing || views >= 1000);
  const isPrimeMember = flat.isMemberListing && flat.memberTier === 'elite';

  return (
    <div
      className={`group bg-white rounded-2xl transition-all duration-300 overflow-hidden flex ${
        flat.isMemberListing
          ? 'border-2 border-amber-400/80 shadow-sm hover:shadow-lg ring-1 ring-amber-200/50'
          : 'border border-gray-200 shadow-2xs hover:shadow-md'
      } ${
        isListView ? 'flex-col sm:flex-row' : 'flex-col'
      }`}
    >
      {/* Image Container */}
      <div className={`relative overflow-hidden ${isListView ? 'sm:w-72 h-52 sm:h-auto shrink-0' : 'h-52 w-full'}`}>
        <img
          src={flat.images[0]}
          alt={flat.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />

        {/* Minimal Dark Gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60" />

        {/* Featured / Member / Property Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pr-12">
          {flat.isMemberListing ? (
            <span className="bg-amber-400 text-black text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md shadow-xs flex items-center gap-1">
              <Crown className="w-3 h-3" />
              {isPrimeMember ? 'Prime Member' : 'Member Spotlight'}
            </span>
          ) : flat.isFeatured ? (
            <span className="bg-black text-white text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-md shadow-xs">
              Featured
            </span>
          ) : null}
          <span className="bg-white/90 backdrop-blur-md text-black text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md">
            {flat.propertyType}
          </span>
        </div>

        {/* Bottom-left Highly Viewed Indicator */}
        {isHighlyViewed ? (
          <div className="absolute bottom-3 left-3 bg-black/85 backdrop-blur-md text-amber-300 border border-amber-400/40 text-[10px] font-extrabold px-2.5 py-1 rounded-md flex items-center gap-1 shadow-xs">
            <Flame className="w-3 h-3 text-amber-400 fill-amber-400" />
            <span>Highly Viewed</span>
            <span className="text-white/80 font-mono">• {views.toLocaleString('en-IN')} views</span>
          </div>
        ) : (
          <div className="absolute bottom-3 left-3 bg-black/65 backdrop-blur-md text-white/90 text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1 font-mono">
            <Eye className="w-3 h-3" />
            <span>{views.toLocaleString('en-IN')} views</span>
          </div>
        )}

        {/* Favorite Heart Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(flat.id);
          }}
          className={`absolute top-3 right-3 p-2 rounded-full transition-all cursor-pointer ${
            isSaved
              ? 'bg-rose-500 text-white shadow-md'
              : 'bg-white/80 backdrop-blur-md text-black hover:bg-white hover:text-rose-500'
          }`}
          title={isSaved ? 'Remove from saved' : 'Save flat'}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Content Container */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        
        <div>
          {/* Price & Floor */}
          <div className="flex items-baseline justify-between mb-1">
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-black tracking-tight font-mono">
                ₹{flat.pricePerMonth.toLocaleString('en-IN')}
              </span>
              <span className="text-xs font-medium text-gray-500">/ mo</span>
            </div>
            <span className="text-xs font-mono font-medium text-gray-400">
              {flat.floor}
            </span>
          </div>

          {/* Title */}
          <h3 
            onClick={() => onSelectFlat(flat)}
            className="text-base font-bold text-black line-clamp-1 hover:underline transition-all cursor-pointer"
          >
            {flat.title}
          </h3>

          {/* Location */}
          <p className="text-xs text-gray-500 flex items-center gap-1 mt-1 font-medium">
            <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <span className="truncate">{flat.neighborhood}, {flat.city}</span>
          </p>

          {/* Specs Chips */}
          <div className="flex items-center gap-3 my-3 py-2 px-3 bg-gray-50 rounded-lg border border-gray-100 text-xs font-semibold text-gray-700">
            <span className="flex items-center gap-1">
              <Bed className="w-3.5 h-3.5 text-black" />
              {flat.bedrooms} Bed{flat.bedrooms > 1 ? 's' : ''}
            </span>
            <span className="text-gray-300">•</span>
            <span className="flex items-center gap-1">
              <Bath className="w-3.5 h-3.5 text-black" />
              {flat.bathrooms} Bath{flat.bathrooms > 1 ? 's' : ''}
            </span>
            <span className="text-gray-300">•</span>
            <span className="flex items-center gap-1">
              <Maximize2 className="w-3.5 h-3.5 text-black" />
              {flat.areaSqFt} sq ft
            </span>
          </div>

          {/* Key Amenities Badges */}
          <div className="flex flex-wrap gap-1.5 mt-2">
            {flat.amenities.slice(0, 4).map((amenity) => (
              <span
                key={amenity}
                className="bg-gray-100 text-gray-700 text-[10px] font-medium px-2 py-0.5 rounded-md border border-gray-200"
              >
                {amenity}
              </span>
            ))}
            {flat.amenities.length > 4 && (
              <span className="bg-gray-200 text-gray-800 text-[10px] font-bold px-2 py-0.5 rounded-md">
                +{flat.amenities.length - 4} more
              </span>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
          
          <div className="flex items-center gap-2">
            <img
              src={flat.host.avatar}
              alt={flat.host.name}
              className="w-7 h-7 rounded-full object-cover ring-1 ring-gray-200"
            />
            <div className="text-left">
              <span className="text-xs font-bold text-gray-900 block line-clamp-1">
                {flat.host.name}
              </span>
              {flat.host.isMember || flat.isMemberListing ? (
                <span className="text-[9px] text-amber-700 font-extrabold uppercase tracking-wider flex items-center gap-0.5">
                  <ShieldCheck className="w-2.5 h-2.5 text-amber-600" />
                  Verified Member
                </span>
              ) : flat.host.isSuperhost ? (
                <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block">
                  Superhost
                </span>
              ) : null}
            </div>
          </div>

          <button
            id={`btn-view-flat-${flat.id}`}
            onClick={() => onSelectFlat(flat)}
            className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-black hover:bg-gray-800 transition-colors cursor-pointer"
          >
            View Details
          </button>

        </div>

      </div>
    </div>
  );
};
