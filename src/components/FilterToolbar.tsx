import React from 'react';
import { LayoutGrid, List, Bookmark, RotateCcw, X, Layers } from 'lucide-react';
import { PartFilter, ViewMode } from '../types/dictionary';

interface FilterToolbarProps {
  partFilter: PartFilter;
  onPartFilterChange: (part: PartFilter) => void;
  selectedRootGroup: string;
  onRootGroupChange: (group: string) => void;
  rootGroupList: string[];
  savedOnly: boolean;
  onToggleSavedOnly: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  totalFiltered: number;
  totalEntries: number;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  partCounts: { part1: number; part2: number };
}

export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  partFilter,
  onPartFilterChange,
  selectedRootGroup,
  onRootGroupChange,
  rootGroupList,
  savedOnly,
  onToggleSavedOnly,
  viewMode,
  onViewModeChange,
  totalFiltered,
  totalEntries,
  hasActiveFilters,
  onResetFilters,
  partCounts,
}) => {
  return (
    <div className="w-full max-w-full min-w-0 box-border bg-white/80 dark:bg-[#0c241b]/80 backdrop-blur-xs rounded-xl border border-emerald-100 dark:border-emerald-900/60 p-3 sm:p-4 shadow-xs space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 w-full min-w-0">
        {/* Left: Bagian Filter (Segmented control) */}
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto min-w-0">
          <span className="text-xs font-semibold text-stone-500 dark:text-stone-400 mr-1 hidden sm:inline shrink-0">
            Bagian Arsip:
          </span>

          <div className="flex flex-wrap justify-center sm:inline-flex gap-1 p-1 bg-stone-100 dark:bg-[#071913] rounded-lg border border-stone-200 dark:border-emerald-950 w-full sm:w-auto max-w-full min-w-0">
            <button
              onClick={() => onPartFilterChange('all')}
              className={`px-2.5 sm:px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer whitespace-nowrap ${
                partFilter === 'all'
                  ? 'bg-white dark:bg-emerald-800 text-emerald-900 dark:text-emerald-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-300 hover:text-emerald-700'
              }`}
            >
              Semua Bagian
            </button>
            <button
              onClick={() => onPartFilterChange(1)}
              className={`px-2.5 sm:px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer whitespace-nowrap ${
                partFilter === 1
                  ? 'bg-white dark:bg-emerald-800 text-emerald-900 dark:text-emerald-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-300 hover:text-emerald-700'
              }`}
            >
              Bagian 1 (A–M)
              <span className="ml-1 opacity-70 font-mono text-[10px] tabular-nums">
                ({partCounts.part1.toLocaleString('id-ID')})
              </span>
            </button>
            <button
              onClick={() => onPartFilterChange(2)}
              className={`px-2.5 sm:px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer whitespace-nowrap ${
                partFilter === 2
                  ? 'bg-white dark:bg-emerald-800 text-emerald-900 dark:text-emerald-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-300 hover:text-emerald-700'
              }`}
            >
              Bagian 2 (N–Y)
              <span className="ml-1 opacity-70 font-mono text-[10px] tabular-nums">
                ({partCounts.part2.toLocaleString('id-ID')})
              </span>
            </button>
          </div>

          {/* Root Group Filter Dropdown */}
          <div className="relative inline-flex items-center w-full sm:w-auto min-w-0">
            <Layers className="w-3.5 h-3.5 text-stone-400 dark:text-stone-500 absolute left-2.5 pointer-events-none" />
            <select
              value={selectedRootGroup}
              onChange={(e) => onRootGroupChange(e.target.value)}
              className="w-full sm:w-auto sm:max-w-[210px] pl-8 pr-7 py-1.5 text-xs font-medium bg-stone-50 dark:bg-[#071913] text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-emerald-950 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-emerald-500 cursor-pointer truncate"
              title="Filter menurut Rumpun Akar Kata (Dhātu)"
            >
              <option value="">Semua Rumpun Akar Kata ({rootGroupList.length})</option>
              {rootGroupList.map((group) => (
                <option key={group} value={group}>
                  Rumpun: {group}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Right: Saved toggle, view mode, reset */}
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 w-full lg:w-auto min-w-0">
          {/* Saved words filter tab */}
          <button
            onClick={onToggleSavedOnly}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              savedOnly
                ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 border-amber-300 dark:border-amber-700'
                : 'bg-stone-50 dark:bg-[#071913] text-stone-600 dark:text-stone-300 border-stone-200 dark:border-emerald-950 hover:border-emerald-300'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${savedOnly ? 'fill-current text-amber-600 dark:text-amber-400' : 'text-stone-400'}`} />
            <span>Kata Tersimpan</span>
          </button>

          {/* View Mode Toggle */}
          <div className="inline-flex p-1 bg-stone-100 dark:bg-[#071913] rounded-lg border border-stone-200 dark:border-emerald-950">
            <button
              onClick={() => onViewModeChange('cards')}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-emerald-800 text-emerald-800 dark:text-emerald-100 shadow-xs'
                  : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
              }`}
              title="Tampilan Kartu Lengkap"
              aria-label="Tampilan Kartu"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => onViewModeChange('compact')}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'compact'
                  ? 'bg-white dark:bg-emerald-800 text-emerald-800 dark:text-emerald-100 shadow-xs'
                  : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
              }`}
              title="Tampilan Daftar Ringkas"
              aria-label="Tampilan Daftar Ringkas"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          {/* Reset Filters button */}
          {hasActiveFilters && (
            <button
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 rounded-lg border border-rose-200 dark:border-rose-900/50 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Filter Tags Bar */}
      {(selectedRootGroup || savedOnly) && (
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100 dark:border-emerald-950/60 text-xs text-stone-600 dark:text-stone-400">
          <span className="font-medium">Filter Aktif:</span>

          {selectedRootGroup && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800">
              <span>Rumpun: <strong>{selectedRootGroup}</strong></span>
              <button
                onClick={() => onRootGroupChange('')}
                className="hover:text-amber-950 dark:hover:text-amber-100 cursor-pointer ml-1"
                aria-label="Hapus filter rumpun"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}

          {savedOnly && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800">
              <span>Hanya Kata Tersimpan</span>
              <button
                onClick={onToggleSavedOnly}
                className="hover:text-amber-950 dark:hover:text-amber-100 cursor-pointer ml-1"
                aria-label="Hapus filter kata tersimpan"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}

          <span className="text-stone-400">·</span>
          <span className="text-stone-500 font-mono tabular-nums">
            Menampilkan {totalFiltered.toLocaleString('id-ID')} kosakata
          </span>
        </div>
      )}
    </div>
  );
};
