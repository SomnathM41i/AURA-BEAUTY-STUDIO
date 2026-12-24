import { Head, Link, router } from '@inertiajs/react';
import { CalendarPlus, Mail, Pencil, Phone, ShieldCheck, ShieldOff, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { NewBookingDialog } from '@/components/admin/new-booking-dialog';
import { Btn, btnLinkClass, EmptyState, Panel, StatusBadge } from '@/components/admin/ui';
import { MessageStatus, TEMPLATE_LABELS, WhatsAppDialog } from '@/components/admin/whatsapp-dialog';
import { WhatsAppIcon } from '@/components/public/whatsapp-icon';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import { fmtDate, fmtDateTime, fmtTime, formatINR, relativeTime, SOURCE_LABEL } from '@/lib/format';
import type { Appointment, Customer, MessageLog } from '@/types';
import { CalendarDays } from 'lucide-react';

interface Props {
    customer: Customer;
    appointments: Appointment[];
    services: { name: string; count: number }[];
    messages: MessageLog[];
    spend: number;
    bookableServices: { id: number; name: string; duration_minutes: number; price: number | null; is_active: boolean }[];
}

export default function CustomerShow({ customer: c, appointments, services, messages, spend, bookableServices }: Props) {
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [booking, setBooking] = useState(false);
    const [preview, setPreview] = useState<MessageLog | null>(null);
    const upcoming = appointments.filter((a) => ['pending', 'confirmed'].includes(a.status) && new Date(a.starts_at) > new Date());

    return (
        <AppLayout breadcrumbs={[{ title: 'Customers', href: route('admin.customers.index') }, { title: c.name, href: route('admin.customers.show', c.id) }]}>
            <Head title={c.name} />
            <div className="space-y-5 p-4 md:p-6">
                <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-4">
                        <span className="grid size-14 place-items-center rounded-full bg-blush font-display text-xl text-gold-deep">{c.name.charAt(0)}</span>
                        <div>
                            <h1 className="font-display text-xl tracking-[0.03em]">{c.name}</h1>
                            <p className="mt-0.5 text-sm text-muted-foreground">
                                Customer since {fmtDate(c.created_at, { day: 'numeric', month: 'long', year: 'numeric' })} · via {SOURCE_LABEL[c.source] ?? c.source}
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Btn variant="primary" onClick={() => setBooking(true)}>
                            <CalendarPlus className="size-4" /> Book appointment
                        </Btn>
                        <a href={`https://wa.me/${c.phone}`} target="_blank" rel="noopener" className={btnLinkClass('whatsapp')}>
                            <WhatsAppIcon className="size-4" /> WhatsApp
                        </a>
                        <Link href={route('admin.customers.edit', c.id)} className={btnLinkClass()}>
                            <Pencil className="size-4" /> Edit
                        </Link>
                        <Btn variant="danger" onClick={() => setConfirmDelete(true)} aria-label="Delete customer">
                            <Trash2 className="size-4" />
                        </Btn>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <Metric label="Completed visits" value={c.total_visits ?? 0} />
                    <Metric label="Total bookings" value={c.total_bookings ?? 0} />
                    <Metric label="Last visit" value={c.last_visit ? fmtDate(c.last_visit, { day: 'numeric', month: 'short' }) : '—'} />
                    <Metric label="Recorded spend" value={spend ? formatINR(spend) : '—'} hint="From listed prices" />
                </div>

                <div className="grid gap-5 xl:grid-cols-3">
                    <div className="space-y-5 xl:col-span-2">
                        <Panel title="Booking history" bodyClassName="p-0">
                            {appointments.length ? (
                                <ul className="divide-y divide-border">
                                    {appointments.map((a) => (
                                        <li key={a.id}>
                                            <Link href={route('admin.appointments.show', a.id)} className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/40">
                                                <div className="w-24 shrink-0 text-sm">
                                                    <p className="font-medium text-ink">{fmtDate(a.starts_at, { day: 'numeric', month: 'short', year: '2-digit' })}</p>
                                                    <p className="text-xs text-muted-foreground">{fmtTime(a.starts_at)}</p>
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm text-ink">{a.service_name}</p>
                                                    <p className="truncate font-mono text-xs text-muted-foreground">{a.reference}</p>
                                                </div>
                                                <StatusBadge status={a.status} />
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <EmptyState icon={CalendarDays} title="No bookings yet" />
                            )}
                        </Panel>

                        <Panel title="WhatsApp messages" bodyClassName="p-0">
                            {messages.length ? (
                                <ul className="divide-y divide-border">
                                    {messages.map((m) => (
                                        <li key={m.id} className="flex items-center gap-3 px-5 py-3">
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm text-ink">{TEMPLATE_LABELS[m.template_key] ?? m.template_key}</p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {m.appointment?.reference} · {relativeTime(m.created_at)}
                                                </p>
                                            </div>
                                            <MessageStatus status={m.status} />
                                            <button type="button" onClick={() => setPreview(m)} className="text-xs text-gold-deep hover:underline">View</button>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="px-5 py-4 text-sm text-muted-foreground">No messages yet.</p>
                            )}
                        </Panel>
                    </div>

                    <div className="space-y-5">
                        <Panel title="Contact">
                            <ul className="space-y-2.5 text-sm">
                                <li className="flex items-center gap-2"><Phone className="size-4 text-gold" /> <a href={`tel:+${c.phone}`} className="hover:underline">{c.phone_display}</a></li>
                                <li className="flex items-center gap-2"><Mail className="size-4 text-gold" /> {c.email ? <a href={`mailto:${c.email}`} className="hover:underline">{c.email}</a> : <span className="text-muted-foreground">No email</span>}</li>
                            </ul>
                        </Panel>
                        <Panel title="Consent">
                            <ul className="space-y-3 text-sm">
                                <Consent ok={c.whatsapp_updates_consent && !c.whatsapp_opted_out_at} label="WhatsApp booking updates & reminders" />
                                <Consent ok={c.marketing_consent && !c.whatsapp_opted_out_at} label="Offers & promotions" detail={c.marketing_consent_at ? `since ${fmtDate(c.marketing_consent_at, { day: 'numeric', month: 'short', year: 'numeric' })}` : undefined} />
                                {c.whatsapp_opted_out_at && <li className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">Opted out of WhatsApp on {fmtDateTime(c.whatsapp_opted_out_at)}. No messages will be prepared.</li>}
                            </ul>
                        </Panel>
                        <Panel title="Favourite services">
                            {services.length ? (
                                <ul className="space-y-2 text-sm">
                                    {services.map((s) => (
                                        <li key={s.name} className="flex justify-between"><span className="text-ink">{s.name}</span><span className="text-muted-foreground">{s.count}×</span></li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-muted-foreground">No completed visits yet.</p>
                            )}
                        </Panel>
                        <Panel title="Notes">
                            <p className="text-sm whitespace-pre-line text-ink">{c.notes || <span className="text-muted-foreground">No notes. Add allergies, preferences or formulas via Edit.</span>}</p>
                        </Panel>
                        {upcoming.length > 0 && <p className="text-xs text-muted-foreground">{upcoming.length} upcoming booking(s).</p>}
                    </div>
                </div>
            </div>

            <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete {c.name}?</DialogTitle>
                        <DialogDescription>This permanently deletes the customer, their {appointments.length} booking(s) and message history. This cannot be undone.</DialogDescription>
                    </DialogHeader>
                    <div className="flex justify-end gap-2">
                        <Btn variant="ghost" onClick={() => setConfirmDelete(false)}>Keep</Btn>
                        <Btn variant="danger" onClick={() => router.delete(route('admin.customers.destroy', c.id))}>
                            <Trash2 className="size-4" /> Delete permanently
                        </Btn>
                    </div>
                </DialogContent>
            </Dialog>
            <NewBookingDialog open={booking} onClose={() => setBooking(false)} services={bookableServices} customer={{ id: c.id, name: c.name }} />
            <WhatsAppDialog message={preview} onClose={() => setPreview(null)} />
        </AppLayout>
    );
}

function Metric({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
    return (
        <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 font-display text-2xl text-ink">{value}</p>
            {hint && <p className="text-[0.7rem] text-muted-foreground">{hint}</p>}
        </div>
    );
}

function Consent({ ok, label, detail }: { ok: boolean; label: string; detail?: string }) {
    return (
        <li className="flex items-start gap-2">
            {ok ? <ShieldCheck className="mt-0.5 size-4 shrink-0 text-teal" /> : <ShieldOff className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
            <span>
                <span className="text-ink">{label}</span>
                <span className="block text-xs text-muted-foreground">{ok ? `Opted in${detail ? ` ${detail}` : ''}` : 'Not opted in'}</span>
            </span>
        </li>
    );
}
