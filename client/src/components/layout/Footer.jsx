import { Link } from 'react-router-dom';
import { Sparkles, Twitter, Linkedin, Github, Instagram, Mail, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-purple-500/20 bg-[#07051A] text-slate-300 no-print">
      <div className="pointer-events-none absolute -bottom-32 left-1/4 h-72 w-72 rounded-full bg-[#7C3AED]/20 blur-3xl" />
      <div className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-[#EC4899]/15 blur-3xl" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand & About EventFlow */}
          <div className="lg:col-span-4">
            <Link to="/" className="flex items-center gap-2.5 text-white">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] via-[#A855F7] to-[#EC4899]">
                <Sparkles className="h-4.5 w-4.5" />
              </div>
              <span className="font-display text-xl font-extrabold tracking-tight">
                Event<span className="text-[#A855F7]">Flow</span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
              About EventFlow: A futuristic event discovery and ticket orchestration platform with atomic seat locks, QR passes, and real-time analytics.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              {[
                { icon: Twitter, label: 'Twitter' },
                { icon: Linkedin, label: 'LinkedIn' },
                { icon: Instagram, label: 'Instagram' },
                { icon: Github, label: 'GitHub' },
              ].map((s) => (
                <a
                  key={s.label}
                  href="#social"
                  aria-label={s.label}
                  onClick={(e) => e.preventDefault()}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-500/25 bg-[#0B0A27] text-slate-300 transition hover:border-[#EC4899]/60 hover:text-white"
                >
                  <s.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Quick Links</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li><Link to="/" className="hover:text-white">Home</Link></li>
              <li><Link to="/about" className="hover:text-white">About EventFlow</Link></li>
              <li><Link to="/login" className="hover:text-white">Login</Link></li>
              <li><Link to="/register" className="hover:text-white">Get Started</Link></li>
            </ul>
          </div>

          {/* Explore Events */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Explore Events</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li><Link to="/explore" className="hover:text-white">All Events</Link></li>
              <li><Link to="/explore?featured=true" className="hover:text-white">Featured</Link></li>
              <li><Link to="/explore?sort=popular" className="hover:text-white">Popular</Link></li>
              <li><Link to="/explore?priceType=free" className="hover:text-white">Free Events</Link></li>
            </ul>
          </div>

          {/* Categories */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Categories</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li><Link to="/categories?selected=music" className="hover:text-white">Music</Link></li>
              <li><Link to="/categories?selected=technology" className="hover:text-white">Technology</Link></li>
              <li><Link to="/categories?selected=business" className="hover:text-white">Business</Link></li>
              <li><Link to="/categories?selected=art" className="hover:text-white">Art & Education</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Contact</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#A855F7]" />
                <span>hello@eventflow.io</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#06B6D4]" />
                <span>San Francisco, CA</span>
              </li>
              <li><Link to="/organizer/dashboard" className="hover:text-white">Organizer Studio</Link></li>
              <li><Link to="/attendee/tickets" className="hover:text-white">My QR Tickets</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-purple-500/15 pt-8 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} EventFlow Inc. All rights reserved.</p>
          <p>React &bull; Vite &bull; Tailwind CSS &bull; Framer Motion &bull; Express &bull; Supabase</p>
        </div>
      </div>
    </footer>
  );
}
