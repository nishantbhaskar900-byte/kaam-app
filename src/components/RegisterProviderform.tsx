'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const CATEGORIES = [
  'Electrician',
  'Plumber',
  'Carpenter',
  'Painter',
  'AC / Appliance Repair',
  'Mason / Mistri',
  'Cleaning',
  'Driver',
  'Delivery Partner',
  'Helper',
  'Technician',
];

type RegisterProviderFormProps = {
  onSuccess?: () => void;
};

export default function RegisterProviderForm({ onSuccess }: RegisterProviderFormProps) {
  const [userId, setUserId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('Electrician');
  const [customCategory, setCustomCategory] = useState('');
  const [areaName, setAreaName] = useState('');
  const [city, setCity] = useState('');
  const [wantsPriorityBenefit, setWantsPriorityBenefit] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user?.id) {
        setUserId(data.user.id);
      }
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setErrorMsg(null);

    const finalCategory = customCategory.trim() || category.trim();

    if (!fullName.trim() || !areaName.trim() || !finalCategory) {
      setErrorMsg('Please enter your full name, work category, and area.');
      return;
    }

    setSubmitting(true);
    try {
      const activeUserId =
        userId || (await supabase.auth.getUser()).data?.user?.id || null;

      const payload: Record<string, any> = {
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        category: finalCategory,
        area_name: areaName.trim(),
        city: city.trim(),
        has_priority_plan: wantsPriorityBenefit,
        priority_status: wantsPriorityBenefit ? 'pending' : 'none',
        priority_until: null,
      };

      if (activeUserId) {
        payload.user_id = activeUserId;
      }

      const { error } = activeUserId
        ? await supabase
            .from('service_providers')
            .upsert([payload], { onConflict: 'user_id' })
        : await supabase.from('service_providers').insert([payload]);

      if (error) {
        // Fallback to plain insert if unique index on user_id does not exist yet
        const fallbackRes = await supabase.from('service_providers').insert([payload]);
        if (fallbackRes.error) throw fallbackRes.error;
      }

      setMessage(
        wantsPriorityBenefit
          ? 'Work card saved! Your area top-suggestion priority request has also been recorded.'
          : 'Work card saved! Your profile is now listed by area and category.'
      );

      setFullName('');
      setPhone('');
      setCustomCategory('');
      setAreaName('');
      setCity('');
      setWantsPriorityBenefit(false);

      if (onSuccess) onSuccess();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to save work card.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-900 p-4 text-white"
    >
      <h3 className="text-lg font-semibold">Worker / Service Provider Registration</h3>

      <div>
        <label className="mb-1 block text-sm text-neutral-300">Full Name *</label>
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="e.g., Ramesh Sharma"
          className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm outline-none focus:border-blue-500"
          required
        />
      </div>

      <div>
        <label className="mb-1 block text-sm text-neutral-300">Mobile Number</label>
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="10-digit mobile number"
          className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm outline-none focus:border-blue-500"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm text-neutral-300">Work / Category *</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm text-neutral-300">Area / Locality *</label>
          <input
            type="text"
            value={areaName}
            onChange={(e) => setAreaName(e.target.value)}
            placeholder="Area or locality"
            className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm outline-none focus:border-blue-500"
            required
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm text-neutral-300">Custom Category (Optional)</label>
        <input
          type="text"
          value={customCategory}
          onChange={(e) => setCustomCategory(e.target.value)}
          placeholder="Type if your role is not in the list"
          className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm outline-none focus:border-blue-500"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm text-neutral-300">City</label>
        <input
          type="text"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="City name"
          className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm outline-none focus:border-blue-500"
        />
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-neutral-800 bg-neutral-950 p-3 text-sm">
        <input
          type="checkbox"
          checked={wantsPriorityBenefit}
          onChange={(e) => setWantsPriorityBenefit(e.target.checked)}
          className="mt-1 h-4 w-4 accent-blue-500"
        />
        <span className="text-neutral-200">
          Would you like to appear at the top of suggestions when someone in your area searches for your category? (Priority benefit)
        </span>
      </label>

      {errorMsg && <p className="text-sm text-red-400">{errorMsg}</p>}
      {message && <p className="text-sm text-emerald-400">{message}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
      >
        {submitting ? 'Saving...' : 'Save Work Card'}
      </button>
    </form>
  );
}
