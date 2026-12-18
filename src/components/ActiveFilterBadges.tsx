import React from 'react';
import { X, RotateCcw, Filter } from 'lucide-react';
import { FilterState, PropertyType } from '../types';

interface ActiveFilterBadgesProps {
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  defaultPriceRange: [number, number];
  onResetFilters: () => void;
  filteredCount: number;
  totalCount: number;
}

export const ActiveFilterBadges: React.FC<ActiveFilterBadgesProps> = ({
  filters,
  setFilters,
  defaultPriceRange,
  onResetFilters,
  filteredCount,
  totalCount,
}) => {
  const isDefaultPrice =
    filters.priceRange[0] === defaultPriceRange[0] &&
    filters.priceRange[1] === defaultPriceRange[1];

  const hasActiveFilters =
    filters.searchLocation.trim() !== '' ||
    !isDefaultPrice ||
    filters.propertyTypes.length > 0 ||
    filters.selectedAmenities.length > 0 ||
    filters.minBedrooms > 0;

  if (!hasActiveFilters) {
    return (
      <div className="flex items-center justify-between text-xs text-gray-500 py-1 font-medium">
        <span>Showing all <strong className="text-black font-bold">{totalCount}</strong> available flats</span>
      </div>
    );
  }

  const removeSearch = () => {
    setFilters((prev) => ({ ...prev, searchLocation: '' }));
  };

  const removePrice = () => {
    setFilters((prev) => ({ ...prev, priceRange: defaultPriceRange }));
  };

  const removePropertyType = (pt: PropertyType) => {
    setFilters((prev) => ({
      ...prev,
      propertyTypes: prev.propertyTypes.filter((t) => t !== pt),
    }));
  };

  const removeAmenity = (amenity: string) => {
    setFilters((prev) => ({
      ...prev,
      selectedAmenities: prev.selectedAmenities.filter((a) => a !== amenity),
    }));
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="flex items-center gap-1 font-bold text-gray-400 uppercase tracking-wider text-[10px] mr-1">
          <Filter className="w-3 h-3 text-black" />
          Active Filters ({filteredCount}/{totalCount}):
        </span>

        {/* Location Search Badge */}
        {filters.searchLocation.trim() && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-gray-100 border border-gray-200 text-gray-900 font-medium">
            Location: <strong className="text-black">"{filters.searchLocation}"</strong>
            <button
              onClick={removeSearch}
              className="text-gray-400 hover:text-black cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        )}

        {/* Price Badge */}
        {!isDefaultPrice && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-gray-100 border border-gray-200 text-gray-900 font-medium">
            Rent: <strong className="text-black">₹{filters.priceRange[0].toLocaleString('en-IN')} - ₹{filters.priceRange[1].toLocaleString('en-IN')}</strong>
            <button
              onClick={removePrice}
              className="text-gray-400 hover:text-black cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        )}

        {/* Property Types */}
        {filters.propertyTypes.map((pt) => (
          <span
            key={pt}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-gray-100 border border-gray-200 text-gray-900 font-medium"
          >
            Type: <strong className="text-black">{pt}</strong>
            <button
              onClick={() => removePropertyType(pt)}
              className="text-gray-400 hover:text-black cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}

        {/* Amenities Badges */}
        {filters.selectedAmenities.map((amenity) => (
          <span
            key={amenity}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black text-white font-medium"
          >
            {amenity}
            <button
              onClick={() => removeAmenity(amenity)}
              className="text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>

      <button
        id="btn-reset-filters"
        onClick={onResetFilters}
        className="flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-black uppercase tracking-wider transition-colors cursor-pointer ml-auto"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Reset Filters
      </button>
    </div>
  );
};
