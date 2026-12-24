import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { hhmmTo12 } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Slot } from '@/types';
import { inputClass } from './ui';

/** Date + time picker for staff, showing which slots clash. Ignores the public minimum-notice rule. */
export function SlotPicker({
    serviceId,
    duration,
    ignore,
    date,
    time,
    onChange,
}: {
    serviceId?: number | null;
    duration?: number;
    ignore?: number;
    date: string;
    time: string;
    onChange: (v: { date: string; time: string }) => void;
}) {
    const [slots, setSlots] = useState<Slot[] | null>(null);
    const [closed, setClosed] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!date || (!serviceId && !duration)) return;
        let cancelled = false;
        setLoading(true);
        const params: Record<string, string | number> = { date };
        if (serviceId) params.service_id = serviceId;
        if (duration) params.duration = duration;
        if (ignore) params.ignore = ignore;
        fetch(route('admin.appointments.slots', params), { headers: { Accept: 'application/json' } })
            .then((r) => r.json())
            .then((d) => {
                if (cancelled) return;
                setSlots(d.slots);
                setClosed(d.closed);
            })
            .finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, [date, serviceId, duration, ignore]);

    return (
        <div className="space-y-3">
            <input type="date" className={inputClass} value={date} onChange={(e) => onChange({ date: e.target.value, time: '' })} required />
            {loading ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" /> Loading times…
                </p>
            ) : closed ? (
                <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">The salon is closed on this day.</p>
            ) : slots ? (
                <div className="grid max-h-56 grid-cols-4 gap-1.5 overflow-auto sm:grid-cols-5">
                    {slots.map((s) => (
                        <button
                            key={s.time}
                            type="button"
                            title={s.reason ?? undefined}
                            onClick={() => s.available && onChange({ date, time: s.time })}
                            disabled={!s.available}
                            className={cn(
                                'rounded-md border px-1 py-1.5 text-xs transition',
                                time === s.time ? 'border-ink bg-ink text-ivory' : s.available ? 'border-border bg-white hover:border-gold' : 'cursor-not-allowed border-transparent bg-muted text-muted-foreground/60 line-through',
                            )}
                        >
                            {hhmmTo12(s.time)}
                        </button>
                    ))}
                </div>
            ) : null}
        </div>
    );
}
