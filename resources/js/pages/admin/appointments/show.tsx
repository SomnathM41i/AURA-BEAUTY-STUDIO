import { Head, Link, router, useForm } from '@inertiajs/react';
import { BellRing, CalendarClock, Check, CheckCheck, Clock, Mail, MessageSquareText, Phone, RotateCcw, Send, ShieldCheck, ShieldOff, UserRound, UserX, X } from 'lucide-react';
import { useState } from 'react';
import { SlotPicker } from '@/components/admin/slot-picker';
import { Btn, btnLinkClass, Field, inputClass, Panel, StatusBadge } from '@/components/admin/ui';
import { MessageStatus, TEMPLATE_LABELS, WhatsAppDialog } from '@/components/admin/whatsapp-dialog';
import { WhatsAppIcon } from '@/components/public/whatsapp-icon';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import { fmtDate, fmtDateTime, fmtTime, formatINR, relativeTime, SOURCE_LABEL } from '@/lib/format';
import type { Appointment, AppointmentStatus, Customer, MessageLog } from '@/types';

interface Props {
    appointment: Appointment;
    customer: Customer;
    consent: { updates: boolean; marketing: boolean };
    history: Appointment[];
    messages: MessageLog[];
    transitions: AppointmentStatus[];
    templates: Record<string, string>;
    activity: { id: number; description: string; user: string | null; created_at: string }[];
}

const toLocalInput = (d: Date) => {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export default function AppointmentShow({ appointment: a, customer, consent, history, messages, transitions, templates, activity }: Props) {
    const [dialog, setDialog] = useState<null | 'cancel' | 'complete' | 'reschedule'>(null);
    const [preview, setPreview] = useState<MessageLog | null>(null);
    const [template, setTemplate] = useState('appointment_reminder');
    const [busy, setBusy] = useState(false);
    const notes = useForm({ internal_notes: a.internal_notes ?? '' });

    const setStatus = (status: AppointmentStatus, extra: Record<string, unknown> = {}) => {
        setBusy(true);
        router.patch(route('admin.appointments.status', a.id), { status, ...extra }, { preserveScroll: true, onFinish: () => setBusy(false), onSuccess: () => setDialog(null) });
    };

    const isUpcoming = new Date(a.starts_at) > new Date();
    const price = a.price_quoted != null ? (a.discount_percent ? Math.round((a.price_quoted * (100 - a.discount_percent)) / 100) : a.price_quoted) : null;

    return (
        <AppLayout breadcrumbs={[{ title: 'Appointments', href: route('admin.appointments.index') }, { title: a.reference, href: route('admin.appointments.show', a.id) }]}>
            <Head title={`${a.reference} · ${customer.name}`} />
            <div className="space-y-5 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-start gap-4">
                        <div className="grid w-16 shrink-0 place-items-center rounded-xl bg-cream py-2 text-center">
                            <span className="text-[0.65rem] tracking-wider text-gold-deep uppercase">{fmtDate(a.starts_at, { month: 'short' })}</span>
                            <span className="font-display text-2xl leading-none">{fmtDate(a.starts_at, { day: 'numeric' })}</span>
                            <span className="text-[0.65rem] text-muted-foreground">{fmtDate(a.starts_at, { weekday: 'short' })}</span>
                        </div>
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="font-display text-xl">{a.service_name}</h1>
                                <StatusBadge status={a.status} />
                            </div>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {fmtTime(a.starts_at)} – {fmtTime(a.ends_at)} · {customer.name} · <span className="font-mono text-xs">{a.reference}</span>
                            </p>
                            {a.previous_starts_at && <p className="mt-1 text-xs text-muted-foreground">Rescheduled from {fmtDateTime(a.previous_starts_at)}</p>}
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {transitions.includes('confirmed') && (
                            <Btn variant="primary" disabled={busy} onClick={() => setStatus('confirmed')}>
                                <Check className="size-4" /> Confirm booking
                            </Btn>
                        )}
                        {transitions.includes('completed') && (
                            <Btn variant="gold" disabled={busy} onClick={() => setDialog('complete')}>
                                <CheckCheck className="size-4" /> Mark completed
                            </Btn>
                        )}
                        {(a.status === 'pending' || a.status === 'confirmed') && (
                            <Btn variant="outline" disabled={busy} onClick={() => setDialog('reschedule')}>
                                <CalendarClock className="size-4" /> Reschedule
                            </Btn>
                        )}
                        {transitions.includes('no_show') && !isUpcoming && (
                            <Btn variant="outline" disabled={busy} onClick={() => setStatus('no_show')}>
                                <UserX className="size-4" /> No-show
                            </Btn>
                        )}
                        {transitions.includes('cancelled') && (
                            <Btn variant="danger" disabled={busy} onClick={() => setDialog('cancel')}>
                                <X className="size-4" /> Cancel
                            </Btn>
                        )}
                        {transitions.includes('pending') && (
                            <Btn variant="outline" disabled={busy} onClick={() => setStatus('pending')}>
                                <RotateCcw className="size-4" /> Reopen as pending
                            </Btn>
                        )}
                    </div>
                </div>

                {a.status === 'pending' && (
                    <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
                        This is a booking <strong>request</strong>. Confirm it to hold the slot; a WhatsApp confirmation is prepared automatically for you to send.
                    </p>
                )}

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                    <div className="space-y-5 xl:col-span-2">
                        <Panel title="Booking details">
                            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
                                <Detail label="Service" value={a.service_name} />
                                <Detail label="Duration" value={`${a.duration_minutes} min`} />
                                <Detail label="Price" value={price != null ? `${formatINR(price)}${a.discount_percent ? ` (${a.discount_percent}% off)` : ''}` : 'On consultation'} />
                                <Detail label="Date" value={fmtDate(a.starts_at, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />
                                <Detail label="Time" value={`${fmtTime(a.starts_at)} – ${fmtTime(a.ends_at)}`} />
                                <Detail label="Booked via" value={SOURCE_LABEL[a.source] ?? a.source} />
                                <Detail label="Requested" value={fmtDateTime(a.created_at)} />
                                {a.confirmed_at && <Detail label="Confirmed" value={fmtDateTime(a.confirmed_at)} />}
                                {a.completed_at && <Detail label="Completed" value={fmtDateTime(a.completed_at)} />}
                                {a.cancelled_at && <Detail label="Cancelled" value={`${fmtDateTime(a.cancelled_at)}${a.cancellation_reason ? ` · ${a.cancellation_reason}` : ''}`} />}
                            </dl>
                            {a.customer_notes && (
                                <div className="mt-5 rounded-xl bg-cream/70 p-4 text-sm">
                                    <p className="mb-1 text-xs tracking-wide text-muted-foreground uppercase">Customer's note</p>
                                    <p className="text-ink">{a.customer_notes}</p>
                                </div>
                            )}
                        </Panel>

                        {a.status === 'completed' && <FollowUpPanel a={a} />}

                        <Panel title="WhatsApp messages" description={consent.updates ? 'Customer agreed to WhatsApp booking updates.' : 'Customer has not opted in to proactive WhatsApp updates. Reminders and follow-ups are blocked.'}>
                            <div className="flex flex-col gap-2 sm:flex-row">
                                <select className={inputClass} value={template} onChange={(e) => setTemplate(e.target.value)} aria-label="Message template">
                                    {Object.entries(templates).map(([k, label]) => (
                                        <option key={k} value={k}>{label}</option>
                                    ))}
                                </select>
                                <Btn variant="whatsapp" className="shrink-0" onClick={() => router.post(route('admin.appointments.message', a.id), { template }, { preserveScroll: true })}>
                                    <Send className="size-4" /> Prepare message
                                </Btn>
                            </div>
                            {messages.length > 0 && (
                                <ul className="mt-5 divide-y divide-border">
                                    {messages.map((m) => (
                                        <li key={m.id} className="flex items-center gap-3 py-3">
                                            <MessageSquareText className="size-4 shrink-0 text-gold" />
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm text-ink">{TEMPLATE_LABELS[m.template_key] ?? m.template_key}</p>
                                                <p className="truncate text-xs text-muted-foreground">{m.status === 'skipped' ? m.error : `${relativeTime(m.created_at)}${m.due_at ? ` · due ${fmtDateTime(m.due_at)}` : ''}`}</p>
                                            </div>
                                            <MessageStatus status={m.status} />
                                            <button type="button" onClick={() => setPreview(m)} className="text-xs text-gold-deep hover:underline">
                                                View
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Panel>

                        <Panel title="Internal notes" description="Visible to staff only.">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    notes.patch(route('admin.appointments.notes', a.id), { preserveScroll: true });
                                }}
                            >
                                <textarea className={`${inputClass} min-h-24`} value={notes.data.internal_notes} onChange={(e) => notes.setData('internal_notes', e.target.value)} placeholder="Colour formula, preferences, patch test…" />
                                <div className="mt-2 flex justify-end">
                                    <Btn type="submit" size="sm" disabled={notes.processing || !notes.isDirty}>
                                        Save notes
                                    </Btn>
                                </div>
                            </form>
                        </Panel>
                    </div>

                    <div className="space-y-5">
                        <Panel title="Customer" actions={<Link href={route('admin.customers.show', customer.id)} className="text-xs text-gold-deep hover:underline">Profile</Link>}>
                            <div className="flex items-center gap-3">
                                <span className="grid size-11 place-items-center rounded-full bg-blush font-display text-gold-deep">{customer.name.charAt(0)}</span>
                                <div className="min-w-0">
                                    <p className="truncate font-medium text-ink">{customer.name}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {customer.total_bookings ?? history.length + 1} booking{(customer.total_bookings ?? 0) === 1 ? '' : 's'} · since {fmtDate(customer.created_at, { month: 'short', year: 'numeric' })}
                                    </p>
                                </div>
                            </div>
                            <ul className="mt-4 space-y-2 text-sm">
                                <li className="flex items-center gap-2 text-ink">
                                    <Phone className="size-4 text-gold" /> <a href={`tel:+${customer.phone}`} className="hover:underline">{customer.phone_display}</a>
                                </li>
                                {customer.email && (
                                    <li className="flex items-center gap-2 text-ink">
                                        <Mail className="size-4 text-gold" /> <a href={`mailto:${customer.email}`} className="truncate hover:underline">{customer.email}</a>
                                    </li>
                                )}
                                <li className="flex items-center gap-2 text-muted-foreground">
                                    {consent.updates ? <ShieldCheck className="size-4 text-teal" /> : <ShieldOff className="size-4" />}
                                    WhatsApp updates: {consent.updates ? 'opted in' : 'not opted in'}
                                </li>
                                <li className="flex items-center gap-2 text-muted-foreground">
                                    {consent.marketing ? <BellRing className="size-4 text-teal" /> : <ShieldOff className="size-4" />}
                                    Offers: {consent.marketing ? 'opted in' : 'not opted in'}
                                </li>
                            </ul>
                            <div className="mt-4 grid grid-cols-2 gap-2">
                                <a href={`tel:+${customer.phone}`} className={btnLinkClass('outline', 'sm')}>
                                    <Phone className="size-3.5" /> Call
                                </a>
                                <a href={`https://wa.me/${customer.phone}`} target="_blank" rel="noopener" className={btnLinkClass('whatsapp', 'sm')}>
                                    <WhatsAppIcon className="size-3.5" /> Chat
                                </a>
                            </div>
                        </Panel>

                        <Panel title="Previous visits" bodyClassName="p-0">
                            {history.length ? (
                                <ul className="divide-y divide-border">
                                    {history.map((h) => (
                                        <li key={h.id}>
                                            <Link href={route('admin.appointments.show', h.id)} className="flex items-center justify-between gap-2 px-5 py-3 text-sm hover:bg-muted/40">
                                                <span className="min-w-0">
                                                    <span className="block truncate text-ink">{h.service_name}</span>
                                                    <span className="text-xs text-muted-foreground">{fmtDate(h.starts_at, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                                </span>
                                                <StatusBadge status={h.status} />
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="px-5 py-4 text-sm text-muted-foreground">First booking with the studio.</p>
                            )}
                        </Panel>

                        <Panel title="Timeline" bodyClassName="p-0">
                            <ol className="space-y-0 px-5 py-4">
                                {activity.map((e, i) => (
                                    <li key={e.id} className="relative flex gap-3 pb-4 last:pb-0">
                                        {i < activity.length - 1 && <span className="absolute top-3 left-[5px] h-full w-px bg-border" />}
                                        <span className="relative mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-gold bg-white" />
                                        <div>
                                            <p className="text-sm text-ink">{e.description}</p>
                                            <p className="text-xs text-muted-foreground">
                                                <Clock className="mr-1 inline size-3" />
                                                {fmtDateTime(e.created_at)}
                                                {e.user && (
                                                    <>
                                                        {' · '}
                                                        <UserRound className="mr-0.5 inline size-3" />
                                                        {e.user}
                                                    </>
                                                )}
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </Panel>
                    </div>
                </div>
            </div>

            <CancelDialog open={dialog === 'cancel'} busy={busy} onClose={() => setDialog(null)} onConfirm={(reason, notify) => setStatus('cancelled', { reason, notify })} />
            <CompleteDialog open={dialog === 'complete'} busy={busy} onClose={() => setDialog(null)} onConfirm={(follow_up_at) => setStatus('completed', { follow_up_at })} />
            <RescheduleDialog open={dialog === 'reschedule'} a={a} onClose={() => setDialog(null)} />
            <WhatsAppDialog message={preview} onClose={() => setPreview(null)} />
        </AppLayout>
    );
}

function Detail({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 text-ink">{value}</dd>
        </div>
    );
}

function FollowUpPanel({ a }: { a: Appointment }) {
    const form = useForm({ follow_up_at: a.follow_up_at ? toLocalInput(new Date(a.follow_up_at)) : '' });
    return (
        <Panel title="Follow-up" description="A thank-you message is queued in the WhatsApp outbox at this time (if the customer opted in).">
            <form
                className="flex flex-col gap-2 sm:flex-row"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.patch(route('admin.appointments.follow-up', a.id), { preserveScroll: true });
                }}
            >
                <input type="datetime-local" className={inputClass} value={form.data.follow_up_at} onChange={(e) => form.setData('follow_up_at', e.target.value)} required />
                <Btn type="submit" variant="outline" disabled={form.processing || !form.isDirty} className="shrink-0">
                    Update follow-up
                </Btn>
            </form>
            {form.errors.follow_up_at && <p className="mt-1 text-xs text-destructive">{form.errors.follow_up_at}</p>}
        </Panel>
    );
}

function CancelDialog({ open, busy, onClose, onConfirm }: { open: boolean; busy: boolean; onClose: () => void; onConfirm: (reason: string, notify: boolean) => void }) {
    const [reason, setReason] = useState('');
    const [notify, setNotify] = useState(true);
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Cancel appointment</DialogTitle>
                    <DialogDescription>The time slot will be released for other bookings.</DialogDescription>
                </DialogHeader>
                <Field label="Reason (optional, internal)">
                    <input className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Customer requested" />
                </Field>
                <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Prepare a WhatsApp cancellation message
                </label>
                <div className="flex justify-end gap-2">
                    <Btn variant="ghost" onClick={onClose}>Keep appointment</Btn>
                    <Btn variant="danger" disabled={busy} onClick={() => onConfirm(reason, notify)}>Cancel appointment</Btn>
                </div>
            </DialogContent>
        </Dialog>
    );
}

function CompleteDialog({ open, busy, onClose, onConfirm }: { open: boolean; busy: boolean; onClose: () => void; onConfirm: (followUp: string) => void }) {
    const [when, setWhen] = useState(() => {
        const d = new Date(Date.now() + 48 * 3600 * 1000);
        d.setHours(11, 0, 0, 0);
        return toLocalInput(d);
    });
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Mark as completed</DialogTitle>
                    <DialogDescription>Record the visit and schedule a WhatsApp follow-up.</DialogDescription>
                </DialogHeader>
                <Field label="Send follow-up on" hint="The message appears in the WhatsApp outbox when due.">
                    <input type="datetime-local" className={inputClass} value={when} onChange={(e) => setWhen(e.target.value)} />
                </Field>
                <div className="flex justify-end gap-2">
                    <Btn variant="ghost" onClick={onClose}>Back</Btn>
                    <Btn variant="gold" disabled={busy} onClick={() => onConfirm(when)}>
                        <CheckCheck className="size-4" /> Complete visit
                    </Btn>
                </div>
            </DialogContent>
        </Dialog>
    );
}

function RescheduleDialog({ open, a, onClose }: { open: boolean; a: Appointment; onClose: () => void }) {
    const form = useForm({ date: a.date, time: '', notify: true as boolean });
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>Reschedule</DialogTitle>
                    <DialogDescription>
                        Currently {fmtDateTime(a.starts_at)}. Crossed-out times would clash with other bookings.
                    </DialogDescription>
                </DialogHeader>
                <form
                    className="space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.patch(route('admin.appointments.reschedule', a.id), { preserveScroll: true, onSuccess: onClose });
                    }}
                >
                    <SlotPicker duration={a.duration_minutes} ignore={a.id} date={form.data.date} time={form.data.time} onChange={(v) => form.setData((d) => ({ ...d, ...v }))} />
                    {(form.errors.time || form.errors.date) && <p className="text-sm text-destructive">{form.errors.time ?? form.errors.date}</p>}
                    <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={form.data.notify} onChange={(e) => form.setData('notify', e.target.checked)} /> Prepare a WhatsApp “rescheduled” message
                    </label>
                    <div className="flex justify-end gap-2">
                        <Btn type="button" variant="ghost" onClick={onClose}>Cancel</Btn>
                        <Btn type="submit" disabled={!form.data.time || form.processing}>Move appointment</Btn>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
