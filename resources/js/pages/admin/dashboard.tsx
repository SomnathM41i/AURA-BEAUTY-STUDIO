import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, CalendarCheck2, CalendarClock, CheckCheck, Clock, Hourglass, Inbox, Sparkles, Users } from 'lucide-react';
import { BookingsByDayChart, type DayCounts, TopServicesChart } from '@/components/admin/charts';
import { EmptyState, Panel, StatCard, StatusBadge } from '@/components/admin/ui';
import { MessageStatus, openAndMark, TEMPLATE_LABELS } from '@/components/admin/whatsapp-dialog';
import AppLayout from '@/layouts/app-layout';
import { fmtDate, fmtTime, relativeTime } from '@/lib/format';
import type { Appointment, MessageLog } from '@/types';

interface Props {
    stats: { today: number; pending: number; confirmed_upcoming: number; completed_month: number; customers: number; new_customers_month: number };
    today: Appointment[];
    upcoming: Appointment[];
    byDay: DayCounts[];
    topServices: { name: string; total: number }[];
    activity: { id: number; type: string; description: string; customer: { id: number; name: string } | null; appointment_id: number | null; created_at: string }[];
    outbox: MessageLog[];
}

export default function Dashboard({ stats, today, upcoming, byDay, topServices, activity, outbox }: Props) {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

    return (
        <AppLayout breadcrumbs={[{ title: 'Dashboard', href: route('dashboard') }]}>
            <Head title="Dashboard" />
            <div className="space-y-6 p-4 md:p-6">
                <div className="flex flex-col justify-between gap-2 md:flex-row md:items-end">
                    <div>
                        <p className="text-sm text-muted-foreground">{fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
                        <h1 className="mt-1 font-display text-2xl">{greeting} ✨</h1>
                    </div>
                    {stats.pending > 0 && (
                        <Link href={route('admin.appointments.index', { status: 'pending' })} className="inline-flex items-center gap-2 self-start rounded-full bg-amber-50 px-4 py-2 text-sm text-amber-900 ring-1 ring-amber-200 transition hover:bg-amber-100">
                            <Hourglass className="size-4" /> {stats.pending} booking {stats.pending === 1 ? 'request needs' : 'requests need'} your approval <ArrowRight className="size-4" />
                        </Link>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                    <StatCard label="Today's appointments" value={stats.today} icon={CalendarClock} tone="ink" href={route('admin.appointments.calendar', { view: 'day' })} />
                    <StatCard label="Pending approval" value={stats.pending} icon={Hourglass} tone="amber" href={route('admin.appointments.index', { status: 'pending' })} />
                    <StatCard label="Confirmed upcoming" value={stats.confirmed_upcoming} icon={CalendarCheck2} tone="teal" href={route('admin.appointments.index', { status: 'upcoming' })} />
                    <StatCard label="Completed this month" value={stats.completed_month} icon={CheckCheck} href={route('admin.appointments.index', { status: 'completed' })} />
                    <StatCard label="Customers" value={stats.customers} hint={`+${stats.new_customers_month} this month`} icon={Users} href={route('admin.customers.index')} />
                </div>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                    <Panel title="Today's schedule" description={`${today.length} appointment${today.length === 1 ? '' : 's'}`} className="xl:col-span-2" bodyClassName="p-0" actions={<Link href={route('admin.appointments.calendar', { view: 'day' })} className="text-xs text-gold-deep hover:underline">Day view</Link>}>
                        {today.length ? (
                            <ul className="divide-y divide-border">
                                {today.map((a) => <AppointmentRow key={a.id} a={a} />)}
                            </ul>
                        ) : (
                            <EmptyState icon={Sparkles} title="No appointments today">New booking requests will appear here.</EmptyState>
                        )}
                    </Panel>

                    <Panel title="WhatsApp outbox" description="Messages ready for one-tap sending" bodyClassName="p-0" actions={<Link href={route('admin.whatsapp.index')} className="text-xs text-gold-deep hover:underline">Open</Link>}>
                        {outbox.length ? (
                            <ul className="divide-y divide-border">
                                {outbox.map((m) => (
                                    <li key={m.id} className="flex items-center gap-3 px-5 py-3">
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm text-ink">{m.customer?.name}</p>
                                            <p className="truncate text-xs text-muted-foreground">{TEMPLATE_LABELS[m.template_key]}</p>
                                        </div>
                                        <MessageStatus status={m.status} />
                                        <button type="button" onClick={() => openAndMark(m)} className="rounded-lg bg-[#1f7a4d] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#17603c]">Send</button>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <EmptyState icon={Inbox} title="All caught up">Reminders and follow-ups will appear here when due.</EmptyState>
                        )}
                    </Panel>
                </div>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                    <Panel title="Bookings by day" description="Last 7 days and next 7 days" className="xl:col-span-2">
                        <BookingsByDayChart data={byDay} />
                    </Panel>
                    <Panel title="Most booked services" description="Last 90 days, excluding cancellations">
                        <TopServicesChart data={topServices} />
                    </Panel>
                </div>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                    <Panel title="Upcoming appointments" className="xl:col-span-2" bodyClassName="p-0" actions={<Link href={route('admin.appointments.index', { status: 'upcoming' })} className="text-xs text-gold-deep hover:underline">View all</Link>}>
                        {upcoming.length ? (
                            <ul className="divide-y divide-border">
                                {upcoming.map((a) => <AppointmentRow key={a.id} a={a} showDate />)}
                            </ul>
                        ) : (
                            <EmptyState icon={CalendarClock} title="Nothing upcoming yet" />
                        )}
                    </Panel>
                    <Panel title="Recent activity" bodyClassName="p-0">
                        <ol className="max-h-[420px] divide-y divide-border overflow-auto">
                            {activity.map((e) => (
                                <li key={e.id} className="flex gap-3 px-5 py-3">
                                    <span className={`mt-1.5 size-2 shrink-0 rounded-full ${activityDot(e.type)}`} />
                                    <div className="min-w-0">
                                        {e.appointment_id ? (
                                            <Link href={route('admin.appointments.show', e.appointment_id)} className="text-sm text-ink hover:text-gold-deep">{e.description}</Link>
                                        ) : (
                                            <p className="text-sm text-ink">{e.description}</p>
                                        )}
                                        <p className="text-xs text-muted-foreground">{relativeTime(e.created_at)}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </Panel>
                </div>
            </div>
        </AppLayout>
    );
}

function activityDot(type: string) {
    if (type.includes('confirmed')) return 'bg-teal';
    if (type.includes('requested')) return 'bg-amber-500';
    if (type.includes('cancelled') || type.includes('no_show')) return 'bg-rose-500';
    if (type.includes('whatsapp')) return 'bg-[#1f7a4d]';
    if (type.includes('customer')) return 'bg-gold';
    return 'bg-stone-400';
}

function AppointmentRow({ a, showDate }: { a: Appointment; showDate?: boolean }) {
    return (
        <li>
            <button type="button" onClick={() => router.visit(route('admin.appointments.show', a.id))} className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition hover:bg-muted/50">
                <div className="w-24 shrink-0 whitespace-nowrap">
                    {showDate && <p className="text-xs text-muted-foreground">{fmtDate(a.starts_at)}</p>}
                    <p className="flex items-center gap-1 text-sm font-medium text-ink tabular-nums">
                        <Clock className="size-3.5 text-gold" /> {fmtTime(a.starts_at)}
                    </p>
                </div>
                <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 truncate text-sm font-medium text-ink">
                        {a.customer?.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                        {a.service_name} · {a.duration_minutes} min
                    </p>
                </div>
                <StatusBadge status={a.status} />
            </button>
        </li>
    );
}
