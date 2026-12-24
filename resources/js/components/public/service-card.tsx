import { Link } from '@inertiajs/react';
import { ArrowUpRight, Clock } from 'lucide-react';
import { durationLabel, formatINR, priceLabel } from '@/lib/format';
import type { PublicService } from '@/types';

export function PriceTag({ service, className = '' }: { service: PublicService; className?: string }) {
    if (service.promo_price != null && service.price != null) {
        return (
            <span className={className}>
                <span className="font-medium text-ink">{formatINR(service.promo_price)}</span>{' '}
                <s className="text-taupe">{formatINR(service.price)}</s>
                {service.price_suffix && <span className="text-taupe"> {service.price_suffix}</span>}
            </span>
        );
    }
    return <span className={`${service.price == null ? 'text-taupe italic' : 'font-medium text-ink'} ${className}`}>{priceLabel(service)}</span>;
}

export function SampleBadge() {
    return (
        <span className="inline-flex items-center rounded-full bg-cream px-2.5 py-0.5 text-[0.65rem] font-medium tracking-wide text-gold-deep ring-1 ring-gold/25" title="Sample content: awaiting confirmation from the salon owner">
            Awaiting confirmation
        </span>
    );
}

export function ServiceCard({ service, index = 0 }: { service: PublicService; index?: number }) {
    return (
        <article className="group reveal flex flex-col" style={{ animationDelay: `${index * 70}ms` }}>
            <Link href={route('booking.create', { service: service.slug })} className="relative block overflow-hidden rounded-t-[999px] rounded-b-2xl bg-cream">
                {service.image ? (
                    <img src={service.image} alt={service.name} loading="lazy" className="aspect-[4/5] w-full object-cover transition duration-[1.2s] ease-out group-hover:scale-[1.04]" />
                ) : (
                    <div className="slats grid aspect-[4/5] place-items-center bg-blush">
                        <span className="font-display text-5xl tracking-[0.2em] text-gold/60">A</span>
                    </div>
                )}
                {service.promotion && (
                    <span className="absolute top-6 left-1/2 -translate-x-1/2 rounded-full bg-ink px-3 py-1 text-[0.65rem] font-medium tracking-[0.2em] text-gold-light uppercase">
                        {service.promotion.discount_percent}% off
                    </span>
                )}
            </Link>
            <div className="flex flex-1 flex-col px-1 pt-5">
                <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-lg leading-snug tracking-[0.04em]">{service.name}</h3>
                    <Link href={route('booking.create', { service: service.slug })} className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full border border-line transition group-hover:border-gold group-hover:bg-gold group-hover:text-white" aria-label={`Book ${service.name}`}>
                        <ArrowUpRight className="size-4" />
                    </Link>
                </div>
                {service.description && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-cocoa">{service.description}</p>}
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-4 text-sm">
                    <PriceTag service={service} />
                    <span className="flex items-center gap-1.5 text-taupe">
                        <Clock className="size-3.5" /> approx. {durationLabel(service.duration_minutes)}
                    </span>
                    {service.is_sample && <SampleBadge />}
                </div>
            </div>
        </article>
    );
}
