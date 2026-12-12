import React, { useState } from 'react';
import { Bell, BellOff, BellRing, Edit3, Plus, Trash2 } from 'lucide-react';
import { formatAlertRate } from '../lib/currencyAlerts';
import { convertCurrencyAmount } from '../lib/fx';
import { CurrencyRateAlert, FxRatesSnapshot } from '../types/voyexa';
import { CurrencyRateAlertModal } from './CurrencyRateAlertModal';

interface ManageCurrencyAlertsCardProps {
  alerts: CurrencyRateAlert[];
  fxRates: FxRatesSnapshot;
  defaultFromCurrency: string;
  isCloudSignedIn: boolean;
  onSaveAlert: (params: {
    fromCurrency: string;
    toCurrency: string;
    targetRate: number;
    existingId?: string;
    active?: boolean;
  }) => void;
  onToggleAlertActive: (alertId: string) => void;
  onDeleteAlert: (alertId: string) => void;
}

export const ManageCurrencyAlertsCard: React.FC<ManageCurrencyAlertsCardProps> = ({
  alerts,
  fxRates,
  defaultFromCurrency,
  isCloudSignedIn,
  onSaveAlert,
  onToggleAlertActive,
  onDeleteAlert,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAlert, setEditingAlert] = useState<CurrencyRateAlert | null>(null);

  const openCreateModal = () => {
    setEditingAlert(null);
    setModalOpen(true);
  };

  const openEditModal = (alert: CurrencyRateAlert) => {
    setEditingAlert(alert);
    setModalOpen(true);
  };

  const activeCount = alerts.filter((a) => a.active).length;

  return (
    <section
      aria-label="Manage Currency Rate Alerts"
      className="voyexa-royal-card rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[#0B1F3B] dark:text-[#F5F7FA]">
            <BellRing className="h-4 w-4 text-[#0284C7] dark:text-[#00D4FF]" />
            Manage Alerts — Smart Currency Targets
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Track target exchange rates offline in IndexedDB
            {isCloudSignedIn ? ' and synced privately to your cloud account' : ''} ($0.00). Alerts
            trigger automatically whenever cached or refreshed FX rates reach your target.
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-[#0284C7] dark:text-[#00D4FF]">
            {activeCount} active · {alerts.length} total · Baseline {fxRates.date}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="voyexa-tap inline-flex min-h-[44px] shrink-0 touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
        >
          <Plus className="h-4 w-4" />
          New Rate Alert
        </button>
      </div>

      {alerts.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-[#F5F7FA]/80 px-4 py-5 text-center dark:border-[#1E3A63] dark:bg-[#0B1F3B]/60">
          <p className="text-sm font-semibold text-[#0B1F3B] dark:text-[#F5F7FA]">
            No currency rate alerts yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Set a target like “1 USD reaches 150 JPY” from the Home currency converter or tap New Rate Alert above.
          </p>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-white/75 dark:divide-[#1E3A63] dark:border-[#1E3A63] dark:bg-[#0B1F3B]/70">
          {alerts.map((alert) => {
            const { unitRate } = convertCurrencyAmount(
              1,
              alert.fromCurrency,
              alert.toCurrency,
              fxRates
            );
            const isMet = alert.active && unitRate >= alert.targetRate;

            return (
              <li
                key={alert.id}
                className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold tabular-nums text-[#0B1F3B] dark:text-[#F5F7FA]">
                      1 {alert.fromCurrency} ≥ {formatAlertRate(alert.targetRate)} {alert.toCurrency}
                    </span>
                    <span
                      className={`font-mono text-xs font-semibold ${
                        !alert.active
                          ? 'text-slate-400 dark:text-slate-500'
                          : isMet
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-[#0284C7] dark:text-[#00D4FF]'
                      }`}
                    >
                      · {!alert.active ? 'Paused' : isMet ? 'Target reached' : 'Watching'}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    Current: 1 {alert.fromCurrency} = {formatAlertRate(unitRate)} {alert.toCurrency}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleAlertActive(alert.id)}
                    aria-label={alert.active ? 'Pause rate alert' : 'Resume rate alert'}
                    title={alert.active ? 'Pause alert' : 'Resume alert'}
                    className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200/80 bg-[#F5F7FA] text-slate-700 transition-all hover:border-[#0284C7] hover:text-[#0284C7] active:scale-95 dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-slate-200 dark:hover:border-[#00D4FF] dark:hover:text-[#00D4FF]"
                  >
                    {alert.active ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(alert)}
                    aria-label="Edit rate alert"
                    title="Edit target rate"
                    className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200/80 bg-[#F5F7FA] text-slate-700 transition-all hover:border-[#0284C7] hover:text-[#0284C7] active:scale-95 dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-slate-200 dark:hover:border-[#00D4FF] dark:hover:text-[#00D4FF]"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteAlert(alert.id)}
                    aria-label="Delete rate alert"
                    title="Delete alert"
                    className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200/80 bg-[#F5F7FA] text-slate-500 transition-all hover:border-red-300 hover:bg-red-50 hover:text-red-600 active:scale-95 dark:border-[#1E3A63] dark:bg-[#0E2444] dark:text-slate-300 dark:hover:border-red-500/50 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {modalOpen && (
        <CurrencyRateAlertModal
          fxRates={fxRates}
          initialFromCurrency={defaultFromCurrency}
          initialToCurrency={defaultFromCurrency === 'JPY' ? 'EUR' : 'JPY'}
          editingAlert={editingAlert}
          onSave={onSaveAlert}
          onClose={() => {
            setModalOpen(false);
            setEditingAlert(null);
          }}
        />
      )}
    </section>
  );
};
