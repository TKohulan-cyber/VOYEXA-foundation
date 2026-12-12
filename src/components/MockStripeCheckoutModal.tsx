import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { DEC_17_COMMERCIAL_DISCLAIMER } from '../lib/commercialHub';

export interface MockStripeCheckoutModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  itemLabel: string;
  simulatedAmountUsd: number;
  billingCycleLabel?: string;
  onConfirmSimulatedPayment: () => void;
  onClose: () => void;
}

/**
 * Stage 6C — Dedicated Glassmorphic Mock Stripe Checkout Modal (Option 2)
 *
 * 100% offline sandbox preview. Renders a fake non-transmitting credit card
 * preview form with a "Pay $0.00 (Simulated)" action. Zero real Stripe SDK,
 * zero API keys, and zero card data persistence or network calls.
 */
export const MockStripeCheckoutModal: React.FC<MockStripeCheckoutModalProps> = ({
  isOpen,
  title,
  subtitle = 'Mock Stripe Checkout · Offline Sandbox',
  itemLabel,
  simulatedAmountUsd,
  billingCycleLabel = 'one-time simulation',
  onConfirmSimulatedPayment,
  onClose,
}) => {
  const [cardholderName, setCardholderName] = useState('VOYEXA Sandbox Traveller');
  const [mockCardDisplay, setMockCardDisplay] = useState('4242 •••• •••• 4242');
  const [mockExpiry, setMockExpiry] = useState('12 / 29');
  const [mockCvc, setMockCvc] = useState('424');
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setCompleted(false);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCompleted(true);
    onConfirmSimulatedPayment();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mock Stripe Checkout"
      onClick={onClose}
      className="voyexa-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3B]/80 p-3 backdrop-blur-md sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="voyexa-modal-panel flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[#00D4FF]/35 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-[#1E3A63] dark:bg-[#0B1F3B]/95"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-[#0B1F3B] px-5 py-4 text-white dark:border-[#1E3A63] sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#00D4FF]/35 bg-[#00D4FF]/15 text-[#00D4FF]">
              <CreditCard className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#00D4FF]">
                {subtitle}
              </p>
              <h3 className="truncate font-display text-lg font-extrabold text-white">
                {title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Mock Stripe Checkout"
            className="voyexa-tap inline-flex min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          {/* Mandatory DEC-17 Warning */}
          <div
            role="note"
            className="flex items-start gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50/90 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100"
          >
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
            <div>
              <p className="font-bold">{DEC_17_COMMERCIAL_DISCLAIMER}</p>
              <p className="mt-0.5 opacity-90">
                Fake sandbox card fields only — do not enter real card information. No Stripe SDK
                is loaded and nothing is stored or transmitted.
              </p>
            </div>
          </div>

          {/* Order Summary */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-[#F5F7FA] p-4 dark:border-[#1E3A63] dark:bg-[#112A4D]/85">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Simulated Order
              </p>
              <p className="truncate font-display text-sm font-extrabold text-[#0B1F3B] dark:text-[#F5F7FA]">
                {itemLabel}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Illustrative price: <span className="font-mono tabular-nums">${simulatedAmountUsd}</span> ({billingCycleLabel})
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Due Today
              </p>
              <p className="font-mono text-xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
                $0.00
              </p>
            </div>
          </div>

          {/* Fake Sandbox Credit Card Form */}
          <fieldset className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-[#1E3A63] dark:bg-[#0E2444]">
            <legend className="px-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#0284C7] dark:text-[#00D4FF]">
              Sandbox Test Card Preview (Fake Form)
            </legend>

            <div>
              <label
                htmlFor="mock-stripe-name"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Name on Sandbox Card
              </label>
              <input
                id="mock-stripe-name"
                type="text"
                autoComplete="off"
                value={cardholderName}
                onChange={(e) => setCardholderName(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
              />
            </div>

            <div>
              <label
                htmlFor="mock-stripe-pan"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Test Card Number (Simulated Only)
              </label>
              <input
                id="mock-stripe-pan"
                type="text"
                autoComplete="off"
                readOnly
                value={mockCardDisplay}
                onChange={(e) => setMockCardDisplay(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 font-mono text-sm tracking-wider text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#00D4FF]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="mock-stripe-exp"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Expiry (Test)
                </label>
                <input
                  id="mock-stripe-exp"
                  type="text"
                  autoComplete="off"
                  readOnly
                  value={mockExpiry}
                  onChange={(e) => setMockExpiry(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 font-mono text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                />
              </div>

              <div>
                <label
                  htmlFor="mock-stripe-cvc"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  CVC (Test)
                </label>
                <input
                  id="mock-stripe-cvc"
                  type="text"
                  autoComplete="off"
                  readOnly
                  value={mockCvc}
                  onChange={(e) => setMockCvc(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 font-mono text-sm text-[#0B1F3B] dark:border-[#1E3A63] dark:bg-[#0B1F3B] dark:text-[#F5F7FA]"
                />
              </div>
            </div>
          </fieldset>

          {completed && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-300/80 bg-emerald-50/90 p-3 text-xs font-semibold text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
              Simulated payment confirmed ($0.00 charged).
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-[#1E3A63]">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#0284C7] dark:text-[#00D4FF]">
              <ShieldCheck className="h-4 w-4" />
              DEC-17 Locked · $0.00
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="voyexa-tap min-h-[44px] touch-manipulation rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition-all hover:bg-slate-50 active:scale-95 dark:border-[#1E3A63] dark:text-slate-300 dark:hover:bg-[#112A4D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="voyexa-tap inline-flex min-h-[44px] touch-manipulation items-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2 text-xs font-bold text-white shadow-md transition-all hover:bg-[#143058] active:scale-95 dark:bg-[#00D4FF] dark:text-[#0B1F3B] dark:hover:bg-[#38E1FF]"
              >
                <CreditCard className="h-4 w-4 text-[#00D4FF] dark:text-[#0B1F3B]" />
                Pay $0.00 (Simulated)
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
