import { Head, Link, router } from '@inertiajs/react';
import { CalendarDays, CalendarRange, Plus, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NewBookingDialog, type ServiceOption } from '@/components/admin/new-booking-dialog';
import { Btn, btnLinkClass, EmptyState, inputClass, PageHeader, Pagination, Panel, StatusBadge } from '@/components/admin/ui';
import AppLayout from '@/layouts/app-layout';
import { fmtDate, fmtTime, SOURCE_LABEL, STATUS_META } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Appointment, AppointmentStatus, Paginated } from '@/types';

interface Props {
    appointments: Paginated<Appointment>;
    filters: { status?: string; search?: string; from?: string; to?: string; service_id?: number };
    counts: Record<AppointmentStatus, number>;
    services: ServiceOption[];
}

const TABS: { key: string; label: string }[] = [
    { key: '', label: 'All' },
    { key: 'upcoming', label: 'Upcoming' },
    { key: 'pending', label: 'Pending' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
    { key: 'no_show', label: 'No-show' },
];

export default function AppointmentsIndex({ appointments, filters, counts, services }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [creating, setCreating] = useState(false);

    useEffect(() => {
        if (new URLSearchParams(window.location.search).get('new')) setCreating(true);
    }, []);

    const apply = (next: Partial<Props['filters']>) => {
        const params = { ...filters, ...next };
        Object.keys(params).forEach((k) => {
            const v = params[k as keyof typeof params];
            if (v === '' || v == null) delete params[k as keyof typeof params];
        });
        router.get(route('admin.appointments.index'), params, { preserveState: true, preserveScroll: true, replace: true });
    };

    useEffect(() => {
        if (search === (filters.search ?? '')) return;
        const t = setTimeout(() => apply({ search }), 350);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    const hasFilters = !!(filters.search || filters.from || filters.to || filters.service_id);

    return (
        <AppLayout breadcrumbs={[{ title: 'Appointments', href: route('admin.appointments.index') }]}>
            <Head title="Appointments" />
            <div className="space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Appointments"
                    description="Review requests, confirm bookings and keep the day running smoothly."
                    actions={
                        <>
                            <Link href={route('admin.appointments.calendar')} className={btnLinkClass()}>
                                <CalendarRange className="size-4" /> Calendar
                            </Link>
                            <Btn onClick={() => setCreating(true)}>
                                <Plus className="size-4" /> New booking
                            </Btn>
                        </>
                    }
                />

                <div className="flex gap-1 overflow-x-auto border-b border-border [scrollbar-width:none]">
                    {TABS.map((t) => {
                        const active = (filters.status ?? '') === t.key;
                        const count = t.key && t.key !== 'upcoming' ? counts[t.key as AppointmentStatus] : null;
                        return (
                            <button
                                key={t.key}
                                type="button"
                                onClick={() => apply({ status: t.key })}
                                className={cn('-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm transition', active ? 'border-gold font-medium text-ink' : 'border-transparent text-muted-foreground hover:text-ink')}
                            >
                                {t.label}
                                {count != null && <span className={cn('rounded-full px-1.5 text-[0.7rem]', t.key === 'pending' && count > 0 ? 'bg-amber-100 text-amber-800' : 'bg-muted')}>{count}</span>}
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-col gap-2 md:flex-row md:items-center">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <input className={cn(inputClass, 'pl-9')} placeholder="Search name, mobile, service or reference…" value={search} onChange={(e) => setSearch(e.target.value)} />
                    </div>
                    <select className={cn(inputClass, 'md:w-52')} value={filters.service_id ?? ''} onChange={(e) => apply({ service_id: e.target.value ? Number(e.target.value) : undefined })} aria-label="Service">
                        <option value="">All services</option>
                        {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                    <input type="date" className={cn(inputClass, 'md:w-40')} value={filters.from ?? ''} onChange={(e) => apply({ from: e.target.value })} aria-label="From date" />
                    <input type="date" className={cn(inputClass, 'md:w-40')} value={filters.to ?? ''} onChange={(e) => apply({ to: e.target.value })} aria-label="To date" />
                    {hasFilters && (
                        <Btn variant="ghost" onClick={() => { setSearch(''); router.get(route('admin.appointments.index'), filters.status ? { status: filters.status } : {}); }}>
                            <X className="size-4" /> Clear
                        </Btn>
                    )}
                </div>

                <Panel bodyClassName="p-0">
                    {appointments.data.length ? (
                        <>
                            {/* Desktop table */}
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-border text-left text-xs text-muted-foreground">
                                            <th className="px-5 py-3 font-normal">When</th>
                                            <th className="px-3 py-3 font-normal">Customer</th>
                                            <th className="px-3 py-3 font-normal">Service</th>
                                            <th className="px-3 py-3 font-normal">Source</th>
                                            <th className="px-3 py-3 font-normal">Reference</th>
                                            <th className="px-5 py-3 text-right font-normal">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {appointments.data.map((a) => (
                                            <tr key={a.id} onClick={() => router.visit(route('admin.appointments.show', a.id))} className="cursor-pointer transition hover:bg-muted/40">
                                                <td className="px-5 py-3">
                                                    <p className="font-medium text-ink">{fmtDate(a.starts_at)}</p>
                                                    <p className="text-xs text-muted-foreground">{fmtTime(a.starts_at)} · {a.duration_minutes} min</p>
                                                </td>
                                                <td className="px-3 py-3">
                                                    <p className="text-ink">{a.customer?.name}</p>
                                                    <p className="text-xs text-muted-foreground">{a.customer?.phone_display}</p>
                                                </td>
                                                <td className="px-3 py-3 text-ink">{a.service_name}</td>
                                                <td className="px-3 py-3 text-muted-foreground">{SOURCE_LABEL[a.source] ?? a.source}</td>
                                                <td className="px-3 py-3 font-mono text-xs text-muted-foreground">{a.reference}</td>
                                                <td className="px-5 py-3 text-right">
                                                    <StatusBadge status={a.status} />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            {/* Mobile cards */}
                            <ul className="divide-y divide-border md:hidden">
                                {appointments.data.map((a) => (
                                    <li key={a.id}>
                                        <Link href={route('admin.appointments.show', a.id)} className="flex items-start justify-between gap-3 px-4 py-3.5">
                                            <div className="min-w-0">
                                                <p className="truncate font-medium text-ink">{a.customer?.name}</p>
                                                <p className="truncate text-xs text-muted-foreground">{a.service_name}</p>
                                                <p className="mt-1 text-xs text-ink">{fmtDate(a.starts_at)} · {fmtTime(a.starts_at)}</p>
                                            </div>
                                            <StatusBadge status={a.status} />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                            <Pagination page={appointments} />
                        </>
                    ) : (
                        <EmptyState icon={CalendarDays} title="No appointments found">
                            {filters.status ? `No ${STATUS_META[filters.status as AppointmentStatus]?.label.toLowerCase() ?? ''} appointments match.` : 'Try changing the filters.'}
                        </EmptyState>
                    )}
                </Panel>
            </div>
            <NewBookingDialog open={creating} onClose={() => setCreating(false)} services={services} />
        </AppLayout>
    );
}
