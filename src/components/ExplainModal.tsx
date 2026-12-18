import React from 'react';
import { X, HelpCircle, Code2, CheckCircle2 } from 'lucide-react';

interface ExplainModalProps {
  onClose: () => void;
}

export const ExplainModal: React.FC<ExplainModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200 p-6 space-y-6 relative">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-black text-white flex items-center justify-center font-bold">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-black">How This Website Works</h2>
              <p className="text-xs text-gray-400">Simple explanation guide to help you explain the project logic</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full bg-gray-100 hover:bg-black hover:text-white text-gray-700 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Overview */}
        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-widest text-black flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-black" />
            1. Core Architecture (Simple & Usable)
          </h3>
          <p className="text-xs text-gray-600 leading-relaxed font-medium">
            This flat rental application allows users to search and filter flat listings in real time. It uses standard React hooks (<code className="bg-gray-200 px-1 py-0.5 rounded text-black font-mono">useState</code> and <code className="bg-gray-200 px-1 py-0.5 rounded text-black font-mono">useMemo</code>) so filtering is instantaneous, smooth, and very easy to explain!
          </p>
        </div>

        {/* 3 Main Filters Detailed Breakdown */}
        <div className="space-y-4">
          <h3 className="text-[10px] uppercase tracking-widest text-gray-400 font-bold flex items-center gap-2">
            <Code2 className="w-4 h-4 text-black" />
            The 3 Core Filters & Their Code Logic
          </h3>

          {/* Location Filter Explanation */}
          <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-black flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-black text-white text-[10px] font-extrabold flex items-center justify-center">A</span>
                Location Search Filter
              </span>
              <span className="text-[10px] font-mono text-gray-400">Substring Match</span>
            </div>
            <p className="text-xs text-gray-600 font-medium">
              When the user types in the search box or clicks a location preset (e.g. "Bandra" or "Bengaluru"), the app checks if the search string is contained inside the flat's <strong>city</strong>, <strong>neighborhood</strong>, or <strong>title</strong>.
            </p>
            <pre className="bg-black text-gray-200 text-[11px] p-3 rounded-lg overflow-x-auto font-mono">
              {`const matchesLocation = 
  flat.city.toLowerCase().includes(search.toLowerCase()) ||
  flat.neighborhood.toLowerCase().includes(search.toLowerCase()) ||
  flat.title.toLowerCase().includes(search.toLowerCase());`}
            </pre>
          </div>

          {/* Price Range Filter Explanation */}
          <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-black flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-black text-white text-[10px] font-extrabold flex items-center justify-center">B</span>
                Price Range Filter
              </span>
              <span className="text-[10px] font-mono text-gray-400">Numeric Range Check</span>
            </div>
            <p className="text-xs text-gray-600 font-medium">
              When the price slider or quick price buttons are used, it checks if the monthly rent falls between the minimum price (<code className="bg-gray-100 px-1 py-0.5 rounded font-mono">priceRange[0]</code>) and maximum price (<code className="bg-gray-100 px-1 py-0.5 rounded font-mono">priceRange[1]</code>).
            </p>
            <pre className="bg-black text-gray-200 text-[11px] p-3 rounded-lg overflow-x-auto font-mono">
              {`const matchesPrice = 
  flat.pricePerMonth >= priceRange[0] && 
  flat.pricePerMonth <= priceRange[1];`}
            </pre>
          </div>

          {/* Amenities Checklist Filter Explanation */}
          <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-black flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-black text-white text-[10px] font-extrabold flex items-center justify-center">C</span>
                Amenities Filter
              </span>
              <span className="text-[10px] font-mono text-gray-400">Array Subset Check</span>
            </div>
            <p className="text-xs text-gray-600 font-medium">
              When amenities (e.g. WiFi, Parking, Balcony) are checked, the app ensures that the flat contains <strong>EVERY</strong> selected amenity using <code className="bg-gray-100 px-1 py-0.5 rounded font-mono">every()</code>.
            </p>
            <pre className="bg-black text-gray-200 text-[11px] p-3 rounded-lg overflow-x-auto font-mono">
              {`const matchesAmenities = selectedAmenities.every(
  amenity => flat.amenities.includes(amenity)
);`}
            </pre>
          </div>

        </div>

        {/* Presentation Tips */}
        <div className="bg-gray-100 border border-gray-200 p-4 rounded-xl space-y-2 text-xs">
          <h4 className="font-extrabold text-black uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            Quick Presentation Tip
          </h4>
          <p className="text-gray-700 font-medium">
            During your demonstration:
          </p>
          <ul className="list-disc pl-4 space-y-1 text-gray-700 font-medium">
            <li>Type <strong>"Indiranagar"</strong> or <strong>"Mumbai"</strong> in location search to show location filtering.</li>
            <li>Drag the <strong>Price Range slider</strong> to show instant price updates.</li>
            <li>Check <strong>"WiFi" + "Balcony"</strong> to show multi-amenity filtering.</li>
            <li>Click the <strong>Heart Icon</strong> to demonstrate saving flats to your shortlist!</li>
          </ul>
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 bg-black hover:bg-gray-800 text-white font-extrabold rounded-lg text-xs uppercase tracking-widest transition-colors cursor-pointer"
        >
          Got It, Back to App
        </button>

      </div>
    </div>
  );
};
