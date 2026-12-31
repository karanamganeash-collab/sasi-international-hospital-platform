import { FormEvent, useState } from 'react';
import { ExternalLink, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { submitContactInquiry } from '../lib/firestoreService';
import { getFirebaseErrorMessage } from '../utils/firebaseHelpers';
import { contactInquirySchema } from '../utils/bookingLogic';
import { LanguageToggle } from '../components/LanguageToggle';

export function ContactPage() {
  const { hospitalConfig, t, user, signIn } = useApp();
  const [name, setName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [submitErr, setSubmitErr] = useState('');

  const mapsQuery = encodeURIComponent(
    'Sasi International Hospital, Main Road, Nelimarla Road, Phool Bagh Colony, Vizianagaram, Andhra Pradesh 535002'
  );
  const whatsappUrl = `https://wa.me/919059474225?text=${encodeURIComponent(
    'Hello Sasi International Hospital, I have an inquiry regarding appointments.'
  )}`;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSuccess('');
    setSubmitErr('');

    const parsed = contactInquirySchema.safeParse({ name, phone, email, subject, message });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!errs[key]) errs[key] = issue.message;
      }
      setErrors(errs);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      if (!user) {
        await signIn();
      }
      await submitContactInquiry(parsed.data);
      setSuccess(t.contact.success);
      setSubject('');
      setMessage('');
    } catch (err) {
      setSubmitErr(
        getFirebaseErrorMessage(
          err,
          'Please sign in with Google to securely submit your inquiry, or call the hospital directly.'
        )
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            {t.contact.title}
          </h1>
          <p className="text-base text-slate-600">{t.contact.subtitle}</p>
        </div>
        <LanguageToggle />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-5">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0877C9]" />
                {t.contact.addressLabel}
              </div>
              <p className="text-sm text-slate-800 leading-relaxed">{hospitalConfig.address}</p>
            </div>

            <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-medium text-slate-500">{t.contact.appointmentLabel}</div>
                <a
                  href={`tel:${hospitalConfig.appointmentPhone.replace(/\s+/g, '')}`}
                  className="text-base font-mono font-semibold text-[#0877C9] hover:underline tabular-nums inline-flex items-center gap-1.5 mt-1"
                >
                  <Phone className="w-4 h-4" />
                  {hospitalConfig.appointmentPhone}
                </a>
              </div>
              <div>
                <div className="text-xs font-medium text-[#DC2626]">{t.contact.emergencyLabel}</div>
                <a
                  href={`tel:${hospitalConfig.emergencyPhone.replace(/\s+/g, '')}`}
                  className="text-base font-mono font-semibold text-[#DC2626] hover:underline tabular-nums inline-flex items-center gap-1.5 mt-1"
                >
                  <Phone className="w-4 h-4" />
                  {hospitalConfig.emergencyPhone}
                </a>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-3">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0877C9] rounded-lg hover:bg-[#065FA3]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {t.contact.directions}
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0D9488] bg-[#E6FAF7] hover:bg-[#CCF5EE] rounded-lg"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                {t.contact.whatsapp}
              </a>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden aspect-[16/10]">
            <iframe
              title="Sasi International Hospital Vizianagaram map"
              src={`https://maps.google.com/maps?q=${mapsQuery}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
              className="w-full h-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>

        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <h2 className="text-xl font-semibold text-slate-900">{t.contact.formTitle}</h2>

            {success && (
              <div className="bg-teal-50 border border-teal-200 text-teal-900 text-sm rounded-xl p-4" role="status">
                {success}
              </div>
            )}
            {submitErr && (
              <div className="bg-red-50 border border-red-200 text-[#DC2626] text-sm rounded-xl p-4" role="alert">
                {submitErr}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Name *
                </label>
                <input
                  id="contact-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
                {errors.name && <p className="text-xs text-[#DC2626] mt-1">{errors.name}</p>}
              </div>
              <div>
                <label htmlFor="contact-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Phone *
                </label>
                <input
                  id="contact-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg font-mono"
                />
                {errors.phone && <p className="text-xs text-[#DC2626] mt-1">{errors.phone}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Email (Optional)
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
                {errors.email && <p className="text-xs text-[#DC2626] mt-1">{errors.email}</p>}
              </div>
              <div>
                <label htmlFor="contact-subject" className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.contact.subject} *
                </label>
                <input
                  id="contact-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
                {errors.subject && <p className="text-xs text-[#DC2626] mt-1">{errors.subject}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.contact.message} *
              </label>
              <textarea
                id="contact-message"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
              />
              {errors.message && <p className="text-xs text-[#DC2626] mt-1">{errors.message}</p>}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 text-sm font-semibold text-white bg-[#0877C9] rounded-lg hover:bg-[#065FA3] disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Sending...' : user ? t.contact.submit : 'Sign in with Google & Submit'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
