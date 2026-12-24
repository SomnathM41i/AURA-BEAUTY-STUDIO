import { useForm } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';
import type { FormEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { isoDate } from '@/lib/format';
import { SlotPicker } from './slot-picker';
import { Btn, Field, inputClass } from './ui';

export interface ServiceOption {
    id: number;
    name: string;
    duration_minutes: number;
    price: number | null;
    is_active: boolean;
}

export function NewBookingDialog({ open, onClose, services, customer }: { open: boolean; onClose: () => void; services: ServiceOption[]; customer?: { id: number; name: string } }) {
    const form = useForm({
        service_id: '' as number | '',
        date: isoDate(new Date()),
        time: '',
        customer_id: customer?.id ?? ('' as number | ''),
        name: '',
        phone: '',
        email: '',
        notes: '',
        source: 'phone',
        whatsapp_updates_consent: false as boolean,
        confirm_now: true as boolean,
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('admin.appointments.store'), { onSuccess: () => { form.reset(); onClose(); } });
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>New booking</DialogTitle>
                    <DialogDescription>For bookings taken by phone, Instagram DM, WhatsApp or walk-in.</DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
                    <Field label="Service" error={form.errors.service_id} className="sm:col-span-2">
                        <select className={inputClass} value={form.data.service_id} onChange={(e) => form.setData((d) => ({ ...d, service_id: Number(e.target.value), time: '' }))} required>
                            <option value="">Choose a service…</option>
                            {services.filter((s) => s.is_active).map((s) => (
                                <option key={s.id} value={s.id}>{s.name} · {s.duration_minutes} min</option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Date & time" error={form.errors.time ?? form.errors.date} className="sm:col-span-2">
                        {form.data.service_id ? (
                            <SlotPicker serviceId={Number(form.data.service_id)} date={form.data.date} time={form.data.time} onChange={(v) => form.setData((d) => ({ ...d, ...v }))} />
                        ) : (
                            <p className="text-sm text-muted-foreground">Choose a service first.</p>
                        )}
                    </Field>
                    {customer ? (
                        <p className="text-sm sm:col-span-2">Customer: <strong>{customer.name}</strong></p>
                    ) : (
                        <>
                            <Field label="Customer name" error={form.errors.name}>
                                <input className={inputClass} value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
                            </Field>
                            <Field label="Mobile number" error={form.errors.phone} hint="Existing customers are matched by number.">
                                <input className={inputClass} type="tel" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} placeholder="98XXXXXXXX" required />
                            </Field>
                        </>
                    )}
                    <Field label="Booked via">
                        <select className={inputClass} value={form.data.source} onChange={(e) => form.setData('source', e.target.value)}>
                            <option value="phone">Phone call</option>
                            <option value="whatsapp">WhatsApp</option>
                            <option value="instagram">Instagram DM</option>
                            <option value="walk_in">Walk-in</option>
                        </select>
                    </Field>
                    <Field label="Notes">
                        <input className={inputClass} value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                    </Field>
                    <div className="space-y-2 text-sm sm:col-span-2">
                        <label className="flex items-center gap-2">
                            <input type="checkbox" checked={form.data.confirm_now} onChange={(e) => form.setData('confirm_now', e.target.checked)} /> Mark as confirmed now
                        </label>
                        <label className="flex items-center gap-2">
                            <input type="checkbox" checked={form.data.whatsapp_updates_consent} onChange={(e) => form.setData('whatsapp_updates_consent', e.target.checked)} /> Customer agreed to WhatsApp updates & reminders
                        </label>
                    </div>
                    {(form.errors as Record<string, string>).status && <p className="text-sm text-destructive sm:col-span-2">{(form.errors as Record<string, string>).status}</p>}
                    <div className="flex justify-end gap-2 sm:col-span-2">
                        <Btn type="button" variant="ghost" onClick={onClose}>Cancel</Btn>
                        <Btn type="submit" disabled={form.processing || !form.data.time}>
                            {form.processing && <Loader2 className="size-4 animate-spin" />} Create booking
                        </Btn>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
