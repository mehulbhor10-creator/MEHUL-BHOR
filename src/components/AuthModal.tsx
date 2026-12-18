import React, { useState } from 'react';
import {
  X,
  LogIn,
  UserPlus,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User as UserIcon,
  Phone,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Crown,
  Copy,
  Smartphone
} from 'lucide-react';
import { SubscriptionPlan, User } from '../types';
import {
  signInWithEmail,
  signUpWithEmail,
  normalizeMobileNumber,
  MERCHANT_UPI_ID,
  PRIME_MEMBER_BENEFITS,
  SUBSCRIPTION_PLAN_PRICES,
  getUpiDeepLink,
  isValidUtr
} from '../lib/firebase';

interface AuthModalProps {
  onClose: () => void;
  onLogin: (user: User) => void;
  initialMode?: 'login' | 'signup';
}

const SIGNUP_PLANS: Array<{
  id: SubscriptionPlan;
  label: string;
  priceLabel: string;
  sublabel: string;
}> = [
  { id: 'free', label: 'Standard Free', priceLabel: '₹0', sublabel: 'Basic listing' },
  { id: 'pro', label: 'Member Pro', priceLabel: '₹499/mo', sublabel: 'Front Page' },
  { id: 'elite', label: 'Prime Elite', priceLabel: '₹999/mo', sublabel: '#1 Spotlight' }
];

export const AuthModal: React.FC<AuthModalProps> = ({
  onClose,
  onLogin,
  initialMode = 'login',
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  
  // Login method toggle: 'mobile' (10-digit) or 'email'
  const [loginMethod, setLoginMethod] = useState<'mobile' | 'email'>('mobile');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginEmail, setLoginEmail] = useState('');

  // Signup fields
  const [name, setName] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [role, setRole] = useState<'tenant' | 'owner'>('tenant');
  const [signupPlan, setSignupPlan] = useState<SubscriptionPlan>('free');
  const [showPrimeBenefits, setShowPrimeBenefits] = useState(true);
  const [upiTransactionId, setUpiTransactionId] = useState('');
  const [upiPaymentConfirmed, setUpiPaymentConfirmed] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Common password state
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Handle phone number input with automatic formatting & paste sanitation
  const handlePhoneInput = (value: string, setter: (val: string) => void) => {
    const cleanDigits = normalizeMobileNumber(value).slice(0, 10);
    setter(cleanDigits);
    setErrorMessage('');
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(MERCHANT_UPI_ID);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2500);
    } catch {
      setCopiedUpi(false);
    }
  };

  const isOwnerPaidSignup = mode === 'signup' && role === 'owner' && signupPlan !== 'free';
  const payableAmount = SUBSCRIPTION_PLAN_PRICES[signupPlan];
  const selectedPlanName = signupPlan === 'elite' ? 'Prime Elite' : signupPlan === 'pro' ? 'Member Pro' : 'Standard Free';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (mode === 'login') {
      if (!password.trim()) {
        setErrorMessage('Please enter your account password.');
        return;
      }

      if (loginMethod === 'mobile') {
        const phoneDigits = normalizeMobileNumber(loginPhone);
        if (phoneDigits.length !== 10) {
          setErrorMessage(
            `Mobile number must be exactly 10 digits. Currently entered: ${phoneDigits.length} digit${phoneDigits.length === 1 ? '' : 's'}.`
          );
          return;
        }

        setIsLoading(true);
        try {
          const user = await signInWithEmail({
            email: phoneDigits, // signInWithEmail recognizes 10-digit mobile
            password: password.trim(),
          });
          onLogin(user);
          onClose();
        } catch (err: any) {
          console.error('Login error:', err);
          setErrorMessage(err.message || 'Login failed. Please check your mobile number and password.');
        } finally {
          setIsLoading(false);
        }
      } else {
        // Email login
        const emailTrimmed = loginEmail.trim().toLowerCase();
        if (!emailTrimmed) {
          setErrorMessage('Please enter your email address.');
          return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(emailTrimmed)) {
          setErrorMessage('Please enter a valid email address (e.g. name@example.com).');
          return;
        }

        setIsLoading(true);
        try {
          const user = await signInWithEmail({
            email: emailTrimmed,
            password: password.trim(),
          });
          onLogin(user);
          onClose();
        } catch (err: any) {
          console.error('Login error:', err);
          setErrorMessage(err.message || 'Login failed. Please check your email and password.');
        } finally {
          setIsLoading(false);
        }
      }
    } else {
      // SIGNUP MODE VALIDATION
      if (!name.trim()) {
        setErrorMessage('Please enter your full name.');
        return;
      }

      // Strict 10-digit mobile number validation
      const phoneDigits = normalizeMobileNumber(signupPhone);
      if (phoneDigits.length !== 10) {
        setErrorMessage(
          `Mobile number must be exactly 10 digits. Currently entered: ${phoneDigits.length} digit${phoneDigits.length === 1 ? '' : 's'}.`
        );
        return;
      }

      // Email validation
      const emailTrimmed = signupEmail.trim().toLowerCase();
      if (!emailTrimmed) {
        setErrorMessage('Please enter your email address.');
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailTrimmed)) {
        setErrorMessage('Please enter a valid email address (e.g. name@example.com).');
        return;
      }

      // Password validation
      if (password.length < 6) {
        setErrorMessage('Password must be at least 6 characters long.');
        return;
      }

      // Confirm password check
      if (password !== confirmPassword) {
        setErrorMessage('Password and Confirm Password do not match. Please verify.');
        return;
      }

      // UPI payment validation if owner selected paid Prime plan
      if (isOwnerPaidSignup) {
        if (!isValidUtr(upiTransactionId)) {
          setErrorMessage(
            `Please pay ₹${payableAmount} to UPI ID ${MERCHANT_UPI_ID} and enter your valid UPI Transaction / UTR ID (minimum 6 characters).`
          );
          return;
        }
        if (!upiPaymentConfirmed) {
          setErrorMessage('Please tick the confirmation box after completing your UPI payment to activate Prime Member status.');
          return;
        }
      }

      setIsLoading(true);
      try {
        const user = await signUpWithEmail({
          email: emailTrimmed,
          password: password.trim(),
          name: name.trim(),
          phone: phoneDigits,
          role: role,
          plan: role === 'owner' ? signupPlan : 'free',
          paymentDetails: isOwnerPaidSignup
            ? {
                upiId: MERCHANT_UPI_ID,
                transactionId: upiTransactionId.trim(),
                amountPaid: payableAmount
              }
            : undefined
        });
        onLogin(user);
        onClose();
      } catch (err: any) {
        console.error('Signup error:', err);
        setErrorMessage(err.message || 'Signup failed. Please try again.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-md w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-200 relative">
        
        {/* Header */}
        <div className="bg-black text-white p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 bg-white text-black rounded-lg flex items-center justify-center font-black text-xs">
              A
            </div>
            <span className="text-xs font-bold tracking-widest uppercase text-gray-300">
              Aashiyana Account
            </span>
          </div>

          <h2 className="text-xl font-black tracking-tight">
            {mode === 'login' ? 'Welcome Back!' : 'Create Your Account'}
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            {mode === 'login'
              ? 'Log in with your 10-digit mobile number or email address'
              : 'Register with 10-digit mobile number & email to connect directly'}
          </p>

          {/* Toggle Tabs (Log In vs Sign Up) */}
          <div className="flex bg-gray-900 p-1 rounded-2xl mt-5 border border-gray-800">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMessage('');
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                mode === 'login'
                  ? 'bg-white text-black shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Log In</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMessage('');
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                mode === 'signup'
                  ? 'bg-white text-black shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Sign Up</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4">

          {errorMessage && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-2xl text-xs font-bold flex flex-col gap-2 animate-in fade-in">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
              {errorMessage.includes('Please log in') && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setLoginMethod('email');
                    if (signupEmail) setLoginEmail(signupEmail);
                    if (signupPhone) setLoginPhone(signupPhone);
                    setErrorMessage('');
                  }}
                  className="self-start text-[11px] font-bold text-red-900 underline hover:text-black cursor-pointer ml-6"
                >
                  Click here to switch to Log In &rarr;
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">

            {/* LOGIN MODE: Method Toggle (Mobile vs Email) */}
            {mode === 'login' && (
              <>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1.5">
                    Log In Using:
                  </label>
                  <div className="grid grid-cols-2 gap-2 bg-gray-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMethod('mobile');
                        setErrorMessage('');
                      }}
                      className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        loginMethod === 'mobile'
                          ? 'bg-black text-white shadow-sm'
                          : 'text-gray-600 hover:text-black'
                      }`}
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>10-Digit Mobile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMethod('email');
                        setErrorMessage('');
                      }}
                      className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        loginMethod === 'email'
                          ? 'bg-black text-white shadow-sm'
                          : 'text-gray-600 hover:text-black'
                      }`}
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Email Address</span>
                    </button>
                  </div>
                </div>

                {/* Mobile Input Field */}
                {loginMethod === 'mobile' ? (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold">
                        Mobile Number (10 Digits) *
                      </label>
                      <span className={`text-[10px] font-mono font-bold ${
                        loginPhone.length === 10 ? 'text-emerald-600' : 'text-gray-400'
                      }`}>
                        {loginPhone.length}/10 digits
                      </span>
                    </div>
                    <div className="relative flex items-center">
                      <div className="absolute left-3 flex items-center gap-1.5 text-gray-500 font-bold text-xs pointer-events-none z-10 border-r border-gray-300 pr-2">
                        <Phone className="w-3.5 h-3.5 text-gray-400" />
                        <span>+91</span>
                      </div>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        placeholder="9820123456"
                        value={loginPhone}
                        onChange={(e) => handlePhoneInput(e.target.value, setLoginPhone)}
                        className="w-full pl-20 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold text-black focus:outline-none focus:border-black tracking-wider"
                      />
                      {loginPhone.length === 10 && (
                        <span className="absolute right-3 text-emerald-600 text-xs font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" />
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1">
                      Enter your 10-digit registered Indian mobile number
                    </p>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1">
                      Email Address *
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                      <input
                        type="email"
                        required
                        placeholder="e.g. name@aashiyana.in"
                        value={loginEmail}
                        onChange={(e) => {
                          setLoginEmail(e.target.value);
                          setErrorMessage('');
                        }}
                        className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-black focus:outline-none focus:border-black"
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {/* SIGNUP MODE: Full Name, 10-Digit Mobile, Email, Role, Owner Prime Option */}
            {mode === 'signup' && (
              <>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1">
                    Full Name *
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Aarav Sharma"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setErrorMessage('');
                      }}
                      className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-black focus:outline-none focus:border-black"
                    />
                  </div>
                </div>

                {/* Signup Mobile Number Input */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold">
                      Mobile Number (10 Digits) *
                    </label>
                    <span className={`text-[10px] font-mono font-bold ${
                      signupPhone.length === 10 ? 'text-emerald-600' : 'text-gray-400'
                    }`}>
                      {signupPhone.length}/10 digits
                    </span>
                  </div>
                  <div className="relative flex items-center">
                    <div className="absolute left-3 flex items-center gap-1.5 text-gray-500 font-bold text-xs pointer-events-none z-10 border-r border-gray-300 pr-2">
                      <Phone className="w-3.5 h-3.5 text-gray-400" />
                      <span>+91</span>
                    </div>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      placeholder="9876543210"
                      value={signupPhone}
                      onChange={(e) => handlePhoneInput(e.target.value, setSignupPhone)}
                      className="w-full pl-20 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold text-black focus:outline-none focus:border-black tracking-wider"
                    />
                    {signupPhone.length === 10 && (
                      <span className="absolute right-3 text-emerald-600 text-xs font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1">
                    Must be exactly 10 digits (e.g. 9820123456)
                  </p>
                </div>

                {/* Signup Email Address Input */}
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      required
                      placeholder="e.g. name@aashiyana.in"
                      value={signupEmail}
                      onChange={(e) => {
                        setSignupEmail(e.target.value);
                        setErrorMessage('');
                      }}
                      className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-black focus:outline-none focus:border-black"
                    />
                  </div>
                </div>

                {/* Account Role Selector */}
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1">
                    I am registering as:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRole('tenant');
                        setErrorMessage('');
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        role === 'tenant'
                          ? 'bg-black border-black text-white shadow-xs'
                          : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      Tenant (Rent a Flat)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRole('owner');
                        setErrorMessage('');
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        role === 'owner'
                          ? 'bg-black border-black text-white shadow-xs'
                          : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      Flat Owner / Landlord
                    </button>
                  </div>
                  {role === 'owner' && (
                    <p className="text-[10px] text-emerald-700 font-medium mt-1 bg-emerald-50 p-1.5 rounded-lg border border-emerald-200 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Flat owners can post new flats and remove listings from the system.</span>
                    </p>
                  )}
                </div>

                {/* Flat Owner Premium / Prime Membership Option during Signup */}
                {role === 'owner' && (
                  <div className="bg-amber-50/70 border border-amber-300 rounded-2xl p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Crown className="w-4 h-4 text-amber-600" />
                        <span className="text-xs font-black text-black">
                          Owner Prime Membership Option
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowPrimeBenefits(!showPrimeBenefits)}
                        className="text-[10px] font-extrabold text-amber-900 underline cursor-pointer"
                      >
                        {showPrimeBenefits ? 'Hide Benefits' : 'View Prime Benefits'}
                      </button>
                    </div>

                    {showPrimeBenefits && (
                      <div className="bg-white/90 border border-amber-200 rounded-xl p-2.5 space-y-1">
                        <span className="block text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
                          Benefits for Prime Members:
                        </span>
                        <ul className="space-y-1">
                          {PRIME_MEMBER_BENEFITS.map((b) => (
                            <li key={b} className="text-[10px] text-gray-800 font-semibold flex items-start gap-1.5">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-1.5">
                      {SIGNUP_PLANS.map((plan) => {
                        const active = signupPlan === plan.id;
                        return (
                          <button
                            key={plan.id}
                            type="button"
                            onClick={() => {
                              setSignupPlan(plan.id);
                              setErrorMessage('');
                            }}
                            className={`p-2 rounded-xl border-2 text-left transition-all cursor-pointer ${
                              active
                                ? plan.id === 'elite'
                                  ? 'border-amber-500 bg-amber-100/70'
                                  : 'border-black bg-white shadow-xs'
                                : 'border-gray-200 bg-white/80 hover:border-gray-300'
                            }`}
                          >
                            <span className="block text-[10px] font-black text-black leading-tight">
                              {plan.label}
                            </span>
                            <span className="block text-xs font-black font-mono text-black mt-0.5">
                              {plan.priceLabel}
                            </span>
                            <span className="block text-[9px] text-gray-500 font-semibold">
                              {plan.sublabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* UPI Payment Required when Paid Plan Selected */}
                    {isOwnerPaidSignup && (
                      <div className="bg-white border-2 border-black rounded-xl p-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-black flex items-center gap-1">
                            <Smartphone className="w-3.5 h-3.5" />
                            Pay ₹{payableAmount} via UPI to Activate Prime
                          </span>
                        </div>

                        <div className="bg-gray-50 border border-gray-200 rounded-lg p-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="block text-[9px] uppercase font-bold text-gray-400">
                              Merchant UPI ID
                            </span>
                            <span className="text-xs font-black font-mono text-black select-all">
                              {MERCHANT_UPI_ID}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={handleCopyUpi}
                              className="px-2 py-1 rounded-md bg-gray-200 hover:bg-black hover:text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              {copiedUpi ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                            <a
                              href={getUpiDeepLink(payableAmount, selectedPlanName)}
                              className="px-2.5 py-1 rounded-md bg-black hover:bg-gray-800 text-amber-300 text-[10px] font-extrabold"
                            >
                              Pay App
                            </a>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[9px] uppercase tracking-wider text-gray-500 font-bold mb-1">
                            UPI Transaction / UTR Reference ID *
                          </label>
                          <input
                            type="text"
                            value={upiTransactionId}
                            onChange={(e) => {
                              setUpiTransactionId(e.target.value);
                              setErrorMessage('');
                            }}
                            placeholder="Enter 12-digit UTR / Transaction ID"
                            className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-xs font-mono font-bold text-black focus:outline-none focus:border-black"
                          />
                        </div>

                        <label className="flex items-start gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={upiPaymentConfirmed}
                            onChange={(e) => {
                              setUpiPaymentConfirmed(e.target.checked);
                              setErrorMessage('');
                            }}
                            className="mt-0.5 rounded border-gray-300 text-black focus:ring-black cursor-pointer"
                          />
                          <span className="text-[10px] font-bold text-gray-800 leading-snug">
                            I have completed the ₹{payableAmount} UPI payment to{' '}
                            <span className="font-mono text-black">{MERCHANT_UPI_ID}</span> to become a Prime Member.
                          </span>
                        </label>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold">
                  Password *
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => alert('Password reset link sent to your registered contact.')}
                    className="text-[10px] font-bold text-gray-500 hover:text-black hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMessage('');
                  }}
                  className="w-full pl-9 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold text-black focus:outline-none focus:border-black"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-black cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password Field (Signup only) */}
            {mode === 'signup' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold">
                    Confirm Password *
                  </label>
                  {confirmPassword && (
                    <span className={`text-[10px] font-bold ${
                      password === confirmPassword ? 'text-emerald-600' : 'text-red-500'
                    }`}>
                      {password === confirmPassword ? '✓ Passwords match' : '✗ Does not match'}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setErrorMessage('');
                    }}
                    className={`w-full pl-9 pr-10 py-2.5 bg-gray-50 border rounded-xl text-xs font-mono font-bold text-black focus:outline-none ${
                      confirmPassword && password === confirmPassword
                        ? 'border-emerald-500 focus:border-emerald-600'
                        : 'border-gray-200 focus:border-black'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-3 text-gray-400 hover:text-black cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-black hover:bg-gray-800 text-white font-extrabold uppercase tracking-widest rounded-2xl text-xs transition-all cursor-pointer shadow-md flex items-center justify-center gap-2 mt-2"
            >
              {isLoading ? (
                <span>Authenticating...</span>
              ) : mode === 'login' ? (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Log In to Account</span>
                </>
              ) : isOwnerPaidSignup ? (
                <>
                  <Crown className="w-4 h-4 text-amber-300" />
                  <span>Verify Payment &amp; Join as {selectedPlanName}</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Create Account</span>
                </>
              )}
            </button>

          </form>

        </div>

      </div>
    </div>
  );
};
