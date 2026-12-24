import { useState } from 'react';
import { fmtDate } from '@/lib/format';
import type { AppointmentStatus } from '@/types';

/*
 * Brand chart palette, validated (light surface, CVD-safe, fixed order):
 * booked (pending + confirmed) teal · completed gold · lost (cancelled + no-show) plum
 */
const SERIES = [
    { key: 'booked', label: 'Booked', color: 'var(--color-series-booked)', statuses: ['pending', 'confirmed'] as AppointmentStatus[] },
    { key: 'completed', label: 'Completed', color: 'var(--color-series-completed)', statuses: ['completed'] as AppointmentStatus[] },
    { key: 'lost', label: 'Cancelled / no-show', color: 'var(--color-series-lost)', statuses: ['cancelled', 'no_show'] as AppointmentStatus[] },
];

export interface DayCounts {
    date: string;
    is_today: boolean;
    counts: Record<AppointmentStatus, number>;
}

export function BookingsByDayChart({ data }: { data: DayCounts[] }) {
    const [hover, setHover] = useState<number | null>(null);
    const [table, setTable] = useState(false);

    const rows = data.map((d) => ({
        ...d,
        values: SERIES.map((s) => s.statuses.reduce((n, st) => n + (d.counts[st] ?? 0), 0)),
    }));
    const max = Math.max(4, ...rows.map((r) => r.values.reduce((a, b) => a + b, 0)));
    const ticks = niceTicks(max);
    const top = ticks[ticks.length - 1];

    const H = 180;
    const barW = 18;

    return (
        <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <ul className="flex flex-wrap gap-4 text-xs text-muted-foreground" aria-label="Legend">
                    {SERIES.map((s) => (
                        <li key={s.key} className="flex items-center gap-1.5">
                            <span className="size-2.5 rounded-sm" style={{ background: s.color }} /> {s.label}
                        </li>
                    ))}
                </ul>
                <button type="button" onClick={() => setTable((t) => !t)} className="text-xs text-gold-deep hover:underline">
                    {table ? 'View chart' : 'View as table'}
                </button>
            </div>

            {table ? (
                <div className="max-h-[240px] overflow-auto">
                    <table className="w-full text-sm">
                        <thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground">
                            <tr>
                                <th className="py-1.5 font-normal">Day</th>
                                {SERIES.map((s) => <th key={s.key} className="py-1.5 text-right font-normal">{s.label}</th>)}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {rows.map((r) => (
                                <tr key={r.date} className={r.is_today ? 'font-medium' : ''}>
                                    <td className="py-1.5">{fmtDate(r.date)}{r.is_today && ' (today)'}</td>
                                    {r.values.map((v, i) => <td key={i} className="py-1.5 text-right tabular-nums">{v}</td>)}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="relative">
                    <div className="flex">
                        {/* y axis */}
                        <div className="relative w-6 shrink-0" style={{ height: H }}>
                            {ticks.map((t) => (
                                <span key={t} className="absolute right-1.5 -translate-y-1/2 text-[0.65rem] text-muted-foreground tabular-nums" style={{ top: H - (t / top) * H }}>
                                    {t}
                                </span>
                            ))}
                        </div>
                        <div className="relative flex-1" style={{ height: H }}>
                            {ticks.map((t) => (
                                <div key={t} className={`absolute inset-x-0 border-t ${t === 0 ? 'border-stone-300' : 'border-dashed border-border'}`} style={{ top: H - (t / top) * H }} />
                            ))}
                            <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` }}>
                                {rows.map((r, i) => {
                                    let acc = 0;
                                    return (
                                        <div
                                            key={r.date}
                                            className={`relative flex justify-center ${r.is_today ? 'bg-cream/70' : ''} ${hover === i ? 'bg-muted/70' : ''}`}
                                            onMouseEnter={() => setHover(i)}
                                            onMouseLeave={() => setHover(null)}
                                            onFocus={() => setHover(i)}
                                            onBlur={() => setHover(null)}
                                            tabIndex={0}
                                            aria-label={`${fmtDate(r.date)}: ${SERIES.map((s, k) => `${r.values[k]} ${s.label}`).join(', ')}`}
                                        >
                                            {r.values.map((v, k) => {
                                                if (!v) return null;
                                                const h = (v / top) * H;
                                                const bottom = (acc / top) * H;
                                                acc += v;
                                                const isTop = r.values.slice(k + 1).every((x) => !x);
                                                return (
                                                    <span
                                                        key={k}
                                                        className="absolute"
                                                        style={{
                                                            bottom: bottom + (bottom > 0 ? 2 : 0),
                                                            height: Math.max(2, h - (bottom > 0 ? 2 : 0)),
                                                            width: barW,
                                                            background: SERIES[k].color,
                                                            borderRadius: isTop ? '4px 4px 0 0' : 0,
                                                        }}
                                                    />
                                                );
                                            })}
                                            {hover === i && (
                                                <div className="pointer-events-none absolute bottom-full z-10 mb-2 w-40 rounded-lg border border-border bg-white p-2.5 text-xs shadow-lg">
                                                    <p className="mb-1.5 font-medium text-ink">{fmtDate(r.date, { weekday: 'long', day: 'numeric', month: 'short' })}</p>
                                                    {SERIES.map((s, k) => (
                                                        <p key={s.key} className="flex items-center justify-between gap-2 text-cocoa">
                                                            <span className="flex items-center gap-1.5">
                                                                <span className="size-2 rounded-sm" style={{ background: s.color }} />
                                                                {s.label}
                                                            </span>
                                                            <span className="tabular-nums">{r.values[k]}</span>
                                                        </p>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                    <div className="ml-6 grid" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` }}>
                        {rows.map((r, i) => (
                            <span key={r.date} className={`pt-2 text-center text-[0.65rem] ${r.is_today ? 'font-semibold text-gold-deep' : 'text-muted-foreground'} ${i % 2 && !r.is_today ? 'max-sm:invisible' : ''}`}>
                                {r.is_today ? 'Today' : fmtDate(r.date, { day: 'numeric', month: 'short' })}
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export function TopServicesChart({ data }: { data: { name: string; total: number }[] }) {
    const max = Math.max(1, ...data.map((d) => d.total));
    if (!data.length) return <p className="text-sm text-muted-foreground">No bookings yet.</p>;
    return (
        <ul className="space-y-3.5">
            {data.map((d) => (
                <li key={d.name} title={`${d.name}: ${d.total} bookings`}>
                    <div className="mb-1 flex justify-between text-sm">
                        <span className="truncate text-ink">{d.name}</span>
                        <span className="text-muted-foreground tabular-nums">{d.total}</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted">
                        <div className="h-2 rounded-full" style={{ width: `${(d.total / max) * 100}%`, background: 'var(--color-series-completed)' }} />
                    </div>
                </li>
            ))}
        </ul>
    );
}

function niceTicks(max: number): number[] {
    const step = max <= 4 ? 1 : max <= 8 ? 2 : max <= 20 ? 5 : 10;
    const top = Math.ceil(max / step) * step;
    const out: number[] = [];
    for (let t = 0; t <= top; t += step) out.push(t);
    return out;
}
