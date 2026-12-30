'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export type SeekerJobCard = {
  primaryRole: string;
  experienceYears: string;
  workArea: string;
  expectedRate: string;
  bio: string;
};

export type OnboardingCompletePayload = {
  role: 'hirer' | 'seeker';
  fullName: string;
  full_name: string;
  phone: string;
  email?: string;
  preferredLanguage?: string;
  seekerCard?: SeekerJobCard;
};

type FirstTimeOnboardingProps = {
  isOpen?: boolean;
  userId?: string;
  initialRole?: 'hirer' | 'seeker';
  initialName?: string;
  initialPhone?: string;
  initialEmail?: string;
  initialLanguage?: string;
  initialSeekerCard?: SeekerJobCard | null;
  existingSeekerCard?: SeekerJobCard | null;
  startAtSeekerCard?: boolean;
  onCompleteHirer?: (profileData: { full_name: string; phone: string }) => void;
  onCompleteSeeker?: (
    profileData: { full_name: string; phone: string },
    cardData: SeekerJobCard
  ) => void;
  onComplete?: (data: OnboardingCompletePayload) => Promise<void> | void;
  onClose?: () => void;
};

const POPULAR_ROLES = [
  'Electrician',
  'Plumber',
  'Carpenter',
  'Mason / Mistri',
  'Painter',
  'Delivery / Driver',
  'Helper / Labour',
  'AC / Appliance Tech',
  'Mobile / Computer Repair',
  'Data / Office / Field',
];

export default function FirstTimeOnboarding({
  isOpen = true,
  userId,
  initialRole = 'hirer',
  initialName = '',
  initialPhone = '',
  initialEmail = '',
  initialLanguage = 'en',
  initialSeekerCard = null,
  existingSeekerCard = null,
  startAtSeekerCard = false,
  onCompleteHirer,
  onCompleteSeeker,
  onComplete,
  onClose,
}: FirstTimeOnboardingProps) {
  const effectiveCard = initialSeekerCard ?? existingSeekerCard ?? null;

  const [step, setStep] = useState<'profile' | 'permissions' | 'role' | 'seeker_card'>('profile');

  // Step 1: Basic Profile
  const [fullName, setFullName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [savingProfile, setSavingProfile] = useState(false);
  const [formError, setFormError] = useState('');

  // Step 2: Permissions
  const [locationStatus, setLocationStatus] = useState<'idle' | 'granted' | 'denied'>('idle');
  const [notificationStatus, setNotificationStatus] = useState<'idle' | 'granted' | 'denied'>('idle');
  const [requestingPerm, setRequestingPerm] = useState(false);

  // Step 4: Seeker Job Card
  const [primaryRole, setPrimaryRole] = useState(effectiveCard?.primaryRole || '');
  const [experienceYears, setExperienceYears] = useState(effectiveCard?.experienceYears || '1-3 yrs');
  const [workArea, setWorkArea] = useState(effectiveCard?.workArea || '');
  const [expectedRate, setExpectedRate] = useState(effectiveCard?.expectedRate || '');
  const [bio, setBio] = useState(effectiveCard?.bio || '');
  const [savingCard, setSavingCard] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFullName(initialName || '');
    setPhone(initialPhone || '');
    setFormError('');

    if (startAtSeekerCard) {
      setStep('seeker_card');
    } else if (!initialName?.trim() || !initialPhone?.trim()) {
      setStep('profile');
    } else {
      setStep('permissions');
    }

    if (effectiveCard) {
      setPrimaryRole(effectiveCard.primaryRole || '');
      setExperienceYears(effectiveCard.experienceYears || '1-3 yrs');
      setWorkArea(effectiveCard.workArea || '');
      setExpectedRate(effectiveCard.expectedRate || '');
      setBio(effectiveCard.bio || '');
    }
  }, [isOpen, initialName, initialPhone, effectiveCard, startAtSeekerCard, initialRole]);

  if (!isOpen) return null;

  const upsertProfile = async (extraFields: Record<string, unknown> = {}) => {
    if (!userId) return { ok: true };
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();

    const payload: Record<string, unknown> = {
      id: userId,
      full_name: cleanName,
      phone: cleanPhone,
      ...(initialEmail ? { email: initialEmail } : {}),
      ...extraFields,
    };

    const { error } = await supabase
      .from('profiles')
      .upsert(payload, { onConflict: 'id' });

    if (error) {
      return { ok: false, message: error.message };
    }
    return { ok: true };
  };

  const handleProfileNext = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();

    if (!cleanName || !cleanPhone) {
      setFormError('Please enter both your Full Name and Mobile Number.');
      return;
    }

    setFormError('');
    setSavingProfile(true);
    try {
      const res = await upsertProfile();
      if (!res.ok) {
        setFormError(res.message || 'Could not save basic profile.');
        return;
      }
      setStep('permissions');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRequestLocation = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setLocationStatus('denied');
      return;
    }
    setRequestingPerm(true);
    navigator.geolocation.getCurrentPosition(
      () => {
        setLocationStatus('granted');
        setRequestingPerm(false);
      },
      () => {
        setLocationStatus('denied');
        setRequestingPerm(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleRequestNotification = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationStatus('denied');
      return;
    }
    setRequestingPerm(true);
    try {
      const res = await Notification.requestPermission();
      setNotificationStatus(res === 'granted' ? 'granted' : 'denied');
    } catch {
      setNotificationStatus('denied');
    } finally {
      setRequestingPerm(false);
    }
  };

  const handleSelectHirer = async () => {
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    if (!cleanName || !cleanPhone) {
      setStep('profile');
      setFormError('Please enter your name and mobile number first.');
      return;
    }

    setFormError('');
    const res = await upsertProfile({
      role: 'hirer',
      onboarding_completed: true,
    });
    if (!res.ok) {
      setFormError(res.message || 'Could not save role selection.');
      return;
    }

    onCompleteHirer?.({ full_name: cleanName, phone: cleanPhone });
    await onComplete?.({
      role: 'hirer',
      fullName: cleanName,
      full_name: cleanName,
      phone: cleanPhone,
      email: initialEmail || '',
      preferredLanguage: initialLanguage,
    });
  };

  const handleSelectSeeker = () => {
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    if (!cleanName || !cleanPhone) {
      setStep('profile');
      setFormError('Please enter your name and mobile number first.');
      return;
    }
    setFormError('');
    setStep('seeker_card');
  };

  const handleSaveSeekerCard = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    const cleanRole = primaryRole.trim();

    if (!cleanRole) {
      setFormError('Please select or enter your primary work role.');
      return;
    }

    setFormError('');
    setSavingCard(true);

    const cardPayload: SeekerJobCard = {
      primaryRole: cleanRole,
      experienceYears: experienceYears.trim() || '1-3 yrs',
      workArea: workArea.trim(),
      expectedRate: expectedRate.trim(),
      bio: bio.trim(),
    };

    try {
      if (userId) {
        const profRes = await upsertProfile({
          role: 'seeker',
          primary_skill: cleanRole,
          onboarding_completed: true,
        });
        if (!profRes.ok) {
          setFormError(profRes.message || 'Could not save profile.');
          return;
        }

        const { error: providerErr } = await supabase
          .from('service_providers')
          .upsert(
            {
              user_id: userId,
              service_type: cleanRole,
              experience: cardPayload.experienceYears,
              area: cardPayload.workArea || undefined,
              rate_per_day: cardPayload.expectedRate ? Number(cardPayload.expectedRate) || null : null,
              about: cardPayload.bio || undefined,
            },
            { onConflict: 'user_id' }
          );

        if (providerErr) {
          console.warn('service_providers note:', providerErr.message);
        }
      }

      onCompleteSeeker?.({ full_name: cleanName, phone: cleanPhone }, cardPayload);
      await onComplete?.({
        role: 'seeker',
        fullName: cleanName,
        full_name: cleanName,
        phone: cleanPhone,
        email: initialEmail || '',
        preferredLanguage: initialLanguage,
        seekerCard: cardPayload,
      });
    } finally {
      setSavingCard(false);
    }
  };

  const stepIndex =
    step === 'profile' ? 1 : step === 'permissions' ? 2 : step === 'role' ? 3 : 4;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-5 text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-800 shadow-2xl space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-sky-400">
                Step {stepIndex} of {step === 'seeker_card' ? 4 : 3} • Quick Setup
              </p>
              <h2 className="text-lg font-black">
                {step === 'profile' && 'Create Your Basic Profile'}
                {step === 'permissions' && 'Required Permissions'}
                {step === 'role' && 'How Will You Use MyOfizo?'}
                {step === 'seeker_card' && 'Complete Your Work Card'}
              </h2>
            </div>

            {onClose && step === 'seeker_card' && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-[#F2F5F9] dark:bg-slate-800 px-3 py-1 text-xs font-bold"
              >
                Close
              </button>
            )}
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((num) => (
              <div
                key={num}
                className={`h-1.5 rounded-full transition-all ${
                  num <= stepIndex
                    ? 'bg-blue-600 dark:bg-sky-400'
                    : 'bg-slate-200 dark:bg-slate-800'
                }`}
              />
            ))}
          </div>
        </div>

        {formError && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-300">
            {formError}
          </div>
        )}

        {step === 'profile' && (
          <form onSubmit={handleProfileNext} className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enter your name and mobile number so people nearby can connect with you easily.
            </p>

            <div>
              <label className="block text-xs font-extrabold mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">Mobile Number *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter your mobile number"
                className="w-full rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-extrabold transition"
            >
              {savingProfile ? 'Saving...' : 'Continue →'}
            </button>
          </form>
        )}

        {step === 'permissions' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enable location for nearby jobs and map directions, and notifications for real-time updates.
            </p>

            <div className="rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold">Location Access</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Used to find nearby work and show map directions.
                </p>
              </div>
              <button
                type="button"
                disabled={requestingPerm}
                onClick={handleRequestLocation}
                className={`px-3 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 ${
                  locationStatus === 'granted'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-blue-600 hover:bg-blue-500 text-white'
                }`}
              >
                {locationStatus === 'granted'
                  ? 'Allowed'
                  : locationStatus === 'denied'
                    ? 'Retry'
                    : 'Allow'}
              </button>
            </div>

            <div className="rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold">Notifications</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Used to alert you about new job requests and messages.
                </p>
              </div>
              <button
                type="button"
                disabled={requestingPerm}
                onClick={handleRequestNotification}
                className={`px-3 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 ${
                  notificationStatus === 'granted'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-blue-600 hover:bg-blue-500 text-white'
                }`}
              >
                {notificationStatus === 'granted'
                  ? 'Allowed'
                  : notificationStatus === 'denied'
                    ? 'Skipped'
                    : 'Allow'}
              </button>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStep('profile')}
                className="px-4 py-3 rounded-2xl bg-[#F2F5F9] dark:bg-slate-800 text-xs font-extrabold"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => setStep('role')}
                className="flex-1 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-extrabold transition"
              >
                Next →
              </button>
            </div>
          </div>
        )}

        {step === 'role' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Choose how you want to start. You can switch between both modes anytime.
            </p>

            <button
              type="button"
              onClick={handleSelectHirer}
              className={`w-full text-left rounded-2xl bg-[#F6F8FB] hover:bg-blue-50 dark:bg-slate-950 dark:hover:bg-slate-800/80 border p-4 transition space-y-1 ${
                initialRole === 'hirer'
                  ? 'border-blue-500/70'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  I am a Hirer
                </span>
                <span className="text-xs font-extrabold text-blue-600 dark:text-sky-400">
                  Job Post →
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Open Job Post mode to post daily work and find local workers.
              </p>
            </button>

            <button
              type="button"
              onClick={handleSelectSeeker}
              className={`w-full text-left rounded-2xl bg-[#F6F8FB] hover:bg-emerald-50 dark:bg-slate-950 dark:hover:bg-slate-800/80 border p-4 transition space-y-1 ${
                initialRole === 'seeker'
                  ? 'border-emerald-500/70'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  I am a Job Seeker
                </span>
                <span className="text-xs font-extrabold text-emerald-600">
                  Work Card →
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Set up your work card first and open Job Find mode.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setStep('permissions')}
              className="w-full py-2.5 rounded-2xl bg-[#F2F5F9] dark:bg-slate-800 text-xs font-extrabold"
            >
              ← Back to Permissions
            </button>
          </div>
        )}

        {step === 'seeker_card' && (
          <form onSubmit={handleSaveSeekerCard} className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Register your primary role to open <strong>Job Find</strong> mode.
            </p>

            <div>
              <label className="block text-xs font-extrabold mb-1">
                Primary Work Role *
              </label>
              <input
                type="text"
                required
                value={primaryRole}
                onChange={(e) => setPrimaryRole(e.target.value)}
                placeholder="e.g., Electrician, Plumber, Driver, Helper"
                className="w-full rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {POPULAR_ROLES.map((roleItem) => {
                  const active = primaryRole.toLowerCase() === roleItem.toLowerCase();
                  return (
                    <button
                      key={roleItem}
                      type="button"
                      onClick={() => setPrimaryRole(roleItem)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition ${
                        active
                          ? 'bg-blue-600 text-white'
                          : 'bg-[#F2F5F9] dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {roleItem}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-extrabold mb-1">Experience</label>
                <input
                  type="text"
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  placeholder="e.g., 2 years or Fresher"
                  className="w-full rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold mb-1">Expected Rate (INR/day)</label>
                <input
                  type="number"
                  min={0}
                  value={expectedRate}
                  onChange={(e) => setExpectedRate(e.target.value)}
                  placeholder="e.g., 600"
                  className="w-full rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">Preferred Work Area</label>
              <input
                type="text"
                value={workArea}
                onChange={(e) => setWorkArea(e.target.value)}
                placeholder="Area, city, or locality"
                className="w-full rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">Short Summary (Optional)</label>
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Brief summary of your work experience"
                className="w-full rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              {!startAtSeekerCard && (
                <button
                  type="button"
                  onClick={() => setStep('role')}
                  className="px-4 py-3 rounded-2xl bg-[#F2F5F9] dark:bg-slate-800 text-xs font-extrabold"
                >
                  ← Back
                </button>
              )}
              <button
                type="submit"
                disabled={savingCard}
                className="flex-1 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold transition"
              >
                {savingCard ? 'Saving...' : 'Save Work Card & Find Jobs →'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}