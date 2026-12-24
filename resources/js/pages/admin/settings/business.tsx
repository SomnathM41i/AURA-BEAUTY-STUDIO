import { Head, useForm } from '@inertiajs/react';
import { AlertTriangle, Plus, Trash2, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Btn, Field, inputClass, PageHeader, Panel, Switch } from '@/components/admin/ui';
import AppLayout from '@/layouts/app-layout';
import { fmtDate } from '@/lib/format';

type Hours = Record<string, { open: string; close: string; closed: boolean }>;
type Testimonial = {
    author: string;
    text: string;
    source?: string;
    permission: boolean;
}
type Settings = {
    salon_name: string;
    tagline: string;
    short_intro: string;
    logo_path: string;
    phone: string;
    whatsapp_number: string;
    email: string | null;
    address_line_1: string;
    address_line_2: string;
    city: string;
    state: string;
    postcode: string;
    instagram_handle: string;
    instagram_url: string;
    google_maps_url: string;
    map_query: string;
    map_lat: string | null;
    map_lng: string | null;
    street_view_embed_url: string | null;
    hours_verified: boolean;
    opening_hours: Hours;
    closed_dates: string[];
    slot_interval_minutes: number;
    capacity: number;
    min_notice_minutes: number;
    max_advance_days: number;
    booking_policy: string;
    testimonials: Testimonial[];
}

const DAYS: [string, string][] = [
    ['mon', 'Monday'],
    ['tue', 'Tuesday'],
    ['wed', 'Wednesday'],
    ['thu', 'Thursday'],
    ['fri', 'Friday'],
    ['sat', 'Saturday'],
    ['sun', 'Sunday'],
];

export default function BusinessSettings({ settings }: { settings: Settings }) {
    const form = useForm({
        ...settings,
        email: settings.email ?? '',
        map_lat: settings.map_lat ?? '',
        map_lng: settings.map_lng ?? '',
        street_view_embed_url: settings.street_view_embed_url ?? '',
        testimonials: settings.testimonials ?? [],
        closed_dates: settings.closed_dates ?? [],
        logo: null as File | null,
    });
    const [newDate, setNewDate] = useState('');
    const e = form.errors as Record<string, string>;

    const submit = (ev: FormEvent) => {
        ev.preventDefault();
        form.post(route('admin.settings.update'), { forceFormData: true, preserveScroll: true });
    };

    const setHours = (day: string, patch: Partial<Hours[string]>) => form.setData('opening_hours', { ...form.data.opening_hours, [day]: { ...form.data.opening_hours[day], ...patch } });
    const setTestimonial = (i: number, patch: Partial<Testimonial>) => form.setData('testimonials', form.data.testimonials.map((t, k) => (k === i ? { ...t, ...patch } : t)));
    const text = (key: keyof Settings, label: string, opts: { hint?: string; className?: string; type?: string } = {}) => (
        <Field label={label} error={e[key]} hint={opts.hint} className={opts.className}>
            <input type={opts.type ?? 'text'} className={inputClass} value={(form.data[key] as string) ?? ''} onChange={(ev) => form.setData(key, ev.target.value as never)} />
        </Field>
    );

    return (
        <AppLayout breadcrumbs={[{ title: 'Business settings', href: route('admin.settings.edit') }]}>
            <Head title="Business settings" />
            <form onSubmit={submit} className="mx-auto max-w-4xl space-y-5 p-4 pb-28 md:p-6 md:pb-28">
                <PageHeader title="Business settings" description="These details power the public website, booking rules and WhatsApp messages." />

                <Panel title="Salon profile">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {text('salon_name', 'Salon name')}
                        {text('tagline', 'Tagline')}
                        <Field label="Short introduction" error={e.short_intro} className="sm:col-span-2">
                            <textarea className={`${inputClass} min-h-16`} value={form.data.short_intro} onChange={(ev) => form.setData('short_intro', ev.target.value)} />
                        </Field>
                        <Field label="Logo" error={e.logo} className="sm:col-span-2" hint="Square image works best. A high-resolution logo file from the owner is recommended.">
                            <div className="flex items-center gap-4">
                                <img src={form.data.logo ? URL.createObjectURL(form.data.logo) : form.data.logo_path} alt="" className="size-16 rounded-full object-cover ring-1 ring-gold/30" />
                                <input type="file" accept="image/jpeg,image/png,image/webp" className="text-sm" onChange={(ev) => form.setData('logo', ev.target.files?.[0] ?? null)} />
                            </div>
                        </Field>
                    </div>
                </Panel>

                <Panel title="Contact & links">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {text('phone', 'Contact number', { hint: 'Shown on the website as typed.' })}
                        {text('whatsapp_number', 'WhatsApp number', { hint: 'Used for click-to-chat links, e.g. 917558570768.' })}
                        {text('email', 'Email (optional)', { type: 'email' })}
                        {text('instagram_handle', 'Instagram handle')}
                        {text('instagram_url', 'Instagram URL', { type: 'url' })}
                        {text('google_maps_url', 'Google Maps / listing URL', { type: 'url' })}
                    </div>
                </Panel>

                <Panel title="Address">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {text('address_line_1', 'Address line 1')}
                        {text('address_line_2', 'Address line 2')}
                        {text('city', 'City')}
                        <div className="grid grid-cols-2 gap-2">
                            {text('state', 'State')}
                            {text('postcode', 'PIN code')}
                        </div>
                        {text('map_query', 'Map search text', { className: 'sm:col-span-2', hint: 'Used for the map only when no exact coordinates are set.' })}
                        {text('map_lat', 'Map pin latitude', { hint: 'e.g. 18.540834. Leave both blank to use the search text.' })}
                        {text('map_lng', 'Map pin longitude', { hint: 'e.g. 73.887595' })}
                        {text('street_view_embed_url', 'Street View embed URL (optional)', { className: 'sm:col-span-2', type: 'url', hint: 'Google Maps → Street View → Share → Embed a map → copy the src="…" link.' })}
                    </div>
                </Panel>

                <Panel
                    title="Opening hours"
                    description="Online booking slots are generated from these hours."
                    actions={
                        <span className="flex items-center gap-2 text-sm">
                            <Switch checked={form.data.hours_verified} onChange={(v) => form.setData('hours_verified', v)} label="Show hours on website" /> Show on website
                        </span>
                    }
                >
                    {!form.data.hours_verified && (
                        <p className="mb-4 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> Hours are not yet confirmed by the owner. The website says “being confirmed” instead of listing them.
                        </p>
                    )}
                    <div className="divide-y divide-border">
                        {DAYS.map(([key, label]) => {
                            const h = form.data.opening_hours[key];
                            return (
                                <div key={key} className="flex flex-wrap items-center gap-3 py-2.5">
                                    <span className="w-28 text-sm text-ink">{label}</span>
                                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <Switch checked={!h.closed} onChange={(v) => setHours(key, { closed: !v })} label={`${label} open`} /> {h.closed ? 'Closed' : 'Open'}
                                    </span>
                                    {!h.closed && (
                                        <span className="flex items-center gap-2">
                                            <input type="time" className={`${inputClass} w-32`} value={h.open} onChange={(ev) => setHours(key, { open: ev.target.value })} aria-label={`${label} opening time`} />
                                            <span className="text-muted-foreground">to</span>
                                            <input type="time" className={`${inputClass} w-32`} value={h.close} onChange={(ev) => setHours(key, { close: ev.target.value })} aria-label={`${label} closing time`} />
                                        </span>
                                    )}
                                    {(e[`opening_hours.${key}.close`] || e[`opening_hours.${key}.open`]) && <span className="text-xs text-destructive">{e[`opening_hours.${key}.close`] ?? e[`opening_hours.${key}.open`]}</span>}
                                </div>
                            );
                        })}
                    </div>
                    <div className="mt-5">
                        <p className="mb-2 text-sm font-medium text-ink">Holidays & closed dates</p>
                        <div className="flex flex-wrap items-center gap-2">
                            {form.data.closed_dates.map((d) => (
                                <span key={d} className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1 text-xs text-ink">
                                    {fmtDate(d, { day: 'numeric', month: 'short', year: 'numeric' })}
                                    <button type="button" onClick={() => form.setData('closed_dates', form.data.closed_dates.filter((x) => x !== d))} aria-label="Remove date">
                                        <X className="size-3" />
                                    </button>
                                </span>
                            ))}
                            <input type="date" className={`${inputClass} w-40`} value={newDate} onChange={(ev) => setNewDate(ev.target.value)} aria-label="Closed date" />
                            <Btn
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={!newDate}
                                onClick={() => {
                                    if (!form.data.closed_dates.includes(newDate)) form.setData('closed_dates', [...form.data.closed_dates, newDate].sort());
                                    setNewDate('');
                                }}
                            >
                                <Plus className="size-3.5" /> Add
                            </Btn>
                        </div>
                    </div>
                </Panel>

                <Panel title="Booking rules">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <Field label="Slot interval" error={e.slot_interval_minutes}>
                            <select className={inputClass} value={form.data.slot_interval_minutes} onChange={(ev) => form.setData('slot_interval_minutes', Number(ev.target.value))}>
                                {[10, 15, 20, 30, 45, 60].map((m) => (
                                    <option key={m} value={m}>Every {m} min</option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Appointment capacity" error={e.capacity} hint="Chairs / stylists at once">
                            <input type="number" min={1} max={20} className={inputClass} value={form.data.capacity} onChange={(ev) => form.setData('capacity', Number(ev.target.value))} />
                        </Field>
                        <Field label="Minimum notice (min)" error={e.min_notice_minutes} hint="How soon customers can book">
                            <input type="number" min={0} className={inputClass} value={form.data.min_notice_minutes} onChange={(ev) => form.setData('min_notice_minutes', Number(ev.target.value))} />
                        </Field>
                        <Field label="Book ahead (days)" error={e.max_advance_days}>
                            <input type="number" min={1} max={180} className={inputClass} value={form.data.max_advance_days} onChange={(ev) => form.setData('max_advance_days', Number(ev.target.value))} />
                        </Field>
                        <Field label="Booking policy" error={e.booking_policy} className="sm:col-span-2 lg:col-span-4" hint="Shown to customers before they submit a booking.">
                            <textarea className={`${inputClass} min-h-24`} value={form.data.booking_policy} onChange={(ev) => form.setData('booking_policy', ev.target.value)} />
                        </Field>
                    </div>
                </Panel>

                <Panel
                    title="Customer reviews"
                    description="Only reviews you have verified and have the customer's permission to publish appear on the homepage."
                    actions={
                        <Btn type="button" size="sm" variant="outline" onClick={() => form.setData('testimonials', [...form.data.testimonials, { author: '', text: '', source: 'Google review', permission: false }])}>
                            <Plus className="size-3.5" /> Add review
                        </Btn>
                    }
                >
                    {form.data.testimonials.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No reviews added. The reviews section stays hidden on the website until you add one with permission.</p>
                    ) : (
                        <div className="space-y-4">
                            {form.data.testimonials.map((t, i) => (
                                <div key={i} className="grid grid-cols-1 gap-3 rounded-xl border border-border p-4 sm:grid-cols-2">
                                    <Field label="Name shown" error={e[`testimonials.${i}.author`]}>
                                        <input className={inputClass} value={t.author} onChange={(ev) => setTestimonial(i, { author: ev.target.value })} placeholder="e.g. Priya S." />
                                    </Field>
                                    <Field label="Source">
                                        <input className={inputClass} value={t.source ?? ''} onChange={(ev) => setTestimonial(i, { source: ev.target.value })} />
                                    </Field>
                                    <Field label="Review text" error={e[`testimonials.${i}.text`]} className="sm:col-span-2">
                                        <textarea className={`${inputClass} min-h-16`} value={t.text} onChange={(ev) => setTestimonial(i, { text: ev.target.value })} />
                                    </Field>
                                    <div className="flex items-center justify-between sm:col-span-2">
                                        <label className="flex items-center gap-2 text-sm">
                                            <input type="checkbox" checked={t.permission} onChange={(ev) => setTestimonial(i, { permission: ev.target.checked })} /> Verified, and the customer agreed to publication
                                        </label>
                                        <Btn type="button" size="sm" variant="ghost" onClick={() => form.setData('testimonials', form.data.testimonials.filter((_, k) => k !== i))}>
                                            <Trash2 className="size-3.5 text-rose-600" /> Remove
                                        </Btn>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </Panel>

                <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-white/95 px-4 py-3 backdrop-blur md:left-[var(--sidebar-width)]">
                    <div className="mx-auto flex max-w-4xl items-center justify-end gap-3">
                        {form.isDirty && <span className="text-xs text-muted-foreground">Unsaved changes</span>}
                        <Btn type="submit" disabled={form.processing}>
                            Save settings
                        </Btn>
                    </div>
                </div>
            </form>
        </AppLayout>
    );
}
