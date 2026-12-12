import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar,
  Check,
  Clock,
  Download,
  FileText,
  Luggage,
  MapPin,
  Printer,
  QrCode,
  ShieldCheck,
  Ticket,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  buildPrintableItineraryModel,
  buildStandalonePrintableHtml,
  downloadPrintableItineraryHtml,
  generatePrintableQrAssets,
  OFFLINE_PRINT_PRIVACY_NOTICE,
  PrintableQrAssetMap,
} from '../lib/itineraryPrintExport';
import {
  Destination,
  Expense,
  ItineraryItem,
  PackingItem,
  Place,
  SandboxReservation,
  Trip,
} from '../types/voyexa';

interface ItineraryPrintExportModalProps {
  isOpen: boolean;
  trip: Trip;
  destination: Destination | null;
  itineraryItems: ItineraryItem[];
  places: Place[];
  expenses: Expense[];
  packingItems: PackingItem[];
  reservations: SandboxReservation[];
  onClose: () => void;
  onToast: (message: string) => void;
}

const EMPTY_QR_ASSETS: PrintableQrAssetMap = {
  masterQrDataUrl: null,
  dayQrDataUrls: {},
  stopQrDataUrls: {},
};

export const ItineraryPrintExportModal: React.FC<ItineraryPrintExportModalProps> = ({
  isOpen,
  trip,
  destination,
  itineraryItems,
  places,
  expenses,
  packingItems,
  reservations,
  onClose,
  onToast,
}) => {
  const [includeDayQrs, setIncludeDayQrs] = useState(true);
  const [includeStopQrs, setIncludeStopQrs] = useState(true);
  const [includeBudget, setIncludeBudget] = useState(true);
  const [includePacking, setIncludePacking] = useState(true);
  const [includeReservations, setIncludeReservations] = useState(true);
  const [qrAssets, setQrAssets] = useState<PrintableQrAssetMap>(EMPTY_QR_ASSETS);
  const [qrLoading, setQrLoading] = useState(false);

  const model = useMemo(
    () =>
      buildPrintableItineraryModel({
        trip,
        destination,
        itineraryItems,
        places,
        expenses,
        packingItems,
        reservations,
      }),
    [trip, destination, itineraryItems, places, expenses, packingItems, reservations]
  );

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Generate offline QR code data URLs locally whenever modal opens or trip data changes
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setQrLoading(true);
    void generatePrintableQrAssets(model)
      .then((assets) => {
        if (!cancelled) {
          setQrAssets(assets);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrAssets(EMPTY_QR_ASSETS);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setQrLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, model]);

  // Clean up printing body class if modal unmounts mid-print
  useEffect(() => {
    return () => {
      document.body.classList.remove('voyexa-printing-itinerary');
    };
  }, []);

  if (!isOpen) return null;

  const handlePrintOrSavePdf = () => {
    const previousTitle = document.title;
    document.title = model.documentTitle;
    document.body.classList.add('voyexa-printing-itinerary');

    let restored = false;
    const restoreAfterPrint = () => {
      if (restored) return;
      restored = true;
      document.title = previousTitle;
      document.body.classList.remove('voyexa-printing-itinerary');
      window.removeEventListener('afterprint', restoreAfterPrint);
    };

    window.addEventListener('afterprint', restoreAfterPrint);
    window.setTimeout(() => {
      window.print();
      // Fallback restore in case a browser does not dispatch afterprint reliably
      window.setTimeout(restoreAfterPrint, 1200);
    }, 60);
  };

  const handleDownloadOfflineHtml = () => {
    const html = buildStandalonePrintableHtml(model, qrAssets, {
      includeDayQrs,
      includeStopQrs,
      includeBudget,
      includePacking,
      includeReservations,
    });
    downloadPrintableItineraryHtml(model.htmlFilename, html);
    onToast(`Downloaded offline itinerary (${model.htmlFilename}) with embedded QR codes.`);
  };

  const toggleOptions: Array<{
    id: string;
    label: string;
    checked: boolean;
    onChange: (next: boolean) => void;
    hidden?: boolean;
  }> = [
    {
      id: 'day-qrs',
      label: 'Per-Day Offline QRs',
      checked: includeDayQrs,
      onChange: setIncludeDayQrs,
    },
    {
      id: 'stop-qrs',
      label: 'Stop Map Geo QRs',
      checked: includeStopQrs,
      onChange: setIncludeStopQrs,
    },
    {
      id: 'budget',
      label: 'Budget Summary',
      checked: includeBudget,
      onChange: setIncludeBudget,
    },
    {
      id: 'packing',
      label: 'Packing Checklist',
      checked: includePacking,
      onChange: setIncludePacking,
      hidden: model.packingItems.length === 0,
    },
    {
      id: 'reservations',
      label: 'Sandbox Tickets',
      checked: includeReservations,
      onChange: setIncludeReservations,
      hidden: model.reservations.length === 0,
    },
  ];

  const mappedStopCount = model.days.reduce(
    (count, day) => count + day.stops.filter((s) => Boolean(s.geoQrPayload)).length,
    0
  );

  const modalContent = (
    <div
      id="voyexa-print-itinerary-root"
      role="dialog"
      aria-modal="true"
      aria-label={`Print and PDF export for ${model.tripName}`}
      className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/70 p-2 backdrop-blur-md sm:p-5"
    >
      <div className="voyexa-modal-panel voyexa-print-shell flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#00D4FF]/35 bg-[#F5F7FA] shadow-2xl dark:border-[#00D4FF]/30 dark:bg-[#0E2444]">
        {/* Interactive Modal Header (Hidden in Print / PDF) */}
        <div className="voyexa-no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 py-3.5 backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#0B1F3B]/90 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0B1F3B] text-[#00D4FF] ring-1 ring-[#00D4FF]/40">
              <Printer className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#00D4FF]">
                Print &amp; PDF Export · Offline QR Dossier
              </p>
              <h2 className="truncate font-display text-base font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA] sm:text-lg">
                {model.tripName}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadOfflineHtml}
              disabled={qrLoading}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0B1F3B] shadow-xs transition-all hover:border-[#0284C7]/50 hover:bg-slate-50 active:scale-95 disabled:opacity-50 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-[#F5F7FA] dark:hover:border-[#00D4FF]/50"
            >
              <Download className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
              <span>Download Offline HTML</span>
            </button>

            <button
              type="button"
              onClick={handlePrintOrSavePdf}
              disabled={qrLoading}
              className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#00D4FF] px-4 py-2 text-xs font-extrabold text-[#0B1F3B] shadow-sm transition-all hover:bg-[#38E1FF] active:scale-95 disabled:opacity-50"
            >
              <Printer className="h-4 w-4" />
              <span>Print / Save as PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close print preview"
              className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-all hover:bg-slate-100 hover:text-[#0B1F3B] active:scale-95 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-300 dark:hover:text-[#00D4FF]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Customization Toggle Bar (Hidden in Print / PDF) */}
        <div className="voyexa-no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-[#F5F7FA] px-4 py-2.5 dark:border-[#1E3A63] dark:bg-[#0E2444] sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            {toggleOptions
              .filter((opt) => !opt.hidden)
              .map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="switch"
                  aria-checked={opt.checked}
                  onClick={() => opt.onChange(!opt.checked)}
                  className={`voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                    opt.checked
                      ? 'border-[#0B1F3B] bg-[#0B1F3B] text-white dark:border-[#00D4FF] dark:bg-[#00D4FF]/15 dark:text-[#00D4FF]'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-[#1E3A63] dark:bg-[#112A4D] dark:text-slate-300'
                  }`}
                >
                  <Check
                    className={`h-3.5 w-3.5 ${
                      opt.checked ? 'text-[#00D4FF]' : 'opacity-30'
                    }`}
                  />
                  <span>{opt.label}</span>
                </button>
              ))}
          </div>

          <p className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
            <QrCode className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#00D4FF]" />
            <span>
              {1 + (includeDayQrs ? model.days.length : 0) + (includeStopQrs ? mappedStopCount : 0)}{' '}
              offline QR codes embedded
            </span>
          </p>
        </div>

        {/* Scrollable Paper Preview Container (Becomes full flowing document in @media print) */}
        <div className="voyexa-print-scroll flex-1 overflow-y-auto p-3 sm:p-6">
          <article
            id="voyexa-print-itinerary-sheet"
            className="mx-auto max-w-[820px] overflow-hidden rounded-2xl border border-slate-200 bg-white text-[#0B1F3B] shadow-md"
          >
            {/* Royal Navy Print Masthead */}
            <header className="voyexa-print-exact border-b-4 border-[#00D4FF] bg-[#0B1F3B] px-6 py-6 text-white sm:px-8">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#00D4FF]">
                    VOYEXA · OFFLINE TRAVEL ITINERARY
                  </p>
                  <h1 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                    {model.tripName}
                  </h1>
                  <p className="mt-1.5 text-sm font-medium text-slate-200">
                    {model.destinationLabel} · {model.departureDate} to {model.returnDate} ({model.durationDays}{' '}
                    {model.durationDays === 1 ? 'day' : 'days'})
                  </p>
                  <p className="mt-1 font-mono text-xs text-slate-300">
                    From {model.startingLocation} · {model.travellers}{' '}
                    {model.travellers === 1 ? 'traveller' : 'travellers'} · {model.purpose}
                  </p>
                </div>

                {/* Master Offline Trip QR Code */}
                <div className="shrink-0 self-start rounded-2xl bg-white p-2.5 text-center text-[#0B1F3B] shadow-sm sm:self-center">
                  {qrAssets.masterQrDataUrl ? (
                    <img
                      src={qrAssets.masterQrDataUrl}
                      alt={`Offline itinerary QR code for ${model.tripName}`}
                      width={116}
                      height={116}
                      className="mx-auto block h-[116px] w-[116px]"
                    />
                  ) : (
                    <div
                      aria-label="Generating offline QR code"
                      className="voyexa-skeleton mx-auto h-[116px] w-[116px] rounded-lg"
                    />
                  )}
                  <p className="mt-1.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#0B1F3B]">
                    Scan Offline Trip QR
                  </p>
                </div>
              </div>
            </header>

            {/* Editorial Sheet Body */}
            <div className="space-y-5 px-6 py-6 sm:px-8">
              {/* Overview Telemetry Strip */}
              <section
                aria-label="Trip summary"
                className="voyexa-print-card grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-[#F5F7FA] p-4 sm:grid-cols-4"
              >
                <div>
                  <p className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <Calendar className="h-3 w-3 text-[#0284C7]" />
                    Dates
                  </p>
                  <p className="mt-1 font-mono text-xs font-bold tabular-nums text-[#0B1F3B]">
                    {model.departureDate} → {model.returnDate}
                  </p>
                </div>
                <div>
                  <p className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <MapPin className="h-3 w-3 text-[#0284C7]" />
                    Scheduled Stops
                  </p>
                  <p className="mt-1 font-mono text-xs font-bold tabular-nums text-[#0B1F3B]">
                    {model.totalStops} {model.totalStops === 1 ? 'stop' : 'stops'}
                  </p>
                </div>
                <div>
                  <p className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <Users className="h-3 w-3 text-[#0284C7]" />
                    Party &amp; Tier
                  </p>
                  <p className="mt-1 font-mono text-xs font-bold text-[#0B1F3B]">
                    {model.travellers} · {model.budgetTier}
                  </p>
                </div>
                <div>
                  <p className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <QrCode className="h-3 w-3 text-[#0284C7]" />
                    Offline Viewing
                  </p>
                  <p className="mt-1 font-mono text-xs font-bold text-[#0B1F3B]">
                    No Internet Needed
                  </p>
                </div>
              </section>

              {model.tripNotes && (
                <section className="voyexa-print-card rounded-xl border border-slate-200 bg-white p-4">
                  <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#0B1F3B]">
                    <FileText className="h-4 w-4 text-[#0284C7]" />
                    Trip Notes
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                    {model.tripNotes}
                  </p>
                </section>
              )}

              {/* Day-by-Day Editorial Itinerary */}
              <div className="space-y-4">
                {model.days.map((day) => {
                  const dayQrSrc = qrAssets.dayQrDataUrls[day.dayNumber];
                  return (
                    <section
                      key={day.dayNumber}
                      className="voyexa-print-day rounded-2xl border border-slate-200 bg-white p-5"
                    >
                      <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
                        <div>
                          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#0284C7]">
                            DAY {day.dayNumber} · {day.isoDate}
                          </p>
                          <h3 className="mt-0.5 font-display text-lg font-extrabold text-[#0B1F3B]">
                            {day.formattedDate}
                          </h3>
                        </div>

                        {includeDayQrs && (
                          <div className="shrink-0 text-center">
                            {dayQrSrc ? (
                              <img
                                src={dayQrSrc}
                                alt={`Offline schedule QR code for Day ${day.dayNumber}`}
                                width={74}
                                height={74}
                                className="mx-auto block h-[74px] w-[74px] rounded-lg border border-slate-200 p-1"
                              />
                            ) : (
                              <div className="voyexa-skeleton mx-auto h-[74px] w-[74px] rounded-lg" />
                            )}
                            <p className="mt-1 font-mono text-[9px] font-bold uppercase tracking-wider text-slate-500">
                              Day {day.dayNumber} Offline QR
                            </p>
                          </div>
                        )}
                      </div>

                      {day.stops.length === 0 ? (
                        <p className="mt-3 text-xs italic text-slate-500">
                          Open exploration day — no scheduled stops yet.
                        </p>
                      ) : (
                        <div className="mt-3 divide-y divide-dashed divide-slate-200">
                          {day.stops.map((stop) => {
                            const stopQrSrc = qrAssets.stopQrDataUrls[stop.id];
                            return (
                              <div
                                key={stop.id}
                                className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-0"
                              >
                                <div className="flex min-w-0 flex-1 items-start gap-3">
                                  <div className="w-14 shrink-0 pt-0.5">
                                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums text-[#0284C7]">
                                      <Clock className="h-3 w-3 shrink-0" />
                                      {stop.startTime}
                                    </span>
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h4 className="font-display text-sm font-bold text-[#0B1F3B]">
                                        {stop.title}
                                      </h4>
                                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                                        {stop.itemType}
                                      </span>
                                    </div>

                                    {stop.address && (
                                      <p className="mt-1 text-xs text-slate-600">
                                        {stop.address}
                                        {stop.openingHours ? ` · ${stop.openingHours}` : ''}
                                      </p>
                                    )}

                                    {stop.notes && (
                                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                        {stop.notes}
                                      </p>
                                    )}

                                    {typeof stop.latitude === 'number' &&
                                      typeof stop.longitude === 'number' && (
                                        <p className="mt-1 font-mono text-[10px] tabular-nums text-slate-400">
                                          GPS: {stop.latitude.toFixed(4)}, {stop.longitude.toFixed(4)}
                                        </p>
                                      )}
                                  </div>
                                </div>

                                {includeStopQrs && stop.geoQrPayload && (
                                  <div className="shrink-0 text-center">
                                    {stopQrSrc ? (
                                      <img
                                        src={stopQrSrc}
                                        alt={`Offline map geo QR for ${stop.title}`}
                                        width={56}
                                        height={56}
                                        className="mx-auto block h-[56px] w-[56px] rounded-md border border-slate-200 p-0.5"
                                      />
                                    ) : (
                                      <div className="voyexa-skeleton mx-auto h-[56px] w-[56px] rounded-md" />
                                    )}
                                    <p className="mt-0.5 font-mono text-[8px] font-bold uppercase text-slate-500">
                                      Geo QR
                                    </p>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>

              {/* Optional Budget Summary */}
              {includeBudget && (
                <section className="voyexa-print-card rounded-2xl border border-slate-200 bg-[#F5F7FA] p-5">
                  <h3 className="flex items-center gap-2 font-display text-sm font-extrabold text-[#0B1F3B]">
                    <Wallet className="h-4 w-4 text-[#0284C7]" />
                    Budget Summary ({model.currency})
                  </h3>
                  <div className="mt-3 grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Planned Cap
                      </p>
                      <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[#0B1F3B]">
                        {model.currency} {model.budgetLimit.toFixed(2)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Logged Spend
                      </p>
                      <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[#0B1F3B]">
                        {model.currency} {model.totalSpent.toFixed(2)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Remaining
                      </p>
                      <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[#0284C7]">
                        {model.currency} {Math.max(0, model.budgetLimit - model.totalSpent).toFixed(2)}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* Optional Packing Checklist */}
              {includePacking && model.packingItems.length > 0 && (
                <section className="voyexa-print-card rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-display text-sm font-extrabold text-[#0B1F3B]">
                      <Luggage className="h-4 w-4 text-[#0284C7]" />
                      Packing Checklist
                    </h3>
                    <span className="font-mono text-xs font-semibold tabular-nums text-slate-500">
                      {model.packingItems.filter((i) => i.packed).length}/{model.packingItems.length} packed
                    </span>
                  </div>
                  <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {model.packingItems.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center gap-2 text-xs text-slate-700"
                      >
                        <span
                          aria-hidden="true"
                          className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border font-mono text-[10px] font-bold ${
                            item.packed
                              ? 'border-[#0B1F3B] bg-[#0B1F3B] text-[#00D4FF]'
                              : 'border-slate-300 bg-white text-transparent'
                          }`}
                        >
                          ✓
                        </span>
                        <span className={item.packed ? 'line-through text-slate-400' : ''}>
                          {item.name}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          ({item.category})
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Optional Sandbox Reservations */}
              {includeReservations && model.reservations.length > 0 && (
                <section className="voyexa-print-card rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-display text-sm font-extrabold text-[#0B1F3B]">
                      <Ticket className="h-4 w-4 text-[#0284C7]" />
                      Sandbox Reservations
                    </h3>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-700">
                      Simulated Only · $0.00 · DEC-17
                    </span>
                  </div>
                  <div className="mt-3 divide-y divide-dashed divide-slate-200">
                    {model.reservations.map((res) => (
                      <div
                        key={res.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs first:pt-0 last:pb-0"
                      >
                        <div>
                          <p className="font-bold text-[#0B1F3B]">
                            {res.placeName}{' '}
                            <span className="font-normal text-slate-500">
                              ({res.placeCategory})
                            </span>
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">{res.address}</p>
                        </div>
                        <div className="text-right font-mono text-[11px] tabular-nums text-slate-600">
                          <p className="font-bold text-[#0B1F3B]">
                            {res.requestedDate} · {res.requestedTime}
                          </p>
                          <p>
                            REF {res.referenceCode} · Party {res.partySize}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Editorial Print Footer */}
            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-[#F5F7FA] px-6 py-3.5 text-[11px] text-slate-500 sm:px-8">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
                {OFFLINE_PRINT_PRIVACY_NOTICE}
              </span>
              <span className="font-mono tabular-nums">
                Exported {model.generatedAtIso}
              </span>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
};
