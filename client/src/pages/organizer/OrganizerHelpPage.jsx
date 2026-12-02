import { Link } from 'react-router-dom';
import { HelpCircle, QrCode, Calendar, Ticket, ShieldCheck } from 'lucide-react';
import PageTransition from '../../components/effects/PageTransition';

export default function OrganizerHelpPage() {
  const guides = [
    {
      icon: Calendar,
      title: 'Event Approval Workflow',
      desc: 'New events submit to Pending Approval so platform admins can verify venue and policy details. Once approved, you can publish or unpublish freely.',
      link: '/organizer/create-event',
      cta: 'Create Event',
    },
    {
      icon: Ticket,
      title: 'Ticket Tier Inventory Locks',
      desc: 'PostgreSQL row locking prevents overselling when multiple attendees book the final seats simultaneously.',
      link: '/organizer/tickets',
      cta: 'Manage Tiers',
    },
    {
      icon: QrCode,
      title: 'Gate QR Scanner',
      desc: 'Use any mobile or laptop camera in QR Scanner, or enter EF-TKT codes manually. Checked-in tickets cannot be scanned twice.',
      link: '/organizer/scanner',
      cta: 'Open Scanner',
    },
    {
      icon: ShieldCheck,
      title: 'Ownership Isolation',
      desc: 'Only your organizer account (or platform admins) can scan tickets or edit events belonging to your studio.',
      link: '/organizer/events',
      cta: 'View My Events',
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <div className="flex items-center gap-3">
        <HelpCircle className="h-7 w-7 text-purple-400" />
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">Organizer Help Center</h1>
          <p className="text-sm text-slate-400">
            Operational playbooks for launching events, managing tiers, and running door check-ins.
          </p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {guides.map((g) => (
          <div key={g.title} className="card flex flex-col justify-between p-6">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300">
                <g.icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-white">{g.title}</h2>
              <p className="mt-2 text-sm text-slate-400">{g.desc}</p>
            </div>
            <Link
              to={g.link}
              className="mt-5 inline-flex w-fit items-center rounded-xl border border-purple-500/30 px-3.5 py-1.5 text-xs font-semibold text-purple-300 hover:bg-purple-500/15"
            >
              {g.cta} &rarr;
            </Link>
          </div>
        ))}
      </div>
    </PageTransition>
  );
}
