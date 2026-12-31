import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Phone, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LanguageToggle } from './LanguageToggle';

export function Layout({ children }: { children: React.ReactNode }) {
  const { t, lang, hospitalConfig } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/departments', label: t.nav.departments },
    { to: '/doctors', label: t.nav.doctors },
    { to: '/facilities', label: t.nav.facilities },
    { to: '/portal', label: t.nav.portal },
    { to: '/contact', label: t.nav.contact },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F9FD] text-slate-900">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="text-lg font-bold tracking-tight text-[#0877C9] whitespace-nowrap shrink-0"
          >
            {t.brandShort}
          </Link>

          {/* Zone 2: 5 single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                    isActive
                      ? 'text-[#0877C9] border-[#0877C9]'
                      : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: 1 primary CTA on desktop, menu toggle on mobile */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/book"
              className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#0877C9] rounded-lg hover:bg-[#065FA3] transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.book}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-medium text-slate-500">Language</span>
              <LanguageToggle />
            </div>
            <nav aria-label="Mobile navigation" className="grid gap-1">
              <Link to="/" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 text-sm font-medium text-slate-800 rounded-lg hover:bg-slate-50">
                {t.nav.home}
              </Link>
              <Link to="/about" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 text-sm font-medium text-slate-800 rounded-lg hover:bg-slate-50">
                {t.nav.about}
              </Link>
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2.5 text-sm font-medium text-slate-800 rounded-lg hover:bg-slate-50"
                >
                  {item.label}
                </Link>
              ))}
              <Link to="/admin" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 text-sm font-medium text-slate-600 rounded-lg hover:bg-slate-50">
                {t.nav.admin}
              </Link>
            </nav>
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/book"
                onClick={() => setMobileOpen(false)}
                className="w-full py-3 text-center text-sm font-semibold text-white bg-[#0877C9] rounded-lg hover:bg-[#065FA3]"
              >
                {t.nav.book}
              </Link>
              <a
                href={`tel:${hospitalConfig.emergencyPhone.replace(/\s+/g, '')}`}
                className="w-full py-2.5 text-center text-sm font-semibold text-[#DC2626] bg-red-50 border border-red-200 rounded-lg inline-flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4" />
                {t.hero.ctaEmergency}: {hospitalConfig.emergencyPhone}
              </a>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-white border-t border-slate-200 no-print mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-5 space-y-4">
              <h2 className="text-lg font-bold text-[#0877C9]">{t.brandFull}</h2>
              <p className="text-sm text-slate-600 max-w-md leading-relaxed">
                {lang === 'te' ? hospitalConfig.taglineTe : hospitalConfig.taglineEn}
              </p>
              <p className="text-sm text-slate-600 max-w-md leading-relaxed">
                {hospitalConfig.address}
              </p>
              <div className="pt-2">
                <LanguageToggle />
              </div>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Hospital</h3>
              <ul className="space-y-2 text-sm text-slate-600">
                <li><Link to="/about" className="hover:text-[#0877C9]">{t.nav.about}</Link></li>
                <li><Link to="/departments" className="hover:text-[#0877C9]">{t.nav.departments}</Link></li>
                <li><Link to="/doctors" className="hover:text-[#0877C9]">{t.nav.doctors}</Link></li>
                <li><Link to="/facilities" className="hover:text-[#0877C9]">{t.nav.facilities}</Link></li>
                <li><Link to="/book" className="hover:text-[#0877C9]">{t.nav.book}</Link></li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Access</h3>
              <ul className="space-y-2 text-sm text-slate-600">
                <li><Link to="/portal" className="hover:text-[#0877C9]">{t.nav.portal}</Link></li>
                <li><Link to="/contact" className="hover:text-[#0877C9]">{t.nav.contact}</Link></li>
                <li><Link to="/admin" className="hover:text-[#0877C9]">{t.nav.admin}</Link></li>
                <li><Link to="/privacy" className="hover:text-[#0877C9]">{t.nav.privacy}</Link></li>
                <li><Link to="/terms" className="hover:text-[#0877C9]">{t.nav.terms}</Link></li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-4">
              <div>
                <div className="text-xs font-medium text-slate-500">{t.contact.appointmentLabel}</div>
                <a
                  href={`tel:${hospitalConfig.appointmentPhone.replace(/\s+/g, '')}`}
                  className="text-sm font-semibold text-slate-900 hover:text-[#0877C9] font-mono tabular-nums"
                >
                  {hospitalConfig.appointmentPhone}
                </a>
              </div>
              <div>
                <div className="text-xs font-medium text-[#DC2626]">{t.contact.emergencyLabel}</div>
                <a
                  href={`tel:${hospitalConfig.emergencyPhone.replace(/\s+/g, '')}`}
                  className="text-sm font-semibold text-[#DC2626] hover:underline font-mono tabular-nums"
                >
                  {hospitalConfig.emergencyPhone}
                </a>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
            <span>© {new Date().getFullYear()} {hospitalConfig.hospitalName}, Vizianagaram.</span>
            <span>{t.locationLabel} · <a href={hospitalConfig.websiteUrl} target="_blank" rel="noreferrer" className="hover:text-[#0877C9] underline underline-offset-2">sasiinternationalhospital.com</a></span>
          </div>
        </div>
      </footer>
    </div>
  );
}
