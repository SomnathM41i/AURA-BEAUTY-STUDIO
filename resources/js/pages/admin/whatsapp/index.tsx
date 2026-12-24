import { Head, Link, router, useForm } from '@inertiajs/react';
import { CheckCircle2, CircleDashed, ExternalLink, Inbox, KeyRound, Play, Plus, Send, ShieldCheck, Trash2, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Btn, EmptyState, Field, inputClass, PageHeader, Pagination, Panel, Switch } from '@/components/admin/ui';
import { MessageStatus, openAndMark, TEMPLATE_LABELS, WhatsAppDialog } from '@/components/admin/whatsapp-dialog';
import AppLayout from '@/layouts/app-layout';
import { fmtDateTime, relativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { MessageLog, Paginated } from '@/types';

interface Template {
    id: number;
    key: string;
    name: string;
    category: string;
    body: string;
    is_active: boolean;
}

interface Props {
    tab: string;
    messages: Paginated<MessageLog>;
    templates: Template[];
    templateLabels: Record<string, string>;
    placeholders: string[];
    automation: { whatsapp_number: string; reminder_hours_before: number[]; follow_up_hours_after: number; notify_owner_on_new_booking: boolean };
    connection: {
        driver: string;
        driver_label: string;
        cloud_api: { configured: boolean; api_version: string; phone_number_id: string | null; business_account_id: string | null; access_token_set: boolean; webhook_verify_token_set: boolean };
    };
    sample: string;
}

export default function WhatsAppIndex({ tab, messages, templates, placeholders, automation, connection, sample }: Props) {
    const [preview, setPreview] = useState<MessageLog | null>(null);
    const [section, setSection] = useState<'messages' | 'templates' | 'settings'>('messages');

    return (
        <AppLayout breadcrumbs={[{ title: 'WhatsApp', href: route('admin.whatsapp.index') }]}>
            <Head title="WhatsApp" />
            <div className="space-y-5 p-4 md:p-6">
                <PageHeader
                    title="WhatsApp"
                    description="Booking confirmations, reminders and follow-ups, written from your templates."
                    actions={
                        <Btn variant="outline" onClick={() => router.post(route('admin.whatsapp.dispatch'), {}, { preserveScroll: true })}>
                            <Play className="size-4" /> Check for due reminders
                        </Btn>
                    }
                />

                <ConnectionBanner connection={connection} />

                <div className="inline-flex rounded-lg bg-muted p-1" role="tablist">
                    {(
                        [
                            ['messages', 'Messages'],
                            ['templates', 'Templates'],
                            ['settings', 'Automation & API'],
                        ] as const
                    ).map(([k, label]) => (
                        <button key={k} type="button" role="tab" aria-selected={section === k} onClick={() => setSection(k)} className={cn('rounded-md px-4 py-1.5 text-sm transition', section === k ? 'bg-white text-ink shadow-sm' : 'text-muted-foreground')}>
                            {label}
                        </button>
                    ))}
                </div>

                {section === 'messages' && (
                    <Panel
                        bodyClassName="p-0"
                        title={
                            <span className="flex gap-4">
                                <Link href={route('admin.whatsapp.index', { status: 'outbox' })} preserveScroll className={tab === 'outbox' ? 'text-ink' : 'font-normal text-muted-foreground hover:text-ink'}>
                                    Outbox
                                </Link>
                                <Link href={route('admin.whatsapp.index', { status: 'all' })} preserveScroll className={tab !== 'outbox' ? 'text-ink' : 'font-normal text-muted-foreground hover:text-ink'}>
                                    All messages
                                </Link>
                            </span>
                        }
                        description={tab === 'outbox' ? 'Ready or due messages. Click Send to open WhatsApp with the message written; it is then marked sent.' : 'Full message history.'}
                    >
                        {messages.data.length ? (
                            <>
                                <ul className="divide-y divide-border">
                                    {messages.data.map((m) => (
                                        <li key={m.id} className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:gap-4">
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm text-ink">
                                                    <span className="font-medium">{TEMPLATE_LABELS[m.template_key] ?? m.template_key}</span>
                                                    <span className="text-muted-foreground"> · {m.customer?.name ?? `+${m.recipient}`}</span>
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {m.appointment && (
                                                        <Link href={route('admin.appointments.show', m.appointment.id)} className="hover:underline">
                                                            {m.appointment.reference} · {m.appointment.service_name}
                                                        </Link>
                                                    )}
                                                    {m.due_at ? ` · due ${fmtDateTime(m.due_at)}` : ` · ${relativeTime(m.created_at)}`}
                                                    {m.status === 'skipped' && m.error ? ` · ${m.error}` : ''}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <MessageStatus status={m.status} />
                                                <Btn size="sm" variant="ghost" onClick={() => setPreview(m)}>
                                                    View
                                                </Btn>
                                                {(m.status === 'prepared' || m.status === 'queued') && (
                                                    <>
                                                        <Btn size="sm" variant="whatsapp" onClick={() => openAndMark(m)}>
                                                            <Send className="size-3.5" /> Send
                                                        </Btn>
                                                        <Btn size="sm" variant="ghost" title="Skip this message" onClick={() => router.patch(route('admin.whatsapp.messages.update', m.id), { status: 'skipped' }, { preserveScroll: true })}>
                                                            <X className="size-3.5" />
                                                        </Btn>
                                                    </>
                                                )}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                                <Pagination page={messages} />
                            </>
                        ) : (
                            <EmptyState icon={Inbox} title={tab === 'outbox' ? 'Outbox is empty' : 'No messages yet'}>
                                {tab === 'outbox' ? 'Confirmations appear here when you confirm a booking; reminders and follow-ups when they are due.' : null}
                            </EmptyState>
                        )}
                    </Panel>
                )}

                {section === 'templates' && (
                    <div className="space-y-4">
                        <Panel title="Placeholders" description="Placeholders are replaced with booking details. Lines whose placeholders are empty are left out.">
                            <div className="flex flex-wrap gap-1.5">
                                {placeholders.map((p) => (
                                    <code key={p} className="rounded bg-cream px-2 py-0.5 text-xs text-gold-deep">{p}</code>
                                ))}
                            </div>
                        </Panel>
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            {templates.map((t) => (
                                <TemplateEditor key={t.id} template={t} />
                            ))}
                        </div>
                    </div>
                )}

                {section === 'settings' && (
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                        <AutomationForm automation={automation} />
                        <div className="space-y-5">
                            <TestMessage />
                            <ApiStatus connection={connection} />
                            <Panel title="Website booking link" description="The pre-filled message customers send from the website's WhatsApp buttons.">
                                <a href={sample} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-sm break-all text-gold-deep hover:underline">
                                    <ExternalLink className="size-4 shrink-0" /> Preview the customer message
                                </a>
                            </Panel>
                        </div>
                    </div>
                )}
            </div>
            <WhatsAppDialog message={preview} onClose={() => setPreview(null)} />
        </AppLayout>
    );
}

function ConnectionBanner({ connection }: { connection: Props['connection'] }) {
    const live = connection.driver === 'cloud_api' && connection.cloud_api.configured;
    return (
        <div className={cn('flex flex-col gap-2 rounded-2xl px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between', live ? 'bg-mint text-ink' : 'bg-cream/80 text-cocoa')}>
            <p className="flex items-center gap-2">
                {live ? <CheckCircle2 className="size-4 text-teal" /> : <CircleDashed className="size-4 text-gold-deep" />}
                <span>
                    Mode: <strong className="text-ink">{connection.driver_label}</strong>
                </span>
            </p>
            <p className="text-xs">
                {connection.driver === 'click_to_chat' && 'No message is sent automatically. Staff review and send each one from WhatsApp.'}
                {connection.driver === 'simulated' && 'Demo mode: messages are logged as simulated and never leave the server.'}
                {connection.driver === 'cloud_api' && (live ? 'Messages are delivered through the WhatsApp Business Cloud API.' : 'Cloud API selected but credentials are missing.')}
            </p>
        </div>
    );
}

function TemplateEditor({ template }: { template: Template }) {
    const form = useForm({ body: template.body, is_active: template.is_active });
    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.put(route('admin.whatsapp.templates.update', template.id), { preserveScroll: true });
    };
    return (
        <Panel
            title={template.name}
            description={<code className="text-[0.7rem]">{template.key}</code>}
            actions={
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Switch checked={form.data.is_active} onChange={(v) => form.setData('is_active', v)} label={`${template.name} active`} /> {form.data.is_active ? 'Active' : 'Off'}
                </span>
            }
        >
            <form onSubmit={submit}>
                <textarea className={`${inputClass} min-h-44 font-mono text-[0.8rem] leading-relaxed`} value={form.data.body} onChange={(e) => form.setData('body', e.target.value)} aria-label={`${template.name} message`} />
                {form.errors.body && <p className="mt-1 text-xs text-destructive">{form.errors.body}</p>}
                <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{form.data.body.length} / 1000</span>
                    <Btn type="submit" size="sm" disabled={!form.isDirty || form.processing}>
                        Save template
                    </Btn>
                </div>
            </form>
        </Panel>
    );
}

function AutomationForm({ automation }: { automation: Props['automation'] }) {
    const form = useForm({ ...automation, reminder_hours_before: automation.reminder_hours_before });
    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.put(route('admin.whatsapp.automation'), { preserveScroll: true });
    };
    return (
        <Panel title="Automation" description="When reminders and follow-ups become due. With click-to-chat they wait in the outbox for one-tap sending.">
            <form onSubmit={submit} className="space-y-5">
                <Field label="Business WhatsApp number" error={form.errors.whatsapp_number} hint="International format without +, e.g. 917558570768">
                    <input className={inputClass} value={form.data.whatsapp_number} onChange={(e) => form.setData('whatsapp_number', e.target.value)} />
                </Field>
                <div>
                    <p className="mb-2 text-sm font-medium text-ink">Appointment reminders</p>
                    <div className="space-y-2">
                        {form.data.reminder_hours_before.map((h, i) => (
                            <div key={i} className="flex items-center gap-2">
                                <input
                                    type="number"
                                    min={1}
                                    max={168}
                                    className={`${inputClass} w-24`}
                                    value={h}
                                    onChange={(e) => form.setData('reminder_hours_before', form.data.reminder_hours_before.map((x, k) => (k === i ? Number(e.target.value) : x)))}
                                    aria-label="Hours before appointment"
                                />
                                <span className="text-sm text-muted-foreground">hours before the appointment</span>
                                <Btn type="button" size="sm" variant="ghost" onClick={() => form.setData('reminder_hours_before', form.data.reminder_hours_before.filter((_, k) => k !== i))} aria-label="Remove reminder">
                                    <Trash2 className="size-3.5 text-rose-600" />
                                </Btn>
                            </div>
                        ))}
                        {form.data.reminder_hours_before.length < 3 && (
                            <Btn type="button" size="sm" variant="outline" onClick={() => form.setData('reminder_hours_before', [...form.data.reminder_hours_before, 2])}>
                                <Plus className="size-3.5" /> Add reminder
                            </Btn>
                        )}
                        {form.errors.reminder_hours_before && <p className="text-xs text-destructive">{form.errors.reminder_hours_before}</p>}
                    </div>
                </div>
                <Field label="Follow-up after a completed visit (hours)" error={form.errors.follow_up_hours_after} hint="Default timing; you can change it per appointment.">
                    <input type="number" min={1} className={`${inputClass} w-32`} value={form.data.follow_up_hours_after} onChange={(e) => form.setData('follow_up_hours_after', Number(e.target.value))} />
                </Field>
                <label className="flex items-start gap-3 text-sm">
                    <Switch checked={form.data.notify_owner_on_new_booking} onChange={(v) => form.setData('notify_owner_on_new_booking', v)} label="Notify salon of new bookings" />
                    <span>
                        Alert the salon's WhatsApp about new booking requests
                        <span className="block text-xs text-muted-foreground">Requires the Cloud API. In click-to-chat mode, new requests show as a badge in this dashboard.</span>
                    </span>
                </label>
                <p className="flex items-start gap-2 rounded-lg bg-mint/60 px-3 py-2 text-xs text-ink">
                    <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-teal" />
                    Consent rules: reminders and follow-ups go only to customers who opted in; nobody who opted out (STOP) is messaged; offers need separate consent.
                </p>
                <div className="flex justify-end">
                    <Btn type="submit" disabled={form.processing}>
                        Save automation
                    </Btn>
                </div>
            </form>
        </Panel>
    );
}

function TestMessage() {
    const form = useForm({ phone: '' });
    return (
        <Panel title="Send a test message" description="Renders the test template for any number (no customer record is created).">
            <form
                className="flex gap-2"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.post(route('admin.whatsapp.test'), { preserveScroll: true });
                }}
            >
                <input className={inputClass} type="tel" placeholder="Your mobile, e.g. 98XXXXXXXX" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} required />
                <Btn type="submit" variant="whatsapp" disabled={form.processing} className="shrink-0">
                    <Send className="size-4" /> Test
                </Btn>
            </form>
            {form.errors.phone && <p className="mt-1 text-xs text-destructive">{form.errors.phone}</p>}
        </Panel>
    );
}

function ApiStatus({ connection }: { connection: Props['connection'] }) {
    const c = connection.cloud_api;
    const row = (label: string, ok: boolean, value?: string | null) => (
        <li className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className={cn('flex items-center gap-1.5', ok ? 'text-teal' : 'text-muted-foreground')}>
                {ok ? <CheckCircle2 className="size-4" /> : <CircleDashed className="size-4" />}
                {value ?? (ok ? 'Set' : 'Not set')}
            </span>
        </li>
    );
    return (
        <Panel title="WhatsApp Business Cloud API" description="Integration-ready. Credentials are read from the server's .env file and never shown here.">
            <ul className="divide-y divide-border">
                {row('Phone number ID', !!c.phone_number_id, c.phone_number_id)}
                {row('Business account ID', !!c.business_account_id, c.business_account_id)}
                {row('Access token', c.access_token_set)}
                {row('Webhook verify token', c.webhook_verify_token_set)}
                {row('API version', true, c.api_version)}
            </ul>
            <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
                <KeyRound className="mt-0.5 size-3.5 shrink-0" /> To go live: verify the business number with Meta, get message templates approved, set the <code>WHATSAPP_CLOUD_*</code> values and <code>WHATSAPP_DRIVER=cloud_api</code>, then run the scheduler.
            </p>
        </Panel>
    );
}
