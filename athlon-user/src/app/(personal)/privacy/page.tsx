'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Lock,
  Eye,
  ShieldCheck,
  Smartphone,
  Database,
  Globe,
  Bell,
  Trash2,
  HelpCircle,
  CheckCircle2,
  Mail,
  Phone,
  Search,
  ChevronRight,
  ChevronDown,
  Server,
  UserCheck,
  Award,
  Check,
  X,
} from 'lucide-react';

export default function PrivacyPolicyPage() {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState('information-collected');
  const [expandedId, setExpandedId] = useState<string | null>('information-collected');
  const [searchQuery, setSearchQuery] = useState('');

  const sections = [
    {
      id: 'information-collected',
      title: '1. Information We Collect',
      icon: Database,
      badge: 'Data Types',
      summary: 'Athlete profile data, mobile authentication numbers, and tournament registration details.',
      content: [
        'Athlon collects personal and athletic information necessary to deliver tournament fixtures, accurate bracket generation, umpire live scoring, and sports club management.',
        'We collect details when you register an account, enroll in tournaments, create athlete pairs for doubles formats, or manage an organization roster.',
      ],
      dataCards: [
        {
          icon: Smartphone,
          title: 'Account & Identity Data',
          desc: 'Mobile phone number (for OTP verification), full name, profile avatar, city, district, and state.',
        },
        {
          icon: Award,
          title: 'Athletic Records',
          desc: 'Sport disciplines (Badminton, Tennis, Cricket, etc.), skill category tier, seeded rankings, match results, and win/loss statistics.',
        },
        {
          icon: Server,
          title: 'Device & Session Info',
          desc: 'IP address, browser type, device identifiers, and token sessions required to prevent unauthorized account access.',
        },
      ],
      highlights: [
        'Authenticated mobile number serves as the primary secure login credential.',
        'Athletic histories are archived to power verified player career statistics.',
      ],
    },
    {
      id: 'how-we-use',
      title: '2. How We Use Information',
      icon: Eye,
      badge: 'Processing',
      summary: 'Automating tournament brackets, umpire scoring consoles, and notifications.',
      content: [
        'We process your data strictly to facilitate athletic competitions, verify athlete eligibility in category-restricted tournaments, and keep sports fixtures operating seamlessly.',
      ],
      highlights: [
        'Generating tournament brackets, pools, and seeding tables.',
        'Verifying player telephone numbers for team and doubles pair authenticity.',
        'Broadcasting real-time match scores to court displays and digital stream overlays.',
        'Delivering court calls, match schedule changes, and opponent alerts.',
      ],
    },
    {
      id: 'data-sharing',
      title: '3. Data Sharing & Public Visibility',
      icon: Globe,
      badge: 'Transparency',
      summary: 'Understanding public match data versus strictly confidential athlete information.',
      content: [
        'Athlon operates open sports tournaments where spectator access and live scoring are integral to the athletic experience.',
        'We clearly differentiate between public tournament records and strictly private personal credentials.',
      ],
      comparison: {
        publicTitle: 'Public on Match Brackets',
        publicItems: [
          'Athlete full name & display nickname',
          'Registered club, academy, or team affiliation',
          'Live match scorelines, set points, & stage outcomes',
          'Public tournament ranking & draw position',
        ],
        privateTitle: 'Strictly Confidential & Never Public',
        privateItems: [
          'Personal mobile phone number',
          'Private email address',
          'Payment gateway transaction records',
          'Internal OTPs and cryptographic auth tokens',
        ],
      },
    },
    {
      id: 'security',
      title: '4. Security & Cryptography',
      icon: Lock,
      badge: 'Security',
      summary: 'Microservice encryption, JWT authentication, and organization data isolation.',
      content: [
        'Athlon employs enterprise-grade security across our microservices architecture, including the Auth Service, Identity Service, and Tournament Service.',
        'All data in transit is encrypted using modern TLS/SSL cryptographic protocols. Passwords and OTP verification sequences are protected against replay attacks.',
      ],
      highlights: [
        'Stateless JWT token authentication with server-side validation.',
        'Role-Based Access Control (RBAC) ensuring organization admins access only their authorized clubs.',
        'Continuous vulnerability scanning and automated API perimeter protections.',
      ],
    },
    {
      id: 'notifications',
      title: '5. Match Alerts & Communications',
      icon: Bell,
      badge: 'Alerts',
      summary: 'Essential tournament court calls, schedule shifts, and communication preferences.',
      content: [
        'Athlon sends transactional communications necessary for tournament execution, such as court call announcements, match schedule updates, and registration confirmations.',
        'We do not send unsolicited marketing spam or share your contact number with third-party telemarketers.',
      ],
      highlights: [
        'Time-critical court assignments delivered via platform notifications and SMS.',
        'Instant confirmation of tournament entries and payment receipts.',
      ],
    },
    {
      id: 'user-rights',
      title: '6. Your Rights & Data Erasure',
      icon: UserCheck,
      badge: 'User Rights',
      summary: 'Self-service profile updates, data portability, and permanent account erasure.',
      content: [
        'You retain full ownership and control over your personal information. You can review, update, or correct your personal profile information at any time directly through the Athlon user dashboard.',
        'To request permanent account erasure or to export your athletic records, submit a formal request to our privacy desk at admin@athlon.com.',
      ],
      highlights: [
        'Instant self-service editing of name, location, and preferred sports in your Profile.',
        'Right to request complete account deletion and anonymization of personal credentials.',
      ],
    },
    {
      id: 'retention',
      title: '7. Data Retention & Cookies',
      icon: Server,
      badge: 'Retention',
      summary: 'Session token persistence, theme configurations, and data lifecycle.',
      content: [
        'Athlon uses lightweight local storage and HTTP cookies strictly to maintain user authentication sessions, active organization switching, and dark/light UI preferences.',
        'We retain match records and tournament draw histories to preserve historical sports statistics and player achievement records.',
      ],
      highlights: [
        'No invasive third-party tracking or behavioral advertising cookies.',
        'Local storage utilized solely for seamless application functionality.',
      ],
    },
    {
      id: 'contact',
      title: '8. Privacy Officer & Inquiries',
      icon: HelpCircle,
      badge: 'Support Desk',
      summary: 'Direct communication channels for privacy concerns, data inquiries, and grievance redressal.',
      content: [
        'If you have questions about our data practices, want to exercise your privacy rights, or need assistance regarding your profile information, contact our Data Protection Team.',
      ],
      highlights: [
        'Direct email assistance for all privacy requests within 24-48 business hours.',
      ],
    },
  ];

  const filteredSections = useMemo(() => {
    if (!searchQuery.trim()) return sections;
    const q = searchQuery.toLowerCase();
    return sections.filter(
      (sec) =>
        sec.title.toLowerCase().includes(q) ||
        sec.summary.toLowerCase().includes(q) ||
        sec.content.some((c) => c.toLowerCase().includes(q)) ||
        sec.highlights?.some((h) => h.toLowerCase().includes(q)) ||
        sec.dataCards?.some((d) => d.title.toLowerCase().includes(q) || d.desc.toLowerCase().includes(q))
    );
  }, [sections, searchQuery]);

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-28 selection:bg-primary selection:text-primary-foreground">
      {/* ── MOBILE ONLY (< md): CLEAN TOP HEADER BAR & COMPACT HERO (UNTOUCHED) ── */}
      <div className="block md:hidden">
        <header className="border-b bg-card/85 backdrop-blur-xl sticky top-0 z-30 border-border/70">
          <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-foreground/80 hover:text-foreground bg-surface border border-border/80 active:scale-95 transition-all h-8 px-2.5 sm:px-3 rounded-xl cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            {/* Segmented Switcher Pill */}
            <div className="flex items-center p-1 bg-surface border border-border/80 rounded-xl">
              <Link
                href="/terms"
                className="px-3 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider text-text-muted hover:text-foreground transition-all"
              >
                Terms
              </Link>
              <Link
                href="/privacy"
                className="px-3 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider bg-primary text-primary-foreground shadow-xs transition-all"
              >
                Privacy
              </Link>
            </div>
          </div>
        </header>

        <section className="border-b bg-card/60 border-border/70">
          <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-9">
            <div className="max-w-3xl space-y-2.5 sm:space-y-3.5">
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center shrink-0 text-primary"
                  style={{
                    backgroundColor: 'var(--athlon-primary-soft)',
                    borderColor: 'var(--athlon-primary)',
                  }}
                >
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="text-lg sm:text-3xl font-black tracking-tight text-foreground leading-none">
                      Privacy Policy
                    </h1>
                    <span
                      className="text-[9.5px] font-black font-mono px-1.5 py-0.5 rounded-md border text-primary shrink-0 leading-none"
                      style={{
                        backgroundColor: 'var(--athlon-primary-soft)',
                        borderColor: 'var(--athlon-primary)',
                      }}
                    >
                      {sections.length} Topics
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-sm text-text-muted mt-1 leading-snug">
                    How we protect your personal, mobile &amp; athletic data.
                  </p>
                </div>
              </div>

              {/* Slim Search */}
              <div className="max-w-md pt-0.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search privacy topics (phone, security, erasure)..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-10 pl-9 pr-8 rounded-xl border border-border/80 bg-card text-xs font-medium text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary shadow-xs transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-text-muted hover:text-foreground cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ── DESKTOP ONLY (>= md): UNIFIED EDITORIAL LEGAL HERO ── */}
      <section className="hidden md:block relative w-full border-b border-border/70 bg-card/40 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div
            className="absolute -top-24 right-1/4 w-[480px] h-[300px] rounded-full blur-[110px] opacity-30"
            style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
          />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 py-10 lg:py-12 space-y-6">
          <div className="flex items-end justify-between gap-8">
            <div className="space-y-2.5 max-w-2xl">
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-bold"
                style={{
                  backgroundColor: 'var(--athlon-primary-soft)',
                  borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                  color: 'var(--athlon-primary)',
                }}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Data Protection · {sections.length} Topics</span>
              </div>
              <h1 className="text-3xl lg:text-4xl font-black text-foreground tracking-tight leading-tight">
                Privacy <span className="text-primary">Policy</span>
              </h1>
              <p className="text-sm text-text-muted leading-relaxed">
                How Athlon Sports collects, safeguards, and gives you full control over your personal, mobile, and athletic data.
              </p>
            </div>

            {/* Clean Document Switcher */}
            <div className="flex items-center p-1 rounded-2xl bg-card border border-border/80 shadow-xs shrink-0">
              <Link
                href="/terms"
                className="px-4 py-2 rounded-xl text-xs font-semibold text-text-muted hover:text-foreground transition-all"
              >
                Terms &amp; Conditions
              </Link>
              <Link
                href="/privacy"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground shadow-xs transition-all"
              >
                Privacy Policy
              </Link>
            </div>
          </div>

          {/* Unified Search Console */}
          <div className="p-2 rounded-2xl bg-card border border-border/80 shadow-xs flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search privacy topics (e.g. phone, security, public brackets, erasure)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-11 pl-10 pr-9 rounded-xl bg-transparent text-sm text-foreground placeholder:text-text-muted focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <span className="px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-xs font-semibold text-text-muted shrink-0">
              {filteredSections.length} of {sections.length} topics
            </span>
          </div>
        </div>
      </section>

      {/* ── MAIN CONTENT ─────────────────────────────────────────────────── */}
      <div className="max-w-6xl md:max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Sticky Table of Contents (Desktop) */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-24 space-y-4">
            <div className="p-5 rounded-2xl border border-border/80 shadow-xs space-y-2 bg-card">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-text-muted">
                  Policy Sections
                </span>
                <span className="text-[11px] font-mono text-text-muted">{sections.length} sections</span>
              </div>

              <nav className="space-y-1">
                {sections.map((sec) => {
                  const Icon = sec.icon;
                  const isActive = activeSection === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => scrollToSection(sec.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs transition-all cursor-pointer ${
                        isActive
                          ? 'bg-surface text-foreground font-bold ring-1 ring-primary/40 shadow-xs'
                          : 'text-text-muted font-medium hover:text-foreground hover:bg-surface/60'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-primary' : 'text-text-muted'}`} />
                        <span className="truncate">{sec.title}</span>
                      </div>
                      <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-primary translate-x-0.5' : 'opacity-40'}`} />
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Privacy Commitment Card */}
            <div className="p-5 rounded-2xl border border-border/80 shadow-xs space-y-2.5 bg-surface">
              <div className="flex items-center gap-2 text-primary font-black text-xs uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5" />
                <span>Our Privacy Promise</span>
              </div>
              <p className="text-xs text-text-muted leading-relaxed font-medium">
                We never monetize your private phone numbers or athlete records to third-party ad brokers or data sellers.
              </p>
            </div>

            {/* Support Card */}
            <div className="p-5 rounded-2xl border border-border/80 shadow-xs space-y-2.5 bg-card">
              <span className="text-[10px] font-black uppercase tracking-widest text-text-muted block">
                Privacy Inquiries
              </span>
              <div className="space-y-2 text-xs font-bold pt-1">
                <a href="mailto:admin@athlon.com" className="flex items-center gap-2 text-primary hover:underline">
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>admin@athlon.com</span>
                </a>
                <a href="tel:+918891704026" className="flex items-center gap-2 text-text-secondary hover:text-foreground">
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>+91 8891704026</span>
                </a>
              </div>
            </div>
          </aside>

          {/* Main Policy Area */}
          <main className="lg:col-span-8 space-y-4 sm:space-y-5">
            {filteredSections.length === 0 ? (
              <div className="p-10 text-center rounded-2xl border border-dashed border-border flex flex-col items-center justify-center space-y-2.5 bg-card">
                <Search className="w-7 h-7 text-text-muted opacity-40" />
                <h4 className="text-sm font-black text-foreground">No matching privacy topics found</h4>
                <p className="text-xs text-text-muted">
                  Try keywords like &quot;phone&quot;, &quot;cookies&quot;, or &quot;erasure&quot;.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-black text-xs uppercase tracking-wider cursor-pointer"
                >
                  Clear Search
                </button>
              </div>
            ) : (
              <>
                {/* MOBILE ACCORDION LIST (< lg) */}
                <div className="lg:hidden rounded-2xl bg-card border border-border/80 divide-y divide-border/60 shadow-xs overflow-hidden">
                  {filteredSections.map((sec) => {
                    const Icon = sec.icon;
                    const isOpen = Boolean(searchQuery.trim()) || expandedId === sec.id;
                    return (
                      <article key={`mob-${sec.id}`} id={`mob-${sec.id}`}>
                        <button
                          type="button"
                          onClick={() => setExpandedId(expandedId === sec.id ? null : sec.id)}
                          className="w-full px-3.5 py-3 flex items-center justify-between gap-2.5 text-left active:bg-surface/60 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div
                              className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 text-primary"
                              style={{
                                backgroundColor: 'var(--athlon-primary-soft)',
                                borderColor: 'var(--athlon-primary)',
                              }}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <h2 className="text-xs font-black text-foreground truncate leading-tight">
                                {sec.title}
                              </h2>
                              <p className="text-[10.5px] text-text-muted truncate mt-0.5">
                                {sec.summary}
                              </p>
                            </div>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-text-muted shrink-0 transition-transform duration-200 ${
                              isOpen ? 'rotate-180 text-primary' : ''
                            }`}
                          />
                        </button>

                        {isOpen && (
                          <div className="px-3.5 pb-3.5 pt-0.5 space-y-2.5 bg-surface/35 border-t border-border/50">
                            <div className="text-xs text-text-secondary leading-relaxed space-y-2 pt-2">
                              {sec.content.map((paragraph, pIdx) => (
                                <p key={pIdx}>{paragraph}</p>
                              ))}
                            </div>

                            {sec.dataCards && (
                              <div className="space-y-2">
                                {sec.dataCards.map((card, cIdx) => {
                                  const CardIcon = card.icon;
                                  return (
                                    <div key={cIdx} className="p-2.5 rounded-xl bg-card border border-border/70 space-y-1">
                                      <div className="flex items-center gap-1.5 text-foreground font-black text-[11px]">
                                        <CardIcon className="w-3.5 h-3.5 text-primary shrink-0" />
                                        <span>{card.title}</span>
                                      </div>
                                      <p className="text-[10.5px] text-text-muted leading-snug">
                                        {card.desc}
                                      </p>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {sec.comparison && (
                              <div className="space-y-2">
                                <div className="p-2.5 rounded-xl bg-card border border-border/70 space-y-1.5">
                                  <div className="text-[11px] font-black text-foreground flex items-center gap-1.5">
                                    <Globe className="w-3.5 h-3.5 text-primary shrink-0" />
                                    <span>{sec.comparison.publicTitle}</span>
                                  </div>
                                  <ul className="space-y-1 text-[11px] text-text-secondary">
                                    {sec.comparison.publicItems.map((item, idx) => (
                                      <li key={idx} className="flex items-start gap-1.5">
                                        <Check className="w-3 h-3 text-primary shrink-0 mt-0.5" />
                                        <span>{item}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>

                                <div className="p-2.5 rounded-xl bg-card border border-border/70 space-y-1.5">
                                  <div className="text-[11px] font-black text-foreground flex items-center gap-1.5">
                                    <Lock className="w-3.5 h-3.5 text-primary shrink-0" />
                                    <span>{sec.comparison.privateTitle}</span>
                                  </div>
                                  <ul className="space-y-1 text-[11px] text-text-secondary">
                                    {sec.comparison.privateItems.map((item, idx) => (
                                      <li key={idx} className="flex items-start gap-1.5">
                                        <CheckCircle2 className="w-3 h-3 text-primary shrink-0 mt-0.5" />
                                        <span>{item}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            )}

                            {sec.highlights && sec.highlights.length > 0 && (
                              <div className="p-2.5 rounded-xl bg-card border border-border/70 space-y-1.5 text-[11px]">
                                <span className="text-[9.5px] font-black uppercase tracking-wider text-primary block">
                                  Key Points
                                </span>
                                <ul className="space-y-1">
                                  {sec.highlights.map((h, hIdx) => (
                                    <li key={hIdx} className="flex items-start gap-1.5 text-foreground/80 font-medium">
                                      <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                                      <span>{h}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>

                {/* DESKTOP FULL CARDS (>= lg) */}
                <div className="hidden lg:block space-y-5">
                  {filteredSections.map((sec) => {
                    const Icon = sec.icon;
                    return (
                      <article
                        key={sec.id}
                        id={sec.id}
                        className="p-6 rounded-2xl border border-border/80 shadow-xs space-y-4 scroll-mt-24 bg-card transition-all"
                      >
                        <div className="flex items-start justify-between gap-3 pb-3 border-b border-border/60">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-9 h-9 rounded-xl border flex items-center justify-center text-primary shrink-0"
                              style={{
                                backgroundColor: 'var(--athlon-primary-soft)',
                                borderColor: 'var(--athlon-primary)',
                              }}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div>
                              <h2 className="text-lg font-black text-foreground">{sec.title}</h2>
                              <p className="text-xs text-text-muted font-medium">{sec.summary}</p>
                            </div>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-surface border border-border text-text-muted shrink-0">
                            {sec.badge}
                          </span>
                        </div>

                        <div className="text-sm text-text-secondary leading-relaxed space-y-2.5">
                          {sec.content.map((paragraph, pIdx) => (
                            <p key={pIdx}>{paragraph}</p>
                          ))}
                        </div>

                        {sec.dataCards && (
                          <div className="grid grid-cols-3 gap-3 pt-2">
                            {sec.dataCards.map((card, cIdx) => {
                              const CardIcon = card.icon;
                              return (
                                <div key={cIdx} className="p-3.5 rounded-xl bg-surface border border-border/70 space-y-1.5">
                                  <div className="flex items-center gap-2 text-foreground font-black text-xs">
                                    <CardIcon className="w-3.5 h-3.5 text-primary shrink-0" />
                                    <span>{card.title}</span>
                                  </div>
                                  <p className="text-[11px] text-text-muted leading-relaxed">
                                    {card.desc}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {sec.comparison && (
                          <div className="grid grid-cols-2 gap-3 pt-2">
                            <div className="p-4 rounded-xl bg-surface border border-border/70 space-y-2">
                              <div className="text-xs font-black text-foreground flex items-center gap-2">
                                <Globe className="w-3.5 h-3.5 text-primary" />
                                <span>{sec.comparison.publicTitle}</span>
                              </div>
                              <ul className="space-y-1.5 text-xs text-text-secondary">
                                {sec.comparison.publicItems.map((item, idx) => (
                                  <li key={idx} className="flex items-start gap-2">
                                    <Check className="w-3 h-3 text-primary shrink-0 mt-0.5" />
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="p-4 rounded-xl bg-surface border border-border/70 space-y-2">
                              <div className="text-xs font-black text-foreground flex items-center gap-2">
                                <Lock className="w-3.5 h-3.5 text-primary" />
                                <span>{sec.comparison.privateTitle}</span>
                              </div>
                              <ul className="space-y-1.5 text-xs text-text-secondary">
                                {sec.comparison.privateItems.map((item, idx) => (
                                  <li key={idx} className="flex items-start gap-2">
                                    <CheckCircle2 className="w-3 h-3 text-primary shrink-0 mt-0.5" />
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}

                        {sec.highlights && sec.highlights.length > 0 && (
                          <div className="p-3.5 rounded-xl bg-surface border border-border/70 space-y-2 text-xs">
                            <span className="text-[10px] font-black uppercase tracking-widest text-primary block">
                              Key Points
                            </span>
                            <ul className="space-y-1.5 pl-1">
                              {sec.highlights.map((h, hIdx) => (
                                <li key={hIdx} className="flex items-start gap-2 text-foreground/80 font-medium">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                                  <span>{h}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </>
            )}

            {/* Compact Support Card */}
            <div className="p-3.5 sm:p-5 rounded-2xl border border-border/80 bg-card shadow-xs space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-xl border flex items-center justify-center text-primary shrink-0"
                  style={{
                    backgroundColor: 'var(--athlon-primary-soft)',
                    borderColor: 'var(--athlon-primary)',
                  }}
                >
                  <HelpCircle className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-black text-foreground">
                    Questions about your data?
                  </h3>
                  <p className="text-[10.5px] sm:text-xs text-text-muted">
                    Contact our privacy &amp; data protection team directly.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href="mailto:admin@athlon.com"
                  className="px-3 py-2.5 rounded-xl bg-surface border border-border/80 hover:border-primary/40 flex items-center gap-2 transition-colors min-w-0"
                >
                  <Mail className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="text-[11px] font-bold text-foreground truncate">
                    admin@athlon.com
                  </span>
                </a>

                <a
                  href="tel:+918891704026"
                  className="px-3 py-2.5 rounded-xl bg-surface border border-border/80 hover:border-primary/40 flex items-center gap-2 transition-colors min-w-0"
                >
                  <Phone className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="text-[11px] font-bold text-foreground truncate">
                    +91 8891704026
                  </span>
                </a>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
