'use client';
import React, { useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';

export type JoinAccountType = 'individual' | 'company';
export type JoinRateUnit = 'day' | 'hr' | 'task';

export type JoinMyOfizoPayload = {
  account_type: JoinAccountType;
  full_name: string;
  company_name: string;
  contact_person: string;
  primary_role: string;
  experience_years: number;
  availability: string;
  team_size: number;
  registration_or_gst: string;
  service_coverage: string;
  rate_amount: number;
  rate_unit: JoinRateUnit;
  service_area: string;
  lat: number | null;
  lng: number | null;
  phone: string;
  email: string;
  phone_verified: boolean;
  email_verified: boolean;
  verified_at: string | null;
  upi_qr_url: string;
  bio: string;
};

type Props = {
  userId: string;
  shellClassName: string;
  accentBtnClass: string;
  watermark?: React.ReactNode;
  roleOptions: string[];
  initialPhone?: string;
  initialEmail?: string;
  initialFullName?: string;
  initialUpiQrUrl?: string;
  onBack: () => void;
  onRegistered: () => Promise<void> | void;
};

function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  if (trimmed.startsWith('+')) return `+${digits}`;
  if (digits.length === 10) return `+91${digits}`;
  return `+${digits}`;
}

export default function JoinMyOfizoFlow({
  userId,
  shellClassName,
  accentBtnClass,
  watermark,
  roleOptions,
  initialPhone = '',
  initialEmail = '',
  initialFullName = '',
  initialUpiQrUrl = '',
  onBack,
  onRegistered,
}: Props) {
  const [step, setStep] = useState<'type' | 'form' | 'confirm' | 'done'>('type');
  const [accountType, setAccountType] = useState<JoinAccountType>('individual');

  // Shared & role-specific fields
  const [fullName, setFullName] = useState(initialFullName);
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState(initialFullName);
  const [primaryRole, setPrimaryRole] = useState(roleOptions[0] || 'Helper');
  const [experienceYears, setExperienceYears] = useState('1');
  const [availability, setAvailability] = useState('Full-day & Instant Gigs');
  const [teamSize, setTeamSize] = useState('3');
  const [registrationOrGst, setRegistrationOrGst] = useState('');
  const [serviceCoverage, setServiceCoverage] = useState('Local Area');
  const [rateAmount, setRateAmount] = useState('500');
  const [rateUnit, setRateUnit] = useState<JoinRateUnit>('day');
  const [serviceArea, setServiceArea] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [phone, setPhone] = useState(initialPhone);
  const [email, setEmail] = useState(initialEmail);
  const [upiQrUrl, setUpiQrUrl] = useState(initialUpiQrUrl);
  const [uploadingQr, setUploadingQr] = useState(false);
  const [bio, setBio] = useState('');

  // Manual confirmation state (no OTP / no Send Code)
  const [manualConfirmed, setManualConfirmed] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  const totalSteps = 3;
  const stepNumber = useMemo(() => {
    if (step === 'type') return 1;
    if (step === 'form') return 2;
    return 3;
  }, [step]);

  const handleDetectLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setFormError('GPS is not available on this device.');
      return;
    }
    setDetectingLoc(true);
    setFormError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setCoords({ lat, lng });
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`
          );
          if (res.ok) {
            const data = await res.json();
            const addr = data?.address || {};
            const label = [
              addr.neighbourhood || addr.suburb || addr.road,
              addr.city || addr.town || addr.village,
              addr.state,
            ]
              .filter(Boolean)
              .join(', ');
            setServiceArea(label || `${lat}, ${lng}`);
          } else {
            setServiceArea(`${lat}, ${lng}`);
          }
        } catch {
          setServiceArea(`${lat}, ${lng}`);
        } finally {
          setDetectingLoc(false);
        }
      },
      (err) => {
        setDetectingLoc(false);
        setFormError(err.message || 'Unable to detect current location.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleQrUpload = async (file: File) => {
    setUploadingQr(true);
    setFormError('');
    try {
      const ext = file.name.split('.').pop() || 'png';
      const path = `scanners/join-${userId}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from('myofizo-media')
        .upload(path, file, { upsert: true });
      if (error) {
        setFormError(`QR upload failed: ${error.message}`);
        return;
      }
      const { data } = supabase.storage.from('myofizo-media').getPublicUrl(path);
      setUpiQrUrl(data.publicUrl);
    } finally {
      setUploadingQr(false);
    }
  };

  const handleFormContinue = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const normalizedPhone = normalizePhone(phone);
    const cleanEmail = email.trim().toLowerCase();

    if (accountType === 'individual' && !fullName.trim()) {
      return setFormError('Please enter your full name.');
    }
    if (accountType === 'company' && (!companyName.trim() || !contactPerson.trim())) {
      return setFormError('Please enter both company name and contact person.');
    }
    if (!normalizedPhone || normalizedPhone.length < 8) {
      return setFormError('Please enter a valid mobile number.');
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return setFormError('Please enter a valid email address.');
    }
    if (!serviceArea.trim()) {
      return setFormError('Please enter your service area or use current GPS.');
    }

    setPhone(normalizedPhone);
    setEmail(cleanEmail);
    setManualConfirmed(false);
    setSubmitError('');
    setStep('confirm');
  };

  const handleCompleteRegistration = async () => {
    if (!manualConfirmed) {
      return setSubmitError('Please confirm your contact details above to complete registration.');
    }
    setSaving(true);
    setSubmitError('');
    try {
      const displayName =
        accountType === 'company' ? companyName.trim() : fullName.trim();

      const payload: JoinMyOfizoPayload = {
        account_type: accountType,
        full_name: accountType === 'individual' ? fullName.trim() : contactPerson.trim(),
        company_name: companyName.trim(),
        contact_person: contactPerson.trim(),
        primary_role: primaryRole,
        experience_years: Number(experienceYears) || 0,
        availability,
        team_size: accountType === 'company' ? Number(teamSize) || 1 : 1,
        registration_or_gst: registrationOrGst.trim(),
        service_coverage: serviceCoverage,
        rate_amount: Number(rateAmount) || 0,
        rate_unit: rateUnit,
        service_area: serviceArea.trim(),
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        phone: normalizePhone(phone),
        email: email.trim().toLowerCase(),
        phone_verified: false,
        email_verified: false,
        verified_at: null,
        upi_qr_url: upiQrUrl.trim(),
        bio: bio.trim(),
      };

      // 1. Update core profile so onboarding & directory stay in sync
      const profileUpdate: Record<string, any> = {
        id: userId,
        full_name: displayName,
        phone: payload.phone,
        email: payload.email,
        upi_qr_url: payload.upi_qr_url || null,
        onboarding_completed: true,
      };
      const { error: profErr } = await supabase
        .from('profiles')
        .upsert(profileUpdate, { onConflict: 'id' });
      if (profErr) {
        setSubmitError(profErr.message);
        return;
      }

      // 2. Save extended registration record in providers (with fallback for minimal schemas)
      const providerPayload: Record<string, any> = {
        user_id: userId,
        account_type: payload.account_type,
        display_name: displayName,
        contact_person: payload.contact_person || null,
        company_name: payload.company_name || null,
        primary_role: payload.primary_role,
        experience_years: payload.experience_years,
        availability: payload.availability,
        team_size: payload.team_size,
        registration_or_gst: payload.registration_or_gst || null,
        service_coverage: payload.service_coverage,
        rate_amount: payload.rate_amount,
        rate_unit: payload.rate_unit,
        service_area: payload.service_area,
        lat: payload.lat,
        lng: payload.lng,
        phone: payload.phone,
        email: payload.email,
        phone_verified: false,
        email_verified: false,
        verified_at: null,
        bio: payload.bio || null,
        is_active: true,
      };
      const { error: provErr } = await supabase
        .from('providers')
        .upsert(providerPayload, { onConflict: 'user_id' });
      if (provErr) {
        await supabase.from('providers').upsert(
          {
            user_id: userId,
            display_name: displayName,
            primary_role: payload.primary_role,
            rate_amount: payload.rate_amount,
            service_area: payload.service_area,
            phone: payload.phone,
            email: payload.email,
            bio: payload.bio || null,
          },
          { onConflict: 'user_id' }
        );
      }

      await onRegistered();
      setStep('done');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`min-h-screen ${shellClassName} text-slate-900 dark:text-white relative p-4 pb-14`}>
      {watermark}
      <div className="relative z-10 max-w-2xl mx-auto space-y-4">
        <header className="sticky top-0 z-20 flex items-center justify-between bg-white/95 dark:bg-slate-900/95 backdrop-blur px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs">
          <button
            type="button"
            onClick={onBack}
            className="text-xs font-extrabold text-blue-600 dark:text-sky-400"
          >
            ← Back
          </button>
          <div className="text-center">
            <h1 className="text-sm font-black">Join MyOfizo</h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Step {stepNumber} of {totalSteps}
            </p>
          </div>
          <span className="w-10" />
        </header>

        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${accentBtnClass}`}
            style={{ width: `${(stepNumber / totalSteps) * 100}%` }}
          />
        </div>

        {step === 'type' && (
          <div className="space-y-4">
            <div className="bg-white/95 dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-1">
              <h2 className="text-lg font-black">Choose How You Want to Register</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Select Individual for solo daily gigs or Company for teams, agencies, and contractors.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setAccountType('individual');
                  setFormError('');
                  setStep('form');
                }}
                className="p-5 rounded-3xl bg-white/95 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-2 hover:border-blue-500 transition shadow-2xs"
              >
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-800">
                  INDIVIDUAL
                </span>
                <p className="text-base font-black">Register as Individual</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Electricians, helpers, drivers, cooks, cleaners, tutors & daily-wage workers.
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountType('company');
                  setFormError('');
                  setStep('form');
                }}
                className="p-5 rounded-3xl bg-white/95 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-2 hover:border-emerald-500 transition shadow-2xs"
              >
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">
                  COMPANY / AGENCY
                </span>
                <p className="text-base font-black">Register Company</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Multi-worker teams, staffing agencies, repair contractors & local firms.
                </p>
              </button>
            </div>
          </div>
        )}

        {step === 'form' && (
          <form
            onSubmit={handleFormContinue}
            className="bg-white/95 dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3.5 shadow-2xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-black">
                  {accountType === 'individual'
                    ? 'Individual Registration Details'
                    : 'Company Registration Details'}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Next step: manual confirmation & profile activation
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep('type')}
                className="text-xs font-extrabold text-blue-600 dark:text-sky-400"
              >
                Switch Type
              </button>
            </div>

            {accountType === 'individual' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Full Name *</label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Years of Experience *</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold mb-1">Availability</label>
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    <option value="Full-day & Instant Gigs">Full-day & Instant Gigs</option>
                    <option value="Part-time / Shifts">Part-time / Shifts</option>
                    <option value="Weekends & Events">Weekends & Events</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Company / Agency Name *</label>
                  <input
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Business name"
                    className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Authorized Contact Person *</label>
                  <input
                    required
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    placeholder="Contact name"
                    className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Team Size / Active Workers *</label>
                  <input
                    type="number"
                    min={1}
                    value={teamSize}
                    onChange={(e) => setTeamSize(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">GST / Reg. No. (Optional)</label>
                  <input
                    value={registrationOrGst}
                    onChange={(e) => setRegistrationOrGst(e.target.value)}
                    placeholder="Optional"
                    className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold mb-1">Service Coverage</label>
                  <select
                    value={serviceCoverage}
                    onChange={(e) => setServiceCoverage(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    <option value="Local Area">Local Area</option>
                    <option value="City-wide">City-wide</option>
                    <option value="Multi-city / Regional">Multi-city / Regional</option>
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-1">
                <label className="block text-xs font-bold mb-1">Primary Role *</label>
                <select
                  value={primaryRole}
                  onChange={(e) => setPrimaryRole(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                >
                  {roleOptions.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Expected Rate (₹) *</label>
                <input
                  type="number"
                  min={0}
                  value={rateAmount}
                  onChange={(e) => setRateAmount(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Rate Unit</label>
                <select
                  value={rateUnit}
                  onChange={(e) => setRateUnit(e.target.value as JoinRateUnit)}
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                >
                  <option value="day">Per Day</option>
                  <option value="hr">Per Hour</option>
                  <option value="task">Per Task</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold">Service Area / City *</label>
                <button
                  type="button"
                  onClick={handleDetectLocation}
                  disabled={detectingLoc}
                  className="text-xs font-extrabold text-blue-600 dark:text-sky-400"
                >
                  {detectingLoc ? 'Detecting...' : 'Use Current GPS'}
                </button>
              </div>
              <input
                required
                value={serviceArea}
                onChange={(e) => setServiceArea(e.target.value)}
                placeholder="Locality, city, or landmark"
                className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Phone Number *</label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+919876543210"
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Email ID *</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Payment UPI QR (Optional)</label>
              <div className="flex items-center gap-3">
                <label className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer">
                  {uploadingQr ? 'Uploading...' : 'Upload QR Image'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleQrUpload(file);
                    }}
                  />
                </label>
                {upiQrUrl && (
                  <span className="text-xs font-bold text-emerald-600">QR attached ✓</span>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Short Bio / Work Notes</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tools owned, shift timings, languages spoken..."
                className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            {formError && <p className="text-xs font-bold text-rose-500">{formError}</p>}
            <button
              type="submit"
              className={`w-full py-3.5 rounded-2xl font-extrabold text-sm ${accentBtnClass}`}
            >
              Review & Confirm Details
            </button>
          </form>
        )}

        {step === 'confirm' && (
          <div className="bg-white/95 dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-black">Manual Profile Confirmation</h2>
                <p className="text-xs text-slate-500">
                  No SMS or email OTP is required. Confirm your details below to activate your profile.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep('form')}
                className="text-xs font-extrabold text-blue-600 dark:text-sky-400"
              >
                Edit Details
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Account Type</span>
                <span className="font-extrabold capitalize">{accountType}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Name</span>
                <span className="font-extrabold">
                  {accountType === 'company' ? companyName : fullName}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Primary Role</span>
                <span className="font-extrabold">{primaryRole}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Rate</span>
                <span className="font-extrabold">
                  ₹{rateAmount || 0} / {rateUnit}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Service Area</span>
                <span className="font-extrabold text-right">{serviceArea}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Phone</span>
                <span className="font-extrabold">{phone}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Email</span>
                <span className="font-extrabold">{email}</span>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={manualConfirmed}
                onChange={(e) => setManualConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300"
              />
              <span>
                I confirm that my phone number, email ID, and work details are accurate for manual registration.
              </span>
            </label>

            {submitError && <p className="text-xs font-bold text-rose-500">{submitError}</p>}

            <button
              type="button"
              disabled={saving}
              onClick={handleCompleteRegistration}
              className={`w-full py-3.5 rounded-2xl font-extrabold text-sm ${accentBtnClass}`}
            >
              {saving ? 'Activating Account...' : 'Complete Registration & Unlock MyOfizo'}
            </button>
          </div>
        )}

        {step === 'done' && (
          <div className="bg-white/95 dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 text-center space-y-3 shadow-2xs">
            <h2 className="text-lg font-black text-emerald-600">Registration Complete</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Your {accountType} profile is saved for <strong>{phone}</strong> and{' '}
              <strong>{email}</strong>. You can now find jobs, receive requests, and manage gigs.
            </p>
            <button
              type="button"
              onClick={onBack}
              className={`w-full py-3 rounded-2xl font-extrabold text-sm ${accentBtnClass}`}
            >
              Go to MyOfizo Home
            </button>
          </div>
        )}
      </div>
    </div>
  );
}