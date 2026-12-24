import { Head, Link, router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, List } from 'lucide-react';
import { btnLinkClass, PageHeader } from '@/components/admin/ui';
import AppLayout from '@/layouts/app-layout';
import { fmtTime, isoDate, parseIsoDate, STATUS_META } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Appointment } from '@/types';

type View = 'day' | 'week' | 'month';

interface Props {
    view: View;
    date: string;
    range: { from: string; to: string };
    appointments: Appointment[];
    dayHours: { open: string; close: string };
    capacity: number;
}

const HOUR_PX = 64;

const BLOCK: Record<string, string> = {
    pending: 'border-l-amber-500 bg-amber-50 text-amber-950',
    confirmed: 'border-l-teal bg-mint text-ink',
    completed: 'border-l-stone-400 bg-stone-100 text-stone-700',
    no_show: 'border-l-purple-500 bg-purple-50 text-purple-900',
    cancelled: 'border-l-rose-400 bg-rose-50 text-rose-900',
};

export default function Calendar({ view, date, range, appointments, dayHours, capacity }: Props) {
    const go = (params: { view?: View; date?: string }) => router.get(route('admin.appointments.calendar'), { view, date, ...params }, { preserveScroll: true, preserveState: true });

    const shift = (dir: number) => {
        const d = parseIsoDate(date);
        if (view === 'day') d.setDate(d.getDate() + dir);
        if (view === 'week') d.setDate(d.getDate() + 7 * dir);
        if (view === 'month') d.setMonth(d.getMonth() + dir, 1);
        go({ date: isoDate(d) });
    };

    const anchor = parseIsoDate(date);
    const title =
        view === 'month'
            ? anchor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
            : view === 'week'
              ? `${parseIsoDate(range.from).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${parseIsoDate(range.to).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
              : anchor.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    return (
        <AppLayout breadcrumbs={[{ title: 'Appointments', href: route('admin.appointments.index') }, { title: 'Calendar', href: route('admin.appointments.calendar') }]}>
            <Head title="Calendar" />
            <div className="space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Calendar"
                    description={`${capacity} chair${capacity === 1 ? '' : 's'} available at a time. Cancelled bookings are hidden.`}
                    actions={
                        <Link href={route('admin.appointments.index')} className={btnLinkClass()}>
                            <List className="size-4" /> List view
                        </Link>
                    }
                />

                <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-2">
                        <button type="button" onClick={() => shift(-1)} className="grid size-9 place-items-center rounded-lg border border-border hover:border-gold" aria-label="Previous">
                            <ChevronLeft className="size-4" />
                        </button>
                        <button type="button" onClick={() => go({ date: isoDate(new Date()) })} className="rounded-lg border border-border px-3 py-2 text-sm hover:border-gold">
                            Today
                        </button>
                        <button type="button" onClick={() => shift(1)} className="grid size-9 place-items-center rounded-lg border border-border hover:border-gold" aria-label="Next">
                            <ChevronRight className="size-4" />
                        </button>
                        <h2 className="ml-2 font-display text-lg tracking-[0.03em]">{title}</h2>
                    </div>
                    <div className="inline-flex rounded-lg bg-muted p-1" role="tablist">
                        {(['day', 'week', 'month'] as View[]).map((v) => (
                            <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => go({ view: v })} className={cn('rounded-md px-4 py-1.5 text-sm capitalize transition', view === v ? 'bg-white text-ink shadow-sm' : 'text-muted-foreground')}>
                                {v}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    {(['pending', 'confirmed', 'completed', 'no_show'] as const).map((s) => (
                        <span key={s} className="flex items-center gap-1.5">
                            <span className={cn('size-2.5 rounded-sm', STATUS_META[s].dot)} /> {STATUS_META[s].label}
                        </span>
                    ))}
                </div>

                {view === 'month' ? (
                    <MonthView range={range} anchor={anchor} appointments={appointments} onDay={(d) => go({ view: 'day', date: d })} />
                ) : (
                    <TimeGrid days={view === 'day' ? [date] : weekDays(range.from)} appointments={appointments} dayHours={dayHours} wide={view === 'day'} onDay={(d) => go({ view: 'day', date: d })} />
                )}
            </div>
        </AppLayout>
    );
}

function weekDays(from: string): string[] {
    const start = parseIsoDate(from);
    return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        return isoDate(d);
    });
}

const toMin = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
};

/** Assign side-by-side lanes to overlapping appointments. */
function layoutDay(list: Appointment[]) {
    const sorted = [...list].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    const laneEnds: number[] = [];
    const placed = sorted.map((a) => {
        const s = toMin(a.time);
        const e = s + a.duration_minutes;
        let lane = laneEnds.findIndex((end) => end <= s);
        if (lane === -1) {
            lane = laneEnds.length;
            laneEnds.push(e);
        } else laneEnds[lane] = e;
        return { a, s, e, lane };
    });
    return { placed, lanes: Math.max(1, laneEnds.length) };
}

function TimeGrid({ days, appointments, dayHours, wide, onDay }: { days: string[]; appointments: Appointment[]; dayHours: { open: string; close: string }; wide: boolean; onDay: (d: string) => void }) {
    const startMin = Math.floor(toMin(dayHours.open) / 60) * 60;
    const endMin = Math.ceil(toMin(dayHours.close) / 60) * 60;
    const hours = Array.from({ length: (endMin - startMin) / 60 }, (_, i) => startMin / 60 + i);
    const today = isoDate(new Date());
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();

    return (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <div className={cn('min-w-[760px]', wide && 'min-w-0')}>
                <div className="grid border-b border-border" style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(0, 1fr))` }}>
                    <div />
                    {days.map((d) => {
                        const dt = parseIsoDate(d);
                        const count = appointments.filter((a) => a.date === d).length;
                        return (
                            <button key={d} type="button" onClick={() => onDay(d)} className={cn('border-l border-border px-2 py-2.5 text-left transition hover:bg-muted/50', d === today && 'bg-cream/70')}>
                                <span className="block text-[0.7rem] tracking-wider text-muted-foreground uppercase">{dt.toLocaleDateString('en-IN', { weekday: 'short' })}</span>
                                <span className={cn('font-display text-lg', d === today && 'text-gold-deep')}>{dt.getDate()}</span>
                                {count > 0 && <span className="ml-2 text-xs text-muted-foreground">{count} appt{count > 1 ? 's' : ''}</span>}
                            </button>
                        );
                    })}
                </div>
                <div className="relative grid" style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(0, 1fr))` }}>
                    <div>
                        {hours.map((h) => (
                            <div key={h} className="relative border-b border-transparent pr-2 text-right text-[0.7rem] text-muted-foreground" style={{ height: HOUR_PX }}>
                                <span className="relative -top-2">{((h + 11) % 12) + 1} {h >= 12 ? 'PM' : 'AM'}</span>
                            </div>
                        ))}
                    </div>
                    {days.map((d) => {
                        const { placed, lanes } = layoutDay(appointments.filter((a) => a.date === d));
                        return (
                            <div key={d} className={cn('relative border-l border-border', d === today && 'bg-cream/30')}>
                                {hours.map((h) => (
                                    <div key={h} className="border-b border-dashed border-border" style={{ height: HOUR_PX }} />
                                ))}
                                {d === today && nowMin >= startMin && nowMin <= endMin && (
                                    <div className="absolute inset-x-0 z-10 flex items-center" style={{ top: ((nowMin - startMin) / 60) * HOUR_PX }}>
                                        <span className="-ml-1 size-2 rounded-full bg-rose-500" />
                                        <span className="h-px flex-1 bg-rose-500" />
                                    </div>
                                )}
                                {placed.map(({ a, s, lane }) => (
                                    <Link
                                        key={a.id}
                                        href={route('admin.appointments.show', a.id)}
                                        className={cn('absolute overflow-hidden rounded-md border-l-[3px] px-2 py-1 text-xs shadow-sm ring-1 ring-black/5 transition hover:z-20 hover:shadow-md', BLOCK[a.status])}
                                        style={{
                                            top: ((s - startMin) / 60) * HOUR_PX + 1,
                                            height: Math.max(22, (a.duration_minutes / 60) * HOUR_PX - 2),
                                            left: `calc(${(lane / lanes) * 100}% + 2px)`,
                                            width: `calc(${100 / lanes}% - 4px)`,
                                        }}
                                        title={`${fmtTime(a.starts_at)} ${a.customer?.name} · ${a.service_name}`}
                                    >
                                        <p className="truncate font-medium">{a.customer?.name}</p>
                                        <p className="truncate opacity-75">{fmtTime(a.starts_at)} · {a.service_name}</p>
                                    </Link>
                                ))}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

function MonthView({ range, anchor, appointments, onDay }: { range: { from: string; to: string }; anchor: Date; appointments: Appointment[]; onDay: (d: string) => void }) {
    const start = parseIsoDate(range.from);
    const end = parseIsoDate(range.to);
    const days: string[] = [];
    for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) days.push(isoDate(d));
    const today = isoDate(new Date());

    return (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="grid grid-cols-7 border-b border-border text-center text-[0.7rem] tracking-wider text-muted-foreground uppercase">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                    <div key={d} className="py-2">{d}</div>
                ))}
            </div>
            <div className="grid grid-cols-7">
                {days.map((d) => {
                    const list = appointments.filter((a) => a.date === d);
                    const inMonth = parseIsoDate(d).getMonth() === anchor.getMonth();
                    return (
                        <button key={d} type="button" onClick={() => onDay(d)} className={cn('min-h-24 border-r border-b border-border p-1.5 text-left align-top transition hover:bg-muted/40 md:min-h-28', !inMonth && 'bg-muted/30 text-muted-foreground')}>
                            <span className={cn('inline-grid size-6 place-items-center rounded-full text-xs', d === today && 'bg-ink text-ivory')}>{parseIsoDate(d).getDate()}</span>
                            <div className="mt-1 space-y-0.5">
                                {list.slice(0, 3).map((a) => (
                                    <p key={a.id} className={cn('truncate rounded border-l-2 px-1 py-0.5 text-[0.68rem]', BLOCK[a.status])}>
                                        <span className="hidden md:inline">{fmtTime(a.starts_at)} </span>
                                        {a.customer?.name?.split(' ')[0]}
                                    </p>
                                ))}
                                {list.length > 3 && <p className="px-1 text-[0.68rem] text-muted-foreground">+{list.length - 3} more</p>}
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
