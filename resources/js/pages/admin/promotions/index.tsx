import { Head, router, useForm } from '@inertiajs/react';
import { CalendarRange, Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Btn, EmptyState, Field, inputClass, PageHeader, Panel, Switch } from '@/components/admin/ui';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import { fmtDate, isoDate } from '@/lib/format';

interface Promotion {
    id: number;
    title: string;
    description: string | null;
    discount_percent: number;
    starts_on: string;
    ends_on: string;
    is_active: boolean;
    applies_to_all: boolean;
    note: string | null;
    state: 'live' | 'scheduled' | 'expired' | 'disabled';
    service_ids: number[];
    service_names: string[];
}
interface ServiceOpt {
    id: number;
    name: string;
    price: number | null;
    is_active: boolean;
}

const STATE: Record<Promotion['state'], { label: string; className: string }> = {
    live: { label: 'Live on website', className: 'bg-teal-50 text-teal-800 ring-teal-200' },
    scheduled: { label: 'Scheduled', className: 'bg-sky-50 text-sky-800 ring-sky-200' },
    expired: { label: 'Expired (hidden)', className: 'bg-stone-100 text-stone-600 ring-stone-200' },
    disabled: { label: 'Disabled', className: 'bg-stone-100 text-stone-600 ring-stone-200' },
};

export default function Promotions({ promotions, services }: { promotions: Promotion[]; services: ServiceOpt[] }) {
    const [editing, setEditing] = useState<Promotion | 'new' | null>(null);

    const toggle = (p: Promotion, is_active: boolean) =>
        router.put(
            route('admin.promotions.update', p.id),
            {
                title: p.title,
                description: p.description,
                discount_percent: p.discount_percent,
                starts_on: p.starts_on,
                ends_on: p.ends_on,
                is_active,
                applies_to_all: p.applies_to_all,
                service_ids: p.service_ids,
                note: p.note,
            },
            { preserveScroll: true },
        );

    return (
        <AppLayout breadcrumbs={[{ title: 'Promotions', href: route('admin.promotions.index') }]}>
            <Head title="Promotions" />
            <div className="space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Promotions"
                    description="Offers show on the website only while enabled and inside their dates. Expired offers disappear automatically."
                    actions={
                        <Btn onClick={() => setEditing('new')}>
                            <Plus className="size-4" /> New promotion
                        </Btn>
                    }
                />
                {promotions.length ? (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        {promotions.map((p) => (
                            <Panel key={p.id} bodyClassName="p-5">
                                <div className="flex items-start gap-4">
                                    <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-blush font-display text-xl text-gold-deep">{p.discount_percent}%</div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="font-medium text-ink">{p.title}</h2>
                                            <span className={`rounded-full px-2 py-0.5 text-[0.7rem] ring-1 ring-inset ${STATE[p.state].className}`}>{STATE[p.state].label}</span>
                                        </div>
                                        {p.description && <p className="mt-1 text-sm text-cocoa">{p.description}</p>}
                                        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                                            <CalendarRange className="size-3.5" />
                                            {fmtDate(p.starts_on, { day: 'numeric', month: 'short', year: 'numeric' })} – {fmtDate(p.ends_on, { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </p>
                                        <p className="mt-1 text-xs text-muted-foreground">{p.applies_to_all ? 'All services' : p.service_names.join(', ')}</p>
                                        {p.note && <p className="mt-2 rounded-lg bg-cream/70 px-2.5 py-1.5 text-xs text-cocoa">{p.note}</p>}
                                    </div>
                                    <div className="flex flex-col items-end gap-3">
                                        <Switch checked={p.is_active} label={`Enable ${p.title}`} onChange={(v) => toggle(p, v)} />
                                        <div className="flex">
                                            <Btn size="sm" variant="ghost" onClick={() => setEditing(p)} aria-label="Edit">
                                                <Pencil className="size-3.5" />
                                            </Btn>
                                            <Btn size="sm" variant="ghost" aria-label="Delete" onClick={() => confirm(`Delete "${p.title}"?`) && router.delete(route('admin.promotions.destroy', p.id), { preserveScroll: true })}>
                                                <Trash2 className="size-3.5 text-rose-600" />
                                            </Btn>
                                        </div>
                                    </div>
                                </div>
                            </Panel>
                        ))}
                    </div>
                ) : (
                    <Panel>
                        <EmptyState icon={Tag} title="No promotions yet">
                            Create an offer to show it on the website and booking page.
                        </EmptyState>
                    </Panel>
                )}
            </div>
            {editing && <PromotionDialog promotion={editing === 'new' ? null : editing} services={services} onClose={() => setEditing(null)} />}
        </AppLayout>
    );
}

function PromotionDialog({ promotion, services, onClose }: { promotion: Promotion | null; services: ServiceOpt[]; onClose: () => void }) {
    const today = isoDate(new Date());
    const form = useForm({
        title: promotion?.title ?? '',
        description: promotion?.description ?? '',
        discount_percent: promotion?.discount_percent ?? 10,
        starts_on: promotion?.starts_on ?? today,
        ends_on: promotion?.ends_on ?? today,
        is_active: promotion?.is_active ?? true,
        applies_to_all: promotion?.applies_to_all ?? true,
        service_ids: promotion?.service_ids ?? ([] as number[]),
        note: promotion?.note ?? '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: onClose };
        if (promotion) form.put(route('admin.promotions.update', promotion.id), opts);
        else form.post(route('admin.promotions.store'), opts);
    };

    return (
        <Dialog open onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{promotion ? 'Edit promotion' : 'New promotion'}</DialogTitle>
                    <DialogDescription>Discounted prices are shown next to the regular price on the website.</DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Title" error={form.errors.title} className="sm:col-span-2">
                        <input className={inputClass} value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} placeholder="e.g. Hair Treatment Week" required />
                    </Field>
                    <Field label="Description" error={form.errors.description} className="sm:col-span-2">
                        <input className={inputClass} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                    </Field>
                    <Field label="Discount %" error={form.errors.discount_percent}>
                        <input type="number" min={1} max={90} className={inputClass} value={form.data.discount_percent} onChange={(e) => form.setData('discount_percent', Number(e.target.value))} required />
                    </Field>
                    <Field label="Status">
                        <span className="flex h-[38px] items-center gap-2 text-sm">
                            <Switch checked={form.data.is_active} onChange={(v) => form.setData('is_active', v)} label="Enabled" /> {form.data.is_active ? 'Enabled' : 'Disabled'}
                        </span>
                    </Field>
                    <Field label="Starts" error={form.errors.starts_on}>
                        <input type="date" className={inputClass} value={form.data.starts_on} onChange={(e) => form.setData('starts_on', e.target.value)} required />
                    </Field>
                    <Field label="Ends" error={form.errors.ends_on}>
                        <input type="date" className={inputClass} value={form.data.ends_on} onChange={(e) => form.setData('ends_on', e.target.value)} required />
                    </Field>
                    <div className="sm:col-span-2">
                        <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={form.data.applies_to_all} onChange={(e) => form.setData('applies_to_all', e.target.checked)} /> Applies to all services
                        </label>
                        {!form.data.applies_to_all && (
                            <div className="mt-3 grid max-h-48 gap-1.5 overflow-auto rounded-lg border border-border p-3 sm:grid-cols-2">
                                {services.map((s) => (
                                    <label key={s.id} className="flex items-center gap-2 text-sm">
                                        <input
                                            type="checkbox"
                                            checked={form.data.service_ids.includes(s.id)}
                                            onChange={(e) => form.setData('service_ids', e.target.checked ? [...form.data.service_ids, s.id] : form.data.service_ids.filter((x) => x !== s.id))}
                                        />
                                        {s.name}
                                    </label>
                                ))}
                            </div>
                        )}
                        {form.errors.service_ids && <p className="mt-1 text-xs text-destructive">{form.errors.service_ids}</p>}
                    </div>
                    <Field label="Internal note" className="sm:col-span-2">
                        <input className={inputClass} value={form.data.note} onChange={(e) => form.setData('note', e.target.value)} />
                    </Field>
                    <div className="flex justify-end gap-2 sm:col-span-2">
                        <Btn type="button" variant="ghost" onClick={onClose}>
                            Cancel
                        </Btn>
                        <Btn type="submit" disabled={form.processing}>
                            Save promotion
                        </Btn>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
