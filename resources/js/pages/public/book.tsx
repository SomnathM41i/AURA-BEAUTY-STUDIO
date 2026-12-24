import { Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Loader2, ShieldCheck, Sparkles, User } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { PriceTag, SampleBadge } from '@/components/public/service-card';
import { WhatsAppIcon } from '@/components/public/whatsapp-icon';
import PublicLayout from '@/layouts/public-layout';
import { bookingMessage, durationLabel, hhmmTo12, isoDate, parseIsoDate, waLink } from '@/lib/format';
import type { CatalogCategory, PublicService, SharedData, Slot } from '@/types';

interface Props {
    catalog: CatalogCategory[];
    preselected: string | null;
    bookingWindow: { today: string; last: string };
}

type Step = 1 | 2 | 3 | 4 | 5;

const STEPS: { n: Step; label: string }[] = [
    { n: 1, label: 'Service' },
    { n: 2, label: 'Date' },
    { n: 3, label: 'Time' },
    { n: 4, label: 'Details' },
    { n: 5, label: 'Review' },
];

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Book({ catalog, preselected, bookingWindow }: Props) {
    const { salon } = usePage<SharedData>().props;
    const services = useMemo(() => catalog.flatMap((c) => c.services).filter((s) => s.is_bookable), [catalog]);
    const initial = services.find((s) => s.slug === preselected) ?? null;

    const [step, setStep] = useState<Step>(initial ? 2 : 1);
    const [service, setService] = useState<PublicService | null>(initial);
    const [month, setMonth] = useState(bookingWindow.today.slice(0, 7));
    const [days, setDays] = useState<{ date: string; open: boolean; available: number }[] | null>(null);
    const [slots, setSlots] = useState<Slot[] | null>(null);
    const [loading, setLoading] = useState(false);
    const [slotNotice, setSlotNotice] = useState<string | null>(null);

    const form = useForm({
        service_id: initial?.id ?? (null as number | null),
        date: '',
        time: '',
        name: '',
        phone: '',
        email: '',
        notes: '',
        whatsapp_updates_consent: false as boolean,
        marketing_consent: false as boolean,
        policy: false as boolean,
        website: '', // honeypot
    });

    // ── Data loading ────────────────────────────────────────────
    const loadMonth = useCallback(async (serviceId: number, m: string) => {
        setDays(null);
        const res = await fetch(route('booking.month', { service_id: serviceId, month: m }), { headers: { Accept: 'application/json' } });
        if (res.ok) setDays((await res.json()).days);
    }, []);

    const loadSlots = useCallback(async (serviceId: number, date: string) => {
        setLoading(true);
        setSlots(null);
        const res = await fetch(route('booking.slots', { service_id: serviceId, date }), { headers: { Accept: 'application/json' } });
        if (res.ok) setSlots((await res.json()).slots);
        setLoading(false);
    }, []);

    useEffect(() => {
        if (service && step === 2) loadMonth(service.id, month);
    }, [service, month, step, loadMonth]);

    useEffect(() => {
        if (service && form.data.date && step === 3) loadSlots(service.id, form.data.date);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [service, form.data.date, step]);

    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [step]);

    // ── Actions ─────────────────────────────────────────────────
    const chooseService = (s: PublicService) => {
        setService(s);
        form.setData((d) => ({ ...d, service_id: s.id, date: '', time: '' }));
        setStep(2);
    };

    const chooseDate = (date: string) => {
        form.setData((d) => ({ ...d, date, time: '' }));
        setSlotNotice(null);
        setStep(3);
    };

    const chooseTime = (time: string) => {
        form.setData('time', time);
        setStep(4);
    };

    const detailsValid = form.data.name.trim().length >= 2 && form.data.phone.replace(/\D/g, '').length >= 10 && form.data.policy;

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('booking.store'), {
            preserveScroll: true,
            onError: (errors) => {
                if (errors.time || errors.date) {
                    setSlotNotice(errors.time ?? errors.date ?? null);
                    form.setData('time', '');
                    setStep(3);
                } else if (errors.name || errors.phone || errors.email || errors.policy) {
                    setStep(4);
                }
            },
        });
    };

    const dateLabel = form.data.date ? parseIsoDate(form.data.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
    const timeLabel = form.data.time ? hhmmTo12(form.data.time) : '';
    const waRequest = waLink(
        salon.whatsapp_number,
        bookingMessage(salon.salon_name, { name: form.data.name || undefined, service: service?.name, date: dateLabel || undefined, time: timeLabel || undefined }),
    );

    return (
        <PublicLayout title="Book an Appointment" hideActionBar>
            <div className="border-b border-line bg-cream/50">
                <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10">
                    <p className="eyebrow">Online booking</p>
                    <h1 className="display mt-3 text-3xl md:text-4xl">Book your appointment</h1>
                    <Stepper step={step} onJump={(n) => n < step && setStep(n)} />
                </div>
            </div>

            <div className="mx-auto grid max-w-6xl gap-10 px-5 py-10 pb-36 md:px-8 lg:grid-cols-12 lg:pb-20">
                <div className="lg:col-span-8">
                    {step > 1 && (
                        <button type="button" onClick={() => setStep((s) => (s - 1) as Step)} className="mb-6 inline-flex items-center gap-2 text-sm text-cocoa hover:text-gold-deep">
                            <ArrowLeft className="size-4" /> Back
                        </button>
                    )}

                    {/* STEP 1 — Service */}
                    {step === 1 && (
                        <div className="reveal space-y-10">
                            <StepTitle n={1} title="Choose a service" />
                            {catalog.map((cat) => {
                                const list = cat.services.filter((s) => s.is_bookable);
                                if (!list.length) return null;
                                return (
                                    <fieldset key={cat.slug}>
                                        <legend className="mb-4 text-xs font-medium tracking-[0.25em] text-gold-deep uppercase">{cat.name}</legend>
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            {list.map((s) => (
                                                <button
                                                    key={s.id}
                                                    type="button"
                                                    onClick={() => chooseService(s)}
                                                    className={`group flex items-center gap-4 rounded-2xl border bg-white p-3 pr-4 text-left transition hover:border-gold hover:shadow-lg hover:shadow-gold/10 ${service?.id === s.id ? 'border-gold ring-2 ring-gold/30' : 'border-line'}`}
                                                >
                                                    <span className="size-16 shrink-0 overflow-hidden rounded-t-full rounded-b-lg bg-blush">
                                                        {s.image ? <img src={s.image} alt="" className="size-full object-cover" /> : <span className="slats grid size-full place-items-center font-display text-gold/60">A</span>}
                                                    </span>
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block font-display text-[0.95rem] tracking-[0.03em] text-ink">{s.name}</span>
                                                        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                                                            <PriceTag service={s} />
                                                            <span className="text-taupe">{durationLabel(s.duration_minutes)}</span>
                                                        </span>
                                                        {s.is_sample && <span className="mt-1.5 block"><SampleBadge /></span>}
                                                    </span>
                                                    <ChevronRight className="size-4 shrink-0 text-taupe transition group-hover:translate-x-0.5 group-hover:text-gold-deep" />
                                                </button>
                                            ))}
                                        </div>
                                    </fieldset>
                                );
                            })}
                        </div>
                    )}

                    {/* STEP 2 — Date */}
                    {step === 2 && service && (
                        <div className="reveal">
                            <StepTitle n={2} title="Select a date" hint={`Showing availability for ${service.name} (approx. ${durationLabel(service.duration_minutes)}).`} />
                            <MonthCalendar
                                month={month}
                                days={days}
                                selected={form.data.date}
                                minMonth={bookingWindow.today.slice(0, 7)}
                                maxMonth={bookingWindow.last.slice(0, 7)}
                                onMonth={setMonth}
                                onSelect={chooseDate}
                            />
                        </div>
                    )}

                    {/* STEP 3 — Time */}
                    {step === 3 && service && (
                        <div className="reveal">
                            <StepTitle n={3} title="Choose a time" hint={dateLabel} />
                            {slotNotice && <p className="mb-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800 ring-1 ring-rose-200">{slotNotice} Please pick another time.</p>}
                            {loading || !slots ? (
                                <div className="flex items-center gap-3 py-16 text-taupe">
                                    <Loader2 className="size-5 animate-spin" /> Checking availability…
                                </div>
                            ) : slots.filter((s) => s.available).length === 0 ? (
                                <div className="rounded-2xl bg-cream p-8 text-center">
                                    <p className="font-display text-lg">No times left on this day</p>
                                    <p className="mt-2 text-sm text-cocoa">Try another date, or message the studio on WhatsApp.</p>
                                    <button type="button" onClick={() => setStep(2)} className="btn-outline mt-5">Choose another date</button>
                                </div>
                            ) : (
                                <SlotGrid slots={slots} selected={form.data.time} onSelect={chooseTime} />
                            )}
                        </div>
                    )}

                    {/* STEP 4 — Details */}
                    {step === 4 && (
                        <form
                            className="reveal space-y-6"
                            onSubmit={(e) => {
                                e.preventDefault();
                                if (detailsValid) setStep(5);
                            }}
                        >
                            <StepTitle n={4} title="Your details" hint="We use these only to manage your appointment." />
                            <div className="grid gap-5 sm:grid-cols-2">
                                <Field label="Full name" error={form.errors.name} className="sm:col-span-2">
                                    <input className="field" autoComplete="name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required minLength={2} maxLength={80} />
                                </Field>
                                <Field label="Mobile number" error={form.errors.phone}>
                                    <div className="flex">
                                        <span className="grid place-items-center rounded-l-xl border border-r-0 border-line bg-cream px-3 text-sm text-cocoa">+91</span>
                                        <input
                                            className="field !rounded-l-none"
                                            type="tel"
                                            inputMode="numeric"
                                            autoComplete="tel-national"
                                            placeholder="98XXXXXXXX"
                                            value={form.data.phone}
                                            onChange={(e) => form.setData('phone', e.target.value.replace(/[^\d\s]/g, '').slice(0, 12))}
                                            required
                                        />
                                    </div>
                                </Field>
                                <Field label="Email (optional)" error={form.errors.email}>
                                    <input className="field" type="email" autoComplete="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} maxLength={120} />
                                </Field>
                                <Field label="Notes for the studio (optional)" error={form.errors.notes} className="sm:col-span-2">
                                    <textarea
                                        className="field min-h-24"
                                        placeholder="Hair length, a reference look, anything we should know…"
                                        value={form.data.notes}
                                        onChange={(e) => form.setData('notes', e.target.value)}
                                        maxLength={500}
                                    />
                                </Field>
                            </div>
                            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" value={form.data.website} onChange={(e) => form.setData('website', e.target.value)} aria-hidden />

                            <div className="space-y-3 rounded-2xl bg-cream/70 p-5">
                                <Check2 checked={form.data.whatsapp_updates_consent} onChange={(v) => form.setData('whatsapp_updates_consent', v)}>
                                    Send my booking confirmation and appointment reminders on WhatsApp. <span className="text-taupe">Reply STOP at any time to opt out.</span>
                                </Check2>
                                <Check2 checked={form.data.marketing_consent} onChange={(v) => form.setData('marketing_consent', v)}>
                                    I'd also like to hear about offers and new services. <span className="text-taupe">(Optional)</span>
                                </Check2>
                                <Check2 checked={form.data.policy} onChange={(v) => form.setData('policy', v)} error={form.errors.policy}>
                                    I understand this is a booking <strong>request</strong>, confirmed once the studio approves it.
                                </Check2>
                                <details className="pl-8 text-sm text-cocoa">
                                    <summary className="cursor-pointer text-gold-deep">Booking policy</summary>
                                    <p className="mt-2 whitespace-pre-line">{salon.booking_policy}</p>
                                </details>
                            </div>

                            <button type="submit" disabled={!detailsValid} className="btn-gold w-full !py-4 sm:w-auto sm:!px-10">
                                Review booking <ArrowRight className="size-4" />
                            </button>
                        </form>
                    )}

                    {/* STEP 5 — Review */}
                    {step === 5 && service && (
                        <form onSubmit={submit} className="reveal">
                            <StepTitle n={5} title="Review & send request" />
                            <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-line">
                                <div className="flex items-center gap-4 border-b border-line bg-blush/40 p-5">
                                    {service.image && <img src={service.image} alt="" className="size-16 rounded-t-full rounded-b-lg object-cover" />}
                                    <div>
                                        <p className="font-display text-lg tracking-[0.03em]">{service.name}</p>
                                        <p className="text-sm">
                                            <PriceTag service={service} /> · <span className="text-taupe">approx. {durationLabel(service.duration_minutes)}</span>
                                        </p>
                                    </div>
                                </div>
                                <dl className="grid gap-x-6 gap-y-4 p-5 text-sm sm:grid-cols-2">
                                    <Review label="Date" value={dateLabel} onEdit={() => setStep(2)} />
                                    <Review label="Time" value={timeLabel} onEdit={() => setStep(3)} />
                                    <Review label="Name" value={form.data.name} onEdit={() => setStep(4)} />
                                    <Review label="Mobile" value={`+91 ${form.data.phone}`} onEdit={() => setStep(4)} />
                                    {form.data.email && <Review label="Email" value={form.data.email} onEdit={() => setStep(4)} />}
                                    {form.data.notes && <Review label="Notes" value={form.data.notes} onEdit={() => setStep(4)} wide />}
                                    <Review label="WhatsApp updates" value={form.data.whatsapp_updates_consent ? 'Yes, send confirmation & reminders' : 'No'} onEdit={() => setStep(4)} wide />
                                </dl>
                            </div>

                            {Object.keys(form.errors).length > 0 && (
                                <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800 ring-1 ring-rose-200">{Object.values(form.errors)[0]}</p>
                            )}

                            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                                <button type="submit" disabled={form.processing} className="btn-gold !py-4 sm:!px-10">
                                    {form.processing ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Send booking request
                                </button>
                                <a href={waRequest} target="_blank" rel="noopener" className="btn-whatsapp !py-4">
                                    <WhatsAppIcon className="size-4" /> Send on WhatsApp instead
                                </a>
                            </div>
                            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-taupe">
                                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-teal" />
                                Your details are only used to manage your appointment. Your booking stays “pending” until the studio confirms it.
                            </p>
                        </form>
                    )}
                </div>

                {/* Summary */}
                <aside className="hidden lg:col-span-4 lg:block">
                    <div className="sticky top-28 rounded-3xl bg-white p-6 ring-1 ring-line">
                        <p className="eyebrow">Your booking</p>
                        <Summary service={service} date={dateLabel} time={timeLabel} name={form.data.name} />
                        <div className="gold-rule my-6" />
                        <p className="text-sm text-cocoa">Prefer to chat?</p>
                        <a href={waRequest} target="_blank" rel="noopener" className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-[#1f7a4d] hover:underline">
                            <WhatsAppIcon className="size-4" /> Book on WhatsApp
                        </a>
                    </div>
                </aside>
            </div>

            {/* Mobile summary bar */}
            {service && step < 5 && (
                <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ivory/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm lg:hidden">
                    <p className="truncate font-display text-sm tracking-[0.03em]">{service.name}</p>
                    <p className="truncate text-xs text-taupe">{[dateLabel, timeLabel].filter(Boolean).join(' · ') || 'Choose a date to continue'}</p>
                </div>
            )}
        </PublicLayout>
    );
}

// ── Sub-components ──────────────────────────────────────────────

function Stepper({ step, onJump }: { step: Step; onJump: (n: Step) => void }) {
    return (
        <ol className="mt-7 flex items-center gap-1.5 sm:gap-3" aria-label="Booking progress">
            {STEPS.map(({ n, label }, i) => {
                const done = n < step;
                const current = n === step;
                return (
                    <li key={n} className="flex flex-1 items-center gap-1.5 sm:gap-3">
                        <button
                            type="button"
                            disabled={!done}
                            onClick={() => onJump(n)}
                            aria-current={current ? 'step' : undefined}
                            className={`flex items-center gap-2 text-xs transition sm:text-sm ${current ? 'text-ink' : done ? 'text-gold-deep hover:underline' : 'text-taupe'}`}
                        >
                            <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs transition ${current ? 'bg-ink text-ivory' : done ? 'bg-gold text-white' : 'bg-white text-taupe ring-1 ring-line'}`}>
                                {done ? <Check className="size-3.5" /> : n}
                            </span>
                            <span className={current ? 'font-medium' : 'hidden sm:inline'}>{label}</span>
                        </button>
                        {i < STEPS.length - 1 && <span className={`h-px flex-1 ${done ? 'bg-gold' : 'bg-line'}`} />}
                    </li>
                );
            })}
        </ol>
    );
}

function StepTitle({ n, title, hint }: { n: number; title: string; hint?: string }) {
    return (
        <div className="mb-7">
            <p className="text-xs tracking-[0.25em] text-taupe uppercase">Step {n} of 5</p>
            <h2 className="display mt-1 text-2xl md:text-3xl">{title}</h2>
            {hint && <p className="mt-2 text-sm text-cocoa">{hint}</p>}
        </div>
    );
}

function MonthCalendar({
    month,
    days,
    selected,
    minMonth,
    maxMonth,
    onMonth,
    onSelect,
}: {
    month: string;
    days: { date: string; open: boolean; available: number }[] | null;
    selected: string;
    minMonth: string;
    maxMonth: string;
    onMonth: (m: string) => void;
    onSelect: (d: string) => void;
}) {
    const first = parseIsoDate(`${month}-01`);
    const offset = (first.getDay() + 6) % 7; // Monday first
    const shift = (d: number) => {
        const x = new Date(first.getFullYear(), first.getMonth() + d, 1);
        onMonth(isoDate(x).slice(0, 7));
    };
    const today = isoDate(new Date());

    return (
        <div className="rounded-3xl bg-white p-5 ring-1 ring-line md:p-7">
            <div className="flex items-center justify-between">
                <button type="button" onClick={() => shift(-1)} disabled={month <= minMonth} className="grid size-10 place-items-center rounded-full border border-line transition hover:border-gold disabled:opacity-30" aria-label="Previous month">
                    <ChevronLeft className="size-4" />
                </button>
                <p className="font-display text-lg tracking-[0.08em]">{first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
                <button type="button" onClick={() => shift(1)} disabled={month >= maxMonth} className="grid size-10 place-items-center rounded-full border border-line transition hover:border-gold disabled:opacity-30" aria-label="Next month">
                    <ChevronRight className="size-4" />
                </button>
            </div>
            <div className="mt-6 grid grid-cols-7 gap-1 text-center text-[0.7rem] tracking-wider text-taupe uppercase">
                {WEEKDAYS.map((d) => (
                    <span key={d} className="py-2">{d}</span>
                ))}
            </div>
            {!days ? (
                <div className="flex h-64 items-center justify-center text-taupe">
                    <Loader2 className="size-5 animate-spin" />
                </div>
            ) : (
                <div className="grid grid-cols-7 gap-1">
                    {Array.from({ length: offset }).map((_, i) => <span key={`e${i}`} />)}
                    {days.map((d) => {
                        const n = Number(d.date.slice(8));
                        const can = d.open && d.available > 0;
                        const isSel = d.date === selected;
                        return (
                            <button
                                key={d.date}
                                type="button"
                                disabled={!can}
                                onClick={() => onSelect(d.date)}
                                aria-label={`${parseIsoDate(d.date).toDateString()}${can ? `, ${d.available} times available` : ', unavailable'}`}
                                aria-pressed={isSel}
                                className={`relative flex aspect-square flex-col items-center justify-center rounded-2xl text-sm transition ${
                                    isSel ? 'bg-ink text-ivory' : can ? 'text-ink hover:bg-blush' : 'cursor-not-allowed text-taupe/40'
                                }`}
                            >
                                <span className={d.date === today && !isSel ? 'font-semibold text-gold-deep' : ''}>{n}</span>
                                {can && <span className={`mt-1 size-1 rounded-full ${isSel ? 'bg-gold-light' : d.available < 4 ? 'bg-amber-500' : 'bg-teal'}`} />}
                            </button>
                        );
                    })}
                </div>
            )}
            <div className="mt-5 flex flex-wrap gap-5 text-xs text-taupe">
                <span className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-teal" /> Good availability</span>
                <span className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-amber-500" /> Few times left</span>
            </div>
        </div>
    );
}

function SlotGrid({ slots, selected, onSelect }: { slots: Slot[]; selected: string; onSelect: (t: string) => void }) {
    const groups: [string, Slot[]][] = [
        ['Morning', slots.filter((s) => s.time < '12:00')],
        ['Afternoon', slots.filter((s) => s.time >= '12:00' && s.time < '17:00')],
        ['Evening', slots.filter((s) => s.time >= '17:00')],
    ];
    return (
        <div className="space-y-8">
            {groups.map(([label, list]) =>
                list.length ? (
                    <div key={label}>
                        <p className="mb-3 flex items-center gap-2 text-xs font-medium tracking-[0.2em] text-gold-deep uppercase">
                            <Clock className="size-3.5" /> {label}
                        </p>
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                            {list.map((s) => (
                                <button
                                    key={s.time}
                                    type="button"
                                    disabled={!s.available}
                                    onClick={() => onSelect(s.time)}
                                    aria-pressed={selected === s.time}
                                    className={`rounded-xl border px-2 py-3 text-sm transition ${
                                        selected === s.time
                                            ? 'border-ink bg-ink text-ivory'
                                            : s.available
                                              ? 'border-line bg-white text-ink hover:border-gold hover:text-gold-deep'
                                              : 'cursor-not-allowed border-transparent bg-cream/60 text-taupe/50 line-through'
                                    }`}
                                >
                                    {hhmmTo12(s.time)}
                                </button>
                            ))}
                        </div>
                    </div>
                ) : null,
            )}
        </div>
    );
}

function Field({ label, error, className = '', children }: { label: string; error?: string; className?: string; children: React.ReactNode }) {
    return (
        <label className={`block ${className}`}>
            <span className="mb-1.5 block text-sm font-medium text-cocoa">{label}</span>
            {children}
            {error && <span className="mt-1.5 block text-sm text-rose-700">{error}</span>}
        </label>
    );
}

function Check2({ checked, onChange, children, error }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode; error?: string }) {
    return (
        <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-ink">
            <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-4.5 shrink-0 cursor-pointer rounded border-line accent-[var(--color-gold-deep)]" />
            <span>
                {children}
                {error && <span className="block text-rose-700">{error}</span>}
            </span>
        </label>
    );
}

function Review({ label, value, onEdit, wide }: { label: string; value: string; onEdit: () => void; wide?: boolean }) {
    return (
        <div className={wide ? 'sm:col-span-2' : ''}>
            <dt className="flex items-center justify-between text-xs tracking-[0.15em] text-taupe uppercase">
                {label}
                <button type="button" onClick={onEdit} className="text-[0.7rem] tracking-normal text-gold-deep normal-case hover:underline">Edit</button>
            </dt>
            <dd className="mt-1 text-ink">{value}</dd>
        </div>
    );
}

function Summary({ service, date, time, name }: { service: PublicService | null; date: string; time: string; name: string }) {
    const row = (Icon: typeof User, label: string, value: string | null) => (
        <div className="flex items-start gap-3 py-2.5">
            <Icon className="mt-0.5 size-4 shrink-0 text-gold" />
            <div className="min-w-0">
                <p className="text-xs text-taupe">{label}</p>
                <p className={`text-sm ${value ? 'text-ink' : 'text-taupe/60'}`}>{value || 'Not selected'}</p>
            </div>
        </div>
    );
    return (
        <div className="mt-4 divide-y divide-line">
            {row(Sparkles, 'Service', service ? `${service.name}` : null)}
            {row(CalendarDays, 'Date', date || null)}
            {row(Clock, 'Time', time ? `${time}${service ? ` · ${durationLabel(service.duration_minutes)}` : ''}` : null)}
            {row(User, 'Name', name || null)}
            {service && (
                <div className="pt-3 text-sm">
                    <PriceTag service={service} />
                </div>
            )}
            {!service && (
                <p className="pt-3 text-xs text-taupe">
                    <Link href={route('services')} className="text-gold-deep hover:underline">See the rate card</Link>
                </p>
            )}
        </div>
    );
}
