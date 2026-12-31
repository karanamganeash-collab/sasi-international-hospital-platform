import { useApp } from '../context/AppContext';

export function PrivacyPage() {
  const { hospitalConfig } = useApp();
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Privacy Policy</h1>
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4 text-sm text-slate-600 leading-relaxed">
        <p>
          {hospitalConfig.hospitalName} collects only the minimum personal details needed to coordinate outpatient appointments and respond to inquiries submitted through this platform.
        </p>
        <p>
          Appointment records containing patient names, phone numbers, email addresses, and consultation notes are isolated under each authenticated patient account and restricted strictly to the owning account and verified hospital administrators. Public slot availability checks expose only anonymous date and time reservations with no personal details.
        </p>
        <p>
          In alignment with India’s Digital Personal Data Protection (DPDP) Act principles, data retention policies and patient deletion requests are handled through the hospital administration office at {hospitalConfig.appointmentPhone}.
        </p>
      </div>
    </div>
  );
}

export function TermsPage() {
  const { hospitalConfig } = useApp();
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Terms &amp; Conditions</h1>
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4 text-sm text-slate-600 leading-relaxed">
        <p>
          Online appointment requests submitted on this website remain in <strong>Pending</strong> status until confirmed by hospital administration staff. Submitting an online booking does not replace emergency medical care.
        </p>
        <p>
          For medical emergencies or trauma assistance, call our dedicated 24/7 emergency line immediately at <strong className="text-[#DC2626] font-mono">{hospitalConfig.emergencyPhone}</strong> or visit the hospital emergency department directly.
        </p>
        <p>
          Unconfirmed physician credentials, schedules, fees, and department service lists are marked pending verification until formally updated by authorized hospital administrators.
        </p>
      </div>
    </div>
  );
}
