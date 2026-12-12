import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  BellRing,
  Building2,
  CheckCircle2,
  CreditCard,
  FileSpreadsheet,
  Lock,
  MessageSquareWarning,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../contexts/AuthContext';
import { ROLES } from '../../utils/constants';

export function LandingPage() {
  const { loginDemo } = useAuth();
  const navigate = useNavigate();
  const [infoModal, setInfoModal] = useState(null);

  const handleDemo = async (role) => {
    try {
      await loginDemo(role);
      toast.success(`Entered Demo ${role === ROLES.WARDEN ? 'Warden' : 'Student'} Portal`);
      navigate(role === ROLES.WARDEN ? '/warden/dashboard' : '/student/dashboard');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#features" className="hover:text-brand-600 transition-colors">
              Features
            </a>
            <a href="#benefits" className="hover:text-brand-600 transition-colors">
              Wardens & Students
            </a>
            <a href="#how-it-works" className="hover:text-brand-600 transition-colors">
              How It Works
            </a>
            <a href="#multi-hostel" className="hover:text-brand-600 transition-colors">
              Multi-Hostel
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to="/login" className="btn-secondary py-2 px-3.5 text-xs sm:text-sm">
              Login
            </Link>
            <Link to="/register" className="btn-primary py-2 px-4 text-xs sm:text-sm">
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white pt-14 pb-20 lg:pt-20 lg:pb-28">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-96 w-[720px] rounded-full bg-brand-100/50 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-xs font-bold text-brand-700">
                <Sparkles className="h-3.5 w-3.5" />
                A Place to Belong • Smart Hostel & PG Platform
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-navy-900 leading-[1.12]">
                Smarter Hostel Management.{' '}
                <span className="bg-gradient-to-r from-brand-600 to-teal-600 bg-clip-text text-transparent">
                  Happier Hostel Living.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                NILAYA centralizes student records, room & bed allocation, automated monthly fee
                reminders, receipt verification, announcements, and omnichannel complaints—replacing
                spreadsheets, paper registers, and lost WhatsApp chats.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to="/register" className="btn-primary px-6 py-3 text-sm">
                  Get Started Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/login" className="btn-secondary px-6 py-3 text-sm">
                  Login to Portal
                </Link>
              </div>

              {/* Hackathon Demo Shortcuts */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4 max-w-xl">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Instant Interactive Demo
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleDemo(ROLES.WARDEN)}
                    className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 transition-colors"
                  >
                    <ShieldCheck className="h-4 w-4 text-teal-400" />
                    Continue as Demo Warden
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDemo(ROLES.STUDENT)}
                    className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-white px-4 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50 transition-colors"
                  >
                    <Users className="h-4 w-4" />
                    Continue as Demo Student
                  </button>
                </div>
              </div>
            </div>

            {/* SaaS Dashboard Preview Mockup */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-slate-200 bg-navy-900 p-4 sm:p-5 shadow-elevated text-white">
                <div className="flex items-center justify-between border-b border-navy-800 pb-3 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    <span className="ml-2 text-xs font-semibold text-slate-300">
                      NILAYA Warden Command Center
                    </span>
                  </div>
                  <span className="rounded-full bg-teal-500/20 px-2.5 py-0.5 text-[10px] font-bold text-teal-300">
                    Live Sync
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                  {[
                    { label: 'Occupancy', val: '92%', sub: '12 / 19 Beds', color: 'text-teal-300' },
                    { label: 'Collected', val: '₹84,500', sub: 'This month', color: 'text-emerald-300' },
                    { label: 'Overdue', val: '3', sub: 'Auto-flagged', color: 'text-rose-300' },
                    { label: 'Open Tickets', val: '4', sub: '2 SLA Urgent', color: 'text-amber-300' },
                  ].map((kpi) => (
                    <div key={kpi.label} className="rounded-xl bg-navy-800/90 p-3 border border-navy-700/70">
                      <p className="text-[10px] uppercase tracking-wide text-slate-400">{kpi.label}</p>
                      <p className={`mt-1 text-lg font-extrabold ${kpi.color}`}>{kpi.val}</p>
                      <p className="text-[10px] text-slate-400">{kpi.sub}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-navy-800/70 p-3.5 border border-navy-700/60">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-white">Omnichannel Complaints</span>
                      <span className="text-[10px] text-brand-300">4 Channels</span>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between rounded-lg bg-navy-900/80 px-2.5 py-2">
                        <span className="truncate">Room 101 • Wi-Fi Drop</span>
                        <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-300">
                          Portal
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg bg-navy-900/80 px-2.5 py-2">
                        <span className="truncate">Room 201 • Hot Water</span>
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                          WhatsApp
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg bg-navy-900/80 px-2.5 py-2">
                        <span className="truncate">Room 202 • Socket Spark</span>
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                          Visit
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl bg-navy-800/70 p-3.5 border border-navy-700/60">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-white">Smart Fee Scheduler</span>
                      <span className="text-[10px] text-teal-300">IST Cron</span>
                    </div>
                    <div className="space-y-2 text-[11px] text-slate-300">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        <span>T-5d & T-2d reminders sent</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                        <span>Due-today alerts dispatched</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                        <span>Unpaid balances auto-overdue</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-brand-400 shrink-0" />
                        <span>UPI receipt awaiting 1-click verify</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Features */}
      <section id="features" className="py-20 bg-slate-50 border-y border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
              Built for Modern Hostels & PGs
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">
              Everything Wardens & Residents Need in One Place
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: CreditCard,
                title: 'Smart Monthly Fee Engine',
                desc: 'Automated due-date checks via Cloud Functions, duplicate-free reminders, receipt uploads, and 1-click warden verification.',
              },
              {
                icon: MessageSquareWarning,
                title: 'Omnichannel Complaint Desk',
                desc: 'Capture Portal tickets alongside Phone, WhatsApp, and Direct Visit complaints with SLA breach tracking.',
              },
              {
                icon: BedDouble,
                title: 'Visual Room & Bed Matrix',
                desc: 'Live bed occupancy cards with automatic capacity checks, preventing duplicate bed assignments or overbooking.',
              },
              {
                icon: BellRing,
                title: 'Targeted Announcements & Alerts',
                desc: 'Publish notices to all students, specific floors, or specific rooms with read tracking and real-time notifications.',
              },
              {
                icon: FileSpreadsheet,
                title: 'Analytics & CSV Exports',
                desc: 'Interactive Recharts dashboards for monthly collection trends, complaint resolution SLA, and one-click CSV reports.',
              },
              {
                icon: Lock,
                title: 'Multi-Hostel Tenant Isolation',
                desc: 'Every hostel runs in its own isolated tenant boundary enforced by Firestore Security Rules and invite codes.',
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card-surface p-6 hover:shadow-soft">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-navy-900">{f.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Warden vs Student Benefits */}
      <section id="benefits" className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="rounded-3xl border border-navy-100 bg-navy-900 p-8 text-white">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-bold text-teal-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                For Wardens & PG Owners
              </span>
              <h3 className="mt-4 text-2xl font-extrabold">Zero Manual Chasing. Complete Control.</h3>
              <ul className="mt-6 space-y-3.5 text-sm text-slate-200">
                {[
                  'Auto-track pending, partially paid, and overdue student balances.',
                  'Log WhatsApp, phone, and walk-in complaints in 10 seconds.',
                  'Verify student UPI payment screenshots and issue instant receipts.',
                  'Spot rooms with repeated maintenance issues via Hostel Insights.',
                  'Export clean monthly fee, occupancy, and student CSV reports.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4.5 w-4.5 text-teal-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl border border-brand-100 bg-brand-50/60 p-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-700">
                <Users className="h-3.5 w-3.5" />
                For Hostel Residents & Students
              </span>
              <h3 className="mt-4 text-2xl font-extrabold text-navy-900">
                Your Hostel Life, Simplified on Mobile.
              </h3>
              <ul className="mt-6 space-y-3.5 text-sm text-slate-700">
                {[
                  'View monthly fees, due dates, and upload payment proof in seconds.',
                  'Track complaint resolution live with a step-by-step progress tracker.',
                  'Receive timely fee reminders and important hostel announcements.',
                  'Access room details, hostel facilities, and emergency contacts anytime.',
                  'Download verified payment receipts and update personal emergency info.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4.5 w-4.5 text-brand-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-slate-50 border-t border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-14">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600">How It Works</p>
            <h2 className="mt-2 text-3xl font-extrabold text-navy-900">Go Digital in 4 Simple Steps</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Create Your Hostel', desc: 'Warden registers the hostel and receives a unique invite code.' },
              { step: '02', title: 'Add Rooms & Invite Students', desc: 'Configure room beds and share the invite code with residents.' },
              { step: '03', title: 'Automate Monthly Fees', desc: 'Generate monthly fee cycles; Cloud Functions handle reminders.' },
              { step: '04', title: 'Resolve & Communicate', desc: 'Track all complaints, publish notices, and review insights.' },
            ].map((s) => (
              <div key={s.step} className="card-surface p-6">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-xs font-extrabold text-white">
                  {s.step}
                </span>
                <h3 className="mt-4 text-base font-bold text-navy-900">{s.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Multi-Hostel Support */}
      <section id="multi-hostel" className="py-20 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-br from-navy-900 via-navy-900 to-brand-900 p-8 sm:p-12 text-white shadow-elevated">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-teal-300">
                  <Building2 className="h-4 w-4" />
                  Multi-Tenant Architecture
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold">
                  Built to Scale Across Independent Hostels & PG Chains
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Every hostel receives a unique <code className="text-teal-300">hostelId</code> and
                  invitation code. Students can never self-assign warden privileges, and Firestore
                  security rules guarantee strict tenant isolation across students, rooms, fees,
                  complaints, and announcements.
                </p>
              </div>
              <div className="shrink-0">
                <Link to="/register" className="btn-primary bg-teal-500 hover:bg-teal-600 px-6 py-3">
                  Register Your Hostel
                  <Zap className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandLogo />
            <span className="hidden sm:inline text-xs text-slate-500">
              NILAYA – One Platform. Smarter Hostel Living.
            </span>
          </div>

          <div className="flex items-center gap-6 text-xs font-semibold text-slate-600">
            <button type="button" onClick={() => setInfoModal('about')} className="hover:text-brand-600">
              About
            </button>
            <button type="button" onClick={() => setInfoModal('contact')} className="hover:text-brand-600">
              Contact
            </button>
            <button type="button" onClick={() => setInfoModal('privacy')} className="hover:text-brand-600">
              Privacy Policy
            </button>
          </div>
        </div>
      </footer>

      <Modal
        open={Boolean(infoModal)}
        onClose={() => setInfoModal(null)}
        title={
          infoModal === 'about'
            ? 'About NILAYA'
            : infoModal === 'contact'
              ? 'Contact NILAYA Support'
              : 'Privacy & Data Security'
        }
      >
        {infoModal === 'about' && (
          <p className="text-sm text-slate-600 leading-relaxed">
            NILAYA ("A Place to Belong") is a modern SaaS platform engineered for private hostels,
            student residences, and PG accommodations. It connects wardens and residents with
            real-time fee tracking, automated deadline alerts, centralized complaint resolution, and
            role-isolated tenant security.
          </p>
        )}
        {infoModal === 'contact' && (
          <div className="space-y-3 text-sm text-slate-600">
            <p className="flex items-center gap-2">
              <PhoneCall className="h-4 w-4 text-brand-600" />
              Onboarding Desk: +91 80 4123 9900 (Mon–Sat, 9 AM – 7 PM IST)
            </p>
            <p>Email: support@nilayahostels.in</p>
          </div>
        )}
        {infoModal === 'privacy' && (
          <p className="text-sm text-slate-600 leading-relaxed">
            NILAYA isolates every hostel organization using strict tenant boundaries (`hostelId`).
            Students can access only their own fee records, complaints, and profile data, while
            wardens manage only residents belonging to their registered hostel.
          </p>
        )}
      </Modal>
    </div>
  );
}
