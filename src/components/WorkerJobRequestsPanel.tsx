'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const THIRTY_MIN_MS = 30 * 60 * 1000;

type WorkerJobRequestsPanelProps = {
  currentUserId?: string;
  refreshKey?: number;
  onUpdated?: () => void;
  onOpenChat?: (targetUser: { id: string; full_name?: string; phone?: string }, prefillText?: string) => void;
};

type NegotiateOption = 'people' | 'pay' | 'datetime' | null;

export default function WorkerJobRequestsPanel({
  currentUserId,
  refreshKey = 0,
  onUpdated,
  onOpenChat,
}: WorkerJobRequestsPanelProps) {
  const [requests, setRequests] = useState<any[]>([]);
  const [senderNames, setSenderNames] = useState<Record<string, { full_name: string; phone?: string }>>({});
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [loading, setLoading] = useState(false);

  // Detail modal & negotiation state
  const [selectedRequest, setSelectedRequest] = useState<any | null>(null);
  const [negotiateMode, setNegotiateMode] = useState<NegotiateOption>(null);
  const [proposedPeople, setProposedPeople] = useState<number>(1);
  const [proposedPay, setProposedPay] = useState<string>('500');
  const [proposedDate, setProposedDate] = useState<string>('');
  const [proposedTime, setProposedTime] = useState<string>('09:00');
  const [negotiateNote, setNegotiateNote] = useState<string>('');
  const [sendingNegotiation, setSendingNegotiation] = useState(false);

  // Live 1-second ticker for 30-minute countdown
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('status', 'pending_provider')
        .order('created_at', { ascending: false });

      if (error) throw error;
      const list = (data || []).filter((j: any) =>
        currentUserId ? String(j.target_provider_id) === String(currentUserId) : true
      );

      setRequests(list);

      const hirerIds = Array.from(
        new Set(list.map((j: any) => String(j.hirer_id || '')).filter(Boolean))
      );

      if (hirerIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name, phone')
          .in('id', hirerIds);

        const map: Record<string, { full_name: string; phone?: string }> = {};
        (profilesData || []).forEach((p: any) => {
          map[String(p.id)] = {
            full_name: p.full_name || 'Hirer',
            phone: p.phone || '',
          };
        });
        setSenderNames(map);
      }
    } catch {
      // ignore if table not ready
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [currentUserId, refreshKey]);

  const getRemainingMs = (job: any) => {
    const createdTime = job?.created_at ? new Date(job.created_at).getTime() : nowMs;
    return Math.max(0, createdTime + THIRTY_MIN_MS - nowMs);
  };

  const formatCountdown = (remainingMs: number) => {
    const totalSeconds = Math.floor(remainingMs / 1000);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Auto-expire requests once 30 minutes are over
  useEffect(() => {
    if (requests.length === 0) return;

    const expiredJobs = requests.filter((job) => getRemainingMs(job) <= 0);
    if (expiredJobs.length === 0) return;

    (async () => {
      for (const job of expiredJobs) {
        await supabase
          .from('jobs')
          .update({
            status: 'auto_cancelled',
            expired_at: new Date().toISOString(),
          })
          .eq('id', job.id);
      }
      setRequests((prev) => prev.filter((j) => getRemainingMs(j) > 0));
      if (selectedRequest && expiredJobs.some((e) => e.id === selectedRequest.id)) {
        setSelectedRequest(null);
      }
      onUpdated?.();
    })();
  }, [nowMs, requests]);

  const handleAction = async (job: any, status: 'accepted' | 'rejected') => {
    const { error } = await supabase
      .from('jobs')
      .update({
        status: status === 'accepted' ? 'scheduled' : 'rejected',
      })
      .eq('id', job.id);

    if (error) return alert(error.message);

    if (status === 'accepted' && currentUserId) {
      await supabase.from('applications').insert({
        job_id: job.id,
        worker_id: currentUserId,
        status: 'scheduled',
      });
    }

    if (selectedRequest?.id === job.id) {
      setSelectedRequest(null);
      setNegotiateMode(null);
    }

    await loadRequests();
    onUpdated?.();
  };

  const openRequestDetail = (req: any) => {
    setSelectedRequest(req);
    setNegotiateMode(null);
    setProposedPeople(Number(req.people_needed) || 1);
    setProposedPay(String(req.pay_per_person || 500));
    setProposedDate(req.work_date || '');
    setProposedTime(req.work_time || '09:00');
    setNegotiateNote('');
  };

  const handleSendNegotiationMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || !negotiateMode) return;

    setSendingNegotiation(true);
    try {
      const senderInfo = senderNames[String(selectedRequest.hirer_id)] || {
        full_name: 'Hirer',
        phone: '',
      };

      let summaryLine = '';
      if (negotiateMode === 'people') {
        summaryLine = `Negotiate (${selectedRequest.job_type}): Need ${proposedPeople} people instead of ${selectedRequest.people_needed || 1}.`;
      } else if (negotiateMode === 'pay') {
        summaryLine = `Negotiate (${selectedRequest.job_type}): Proposed pay ₹${proposedPay}/person (was ₹${selectedRequest.pay_per_person || 0}).`;
      } else if (negotiateMode === 'datetime') {
        summaryLine = `Negotiate (${selectedRequest.job_type}): Proposed Date ${proposedDate || selectedRequest.work_date} at ${proposedTime || selectedRequest.work_time}.`;
      }

      const fullMessage = negotiateNote.trim()
        ? `${summaryLine} Note: ${negotiateNote.trim()}`
        : summaryLine;

      if (currentUserId && selectedRequest.hirer_id) {
        await supabase.from('messages').insert({
          sender_id: currentUserId,
          receiver_id: String(selectedRequest.hirer_id),
          body: fullMessage,
        });
      }

      await supabase
        .from('jobs')
        .update({
          proposed_people: Number(proposedPeople) || selectedRequest.people_needed || 1,
          proposed_pay: Number(proposedPay) || selectedRequest.pay_per_person || 0,
          proposed_date: proposedDate || selectedRequest.work_date || null,
          proposed_time: proposedTime || selectedRequest.work_time || null,
          provider_note: fullMessage,
        })
        .eq('id', selectedRequest.id);

      alert('Negotiation message sender ko bhej diya gaya hai!');
      setNegotiateMode(null);
      if (onOpenChat && selectedRequest.hirer_id) {
        onOpenChat(
          {
            id: String(selectedRequest.hirer_id),
            full_name: senderInfo.full_name,
            phone: senderInfo.phone,
          },
          fullMessage
        );
      }
      await loadRequests();
      onUpdated?.();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Negotiation send karne mein error aaya.');
    } finally {
      setSendingNegotiation(false);
    }
  };

  if (loading && requests.length === 0) return null;

  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-slate-900 dark:text-white">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-black">Requests</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Latest requests on top • Respond or negotiate within 30 minutes
          </p>
        </div>
        <span className="rounded-full bg-blue-50 dark:bg-sky-950/60 text-blue-700 dark:text-sky-300 px-2.5 py-1 text-[11px] font-extrabold">
          {requests.length} Active
        </span>
      </div>

      {requests.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
          No new direct job requests right now.
        </p>
      ) : (
        <div className="space-y-2.5">
          {requests.map((req) => {
            const remMs = getRemainingMs(req);
            const sender = senderNames[String(req.hirer_id)] || {
              full_name: req.hirer_name || 'Hirer',
              phone: req.hirer_phone || '',
            };

            return (
              <div
                key={req.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 space-y-2.5"
              >
                <div
                  onClick={() => openRequestDetail(req)}
                  className="cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {sender.full_name} • {req.job_type}
                    </p>
                    <span className="rounded-lg bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 px-2 py-0.5 text-[11px] font-black tabular-nums">
                      ⏱ {formatCountdown(remMs)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {req.description || 'Direct job request'}
                  </p>

                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <span className="text-slate-500 dark:text-slate-400">
                      📅 {req.work_date || 'Date TBD'} • {req.work_time || ''}
                    </span>
                    <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                      ₹{req.pay_per_person || 0}
                    </span>
                  </div>
                </div>

                {/* Direct Accept / Reject Buttons Below Job Tab */}
                <div className="flex items-center gap-2 pt-1 border-t border-slate-200/80 dark:border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => handleAction(req, 'accepted')}
                    className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(req, 'rejected')}
                    className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold transition"
                  >
                    Reject
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FULL REQUEST DETAILS MODAL WITH CALL, MESSAGE, ACCEPT, REJECT & NEGOTIATE */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-slate-900 dark:text-white shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-black">{selectedRequest.job_type}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Time left: <strong className="text-amber-600 dark:text-amber-400 tabular-nums">{formatCountdown(getRemainingMs(selectedRequest))}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedRequest(null);
                  setNegotiateMode(null);
                }}
                className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-bold"
              >
                Close
              </button>
            </div>

            {(() => {
              const sender = senderNames[String(selectedRequest.hirer_id)] || {
                full_name: selectedRequest.hirer_name || 'Hirer',
                phone: selectedRequest.hirer_phone || '',
              };

              return (
                <>
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 text-xs space-y-1.5">
                    <p><strong>Sender:</strong> {sender.full_name}</p>
                    {sender.phone && <p><strong>Sender Phone:</strong> {sender.phone}</p>}
                    <p><strong>Place of Job:</strong> {selectedRequest.location_name || 'Nearby Area'}</p>
                    <p><strong>Date & Time:</strong> {selectedRequest.work_date || 'N/A'} at {selectedRequest.work_time || 'N/A'}</p>
                    <p><strong>Pay:</strong> ₹{selectedRequest.pay_per_person || 0}</p>
                    <p><strong>People Needed:</strong> {selectedRequest.people_needed || 1}</p>
                    <p><strong>Description:</strong> {selectedRequest.description || 'No description'}</p>
                  </div>

                  {/* Call & Message Sender */}
                  <div className="grid grid-cols-2 gap-2">
                    {sender.phone ? (
                      <a
                        href={`tel:${sender.phone}`}
                        className="py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-center text-xs font-extrabold"
                      >
                        📞 Call Sender
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 opacity-50 text-xs font-extrabold"
                      >
                        📞 Call Sender
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (onOpenChat && selectedRequest.hirer_id) {
                          onOpenChat({
                            id: String(selectedRequest.hirer_id),
                            full_name: sender.full_name,
                            phone: sender.phone,
                          });
                        }
                      }}
                      className="py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold"
                    >
                      💬 Message Sender
                    </button>
                  </div>

                  {/* Accept / Reject / Negotiate */}
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleAction(selectedRequest, 'accepted')}
                      className="py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(selectedRequest, 'rejected')}
                      className="py-2.5 rounded-xl bg-rose-600 text-white text-xs font-extrabold"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => setNegotiateMode((prev) => (prev ? null : 'pay'))}
                      className="py-2.5 rounded-xl bg-amber-600 text-white text-xs font-extrabold"
                    >
                      Negotiate
                    </button>
                  </div>

                  {/* Negotiation Options: More People | Change Pay | Change Date/Time */}
                  {negotiateMode && (
                    <form
                      onSubmit={handleSendNegotiationMessage}
                      className="rounded-2xl border border-amber-300/60 dark:border-amber-700/50 bg-amber-50/70 dark:bg-slate-950 p-3.5 space-y-3"
                    >
                      <p className="text-xs font-extrabold">Choose What to Negotiate:</p>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setNegotiateMode('people')}
                          className={`py-2 px-2 rounded-xl text-[11px] font-extrabold border ${
                            negotiateMode === 'people'
                              ? 'bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 border-transparent'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          More People
                        </button>
                        <button
                          type="button"
                          onClick={() => setNegotiateMode('pay')}
                          className={`py-2 px-2 rounded-xl text-[11px] font-extrabold border ${
                            negotiateMode === 'pay'
                              ? 'bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 border-transparent'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          Change Pay
                        </button>
                        <button
                          type="button"
                          onClick={() => setNegotiateMode('datetime')}
                          className={`py-2 px-2 rounded-xl text-[11px] font-extrabold border ${
                            negotiateMode === 'datetime'
                              ? 'bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 border-transparent'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          Date / Time
                        </button>
                      </div>

                      {negotiateMode === 'people' && (
                        <div>
                          <label className="block text-[11px] font-bold mb-1">Proposed People Needed</label>
                          <input
                            type="number"
                            min={1}
                            value={proposedPeople}
                            onChange={(e) => setProposedPeople(Number(e.target.value))}
                            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                          />
                        </div>
                      )}

                      {negotiateMode === 'pay' && (
                        <div>
                          <label className="block text-[11px] font-bold mb-1">Proposed Pay per Person (₹)</label>
                          <input
                            type="number"
                            min={1}
                            value={proposedPay}
                            onChange={(e) => setProposedPay(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                          />
                        </div>
                      )}

                      {negotiateMode === 'datetime' && (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-bold mb-1">New Date</label>
                            <input
                              type="date"
                              value={proposedDate}
                              onChange={(e) => setProposedDate(e.target.value)}
                              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold mb-1">New Time</label>
                            <input
                              type="time"
                              value={proposedTime}
                              onChange={(e) => setProposedTime(e.target.value)}
                              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs"
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label className="block text-[11px] font-bold mb-1">Optional Note to Sender</label>
                        <input
                          type="text"
                          value={negotiateNote}
                          onChange={(e) => setNegotiateNote(e.target.value)}
                          placeholder="Add extra detail for sender..."
                          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={sendingNegotiation}
                        className="w-full py-2.5 rounded-xl bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-extrabold"
                      >
                        {sendingNegotiation ? 'Sending...' : 'Send Negotiation Message to Sender'}
                      </button>
                    </form>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}
    </section>
  );
}
