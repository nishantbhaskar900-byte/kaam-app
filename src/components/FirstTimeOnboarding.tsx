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

type FirstTimeOnboardingProps = {
  isOpen: boolean;
  userId?: string;
  initialName?: string;
  initialPhone?: string;
  initialEmail?: string;
  initialSeekerCard?: SeekerJobCard | null;
  startAtSeekerCard?: boolean;
  onCompleteHirer: (profileData: { full_name: string; phone: string }) => void;
  onCompleteSeeker: (
    profileData: { full_name: string; phone: string },
    cardData: SeekerJobCard
  ) => void;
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
  isOpen,
  userId,
  initialName = '',
  initialPhone = '',
  initialEmail = '',
  initialSeekerCard = null,
  startAtSeekerCard = false,
  onCompleteHirer,
  onCompleteSeeker,
  onClose,
}: FirstTimeOnboardingProps) {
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
  const [primaryRole, setPrimaryRole] = useState(initialSeekerCard?.primaryRole || '');
  const [experienceYears, setExperienceYears] = useState(initialSeekerCard?.experienceYears || '1-3 yrs');
  const [workArea, setWorkArea] = useState(initialSeekerCard?.workArea || '');
  const [expectedRate, setExpectedRate] = useState(initialSeekerCard?.expectedRate || '');
  const [bio, setBio] = useState(initialSeekerCard?.bio || '');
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

    if (initialSeekerCard) {
      setPrimaryRole(initialSeekerCard.primaryRole || '');
      setExperienceYears(initialSeekerCard.experienceYears || '1-3 yrs');
      setWorkArea(initialSeekerCard.workArea || '');
      setExpectedRate(initialSeekerCard.expectedRate || '');
      setBio(initialSeekerCard.bio || '');
    }
  }, [isOpen, initialName, initialPhone, initialSeekerCard, startAtSeekerCard]);

  if (!isOpen) return null;

  const saveBasicProfileToDb = async () => {
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();

    if (!cleanName || !cleanPhone) {
      setFormError('Please enter both your Full Name and Mobile Number.');
      return false;
    }

    setFormError('');
    setSavingProfile(true);
    try {
      if (userId) {
        const { error } = await supabase
          .from('profiles')
          .upsert(
            {
              id: userId,
              full_name: cleanName,
              phone: cleanPhone,
              email: initialEmail || undefined,
            },
            { onConflict: 'id' }
          );
        if (error) {
          console.warn('Profile upsert note:', error.message);
        }
      }
      return true;
    } finally {
      setSavingProfile(false);
    }
  };

  const handleProfileNext = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await saveBasicProfileToDb();
    if (ok) {
      setStep('permissions');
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
      setFormError('Please complete your name and phone first.');
      return;
    }

    if (userId) {
      await supabase
        .from('profiles')
        .upsert(
          {
            id: userId,
            full_name: cleanName,
            phone: cleanPhone,
            role: 'hirer',
          },
          { onConflict: 'id' }
        );
    }

    onCompleteHirer({ full_name: cleanName, phone: cleanPhone });
  };

  const handleSelectSeeker = () => {
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    if (!cleanName || !cleanPhone) {
      setStep('profile');
      setFormError('Please complete your name and phone first.');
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
      setFormError('Please select or enter your main job / work role.');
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
        await supabase
          .from('profiles')
          .upsert(
            {
              id: userId,
              full_name: cleanName,
              phone: cleanPhone,
              role: 'seeker',
              primary_skill: cleanRole,
            },
            { onConflict: 'id' }
          );

        await supabase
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
      }
    } catch {
      // localStorage fallback still saves card cleanly
    } finally {
      setSavingCard(false);
    }

    onCompleteSeeker({ full_name: cleanName, phone: cleanPhone }, cardPayload);
  };

  const stepIndex =
    step === 'profile' ? 1 : step === 'permissions' ? 2 : step === 'role' ? 3 : 4;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-5 text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-800 shadow-2xl space-y-4">
        {/* Top Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-sky-400">
                Step {stepIndex} of {step === 'seeker_card' ? 4 : 3} • Quick Setup
              </p>
              <h2 className="text-lg font-black">
                {step === 'profile' && 'Apni Basic Profile Banayein'}
                {step === 'permissions' && 'Zaroori Permissions'}
                {step === 'role' && 'Aap Kaun Hain?'}
                {step === 'seeker_card' && 'Apna Job Card Bharain'}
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

        {/* STEP 1: BASIC PROFILE */}
        {step === 'profile' && (
          <form onSubmit={handleProfileNext} className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Shuru karne ke liye apna naam aur mobile number daalein taaki log aapse aasani se connect kar sakein.
            </p>

            <div>
              <label className="block text-xs font-extrabold mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Apna poora naam likhein"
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
                placeholder="10-digit mobile number"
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

        {/* STEP 2: PERMISSIONS */}
        {step === 'permissions' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Aas-paas ke kaam, sahi location directions, aur naye messages/requests ke alerts ke liye permissions dein.
            </p>

            <div className="rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold">📍 Location Access</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Nearby jobs dikhane aur Maps directions ke liye.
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
                  ? '✓ Allowed'
                  : locationStatus === 'denied'
                    ? 'Retry'
                    : 'Allow'}
              </button>
            </div>

            <div className="rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold">🔔 Notifications</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Nayi job request ya message aane par turant alert ke liye.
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
                  ? '✓ Allowed'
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

        {/* STEP 3: HIRER OR SEEKER */}
        {step === 'role' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Abhi aap kis kaam ke liye aaye hain? (Aap baad mein bhi dono modes ka use kar sakte hain.)
            </p>

            <button
              type="button"
              onClick={handleSelectHirer}
              className="w-full text-left rounded-2xl bg-[#F6F8FB] hover:bg-blue-50 dark:bg-slate-950 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 p-4 transition space-y-1"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  🧑‍💼 I am a Hirer (Kaam Denewala)
                </span>
                <span className="text-xs font-extrabold text-blue-600 dark:text-sky-400">
                  Job Post →
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Seedha Job Post mode khulega. Job post karte waqt profile details poori check hongi.
              </p>
            </button>

            <button
              type="button"
              onClick={handleSelectSeeker}
              className="w-full text-left rounded-2xl bg-[#F6F8FB] hover:bg-emerald-50 dark:bg-slate-950 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 p-4 transition space-y-1"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  🛠️ I am a Seeker (Kaam Khojne Wala)
                </span>
                <span className="text-xs font-extrabold text-emerald-600">
                  Job Card →
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pehle apna Job Card fill karein taaki aapka main kaam register ho aur Job Find khul jaye.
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

        {/* STEP 4: SEEKER JOB CARD */}
        {step === 'seeker_card' && (
          <form onSubmit={handleSaveSeekerCard} className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Apna primary role register karein. Save karte hi aapka <strong>Job Find</strong> mode open ho jayega.
            </p>

            <div>
              <label className="block text-xs font-extrabold mb-1">
                Primary Job / Kaam Role *
              </label>
              <input
                type="text"
                required
                value={primaryRole}
                onChange={(e) => setPrimaryRole(e.target.value)}
                placeholder="Jaise: Electrician, Plumber, Driver, Helper..."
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
                  placeholder="Jaise: 2 years / Fresher"
                  className="w-full rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold mb-1">Expected Rate (₹/day)</label>
                <input
                  type="number"
                  min={0}
                  value={expectedRate}
                  onChange={(e) => setExpectedRate(e.target.value)}
                  placeholder="Jaise: 600"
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
                placeholder="Apna area / city / locality"
                className="w-full rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">Short Note (Optional)</label>
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Apne kaam ke baare mein 1 line"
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
                {savingCard ? 'Registering...' : 'Save Job Card & Find Jobs →'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
 