import type { AppointmentStatus, PublicService } from '@/types';

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export const formatINR = (value: number) => inr.format(value);

export function priceLabel(s: Pick<PublicService, 'price' | 'price_suffix'>): string {
    if (s.price == null) return 'Price on consultation';
    return `${formatINR(s.price)}${s.price_suffix ? ` ${s.price_suffix}` : ''}`;
}

export function durationLabel(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (!h) return `${m} min`;
    return m ? `${h} hr ${m} min` : `${h} hr${h > 1 ? 's' : ''}`;
}

const tz = 'Asia/Kolkata';

export const fmtDate = (iso: string | Date, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) =>
    new Date(iso).toLocaleDateString('en-IN', { timeZone: tz, ...opts });

export const fmtTime = (iso: string | Date) => new Date(iso).toLocaleTimeString('en-IN', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();

export const fmtDateTime = (iso: string) => `${fmtDate(iso)}, ${fmtTime(iso)}`;

/** "14:30" -> "2:30 PM" */
export function hhmmTo12(t: string): string {
    const [h, m] = t.split(':').map(Number);
    const suffix = h >= 12 ? 'PM' : 'AM';
    return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`;
}

/** Local YYYY-MM-DD for a Date (no UTC shift). */
export function isoDate(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseIsoDate(s: string): Date {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
}

export function relativeTime(iso: string): string {
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    const abs = Math.abs(diff);
    const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
    const units: [Intl.RelativeTimeFormatUnit, number][] = [
        ['day', 86400],
        ['hour', 3600],
        ['minute', 60],
    ];
    for (const [unit, secs] of units) {
        if (abs >= secs) return rtf.format(-Math.round(diff / secs), unit);
    }
    return 'just now';
}

export const STATUS_META: Record<AppointmentStatus, { label: string; className: string; dot: string }> = {
    pending: { label: 'Pending', className: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500' },
    confirmed: { label: 'Confirmed', className: 'bg-teal-50 text-teal-800 ring-teal-200', dot: 'bg-teal-600' },
    completed: { label: 'Completed', className: 'bg-stone-100 text-stone-700 ring-stone-200', dot: 'bg-stone-500' },
    cancelled: { label: 'Cancelled', className: 'bg-rose-50 text-rose-700 ring-rose-200', dot: 'bg-rose-500' },
    no_show: { label: 'No-show', className: 'bg-purple-50 text-purple-700 ring-purple-200', dot: 'bg-purple-500' },
};

export const SOURCE_LABEL: Record<string, string> = {
    website: 'Website',
    phone: 'Phone',
    walk_in: 'Walk-in',
    instagram: 'Instagram',
    whatsapp: 'WhatsApp',
    admin: 'Staff',
};

export function waLink(number: string, text: string) {
    return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function bookingMessage(salon: string, f: { name?: string; service?: string; date?: string; time?: string } = {}) {
    const lines = [`Hello ${salon},`, '', 'I would like to book an appointment.', ''];
    if (f.name) lines.push(`Name: ${f.name}`);
    if (f.service) lines.push(`Service: ${f.service}`);
    if (f.date) lines.push(`Date: ${f.date}`);
    if (f.time) lines.push(`Time: ${f.time}`);
    lines.push('', 'Please confirm my appointment.', '', 'Thank you!');
    return lines.join('\n');
}
