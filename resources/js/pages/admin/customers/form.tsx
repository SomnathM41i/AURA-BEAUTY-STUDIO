import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Btn, Field, inputClass, PageHeader, Panel } from '@/components/admin/ui';
import AppLayout from '@/layouts/app-layout';
import type { Customer } from '@/types';

export default function CustomerForm({ customer }: { customer: Customer | null }) {
    const editing = !!customer;
    const form = useForm({
        name: customer?.name ?? '',
        phone: customer ? customer.phone.replace(/^91/, '') : '',
        email: customer?.email ?? '',
        notes: customer?.notes ?? '',
        whatsapp_updates_consent: customer?.whatsapp_updates_consent ?? false,
        marketing_consent: customer?.marketing_consent ?? false,
        whatsapp_opted_out: !!customer?.whatsapp_opted_out_at,
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (editing) form.put(route('admin.customers.update', customer!.id));
        else form.post(route('admin.customers.store'));
    };

    const title = editing ? `Edit ${customer!.name}` : 'Add customer';

    return (
        <AppLayout breadcrumbs={[{ title: 'Customers', href: route('admin.customers.index') }, { title: editing ? customer!.name : 'New', href: '#' }]}>
            <Head title={title} />
            <form onSubmit={submit} className="mx-auto max-w-2xl space-y-5 p-4 md:p-6">
                <PageHeader title={title} description="Only record consent the customer has actually given." />
                <Panel>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Field label="Full name" error={form.errors.name} className="sm:col-span-2">
                            <input className={inputClass} value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
                        </Field>
                        <Field label="Mobile number" error={form.errors.phone}>
                            <input className={inputClass} type="tel" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} placeholder="98XXXXXXXX" required />
                        </Field>
                        <Field label="Email" error={form.errors.email}>
                            <input className={inputClass} type="email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />
                        </Field>
                        <Field label="Notes" error={form.errors.notes} className="sm:col-span-2" hint="Preferences, allergies, colour formulas. Staff only.">
                            <textarea className={`${inputClass} min-h-28`} value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                        </Field>
                    </div>
                </Panel>
                <Panel title="Consent">
                    <div className="space-y-3 text-sm">
                        <label className="flex items-start gap-3">
                            <input type="checkbox" className="mt-1" checked={form.data.whatsapp_updates_consent} onChange={(e) => form.setData('whatsapp_updates_consent', e.target.checked)} />
                            <span>Agreed to WhatsApp booking updates & reminders</span>
                        </label>
                        <label className="flex items-start gap-3">
                            <input type="checkbox" className="mt-1" checked={form.data.marketing_consent} onChange={(e) => form.setData('marketing_consent', e.target.checked)} />
                            <span>Agreed to receive offers & promotions</span>
                        </label>
                        {editing && (
                            <label className="flex items-start gap-3 rounded-lg bg-rose-50 p-3">
                                <input type="checkbox" className="mt-1" checked={form.data.whatsapp_opted_out} onChange={(e) => form.setData('whatsapp_opted_out', e.target.checked)} />
                                <span>
                                    <strong>Opted out</strong> (e.g. replied STOP). Blocks all WhatsApp messages to this customer.
                                </span>
                            </label>
                        )}
                    </div>
                </Panel>
                <div className="flex justify-end gap-2">
                    <Link href={editing ? route('admin.customers.show', customer!.id) : route('admin.customers.index')} className="rounded-lg px-4 py-2 text-sm text-cocoa hover:bg-muted">
                        Cancel
                    </Link>
                    <Btn type="submit" disabled={form.processing}>
                        {editing ? 'Save changes' : 'Add customer'}
                    </Btn>
                </div>
            </form>
        </AppLayout>
    );
}
