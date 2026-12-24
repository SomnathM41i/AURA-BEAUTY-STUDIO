import { Head, Link, router } from '@inertiajs/react';
import { Download, Plus, Search, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { btnLinkClass, EmptyState, inputClass, PageHeader, Pagination, Panel, StatCard } from '@/components/admin/ui';
import AppLayout from '@/layouts/app-layout';
import { fmtDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Customer, Paginated } from '@/types';
import { BellRing, Repeat } from 'lucide-react';

interface Props {
    customers: Paginated<Customer>;
    filters: { search?: string; consent?: string; sort?: string };
    totals: { all: number; marketing: number; repeat: number };
}

export default function CustomersIndex({ customers, filters, totals }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const apply = (next: Partial<Props['filters']>) => {
        const params: Record<string, string> = {};
        Object.entries({ ...filters, ...next }).forEach(([k, v]) => v && (params[k] = v));
        router.get(route('admin.customers.index'), params, { preserveState: true, preserveScroll: true, replace: true });
    };

    useEffect(() => {
        if (search === (filters.search ?? '')) return;
        const t = setTimeout(() => apply({ search }), 350);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    return (
        <AppLayout breadcrumbs={[{ title: 'Customers', href: route('admin.customers.index') }]}>
            <Head title="Customers" />
            <div className="space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Customers"
                    description="Every booking adds or updates a customer record automatically."
                    actions={
                        <>
                            <a href={route('admin.customers.export')} className={btnLinkClass()} title="Requires password confirmation">
                                <Download className="size-4" /> Export CSV
                            </a>
                            <Link href={route('admin.customers.create')} className={btnLinkClass('primary')}>
                                <Plus className="size-4" /> Add customer
                            </Link>
                        </>
                    }
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <StatCard label="Total customers" value={totals.all} icon={Users} />
                    <StatCard label="Repeat customers" value={totals.repeat} hint="2 or more bookings" icon={Repeat} tone="teal" />
                    <StatCard label="Opted in to offers" value={totals.marketing} hint="Can receive promotions" icon={BellRing} />
                </div>

                <div className="flex flex-col gap-2 md:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <input className={cn(inputClass, 'pl-9')} placeholder="Search name, mobile or email…" value={search} onChange={(e) => setSearch(e.target.value)} />
                    </div>
                    <select className={cn(inputClass, 'md:w-56')} value={filters.consent ?? ''} onChange={(e) => apply({ consent: e.target.value })} aria-label="Consent filter">
                        <option value="">All customers</option>
                        <option value="updates">WhatsApp updates opted in</option>
                        <option value="marketing">Offers opted in</option>
                        <option value="opted_out">Opted out of WhatsApp</option>
                    </select>
                    <select className={cn(inputClass, 'md:w-44')} value={filters.sort ?? 'recent'} onChange={(e) => apply({ sort: e.target.value })} aria-label="Sort">
                        <option value="recent">Newest first</option>
                        <option value="name">Name A–Z</option>
                        <option value="visits">Most visits</option>
                    </select>
                </div>

                <Panel bodyClassName="p-0">
                    {customers.data.length ? (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-border text-left text-xs text-muted-foreground">
                                            <th className="px-5 py-3 font-normal">Customer</th>
                                            <th className="hidden px-3 py-3 font-normal md:table-cell">Mobile</th>
                                            <th className="px-3 py-3 text-right font-normal">Visits</th>
                                            <th className="hidden px-3 py-3 font-normal sm:table-cell">Last visit</th>
                                            <th className="hidden px-5 py-3 font-normal lg:table-cell">Consent</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {customers.data.map((c) => (
                                            <tr key={c.id} onClick={() => router.visit(route('admin.customers.show', c.id))} className="cursor-pointer hover:bg-muted/40">
                                                <td className="px-5 py-3">
                                                    <div className="flex items-center gap-3">
                                                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blush font-display text-sm text-gold-deep">{c.name.charAt(0)}</span>
                                                        <div className="min-w-0">
                                                            <p className="truncate font-medium text-ink">{c.name}</p>
                                                            <p className="truncate text-xs text-muted-foreground md:hidden">{c.phone_display}</p>
                                                            {c.email && <p className="hidden truncate text-xs text-muted-foreground md:block">{c.email}</p>}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="hidden px-3 py-3 text-ink md:table-cell">{c.phone_display}</td>
                                                <td className="px-3 py-3 text-right tabular-nums">
                                                    {c.total_visits}
                                                    <span className="text-xs text-muted-foreground"> / {c.total_bookings}</span>
                                                </td>
                                                <td className="hidden px-3 py-3 text-muted-foreground sm:table-cell">{c.last_visit ? fmtDate(c.last_visit, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
                                                <td className="hidden px-5 py-3 lg:table-cell">
                                                    <div className="flex gap-1.5">
                                                        {c.whatsapp_opted_out_at ? (
                                                            <Pill tone="rose">Opted out</Pill>
                                                        ) : (
                                                            <>
                                                                {c.whatsapp_updates_consent && <Pill tone="teal">Updates</Pill>}
                                                                {c.marketing_consent && <Pill tone="gold">Offers</Pill>}
                                                                {!c.whatsapp_updates_consent && !c.marketing_consent && <span className="text-xs text-muted-foreground">None</span>}
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <Pagination page={customers} />
                        </>
                    ) : (
                        <EmptyState icon={Users} title="No customers found" />
                    )}
                </Panel>
                <p className="text-xs text-muted-foreground">Visits = completed appointments / all bookings. Exports require you to re-enter your password and are recorded in the activity log.</p>
            </div>
        </AppLayout>
    );
}

export function Pill({ tone, children }: { tone: 'teal' | 'gold' | 'rose'; children: React.ReactNode }) {
    const t = { teal: 'bg-teal-50 text-teal-800 ring-teal-200', gold: 'bg-cream text-gold-deep ring-gold/30', rose: 'bg-rose-50 text-rose-700 ring-rose-200' }[tone];
    return <span className={`rounded-full px-2 py-0.5 text-[0.7rem] ring-1 ring-inset ${t}`}>{children}</span>;
}
