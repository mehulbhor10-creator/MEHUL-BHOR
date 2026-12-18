import React from 'react';
import { Heart, ArrowLeft } from 'lucide-react';
import { Flat } from '../types';
import { FlatCard } from './FlatCard';

interface SavedFlatsViewProps {
  savedFlats: Flat[];
  savedFlatIds: string[];
  onToggleSave: (flatId: string) => void;
  onSelectFlat: (flat: Flat) => void;
  onBackToBrowse: () => void;
}

export const SavedFlatsView: React.FC<SavedFlatsViewProps> = ({
  savedFlats,
  savedFlatIds,
  onToggleSave,
  onSelectFlat,
  onBackToBrowse,
}) => {
  if (savedFlats.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center max-w-lg mx-auto my-8 space-y-4 shadow-xs">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center text-rose-500 mx-auto">
          <Heart className="w-8 h-8 fill-rose-500" />
        </div>

        <h3 className="text-xl font-black text-black">
          No Saved Flats Yet
        </h3>

        <p className="text-xs text-gray-500 max-w-sm mx-auto leading-relaxed">
          Click the heart icon on any flat card while browsing to save flats you like and compare them here.
        </p>

        <button
          onClick={onBackToBrowse}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-extrabold uppercase tracking-widest bg-black text-white hover:bg-gray-800 transition-colors shadow-xs cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Browse Available Flats
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-gray-200">
        <div>
          <h2 className="text-2xl font-black text-black flex items-center gap-2">
            <Heart className="w-6 h-6 text-rose-500 fill-rose-500" />
            Saved Flats ({savedFlats.length})
          </h2>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            Shortlisted properties saved for quick reference
          </p>
        </div>

        <button
          onClick={onBackToBrowse}
          className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-black bg-gray-100 hover:bg-gray-200 px-4 py-2 rounded-lg transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Browse
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {savedFlats.map((flat) => (
          <FlatCard
            key={flat.id}
            flat={flat}
            isSaved={true}
            onToggleSave={onToggleSave}
            onSelectFlat={onSelectFlat}
            viewMode="grid"
          />
        ))}
      </div>
    </div>
  );
};
