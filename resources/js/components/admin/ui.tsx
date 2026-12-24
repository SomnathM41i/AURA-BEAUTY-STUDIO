import { Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { STATUS_META } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AppointmentStatus, Paginated } from '@/types';

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
    return (
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
                <h1 className="font-display text-2xl tracking-[0.04em] text-ink">{title}</h1>
                {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}

export function Panel({ title, description, actions, children, className, bodyClassName }: { title?: ReactNode; description?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
    return (
        <section className={cn('rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(43_33_28/0.04)]', className)}>
            {(title || actions) && (
                <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
                    <div>
                        {title && <h2 className="text-[0.95rem] font-medium text-ink">{title}</h2>}
                        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
                    </div>
                    {actions}
                </header>
            )}
            <div className={cn('p-5', bodyClassName)}>{children}</div>
        </section>
    );
}

export function StatCard({ label, value, hint, icon: Icon, href, tone = 'gold' }: { label: string; value: ReactNode; hint?: ReactNode; icon: LucideIcon; href?: string; tone?: 'gold' | 'teal' | 'amber' | 'ink' }) {
    const tones = {
        gold: 'bg-cream text-gold-deep',
        teal: 'bg-mint text-teal',
        amber: 'bg-amber-50 text-amber-700',
        ink: 'bg-ink text-gold-light',
    };
    const body = (
        <div className="flex h-full items-start justify-between gap-3 rounded-2xl border border-border bg-card p-5 transition hover:border-gold/50 hover:shadow-md hover:shadow-gold/5">
            <div>
                <p className="text-xs tracking-wide text-muted-foreground">{label}</p>
                <p className="mt-2 font-display text-3xl text-ink tabular-nums">{value}</p>
                {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
            </div>
            <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', tones[tone])}>
                <Icon className="size-5" />
            </span>
        </div>
    );
    return href ? <Link href={href} className="block h-full">{body}</Link> : body;
}

export function StatusBadge({ status, className }: { status: AppointmentStatus; className?: string }) {
    const m = STATUS_META[status];
    return (
        <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset', m.className, className)}>
            <span className={cn('size-1.5 rounded-full', m.dot)} />
            {m.label}
        </span>
    );
}

export function DemoTag() {
    return <span className="rounded bg-cream px-1.5 py-0.5 text-[0.6rem] font-medium tracking-wider text-gold-deep uppercase ring-1 ring-gold/20">Demo</span>;
}

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
    return (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-cream text-gold-deep">
                <Icon className="size-5" />
            </span>
            <p className="mt-4 font-medium text-ink">{title}</p>
            {children && <div className="mt-1 max-w-sm text-sm text-muted-foreground">{children}</div>}
        </div>
    );
}

export function Pagination({ page }: { page: Paginated<unknown> }) {
    if (page.last_page <= 1) return null;
    return (
        <nav className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 text-sm" aria-label="Pagination">
            <p className="text-muted-foreground">
                {page.from}–{page.to} of {page.total}
            </p>
            <div className="flex flex-wrap gap-1">
                {page.links.map((l, i) => (
                    <Link
                        key={i}
                        href={l.url ?? '#'}
                        preserveScroll
                        preserveState
                        className={cn('min-w-9 rounded-lg px-2.5 py-1.5 text-center', l.active ? 'bg-ink text-ivory' : 'hover:bg-muted', !l.url && 'pointer-events-none opacity-40')}
                        dangerouslySetInnerHTML={{ __html: l.label }}
                    />
                ))}
            </div>
        </nav>
    );
}

export function Field({ label, error, hint, children, className }: { label: string; error?: string; hint?: ReactNode; children: ReactNode; className?: string }) {
    return (
        <label className={cn('block', className)}>
            <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
            {children}
            {hint && !error && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
            {error && <span className="mt-1 block text-xs text-destructive">{error}</span>}
        </label>
    );
}

export const inputClass =
    'w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-ink shadow-xs transition placeholder:text-muted-foreground focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none disabled:opacity-60';

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label?: string; disabled?: boolean }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className={cn('relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition disabled:opacity-50', checked ? 'bg-teal' : 'bg-stone-300')}
        >
            <span className={cn('inline-block size-4 rounded-full bg-white shadow transition', checked ? 'translate-x-4.5' : 'translate-x-0.5')} />
        </button>
    );
}

export function Btn({ variant = 'primary', size = 'md', className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'whatsapp' | 'gold'; size?: 'sm' | 'md' }) {
    const variants = {
        primary: 'bg-ink text-ivory hover:bg-cocoa',
        gold: 'bg-gold text-white hover:bg-gold-deep',
        outline: 'border border-input bg-white text-ink hover:border-gold hover:text-gold-deep',
        ghost: 'text-cocoa hover:bg-muted',
        danger: 'border border-rose-200 bg-white text-rose-700 hover:bg-rose-50',
        whatsapp: 'bg-[#1f7a4d] text-white hover:bg-[#17603c]',
    };
    return (
        <button
            className={cn(
                'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
                size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-4 py-2 text-sm',
                variants[variant],
                className,
            )}
            {...props}
        />
    );
}

export const btnLinkClass = (variant: 'primary' | 'outline' | 'whatsapp' = 'outline', size: 'sm' | 'md' = 'md') =>
    cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition',
        size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-4 py-2 text-sm',
        variant === 'primary' && 'bg-ink text-ivory hover:bg-cocoa',
        variant === 'outline' && 'border border-input bg-white text-ink hover:border-gold hover:text-gold-deep',
        variant === 'whatsapp' && 'bg-[#1f7a4d] text-white hover:bg-[#17603c]',
    );
