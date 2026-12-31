import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarCheck, LogOut, Search, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  AppointmentRecord,
  cancelAppointmentByPatient,
  requestAppointmentReschedule,
  subscribePatientAppointments,
  updatePatientContact,
} from '../lib/firestoreService';
import { getFirebaseErrorMessage } from '../utils/firebaseHelpers';
import { formatShortDate, getISTDateString, isTerminalAppointmentStatus } from '../utils/bookingLogic';
import { LanguageToggle } from '../components/LanguageToggle';

export function PatientPortalPage() {
  const { user, authReady, signIn, logout, t, lang } = useApp();
  const [searchParams] = useSearchParams();
  const initialLookup = searchParams.get('lookup') || '';

  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [lookup, setLookup] = useState(initialLookup);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [rescheduleTarget, setRescheduleTarget] = useState<AppointmentRecord | null>(null);
  const [rescheduleNote, setRescheduleNote] = useState('');
  const [contactTarget, setContactTarget] = useState<AppointmentRecord | null>(null);
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setAppointments([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const unsubscribe = subscribePatientAppointments(
      user.uid,
      (list) => {
        setAppointments(list);
        setLoading(false);
      },
      (err) => {
        setError(
          getFirebaseErrorMessage(err, 'Unable to load your appointments right now. Please try again.')
        );
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [authReady, user?.uid]);

  const todayIST = getISTDateString();
  const filtered = useMemo(() => {
    const q = lookup.trim().toUpperCase();
    if (!q) return appointments;
    return appointments.filter((a) => a.bookingId.toUpperCase().includes(q));
  }, [appointments, lookup]);

  const upcoming = filtered.filter(
    (a) => !isTerminalAppointmentStatus(a.status) && a.appointmentDate >= todayIST
  );
  const previous = filtered.filter(
    (a) => isTerminalAppointmentStatus(a.status) || a.appointmentDate < todayIST
  );

  const handleCancel = async (apt: AppointmentRecord) => {
    setError('');
    try {
      await cancelAppointmentByPatient(apt);
      setNotice(`Appointment ${apt.bookingId} cancelled and time slot released.`);
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Could not cancel this appointment.'));
    }
  };

  const handleRescheduleSubmit = async () => {
    if (!rescheduleTarget) return;
    setError('');
    try {
      await requestAppointmentReschedule(rescheduleTarget.id, rescheduleNote || 'Requested via Patient Portal');
      setNotice(`Reschedule request submitted for ${rescheduleTarget.bookingId}.`);
      setRescheduleTarget(null);
      setRescheduleNote('');
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Could not submit reschedule request.'));
    }
  };

  const handleContactUpdate = async () => {
    if (!contactTarget || newPhone.trim().length < 8) return;
    setError('');
    try {
      await updatePatientContact(contactTarget.id, newPhone, newEmail);
      setNotice(`Updated contact details for ${contactTarget.bookingId}.`);
      setContactTarget(null);
    } catch (err) {
      setError(getFirebaseErrorMessage(err, 'Could not update contact details.'));
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
        Loading portal...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 space-y-6">
        <div className="flex justify-end">
          <LanguageToggle />
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-5 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#E6F2FB] text-[#0877C9] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{t.portal.title}</h1>
          <p className="text-sm text-slate-600 leading-relaxed">{t.portal.subtitle}</p>
          {initialLookup && (
            <p className="text-xs text-slate-500 bg-[#F4F9FD] rounded-lg p-3 font-mono">
              {t.hero.lookupAuthNotice} ({initialLookup})
            </p>
          )}
          <button
            type="button"
            onClick={() =>
              signIn().catch((err) =>
                setError(getFirebaseErrorMessage(err, 'Sign-in was cancelled or blocked.'))
              )
            }
            className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#0877C9] rounded-lg hover:bg-[#065FA3] transition-colors cursor-pointer"
          >
            {t.portal.signInCta}
          </button>
          {error && <p className="text-xs text-[#DC2626]">{error}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">{t.portal.title}</h1>
          <p className="text-sm text-slate-600">
            Signed in as <span className="font-medium text-slate-900">{user.email}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <LanguageToggle />
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t.portal.signOutCta}
          </button>
        </div>
      </div>

      {notice && (
        <div className="bg-teal-50 border border-teal-200 text-teal-900 text-sm rounded-xl p-4">
          {notice}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-[#DC2626] text-sm rounded-xl p-4">
          {error}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <label htmlFor="portal-lookup" className="sr-only">
            {t.portal.lookupHeading}
          </label>
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="portal-lookup"
            type="text"
            value={lookup}
            onChange={(e) => setLookup(e.target.value)}
            placeholder="Filter by SIH-YYYY-XXXXXX"
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg font-mono"
          />
        </div>
        <Link
          to="/book"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0877C9] rounded-lg hover:bg-[#065FA3] whitespace-nowrap"
        >
          <CalendarCheck className="w-4 h-4" />
          {t.nav.book}
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="h-24 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          <div className="h-24 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        </div>
      ) : (
        <div className="space-y-10">
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">
              {t.portal.upcoming} ({upcoming.length})
            </h2>
            {upcoming.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-sm text-slate-600">
                {t.portal.empty}
              </div>
            ) : (
              <div className="grid gap-4">
                {upcoming.map((apt) => (
                  <article
                    key={apt.id}
                    className="bg-white border border-slate-200/90 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span className="font-mono font-semibold text-[#0877C9] tabular-nums">
                          {apt.bookingId}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="font-medium text-slate-800">{t.statuses[apt.status]}</span>
                        {apt.rescheduleRequested && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="text-amber-700 font-medium">Reschedule Requested</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {apt.doctorName} — {apt.departmentName}
                      </h3>
                      <p className="text-sm text-slate-600 tabular-nums">
                        {formatShortDate(apt.appointmentDate, lang)} · {apt.timeSlot} · {apt.appointmentType}
                      </p>
                      <p className="text-xs text-slate-500">
                        Patient: {apt.patientName} · {apt.patientPhone}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setContactTarget(apt);
                          setNewPhone(apt.patientPhone);
                          setNewEmail(apt.patientEmail || '');
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                      >
                        {t.portal.editContact}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRescheduleTarget(apt)}
                        className="px-3 py-1.5 text-xs font-medium text-[#0877C9] bg-[#E6F2FB] hover:bg-[#D5E9F8] rounded-lg cursor-pointer"
                      >
                        {t.portal.requestReschedule}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancel(apt)}
                        className="px-3 py-1.5 text-xs font-medium text-[#DC2626] bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                      >
                        {t.portal.cancelBooking}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">
              {t.portal.previous} ({previous.length})
            </h2>
            {previous.length === 0 ? (
              <p className="text-sm text-slate-500">No previous or cancelled appointments.</p>
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
                {previous.map((apt) => (
                  <div key={apt.id} className="p-5 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div>
                      <div className="font-semibold text-slate-900">{apt.doctorName} · {apt.departmentName}</div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {apt.bookingId} · {formatShortDate(apt.appointmentDate, lang)} · {apt.timeSlot}
                      </div>
                    </div>
                    <span className="text-xs font-medium text-slate-600">{t.statuses[apt.status]}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">{t.portal.requestReschedule}</h3>
              <button type="button" onClick={() => setRescheduleTarget(null)} aria-label="Close" className="p-1 text-slate-500 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Booking <span className="font-mono font-semibold">{rescheduleTarget.bookingId}</span>. Share your preferred date/time and hospital staff will review.
            </p>
            <textarea
              rows={3}
              value={rescheduleNote}
              onChange={(e) => setRescheduleNote(e.target.value)}
              placeholder="Preferred date and slot..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRescheduleTarget(null)} className="px-4 py-2 text-xs font-medium text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="button" onClick={handleRescheduleSubmit} className="px-4 py-2 text-xs font-semibold text-white bg-[#0877C9] rounded-lg cursor-pointer">
                Submit Request
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contact Update Modal */}
      {contactTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">{t.portal.editContact}</h3>
              <button type="button" onClick={() => setContactTarget(null)} aria-label="Close" className="p-1 text-slate-500 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                <input value={newPhone} onChange={(e) => setNewPhone(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                <input value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setContactTarget(null)} className="px-4 py-2 text-xs font-medium text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="button" onClick={handleContactUpdate} className="px-4 py-2 text-xs font-semibold text-white bg-[#0877C9] rounded-lg cursor-pointer">
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
