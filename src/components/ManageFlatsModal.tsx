import React, { useState } from 'react';
import { X, Trash2, Building2, MapPin, AlertTriangle, Search, CheckCircle2 } from 'lucide-react';
import { Flat } from '../types';

interface ManageFlatsModalProps {
  flats: Flat[];
  onClose: () => void;
  onDeleteFlat: (flatId: string) => void;
  ownerEmail?: string;
}

export const ManageFlatsModal: React.FC<ManageFlatsModalProps> = ({
  flats,
  onClose,
  onDeleteFlat,
  ownerEmail,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [flatToDelete, setFlatToDelete] = useState<Flat | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredFlats = flats.filter((flat) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      flat.title.toLowerCase().includes(q) ||
      flat.city.toLowerCase().includes(q) ||
      flat.neighborhood.toLowerCase().includes(q) ||
      flat.propertyType.toLowerCase().includes(q)
    );
  });

  const handleConfirmDelete = async () => {
    if (!flatToDelete) return;
    setIsDeleting(true);
    await onDeleteFlat(flatToDelete.id);
    setIsDeleting(false);
    setFlatToDelete(null);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-gray-200 overflow-hidden relative">
        
        {/* Header */}
        <div className="bg-black text-white p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/20 text-red-400 border border-red-500/30 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-white">Remove Flat Listings</h2>
                <span className="bg-red-500/20 text-red-300 border border-red-500/30 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider">
                  Flat Owner Only
                </span>
              </div>
              <p className="text-xs text-gray-300 mt-0.5 font-medium">
                Flat Owner Panel • Select any flat listing to permanently remove it from the system
              </p>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter listed flats by title, city (Mumbai, Bengaluru), BHK..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-black focus:outline-none focus:border-black"
            />
          </div>
        </div>

        {/* Flat Listings List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
          {filteredFlats.length > 0 ? (
            filteredFlats.map((flat) => {
              const isOwnerListing = ownerEmail && flat.host.email.toLowerCase() === ownerEmail.toLowerCase();
              return (
                <div
                  key={flat.id}
                  className="bg-white border border-gray-200 hover:border-gray-300 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all shadow-2xs"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={flat.images[0]}
                      alt={flat.title}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover shrink-0 border border-gray-200"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="bg-gray-100 text-black text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-md">
                          {flat.propertyType}
                        </span>
                        {isOwnerListing && (
                          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-bold px-1.5 py-0.2 rounded-md">
                            Your Listing
                          </span>
                        )}
                        <span className="text-[10px] text-gray-400 font-mono">
                          ID: {flat.id}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-black truncate mt-1">
                        {flat.title}
                      </h4>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3 h-3 text-gray-400 shrink-0" />
                        <span>{flat.neighborhood}, {flat.city}</span>
                        <span className="text-gray-300">•</span>
                        <span className="font-bold text-black font-mono">₹{flat.pricePerMonth.toLocaleString('en-IN')}/mo</span>
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setFlatToDelete(flat)}
                    className="self-end sm:self-center px-4 py-2 bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 hover:border-red-600 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 shadow-2xs"
                    title="Remove this flat listing"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Listing</span>
                  </button>
                </div>
              );
            })
          ) : (
            <div className="py-12 text-center text-gray-500">
              <Building2 className="w-10 h-10 mx-auto text-gray-300 mb-2" />
              <p className="text-xs font-semibold">No flats found matching your search.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between text-xs">
          <span className="text-gray-500 font-medium">
            Total active listings: <strong className="text-black font-mono">{flats.length}</strong>
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-black hover:bg-gray-800 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-colors cursor-pointer"
          >
            Close Panel
          </button>
        </div>

        {/* Confirmation Modal Overlay */}
        {flatToDelete && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>

              <div>
                <h3 className="text-lg font-black text-black">Remove Flat Listing?</h3>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  Are you sure you want to permanently delete this flat listing from Aashiyana? This cannot be undone.
                </p>
              </div>

              {/* Flat summary card */}
              <div className="bg-gray-50 rounded-xl p-3 border border-gray-200 text-left flex items-center gap-3">
                <img
                  src={flatToDelete.images[0]}
                  alt={flatToDelete.title}
                  className="w-14 h-14 rounded-lg object-cover border border-gray-200 shrink-0"
                />
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-black truncate">{flatToDelete.title}</h4>
                  <p className="text-[11px] text-gray-500 truncate">{flatToDelete.neighborhood}, {flatToDelete.city}</p>
                  <p className="text-xs font-black text-black font-mono">₹{flatToDelete.pricePerMonth.toLocaleString('en-IN')}/mo</p>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setFlatToDelete(null)}
                  disabled={isDeleting}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-md"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isDeleting ? 'Removing...' : 'Confirm Remove'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
