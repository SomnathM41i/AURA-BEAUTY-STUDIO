import { Head, router, useForm } from '@inertiajs/react';
import { ExternalLink, Trash2, Upload } from 'lucide-react';
import type { FormEvent } from 'react';
import { Btn, Field, inputClass, PageHeader, Panel, Switch } from '@/components/admin/ui';
import AppLayout from '@/layouts/app-layout';

interface Image {
    id: number;
    title: string;
    category: string;
    image_path: string;
    source_url: string | null;
    source_note: string | null;
    is_published: boolean;
    sort_order: number;
}

export default function GalleryAdmin({ images, categories }: { images: Image[]; categories: string[] }) {
    const form = useForm({ title: '', category: categories[0], image: null as File | null, source_note: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('admin.gallery.store'), { forceFormData: true, preserveScroll: true, onSuccess: () => form.reset() });
    };

    const update = (img: Image, data: Record<string, string | boolean>) => router.patch(route('admin.gallery.update', img.id), data, { preserveScroll: true });

    return (
        <AppLayout breadcrumbs={[{ title: 'Gallery', href: route('admin.gallery.index') }]}>
            <Head title="Gallery" />
            <div className="space-y-5 p-4 md:p-6">
                <PageHeader title="Gallery" description="Photos shown on the website gallery and homepage. Only publish photos the salon owns or has permission to use." />
                <Panel title="Add a photo">
                    <form onSubmit={submit} className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_200px_1fr_auto] md:items-end">
                        <Field label="Title" error={form.errors.title}>
                            <input className={inputClass} value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} required />
                        </Field>
                        <Field label="Category" error={form.errors.category}>
                            <select className={inputClass} value={form.data.category} onChange={(e) => form.setData('category', e.target.value)}>
                                {categories.map((c) => (
                                    <option key={c}>{c}</option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Photo" error={form.errors.image}>
                            <input type="file" accept="image/jpeg,image/png,image/webp" className="text-sm" onChange={(e) => form.setData('image', e.target.files?.[0] ?? null)} required />
                        </Field>
                        <Btn type="submit" disabled={form.processing}>
                            <Upload className="size-4" /> Upload
                        </Btn>
                    </form>
                </Panel>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                    {images.map((img) => (
                        <div key={img.id} className={`overflow-hidden rounded-2xl border border-border bg-card ${img.is_published ? '' : 'opacity-60'}`}>
                            <img src={img.image_path} alt={img.title} className="aspect-[4/5] w-full object-cover" loading="lazy" />
                            <div className="space-y-2 p-3">
                                <input
                                    className="w-full truncate rounded border-0 bg-transparent p-0 text-sm font-medium text-ink focus:ring-1 focus:ring-gold/30"
                                    defaultValue={img.title}
                                    onBlur={(e) => e.target.value !== img.title && update(img, { title: e.target.value })}
                                    aria-label="Photo title"
                                />
                                <select className="w-full rounded-md border border-border bg-white px-2 py-1 text-xs" value={img.category} onChange={(e) => update(img, { category: e.target.value })} aria-label="Category">
                                    {categories.map((c) => (
                                        <option key={c}>{c}</option>
                                    ))}
                                </select>
                                <div className="flex items-center justify-between">
                                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <Switch checked={img.is_published} label="Published" onChange={(v) => update(img, { is_published: v })} /> Live
                                    </span>
                                    <div className="flex items-center gap-1">
                                        {img.source_url && (
                                            <a href={img.source_url} target="_blank" rel="noopener" className="rounded p-1 text-muted-foreground hover:text-ink" title={img.source_note ?? 'Source'}>
                                                <ExternalLink className="size-3.5" />
                                            </a>
                                        )}
                                        <button
                                            type="button"
                                            className="rounded p-1 text-rose-600 hover:bg-rose-50"
                                            aria-label="Delete photo"
                                            onClick={() => confirm('Remove this photo?') && router.delete(route('admin.gallery.destroy', img.id), { preserveScroll: true })}
                                        >
                                            <Trash2 className="size-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}
