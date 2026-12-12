import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  CloudSun,
  Luggage,
  Plus,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import {
  PackingCategory,
  PackingItem,
  PackingListMeta,
  WeatherSnapshot,
} from '../types/voyexa';
import { PackingListSkeleton } from './SkeletonLoader';

const PACKING_CATEGORIES: PackingCategory[] = [
  'Clothing',
  'Gear',
  'Documents',
  'Toiletries',
  'Essentials',
];

interface TripPackingPanelProps {
  tripId: string;
  destinationName: string;
  items: PackingItem[];
  meta?: PackingListMeta;
  weather?: WeatherSnapshot;
  loading: boolean;
  error: string | null;
  onGeneratePackingList: () => Promise<void>;
  onToggleItem: (itemId: string) => void;
  onAddManualItem: (item: PackingItem) => void;
  onDeleteItem: (itemId: string) => void;
  onClearPackedToggle: (packed: boolean) => void;
}

export const TripPackingPanel: React.FC<TripPackingPanelProps> = ({
  tripId,
  destinationName,
  items,
  meta,
  weather,
  loading,
  error,
  onGeneratePackingList,
  onToggleItem,
  onAddManualItem,
  onDeleteItem,
  onClearPackedToggle,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | PackingCategory>('All');
  const [manualName, setManualName] = useState('');
  const [manualCategory, setManualCategory] = useState<PackingCategory>('Essentials');
  const [manualQty, setManualQty] = useState(1);

  const packedCount = useMemo(() => items.filter((i) => i.packed).length, [items]);
  const progressPercent = items.length > 0 ? Math.round((packedCount / items.length) * 100) : 0;

  const groupedItems = useMemo(() => {
    const filtered =
      selectedCategory === 'All'
        ? items
        : items.filter((item) => item.category === selectedCategory);

    const groups: Array<{ category: PackingCategory; list: PackingItem[] }> = [];
    for (const cat of PACKING_CATEGORIES) {
      const list = filtered.filter((item) => item.category === cat);
      if (list.length > 0) {
        groups.push({ category: cat, list });
      }
    }
    return groups;
  }, [items, selectedCategory]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = manualName.trim();
    if (!trimmed) return;
    onAddManualItem({
      id: `pack-manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tripId,
      category: manualCategory,
      name: trimmed.slice(0, 120),
      quantity: Math.max(1, Math.min(20, Math.round(manualQty) || 1)),
      packed: false,
      source: 'Manual',
    });
    setManualName('');
    setManualQty(1);
  };

  return (
    <section
      aria-label="Trip Packing Checklist"
      className="voyexa-royal-card rounded-2xl p-6"
    >
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 dark:border-[#1E3A63] pb-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0284C7] dark:text-[#00D4FF]">
              <Luggage className="h-3.5 w-3.5" />
              Packing Checklist
            </span>
            {meta && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
                  {meta.source}
                </span>
              </>
            )}
            {weather && typeof weather.temperatureC === 'number' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <CloudSun className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
                  {Math.round(weather.temperatureC)}°C cached
                </span>
              </>
            )}
          </div>
          <h3 className="mt-1 font-display text-base font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            Before Travelling — {destinationName}
          </h3>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {items.length > 0 && (
            <span className="font-mono text-xs font-semibold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
              {packedCount}/{items.length} packed ({progressPercent}%)
            </span>
          )}
          <button
            type="button"
            onClick={onGeneratePackingList}
            disabled={loading}
            className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-slate-300/80 dark:border-[#274878] bg-[#F5F7FA] dark:bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-[#0B1F3B] dark:text-[#F5F7FA] transition-all hover:bg-slate-100 active:scale-95 dark:hover:bg-[#183864] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
            {loading
              ? 'Generating Packing List...'
              : items.length > 0
              ? 'Refresh AI Packing List'
              : 'Generate Packing List'}
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      {items.length > 0 && (
        <div className="mt-3">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#0B1F3B]">
            <div
              className="h-full rounded-full bg-[#00D4FF] transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Saved locally to IndexedDB for offline packing</span>
            <div className="flex items-center gap-3">
              {packedCount < items.length && (
                <button
                  type="button"
                  onClick={() => onClearPackedToggle(true)}
                  className="min-h-[36px] font-semibold text-[#0284C7] dark:text-[#00D4FF] hover:underline"
                >
                  Mark all packed
                </button>
              )}
              {packedCount > 0 && (
                <button
                  type="button"
                  onClick={() => onClearPackedToggle(false)}
                  className="min-h-[36px] font-medium text-slate-500 dark:text-slate-300 hover:underline"
                >
                  Uncheck all
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AI Summary & Honest Disclaimer */}
      {meta && (
        <div className="mt-4 space-y-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A63] bg-[#F5F7FA] dark:bg-[#0B1F3B] p-3.5 text-xs">
          <p className="font-medium leading-relaxed text-[#0B1F3B] dark:text-[#F5F7FA]">
            <span className="font-semibold text-[#0284C7] dark:text-[#00D4FF]">AI Suggestion:</span>{' '}
            {meta.summary}
          </p>
          <p className="leading-relaxed text-slate-600 dark:text-slate-300">
            {meta.disclaimer}
          </p>
        </div>
      )}

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 dark:bg-red-950/40 p-3 text-xs font-medium text-red-700 dark:text-red-300">
          {error}
        </p>
      )}

      {/* Category Filter Controls */}
      {items.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {(['All', ...PACKING_CATEGORIES] as const).map((cat) => {
            const count =
              cat === 'All' ? items.length : items.filter((i) => i.category === cat).length;
            if (cat !== 'All' && count === 0) return null;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[38px] touch-manipulation rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0B1F3B] text-white dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                    : 'border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#0B1F3B] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#183864]'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Shimmering Skeleton, Empty State, or Categorized Checklist */}
      {loading ? (
        <PackingListSkeleton />
      ) : items.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 dark:border-[#274878] bg-[#F5F7FA]/70 dark:bg-[#0B1F3B]/60 p-6 text-center">
          <p className="text-sm font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
            No packing items yet for {destinationName}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Generate a weather-aware AI Suggestion checklist above or add your own custom gear items below. All checkboxes work 100% offline.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-5">
          {groupedItems.map(({ category, list }) => (
            <div key={category}>
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1E3A63] pb-1.5">
                <h4 className="font-display text-xs font-bold tracking-wide text-[#0B1F3B] dark:text-[#F5F7FA]">
                  {category}
                </h4>
                <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  {list.filter((i) => i.packed).length}/{list.length} packed
                </span>
              </div>

              <ul className="mt-2 divide-y divide-slate-100 dark:divide-[#1E3A63]">
                {list.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-1.5"
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={item.packed}
                      onClick={() => onToggleItem(item.id)}
                      className="voyexa-tap flex min-h-[44px] min-w-0 flex-1 touch-manipulation items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors duration-150 hover:bg-[#F5F7FA] dark:hover:bg-[#0B1F3B]"
                    >
                      <span
                        key={item.packed ? 'packed' : 'unpacked'}
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors duration-200 ${
                          item.packed
                            ? 'voyexa-check-box border-[#0284C7] bg-[#0284C7] text-white dark:border-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#0B1F3B]'
                            : 'border-slate-300 dark:border-[#3A5F94] bg-white dark:bg-[#0B1F3B]'
                        }`}
                      >
                        {item.packed ? (
                          <svg
                            viewBox="0 0 16 16"
                            fill="none"
                            aria-hidden="true"
                            className="h-3.5 w-3.5"
                          >
                            <path
                              d="M3.25 8.5L6.5 11.75L12.75 4.75"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="voyexa-check-stroke"
                            />
                          </svg>
                        ) : (
                          <Square className="h-3 w-3 opacity-0" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`break-words text-sm font-medium transition-colors duration-200 ${
                            item.packed
                              ? 'text-slate-400 line-through dark:text-slate-500'
                              : 'text-[#0B1F3B] dark:text-[#F5F7FA]'
                          }`}
                        >
                          {item.name}
                        </p>
                        <p className="mt-0.5 break-words text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono tabular-nums">Qty {item.quantity}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{item.source}</span>
                          {item.note ? (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>{item.note}</span>
                            </>
                          ) : null}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* Add Manual Packing Item Form */}
      <form
        onSubmit={handleAddSubmit}
        className="mt-5 grid gap-2.5 border-t border-slate-100 dark:border-[#1E3A63] pt-4 sm:grid-cols-12"
      >
        <input
          type="text"
          value={manualName}
          onChange={(e) => setManualName(e.target.value)}
          placeholder="Add custom packing item (e.g., Universal power adapter)"
          maxLength={120}
          className="min-h-[44px] rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#0B1F3B] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA] sm:col-span-5"
        />
        <select
          aria-label="Packing item category"
          value={manualCategory}
          onChange={(e) => setManualCategory(e.target.value as PackingCategory)}
          className="min-h-[44px] rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#0B1F3B] px-3 py-2 text-sm text-[#0B1F3B] dark:text-[#F5F7FA] sm:col-span-3"
        >
          {PACKING_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          max={20}
          aria-label="Quantity"
          value={manualQty}
          onChange={(e) => setManualQty(Number(e.target.value))}
          className="min-h-[44px] rounded-lg border border-slate-200 dark:border-[#1E3A63] bg-white dark:bg-[#0B1F3B] px-3 py-2 font-mono text-sm tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA] sm:col-span-2"
        />
        <button
          type="submit"
          className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#33DDFF] sm:col-span-2"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
      </form>

      {/* Non-intrusive governance footer note */}
      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
        <CheckSquare className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#00D4FF]" />
        Always verify destination customs regulations, airline weight limits, and personal essentials before travel.
      </p>
    </section>
  );
};
