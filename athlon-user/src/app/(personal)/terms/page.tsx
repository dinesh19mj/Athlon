'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  FileText,
  ShieldCheck,
  Trophy,
  Users,
  CreditCard,
  Scale,
  Lock,
  AlertTriangle,
  HelpCircle,
  CheckCircle2,
  Mail,
  Phone,
  Search,
  ChevronRight,
  ChevronDown,
  ShieldAlert,
  X,
} from 'lucide-react';

export default function TermsAndConditionsPage() {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState('acceptance');
  const [expandedId, setExpandedId] = useState<string | null>('acceptance');
  const [searchQuery, setSearchQuery] = useState('');

  const sections = [
    {
      id: 'acceptance',
      title: '1. Acceptance of Terms',
      icon: Scale,
      badge: 'Agreement',
      summary: 'Legally binding terms governing platform access, software usage, and tournament participation.',
      content: [
        'By registering an account, accessing the Athlon platform, or entering a tournament hosted via Athlon, you agree to comply with and be bound by these Terms and Conditions along with our Privacy Policy.',
        'If you are acting on behalf of an Academy, Sports Club, Organization, or School, you represent and warrant that you possess the requisite authority to bind that entity to these Terms.',
        'If you do not agree to all terms stated herein, you must immediately discontinue using Athlon services and portals.',
      ],
      highlights: [
        'Applies to all players, organizers, coaches, umpires, and tournament spectators.',
        'Entity administrators bind their respective sports clubs and registered academies.',
      ],
    },
    {
      id: 'platform-role',
      title: '2. Athlon Platform Role',
      icon: Trophy,
      badge: 'Software Service',
      summary: 'Athlon delivers specialized software infrastructure for modern sports tournament management.',
      content: [
        'Athlon provides tournament bracket draw engines (Single Elimination, Double Elimination, League Pools, Pooled Knockout), real-time umpire digital scoring consoles, court scheduling systems, and OBS/RTMP live broadcast score overlays.',
        'Athlon functions strictly as a technology software service provider. The physical execution, venue management, court conditions, referee decisions, and safety protocols of any tournament remain the sole responsibility of the respective tournament organizer.',
      ],
      highlights: [
        'Platform automates match draws, schedules, umpire scoring, and points tables.',
        'On-ground physical tournament logistics are managed independently by registered organizers.',
      ],
    },
    {
      id: 'accounts',
      title: '3. User Accounts & Verification',
      icon: Users,
      badge: 'Athletes & Orgs',
      summary: 'Rules for authentic account creation, athlete verification, and fair skill seeding.',
      content: [
        'Athletes and organizers register via authenticated mobile phone verification (OTP). You must provide genuine, accurate, and up-to-date identification details.',
        'You are strictly responsible for maintaining the confidentiality of your credentials, OTPs, and access tokens.',
        'Falsifying athlete age, skill tier, ranking points, or identity records to gain unfair seeding or entry into category-restricted tournaments (e.g. Under-19, Beginner, Intermediate) is strictly prohibited and results in immediate disqualification.',
      ],
      highlights: [
        'Authenticated mobile number acts as primary security credential.',
        'Zero tolerance for fraudulent player identity, age spoofing, or manipulated rankings.',
      ],
    },
    {
      id: 'tournaments',
      title: '4. Tournaments & Match Operations',
      icon: ShieldCheck,
      badge: 'Matches & Draws',
      summary: 'Rules governing automated bracket generation, umpire scoring, and match finality.',
      content: [
        'Tournament organizers configure format rules, registration caps, entry fees, and category limits. Once registration is closed, automated bracket draws are generated according to standard federation seeding principles.',
        'Matches scored by designated umpires or tournament officials are updated live. Once a match is confirmed and marked as COMPLETED by the match official, the resulting scores, sets, and winner progressions are final on the platform.',
        'Any on-court score disputes or rule objections must be lodged with the on-ground Chief Referee or Tournament Director prior to the commencement of the subsequent tournament round.',
      ],
      highlights: [
        'Draws generated follow standard knockout or league seeding algorithms.',
        'Completed match official submissions are binding and immutable on the digital draw sheet.',
      ],
    },
    {
      id: 'payments',
      title: '5. Fees, Payments & Refunds',
      icon: CreditCard,
      badge: 'Financial Terms',
      summary: 'Clear guidelines regarding tournament registration fees, subscriptions, and cancellations.',
      content: [
        'Tournament entry fees and organization subscription tiers are displayed in Indian Rupees (INR) or specified local currency, inclusive of applicable taxes.',
        'Athlon facilitates payment gateway collection for organizers. Refund policies for cancelled entries or tournament postponement are determined by the individual organizer’s published tournament guidelines.',
        'In the event an organizer cancels an entire tournament prior to fixture generation, participants are entitled to a refund in accordance with the payment gateway timeline and terms.',
      ],
      highlights: [
        'Transparent fee structures with instant digital receipts.',
        'Refund eligibility is subject to organizer policies prior to bracket generation.',
      ],
    },
    {
      id: 'conduct',
      title: '6. Code of Conduct & Fair Play',
      icon: AlertTriangle,
      badge: 'Integrity',
      summary: 'Preserving sportsmanship, integrity, and safety across all sporting disciplines.',
      content: [
        'Athlon promotes the highest standards of sportsmanship, respect, and fair play across Badminton, Tennis, Cricket, Football, Volleyball, and all supported disciplines.',
        'Users shall not participate in match-fixing, intentional score manipulation, harassment of athletes or officials, abusive comments on public score streams, or unauthorized automated scraping of platform data.',
        'Organizers and players violating fair play standards will be permanently banned from organizing or competing on the Athlon platform.',
      ],
      highlights: [
        'Match-fixing, harassment, and official tampering result in immediate ban.',
        'High standards of sportsmanship mandatory on and off the court.',
      ],
    },
    {
      id: 'intellectual-property',
      title: '7. Intellectual Property',
      icon: Lock,
      badge: 'Proprietary',
      summary: 'Ownership of algorithms, graphics, and tournament software engines.',
      content: [
        'All intellectual property rights in the Athlon software, bracket algorithms, match score overlays, visual themes, branding, and logos are exclusively owned by Athlon Sports.',
        'Users are granted a limited, non-exclusive, revocable license to access the platform for tournament management and sports participation.',
      ],
      highlights: [
        'Athlon branding, draw engines, and software are proprietary assets.',
      ],
    },
    {
      id: 'disclaimers',
      title: '8. Disclaimers & Limitation of Liability',
      icon: ShieldAlert,
      badge: 'Liability',
      summary: 'Service availability disclosures and physical sports liability boundaries.',
      content: [
        'Athlon software is provided on an "as-is" and "as-available" basis without warranties of uninterrupted uptime during third-party internet or power outages at tournament venues.',
        'Athlon is not liable for physical sports injuries, accidents, equipment damages, or travel expenses incurred by participants while attending or traveling to tournaments.',
      ],
      highlights: [
        'Participants engage in physical sports at their own risk.',
        'Athlon is not responsible for venue-level physical occurrences.',
      ],
    },
    {
      id: 'contact',
      title: '9. Contact & Support',
      icon: HelpCircle,
      badge: 'Help Desk',
      summary: 'Direct support channels for legal, organizer, and participant assistance.',
      content: [
        'For inquiries regarding these Terms and Conditions or to report a platform grievance, please reach out to our dedicated operations team.',
      ],
      highlights: [
        'Prompt grievance resolution within standard business hours.',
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
        sec.highlights?.some((h) => h.toLowerCase().includes(q))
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
                className="px-3 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider bg-primary text-primary-foreground shadow-xs transition-all"
              >
                Terms
              </Link>
              <Link
                href="/privacy"
                className="px-3 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider text-text-muted hover:text-foreground transition-all"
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
                  <Scale className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="text-lg sm:text-3xl font-black tracking-tight text-foreground leading-none">
                      Terms &amp; Conditions
                    </h1>
                    <span
                      className="text-[9.5px] font-black font-mono px-1.5 py-0.5 rounded-md border text-primary shrink-0 leading-none"
                      style={{
                        backgroundColor: 'var(--athlon-primary-soft)',
                        borderColor: 'var(--athlon-primary)',
                      }}
                    >
                      {sections.length} Clauses
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-sm text-text-muted mt-1 leading-snug">
                    Platform access, tournament operations, payments &amp; fair play rules.
                  </p>
                </div>
              </div>

              {/* Slim Search */}
              <div className="max-w-md pt-0.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search clauses (e.g. refunds, scoring, rules)..."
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
                <Scale className="w-3.5 h-3.5" />
                <span>Legal &amp; Governance · {sections.length} Clauses</span>
              </div>
              <h1 className="text-3xl lg:text-4xl font-black text-foreground tracking-tight leading-tight">
                Terms &amp; <span className="text-primary">Conditions</span>
              </h1>
              <p className="text-sm text-text-muted leading-relaxed">
                Platform access, tournament operations, payments, and fair play rules governing Athlon Sports.
              </p>
            </div>

            {/* Clean Document Switcher */}
            <div className="flex items-center p-1 rounded-2xl bg-card border border-border/80 shadow-xs shrink-0">
              <Link
                href="/terms"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground shadow-xs transition-all"
              >
                Terms &amp; Conditions
              </Link>
              <Link
                href="/privacy"
                className="px-4 py-2 rounded-xl text-xs font-semibold text-text-muted hover:text-foreground transition-all"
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
                placeholder="Search clauses (e.g. refunds, scoring, brackets, fair play)..."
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
              {filteredSections.length} of {sections.length} clauses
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
                  Clauses Overview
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

            {/* Support Card */}
            <div className="p-5 rounded-2xl border border-border/80 shadow-xs space-y-3 bg-surface">
              <span className="text-[10px] font-black uppercase tracking-widest text-primary block">
                Athlon Grievance Desk
              </span>
              <p className="text-xs text-text-muted leading-relaxed font-medium">
                Questions or official inquiries regarding sports rules and terms?
              </p>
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

          {/* Main Clauses Area */}
          <main className="lg:col-span-8 space-y-4 sm:space-y-5">
            {filteredSections.length === 0 ? (
              <div className="p-10 text-center rounded-2xl border border-dashed border-border flex flex-col items-center justify-center space-y-2.5 bg-card">
                <Search className="w-7 h-7 text-text-muted opacity-40" />
                <h4 className="text-sm font-black text-foreground">No matching clauses found</h4>
                <p className="text-xs text-text-muted">
                  Try keywords like &quot;refund&quot;, &quot;scoring&quot;, or &quot;draws&quot;.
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

                            {sec.highlights && sec.highlights.length > 0 && (
                              <div className="p-2.5 rounded-xl bg-card border border-border/70 space-y-1.5 text-[11px]">
                                <span className="text-[9.5px] font-black uppercase tracking-wider text-primary block">
                                  Key Takeaways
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

                        {sec.highlights && sec.highlights.length > 0 && (
                          <div className="p-3.5 rounded-xl bg-surface border border-border/70 space-y-2 text-xs">
                            <span className="text-[10px] font-black uppercase tracking-widest text-primary block">
                              Key Takeaways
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
                    Need help with tournament rules?
                  </h3>
                  <p className="text-[10.5px] sm:text-xs text-text-muted">
                    Reach our operations &amp; grievance desk directly.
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
