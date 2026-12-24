import { Head, router, useForm } from '@inertiajs/react';
import { BadgeCheck, FlaskConical, ImagePlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Btn, Field, inputClass, PageHeader, Panel, Switch } from '@/components/admin/ui';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import { formatINR } from '@/lib/format';

interface Category {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    sort_order: number;
    services_count: number;
}
interface Service {
    id: number;
    service_category_id: number;
    name: string;
    slug: string;
    description: string | null;
    image_path: string | null;
    duration_minutes: number;
    price: number | null;
    price_suffix: string | null;
    content_status: 'verified' | 'sample';
    source_note: string | null;
    is_active: boolean;
    is_bookable: boolean;
    is_featured: boolean;
    sort_order: number;
    appointments_count: number;
    category: { id: number; name: string };
}

export default function ServicesIndex({ categories, services }: { categories: Category[]; services: Service[] }) {
    const [editing, setEditing] = useState<Service | 'new' | null>(null);
    const [catEditing, setCatEditing] = useState<Category | 'new' | null>(null);

    const toggle = (s: Service, field: 'is_active' | 'is_bookable' | 'is_featured') => router.patch(route('admin.services.toggle', s.id), { field }, { preserveScroll: true });

    return (
        <AppLayout breadcrumbs={[{ title: 'Services & Prices', href: route('admin.services.index') }]}>
            <Head title="Services & Prices" />
            <div className="space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Services & Prices"
                    description="Changes appear on the website rate card and booking page immediately."
                    actions={
                        <>
                            <Btn variant="outline" onClick={() => setCatEditing('new')}>
                                <Plus className="size-4" /> Category
                            </Btn>
                            <Btn onClick={() => setEditing('new')}>
                                <Plus className="size-4" /> Add service
                            </Btn>
                        </>
                    }
                />

                <div className="flex flex-wrap gap-4 rounded-xl bg-cream/60 px-4 py-3 text-xs text-cocoa">
                    <span className="flex items-center gap-1.5">
                        <BadgeCheck className="size-4 text-teal" /> Verified: seen in the salon's own Instagram posts
                    </span>
                    <span className="flex items-center gap-1.5">
                        <FlaskConical className="size-4 text-gold-deep" /> Sample: demo content awaiting owner approval (shown as “awaiting confirmation” on the website)
                    </span>
                </div>

                {categories.map((cat) => {
                    const list = services.filter((s) => s.service_category_id === cat.id);
                    return (
                        <Panel
                            key={cat.id}
                            title={cat.name}
                            description={cat.description ?? undefined}
                            bodyClassName="p-0"
                            actions={
                                <button type="button" onClick={() => setCatEditing(cat)} className="text-xs text-gold-deep hover:underline">
                                    Edit category
                                </button>
                            }
                        >
                            {list.length ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b border-border text-left text-xs text-muted-foreground">
                                                <th className="px-5 py-2.5 font-normal">Service</th>
                                                <th className="px-3 py-2.5 font-normal">Duration</th>
                                                <th className="px-3 py-2.5 font-normal">Price</th>
                                                <th className="px-3 py-2.5 text-center font-normal">Visible</th>
                                                <th className="px-3 py-2.5 text-center font-normal">Bookable</th>
                                                <th className="px-3 py-2.5 text-center font-normal">Featured</th>
                                                <th className="px-5 py-2.5" />
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {list.map((s) => (
                                                <tr key={s.id} className={s.is_active ? '' : 'opacity-60'}>
                                                    <td className="px-5 py-3">
                                                        <div className="flex items-center gap-3">
                                                            {s.image_path ? (
                                                                <img src={s.image_path} alt="" className="size-11 rounded-lg object-cover" />
                                                            ) : (
                                                                <span className="grid size-11 place-items-center rounded-lg bg-blush font-display text-gold/60">A</span>
                                                            )}
                                                            <div className="min-w-0">
                                                                <p className="flex items-center gap-1.5 font-medium text-ink">
                                                                    {s.name}
                                                                    {s.content_status === 'verified' ? (
                                                                        <BadgeCheck className="size-4 text-teal" aria-label="Verified" />
                                                                    ) : (
                                                                        <FlaskConical className="size-4 text-gold-deep" aria-label="Sample" />
                                                                    )}
                                                                </p>
                                                                <p className="max-w-xs truncate text-xs text-muted-foreground" title={s.source_note ?? ''}>
                                                                    {s.source_note ?? s.description}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-3 py-3 whitespace-nowrap text-ink">{s.duration_minutes} min</td>
                                                    <td className="px-3 py-3 whitespace-nowrap text-ink">
                                                        {s.price != null ? `${formatINR(s.price)}${s.price_suffix ? ` ${s.price_suffix}` : ''}` : <span className="text-muted-foreground">On consultation</span>}
                                                    </td>
                                                    <td className="px-3 py-3 text-center">
                                                        <Switch checked={s.is_active} onChange={() => toggle(s, 'is_active')} label={`Show ${s.name} on website`} />
                                                    </td>
                                                    <td className="px-3 py-3 text-center">
                                                        <Switch checked={s.is_bookable} onChange={() => toggle(s, 'is_bookable')} label={`Allow online booking for ${s.name}`} />
                                                    </td>
                                                    <td className="px-3 py-3 text-center">
                                                        <Switch checked={s.is_featured} onChange={() => toggle(s, 'is_featured')} label={`Feature ${s.name} on homepage`} />
                                                    </td>
                                                    <td className="px-5 py-3 text-right whitespace-nowrap">
                                                        <Btn size="sm" variant="ghost" onClick={() => setEditing(s)} aria-label={`Edit ${s.name}`}>
                                                            <Pencil className="size-3.5" />
                                                        </Btn>
                                                        <Btn
                                                            size="sm"
                                                            variant="ghost"
                                                            aria-label={`Delete ${s.name}`}
                                                            onClick={() => confirm(`Remove ${s.name}? Past bookings keep the service name.`) && router.delete(route('admin.services.destroy', s.id), { preserveScroll: true })}
                                                        >
                                                            <Trash2 className="size-3.5 text-rose-600" />
                                                        </Btn>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <p className="px-5 py-4 text-sm text-muted-foreground">No services in this category yet.</p>
                            )}
                        </Panel>
                    );
                })}
            </div>
            {editing && <ServiceDialog service={editing === 'new' ? null : editing} categories={categories} onClose={() => setEditing(null)} />}
            {catEditing && <CategoryDialog category={catEditing === 'new' ? null : catEditing} onClose={() => setCatEditing(null)} />}
        </AppLayout>
    );
}

function ServiceDialog({ service, categories, onClose }: { service: Service | null; categories: Category[]; onClose: () => void }) {
    const form = useForm({
        service_category_id: service?.service_category_id ?? categories[0]?.id ?? 0,
        name: service?.name ?? '',
        description: service?.description ?? '',
        duration_minutes: service?.duration_minutes ?? 60,
        price: service?.price ?? ('' as number | ''),
        price_suffix: service?.price_suffix ?? '',
        content_status: service?.content_status ?? 'verified',
        is_active: service?.is_active ?? true,
        is_bookable: service?.is_bookable ?? true,
        is_featured: service?.is_featured ?? false,
        sort_order: service?.sort_order ?? 0,
        image: null as File | null,
        remove_image: false as boolean,
    });
    const [preview, setPreview] = useState<string | null>(service?.image_path ?? null);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((d) => ({
            ...d,
            price: d.price === '' ? '' : d.price,
            is_active: d.is_active ? 1 : 0,
            is_bookable: d.is_bookable ? 1 : 0,
            is_featured: d.is_featured ? 1 : 0,
            remove_image: d.remove_image ? 1 : 0,
        }));
        const opts = { forceFormData: true, preserveScroll: true, onSuccess: onClose };
        if (service) form.post(route('admin.services.update', service.id), opts);
        else form.post(route('admin.services.store'), opts);
    };

    return (
        <Dialog open onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{service ? `Edit ${service.name}` : 'Add service'}</DialogTitle>
                    <DialogDescription>Leave the price empty to show “Price on consultation”.</DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Name" error={form.errors.name} className="sm:col-span-2">
                        <input className={inputClass} value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
                    </Field>
                    <Field label="Category" error={form.errors.service_category_id}>
                        <select className={inputClass} value={form.data.service_category_id} onChange={(e) => form.setData('service_category_id', Number(e.target.value))}>
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Content status" error={form.errors.content_status} hint="Use “Sample” until the owner approves the details.">
                        <select className={inputClass} value={form.data.content_status} onChange={(e) => form.setData('content_status', e.target.value as 'verified' | 'sample')}>
                            <option value="verified">Verified</option>
                            <option value="sample">Sample (awaiting confirmation)</option>
                        </select>
                    </Field>
                    <Field label="Description" error={form.errors.description} className="sm:col-span-2">
                        <textarea className={`${inputClass} min-h-20`} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                    </Field>
                    <Field label="Duration (minutes)" error={form.errors.duration_minutes} hint="Used to block booking slots.">
                        <input type="number" min={5} step={5} className={inputClass} value={form.data.duration_minutes} onChange={(e) => form.setData('duration_minutes', Number(e.target.value))} required />
                    </Field>
                    <div className="grid grid-cols-2 gap-2">
                        <Field label="Price (₹)" error={form.errors.price}>
                            <input type="number" min={0} className={inputClass} value={form.data.price} onChange={(e) => form.setData('price', e.target.value === '' ? '' : Number(e.target.value))} />
                        </Field>
                        <Field label="Suffix" error={form.errors.price_suffix}>
                            <input className={inputClass} value={form.data.price_suffix} onChange={(e) => form.setData('price_suffix', e.target.value)} placeholder="onwards" />
                        </Field>
                    </div>
                    <Field label="Photo" error={form.errors.image} className="sm:col-span-2" hint="JPG, PNG or WebP, up to 4 MB. Use photos you own or have permission to use.">
                        <div className="flex items-center gap-4">
                            {preview ? (
                                <img src={preview} alt="" className="size-20 rounded-xl object-cover" />
                            ) : (
                                <span className="grid size-20 place-items-center rounded-xl bg-muted">
                                    <ImagePlus className="size-6 text-muted-foreground" />
                                </span>
                            )}
                            <div className="space-y-2">
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    className="text-sm"
                                    onChange={(e) => {
                                        const f = e.target.files?.[0] ?? null;
                                        form.setData((d) => ({ ...d, image: f, remove_image: false }));
                                        setPreview(f ? URL.createObjectURL(f) : (service?.image_path ?? null));
                                    }}
                                />
                                {preview && (
                                    <button
                                        type="button"
                                        className="block text-xs text-rose-700 hover:underline"
                                        onClick={() => {
                                            form.setData((d) => ({ ...d, image: null, remove_image: true }));
                                            setPreview(null);
                                        }}
                                    >
                                        Remove photo
                                    </button>
                                )}
                            </div>
                        </div>
                    </Field>
                    <div className="flex flex-wrap gap-5 text-sm sm:col-span-2">
                        {(
                            [
                                ['is_active', 'Show on website'],
                                ['is_bookable', 'Bookable online'],
                                ['is_featured', 'Feature on homepage'],
                            ] as const
                        ).map(([k, label]) => (
                            <label key={k} className="flex items-center gap-2">
                                <Switch checked={form.data[k]} onChange={(v) => form.setData(k, v)} label={label} /> {label}
                            </label>
                        ))}
                    </div>
                    <div className="flex justify-end gap-2 sm:col-span-2">
                        <Btn type="button" variant="ghost" onClick={onClose}>
                            Cancel
                        </Btn>
                        <Btn type="submit" disabled={form.processing}>
                            {service ? 'Save changes' : 'Add service'}
                        </Btn>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function CategoryDialog({ category, onClose }: { category: Category | null; onClose: () => void }) {
    const form = useForm({ name: category?.name ?? '', description: category?.description ?? '', sort_order: category?.sort_order ?? 0 });
    const submit = (e: FormEvent) => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: onClose };
        if (category) form.put(route('admin.categories.update', category.id), opts);
        else form.post(route('admin.categories.store'), opts);
    };
    return (
        <Dialog open onOpenChange={(o) => !o && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{category ? 'Edit category' : 'New category'}</DialogTitle>
                    <DialogDescription>Categories group services on the rate card.</DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <Field label="Name" error={form.errors.name}>
                        <input className={inputClass} value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
                    </Field>
                    <Field label="Description" error={form.errors.description}>
                        <input className={inputClass} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                    </Field>
                    <Field label="Display order" error={form.errors.sort_order}>
                        <input type="number" min={0} className={inputClass} value={form.data.sort_order} onChange={(e) => form.setData('sort_order', Number(e.target.value))} />
                    </Field>
                    <div className="flex justify-between gap-2">
                        {category ? (
                            <Btn
                                type="button"
                                variant="danger"
                                onClick={() => router.delete(route('admin.categories.destroy', category.id), { preserveScroll: true, onSuccess: onClose })}
                                disabled={category.services_count > 0}
                                title={category.services_count ? 'Move its services first' : undefined}
                            >
                                <Trash2 className="size-4" /> Delete
                            </Btn>
                        ) : (
                            <span />
                        )}
                        <div className="flex gap-2">
                            <Btn type="button" variant="ghost" onClick={onClose}>
                                Cancel
                            </Btn>
                            <Btn type="submit" disabled={form.processing}>
                                Save
                            </Btn>
                        </div>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
