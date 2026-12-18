import React, { useState } from 'react';
import { 
  Search, 
  Grid, 
  List, 
  Check, 
  Sparkles, 
  ChevronDown, 
  ChevronUp,
  Wifi,
  Car,
  Wind,
  Maximize2,
  Sofa,
  Dumbbell,
  Waves,
  Dog,
  ArrowUpCircle,
  ShieldCheck,
  Shirt,
  Zap
} from 'lucide-react';
import { FilterState, PropertyType } from '../types';
import { AMENITIES_LIST, POPULAR_LOCATIONS } from '../data/mockFlats';

interface FilterBarProps {
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  viewMode: 'grid' | 'list';
  setViewMode: (mode: 'grid' | 'list') => void;
  maxPossiblePrice: number;
  minPossiblePrice: number;
}

const getAmenityIcon = (iconName: string) => {
  switch (iconName) {
    case 'Wifi': return <Wifi className="w-3.5 h-3.5" />;
    case 'Car': return <Car className="w-3.5 h-3.5" />;
    case 'Wind': return <Wind className="w-3.5 h-3.5" />;
    case 'Maximize2': return <Maximize2 className="w-3.5 h-3.5" />;
    case 'Sofa': return <Sofa className="w-3.5 h-3.5" />;
    case 'Dumbbell': return <Dumbbell className="w-3.5 h-3.5" />;
    case 'Waves': return <Waves className="w-3.5 h-3.5" />;
    case 'Dog': return <Dog className="w-3.5 h-3.5" />;
    case 'ArrowUpCircle': return <ArrowUpCircle className="w-3.5 h-3.5" />;
    case 'ShieldCheck': return <ShieldCheck className="w-3.5 h-3.5" />;
    case 'Shirt': return <Shirt className="w-3.5 h-3.5" />;
    case 'Zap': return <Zap className="w-3.5 h-3.5" />;
    default: return <Sparkles className="w-3.5 h-3.5" />;
  }
};

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  setFilters,
  viewMode,
  setViewMode,
  maxPossiblePrice,
  minPossiblePrice,
}) => {
  const [showMoreAmenities, setShowMoreAmenities] = useState(false);

  const PROPERTY_TYPES: PropertyType[] = ['Studio', '1 BHK', '2 BHK', '3 BHK', 'Penthouse'];

  const togglePropertyType = (type: PropertyType) => {
    setFilters((prev) => {
      const exists = prev.propertyTypes.includes(type);
      return {
        ...prev,
        propertyTypes: exists
          ? prev.propertyTypes.filter((t) => t !== type)
          : [...prev.propertyTypes, type],
      };
    });
  };

  const toggleAmenity = (amenityId: string) => {
    setFilters((prev) => {
      const exists = prev.selectedAmenities.includes(amenityId);
      return {
        ...prev,
        selectedAmenities: exists
          ? prev.selectedAmenities.filter((a) => a !== amenityId)
          : [...prev.selectedAmenities, amenityId],
      };
    });
  };

  const setLocationPreset = (location: string) => {
    if (location === 'All Locations') {
      setFilters((prev) => ({ ...prev, searchLocation: '' }));
    } else {
      setFilters((prev) => ({ ...prev, searchLocation: location }));
    }
  };

  const setPricePreset = (min: number, max: number) => {
    setFilters((prev) => ({ ...prev, priceRange: [min, max] }));
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-5 sm:p-6 space-y-6">
      
      {/* Row 1: Primary Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        
        {/* Search Input */}
        <div className="lg:col-span-5 relative">
          <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1.5">
            1. Location / Keyword
          </label>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              id="input-search-location"
              value={filters.searchLocation}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, searchLocation: e.target.value }))
              }
              placeholder="Search city, neighborhood (e.g. Bandra, Indiranagar)..."
              className="w-full pl-10 pr-9 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:border-black focus:bg-white transition-all"
            />
            {filters.searchLocation && (
              <button
                onClick={() => setFilters((prev) => ({ ...prev, searchLocation: '' }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400 hover:text-black cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Price Slider */}
        <div className="lg:col-span-4">
          <div className="flex justify-between items-center mb-1.5">
            <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold">
              2. Monthly Rent Range
            </label>
            <span className="text-xs font-bold text-black bg-gray-100 px-2.5 py-0.5 rounded-md border border-gray-200 font-mono">
              ₹{filters.priceRange[0].toLocaleString('en-IN')} - ₹{filters.priceRange[1].toLocaleString('en-IN')}
            </span>
          </div>

          <div className="space-y-1">
            <input
              type="range"
              min={minPossiblePrice}
              max={maxPossiblePrice}
              step={1000}
              value={filters.priceRange[1]}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  priceRange: [prev.priceRange[0], Number(e.target.value)],
                }))
              }
              className="w-full accent-black h-1.5 bg-gray-200 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono font-medium text-gray-400">
              <span>Min: ₹{minPossiblePrice.toLocaleString('en-IN')}</span>
              <span>Max: ₹{maxPossiblePrice.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Sort & View Mode */}
        <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-3 pt-2 lg:pt-0 border-t lg:border-t-0 border-gray-100">
          
          <div className="flex-1 lg:flex-initial">
            <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1.5 lg:hidden">
              Sort By
            </label>
            <select
              id="select-sort-by"
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, sortBy: e.target.value as any }))
              }
              className="w-full lg:w-auto px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-800 focus:outline-none focus:border-black cursor-pointer"
            >
              <option value="featured">Featured First</option>
              <option value="most-viewed">Most Viewed First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="newest">Newest First</option>
            </select>
          </div>

          {/* Grid / List Mode */}
          <div className="flex items-center bg-gray-100 p-1 rounded-lg border border-gray-200">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white text-black shadow-2xs font-bold'
                  : 'text-gray-400 hover:text-black'
              }`}
              title="Grid View"
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white text-black shadow-2xs font-bold'
                  : 'text-gray-400 hover:text-black'
              }`}
              title="List View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>

      </div>

      {/* Row 2: Location Presets & Price Quick Filters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-100">
        
        {/* Quick Locations */}
        <div>
          <span className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-2">
            Quick Locations
          </span>
          <div className="flex flex-wrap gap-1.5">
            {POPULAR_LOCATIONS.slice(0, 6).map((loc) => {
              const isSelected =
                (loc === 'All Locations' && !filters.searchLocation) ||
                filters.searchLocation.toLowerCase() === loc.toLowerCase();
              return (
                <button
                  key={loc}
                  onClick={() => setLocationPreset(loc)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-black text-white font-semibold'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-black'
                  }`}
                >
                  {loc}
                </button>
              );
            })}
          </div>
        </div>

        {/* Price Presets */}
        <div>
          <span className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-2">
            Rent Presets
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setPricePreset(minPossiblePrice, 25000)}
              className="px-3 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-black cursor-pointer"
            >
              &lt; ₹25,000
            </button>
            <button
              onClick={() => setPricePreset(25000, 50000)}
              className="px-3 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-black cursor-pointer"
            >
              ₹25k – ₹50k
            </button>
            <button
              onClick={() => setPricePreset(50000, 80000)}
              className="px-3 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-black cursor-pointer"
            >
              ₹50k – ₹80k
            </button>
            <button
              onClick={() => setPricePreset(80000, maxPossiblePrice)}
              className="px-3 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-black cursor-pointer"
            >
              ₹80,000+
            </button>
          </div>
        </div>

      </div>

      {/* Row 3: Property Type Pills */}
      <div className="pt-4 border-t border-gray-100">
        <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-2">
          3. Property Type
        </label>
        <div className="flex flex-wrap gap-2">
          {PROPERTY_TYPES.map((type) => {
            const isSelected = filters.propertyTypes.includes(type);
            return (
              <button
                key={type}
                onClick={() => togglePropertyType(type)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-black text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {isSelected && <Check className="w-3.5 h-3.5" />}
                {type}
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 4: Amenities Checklist */}
      <div className="pt-4 border-t border-gray-100">
        <div className="flex items-center justify-between mb-2">
          <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold">
            4. Filter by Amenities
          </label>
          {filters.selectedAmenities.length > 0 && (
            <button
              onClick={() => setFilters((prev) => ({ ...prev, selectedAmenities: [] }))}
              className="text-xs text-black font-semibold underline hover:text-gray-600 cursor-pointer"
            >
              Clear selected ({filters.selectedAmenities.length})
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {(showMoreAmenities ? AMENITIES_LIST : AMENITIES_LIST.slice(0, 6)).map((item) => {
            const isChecked = filters.selectedAmenities.includes(item.id);
            return (
              <button
                key={item.id}
                onClick={() => toggleAmenity(item.id)}
                className={`flex items-center gap-2 p-2 rounded-lg text-xs font-medium border transition-all text-left cursor-pointer ${
                  isChecked
                    ? 'bg-black border-black text-white'
                    : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100 hover:border-gray-300'
                }`}
              >
                <div className={`p-1 rounded ${isChecked ? 'bg-gray-800 text-white' : 'bg-gray-200 text-gray-600'}`}>
                  {getAmenityIcon(item.icon)}
                </div>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <button
          onClick={() => setShowMoreAmenities(!showMoreAmenities)}
          className="mt-3 text-xs font-bold text-gray-500 hover:text-black flex items-center gap-1 cursor-pointer uppercase tracking-wider"
        >
          {showMoreAmenities ? (
            <>
              Show Fewer <ChevronUp className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              Show All {AMENITIES_LIST.length} Amenities <ChevronDown className="w-3.5 h-3.5" />
            </>
          )}
        </button>

      </div>

    </div>
  );
};
