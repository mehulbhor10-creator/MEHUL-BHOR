import React, { useState } from 'react';
import {
  X,
  Crown,
  Check,
  Flame,
  Eye,
  Sparkles,
  Building2,
  ShieldCheck,
  ArrowRight,
  Copy,
  CheckCircle2,
  Smartphone,
  AlertCircle,
  Receipt
} from 'lucide-react';
import { Flat, SubscriptionPlan, UpiPaymentDetails, User } from '../types';
import {
  MERCHANT_UPI_ID,
  PRIME_MEMBER_BENEFITS,
  SUBSCRIPTION_PLAN_PRICES,
  getUpiDeepLink,
  isValidUtr
} from '../lib/firebase';

interface SubscriptionModalProps {
  user: User;
  flats: Flat[];
  onClose: () => void;
  onSelectPlan: (
    plan: SubscriptionPlan,
    paymentDetails?: Partial<UpiPaymentDetails>
  ) => Promise<void> | void;
  onOpenAddFlat: () => void;
}

const PLANS: Array<{
  id: SubscriptionPlan;
  name: string;
  price: string;
  numericPrice: number;
  period: string;
  badge?: string;
  tagline: string;
  accent: 'gray' | 'emerald' | 'amber';
  features: string[];
}> = [
  {
    id: 'free',
    name: 'Standard',
    price: '₹0',
    numericPrice: 0,
    period: '/ month',
    tagline: 'Regular marketplace listing visibility',
    accent: 'gray',
    features: [
      'Standard feed order',
      'Direct tenant phone & email',
      'Basic listing view counter'
    ]
  },
  {
    id: 'pro',
    name: 'Member Pro',
    price: '₹499',
    numericPrice: 499,
    period: '/ month',
    badge: 'Recommended',
    tagline: 'Front page placement with Highly Viewed reach boost',
    accent: 'emerald',
    features: [
      'Flats pinned to the front page',
      'Highly Viewed & Member Spotlight badges',
      '1,650+ instant visibility boost',
      'Verified Member tag on all listings'
    ]
  },
  {
    id: 'elite',
    name: 'Prime Elite',
    price: '₹999',
    numericPrice: 999,
    period: '/ month',
    badge: 'Top #1 Spotlight',
    tagline: 'Maximum exposure at the very top of Aashiyana',
    accent: 'amber',
    features: [
      '#1 Top-of-page front placement',
      'Gold Prime Member & Highly Viewed badges',
      '3,200+ priority visibility boost',
      'Superhost Owner badge on all flats'
    ]
  }
];

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  user,
  flats,
  onClose,
  onSelectPlan,
  onOpenAddFlat,
}) => {
  const currentPlan: SubscriptionPlan = user.subscription?.isActive
    ? user.subscription.plan
    : 'free';
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>(
    currentPlan === 'free' ? 'elite' : currentPlan
  );
  const [transactionId, setTransactionId] = useState('');
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const ownedFlatsCount = flats.filter(
    (f) =>
      (f.ownerId && f.ownerId === user.id) ||
      f.host.email.toLowerCase().trim() === user.email.toLowerCase().trim()
  ).length;

  const selectedPlanMeta = PLANS.find((p) => p.id === selectedPlan) || PLANS[0];
  const isAlreadyPaidOnSelected = Boolean(
    user.subscription?.isActive &&
    user.subscription.plan === selectedPlan &&
    user.subscription.paymentStatus === 'paid' &&
    user.subscription.transactionId
  );
  const requiresUpiPayment = selectedPlan !== 'free' && !isAlreadyPaidOnSelected;

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(MERCHANT_UPI_ID);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2500);
    } catch {
      setCopiedUpi(false);
    }
  };

  const handleConfirm = async () => {
    setErrorMsg('');

    if (requiresUpiPayment) {
      if (!isValidUtr(transactionId)) {
        setErrorMsg(
          `Please complete the ₹${SUBSCRIPTION_PLAN_PRICES[selectedPlan]} UPI payment to ${MERCHANT_UPI_ID} and enter your valid UPI Transaction / UTR ID (minimum 6 alphanumeric characters).`
        );
        return;
      }
      if (!paymentConfirmed) {
        setErrorMsg('Please confirm that you have completed the UPI payment to become a Prime Member.');
        return;
      }
    }

    setIsUpdating(true);
    try {
      await onSelectPlan(
        selectedPlan,
        requiresUpiPayment
          ? {
              upiId: MERCHANT_UPI_ID,
              transactionId: transactionId.trim(),
              amountPaid: SUBSCRIPTION_PLAN_PRICES[selectedPlan]
            }
          : undefined
      );
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not verify payment. Please try again.');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-200 relative">
        
        {/* Header */}
        <div className="bg-black text-white p-6 sm:p-7 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-black text-white tracking-tight">
                  Flat Owner Prime Membership
                </h2>
                <span className="bg-amber-400 text-black text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                  Owner Exclusive
                </span>
              </div>
              <p className="text-xs text-gray-300 mt-1">
                Pay via UPI to unlock Prime Member benefits and showcase your flats on the front page.
              </p>
            </div>
          </div>

          {/* Current Owner Status Bar */}
          <div className="mt-5 bg-gray-900 border border-gray-800 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs flex-wrap">
              <Building2 className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="text-gray-300">
                Current Plan:{' '}
                <strong className="text-white">
                  {user.subscription?.isActive ? user.subscription.planName : 'Standard Free'}
                </strong>
                <span className="mx-2 text-gray-600">•</span>
                <strong className="text-white font-mono">{ownedFlatsCount}</strong>{' '}
                {ownedFlatsCount === 1 ? 'flat listed by you' : 'flats listed by you'}
              </span>
            </div>

            {ownedFlatsCount === 0 && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAddFlat();
                }}
                className="text-[11px] font-bold text-amber-300 hover:text-amber-200 underline flex items-center gap-1 cursor-pointer self-start sm:self-center"
              >
                <span>List a Flat to Promote</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Prime Member Benefits Highlight */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-600" />
                <h3 className="text-xs font-black uppercase tracking-wider text-black">
                  Benefits for Prime Members
                </h3>
              </div>
              <span className="text-[10px] font-bold text-amber-900 bg-amber-200/70 px-2 py-0.5 rounded-md">
                Unlocked Instantly After Payment
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PRIME_MEMBER_BENEFITS.map((benefit) => (
                <div
                  key={benefit}
                  className="flex items-start gap-2 text-[11px] font-semibold text-gray-800 bg-white/80 rounded-xl p-2 border border-amber-100"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Plans Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PLANS.map((plan) => {
              const isSelected = selectedPlan === plan.id;
              const isCurrent = currentPlan === plan.id;

              return (
                <div
                  key={plan.id}
                  onClick={() => {
                    setSelectedPlan(plan.id);
                    setErrorMsg('');
                  }}
                  className={`rounded-2xl p-5 border-2 transition-all cursor-pointer flex flex-col justify-between relative ${
                    isSelected
                      ? plan.accent === 'amber'
                        ? 'border-amber-500 bg-amber-50/40 shadow-md'
                        : 'border-black bg-gray-50 shadow-md'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-sm font-black text-black">{plan.name}</span>
                      {plan.badge && (
                        <span
                          className={`text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                            plan.accent === 'amber'
                              ? 'bg-amber-400 text-black'
                              : 'bg-black text-white'
                          }`}
                        >
                          {plan.badge}
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-2xl font-black font-mono text-black">{plan.price}</span>
                      <span className="text-xs font-medium text-gray-500">{plan.period}</span>
                    </div>

                    <p className="text-[11px] text-gray-600 mt-2 leading-relaxed">
                      {plan.tagline}
                    </p>

                    <ul className="mt-4 space-y-2 border-t border-gray-200/70 pt-3">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2 text-xs text-gray-800 font-medium">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] font-bold">
                    {isCurrent ? (
                      <span className="text-emerald-700 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Active Plan
                      </span>
                    ) : (
                      <span className="text-gray-400">
                        {plan.id === 'free' ? 'Basic' : 'UPI Payment'}
                      </span>
                    )}
                    <span
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        isSelected ? 'border-black bg-black text-white' : 'border-gray-300'
                      }`}
                    >
                      {isSelected && <Check className="w-2.5 h-2.5" />}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Preview Banner */}
          {selectedPlan !== 'free' && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-400 text-black flex items-center justify-center shrink-0">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-black text-black block">
                    Front Page &amp; Highly Viewed Preview
                  </span>
                  <span className="text-[11px] text-amber-900">
                    All your flats appear at the top of search results with a{' '}
                    <strong>{selectedPlan === 'elite' ? 'Prime Member' : 'Member Spotlight'}</strong>{' '}
                    &amp; <strong>Highly Viewed</strong> badge.
                  </span>
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 bg-white border border-amber-300 px-3 py-1.5 rounded-lg text-[11px] font-bold text-black shrink-0 shadow-2xs">
                <Eye className="w-3.5 h-3.5 text-amber-600" />
                <span>{selectedPlan === 'elite' ? '3,200+' : '1,650+'} Views</span>
              </div>
            </div>
          )}

          {/* Already Paid Receipt Banner */}
          {isAlreadyPaidOnSelected && user.subscription && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-black text-emerald-950 block">
                    Prime Membership Payment Verified
                  </span>
                  <span className="text-[11px] text-emerald-800 font-mono">
                    Paid ₹{user.subscription.amountPaid || selectedPlanMeta.numericPrice} to{' '}
                    {user.subscription.upiId || MERCHANT_UPI_ID} • UTR: {user.subscription.transactionId}
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider bg-emerald-600 text-white px-2.5 py-1 rounded-full self-start sm:self-center">
                Prime Active
              </span>
            </div>
          )}

          {/* UPI Payment Section for New Paid Upgrades */}
          {requiresUpiPayment && (
            <div className="bg-gray-50 border-2 border-black rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-black" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-black">
                    Complete UPI Payment to Become Prime Member
                  </h3>
                </div>
                <span className="text-xs font-black font-mono bg-black text-amber-300 px-3 py-1 rounded-lg self-start sm:self-auto">
                  Payable: ₹{selectedPlanMeta.numericPrice}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div className="bg-white border border-gray-200 rounded-xl p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="block text-[10px] uppercase font-bold text-gray-400">
                      Pay to Merchant UPI ID
                    </span>
                    <span className="text-sm font-black font-mono text-black select-all break-all">
                      {MERCHANT_UPI_ID}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-black hover:text-white text-black text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                  >
                    {copiedUpi ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <a
                  href={getUpiDeepLink(selectedPlanMeta.numericPrice, selectedPlanMeta.name)}
                  className="bg-black hover:bg-gray-800 text-white rounded-xl p-3 flex items-center justify-center gap-2 text-xs font-extrabold uppercase tracking-wider transition-colors shadow-xs"
                >
                  <Smartphone className="w-4 h-4 text-amber-300" />
                  <span>Pay ₹{selectedPlanMeta.numericPrice} via UPI App</span>
                </a>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">
                    UPI Transaction / UTR Reference ID *
                  </label>
                  <input
                    type="text"
                    value={transactionId}
                    onChange={(e) => {
                      setTransactionId(e.target.value);
                      setErrorMsg('');
                    }}
                    placeholder="e.g. 435219876543 or UPI Ref No."
                    className="w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl text-xs font-mono font-bold text-black focus:outline-none focus:border-black"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">
                    Send ₹{selectedPlanMeta.numericPrice} to <strong>{MERCHANT_UPI_ID}</strong> via GPay, PhonePe, Paytm or any UPI app, then enter the 12-digit UTR / Transaction ID above.
                  </p>
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer bg-white p-3 rounded-xl border border-gray-200">
                  <input
                    type="checkbox"
                    checked={paymentConfirmed}
                    onChange={(e) => {
                      setPaymentConfirmed(e.target.checked);
                      setErrorMsg('');
                    }}
                    className="mt-0.5 rounded border-gray-300 text-black focus:ring-black cursor-pointer"
                  />
                  <span className="text-xs font-bold text-gray-800">
                    I confirm I have completed the ₹{selectedPlanMeta.numericPrice} UPI payment to{' '}
                    <span className="font-mono text-black">{MERCHANT_UPI_ID}</span> to activate my Prime Member status.
                  </span>
                </label>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-2xl text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Action Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isUpdating}
              onClick={handleConfirm}
              className="w-full sm:w-auto px-6 py-2.5 bg-black hover:bg-gray-800 text-white font-extrabold uppercase tracking-wider rounded-xl text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-md"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {isUpdating
                  ? 'Verifying & Activating...'
                  : isAlreadyPaidOnSelected
                  ? `Keep ${selectedPlanMeta.name}`
                  : selectedPlan === 'free'
                  ? 'Switch to Standard Free'
                  : `Verify Payment & Become ${selectedPlanMeta.name}`}
              </span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
