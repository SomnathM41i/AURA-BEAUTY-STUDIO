import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, CalendarHeart, Info } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Accent, PageHero, ReelTile } from '@/components/public/editorial';
import { WhatsAppIcon } from '@/components/public/whatsapp-icon';
import PublicLayout from '@/layouts/public-layout';
import { bookingMessage, durationLabel, fmtDate, formatINR, priceLabel, waLink } from '@/lib/format';
import type { CatalogCategory, PublicPromotion, PublicService, SharedData } from '@/types';

function Price({ s }: { s: PublicService }) {
    if (s.price == null) return <span className="font-serif text-lg text-taupe italic">on consultation</span>;
    if (s.promo_price != null && s.promo_price < s.price) {
        return (
            <span className="text-right">
                <span className="block font-serif text-lg text-gold-deep italic">{formatINR(s.promo_price)}{s.price_suffix ? ` ${s.price_suffix}` : ''}</span>
                <span className="block text-xs text-taupe line-through">{formatINR(s.price)}</span>
            </span>
        );
    }
    return <span className="font-serif text-lg text-gold-deep italic">{priceLabel(s)}</span>;
}

export default function Services({ catalog, promotions }: { catalog: CatalogCategory[]; promotions: PublicPromotion[] }) {
    const { salon } = usePage<SharedData>().props;
    const [active, setActive] = useState(catalog[0]?.slug);
    const total = catalog.reduce((n, c) => n + c.services.length, 0);

    useEffect(() => {
        const observer = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-40% 0px -55% 0px' });
        catalog.forEach((c) => {
            const el = document.getElementById(c.slug);
            if (el) observer.observe(el);
        });
        return () => observer.disconnect();
    }, [catalog]);

    return (
        <PublicLayout title="Services & Rate Card">
            <PageHero
                eyebrow="Services & prices"
                title={
                    <>
                        The <Accent>menu</Accent>
                    </>
                }
                intro={
                    <p>
                        {total} services across hair, skin, nails and makeup. Treatments marked “onwards” depend on hair length and condition, and the studio confirms the final price before it starts any work.
                    </p>
                }
                actions={
                    <>
                        <Link href={route('booking.create')} className="btn-gold !py-4 sm:!px-8">
                            <CalendarHeart className="size-4" /> Book an appointment
                        </Link>
                        <a href={waLink(salon.whatsapp_number, bookingMessage(salon.salon_name))} target="_blank" rel="noopener" className="btn-whatsapp !py-4 sm:!px-8">
                            <WhatsAppIcon className="size-4" /> Ask for a quote
                        </a>
                    </>
                }
                aside={
                    <div className="relative mx-auto flex max-w-[460px] items-start justify-center gap-5 lg:mr-0">
                        <ReelTile src="/images/ig/hair-colour.jpg" alt="Global colour with cherry-red highlights" label="Global colour" className="mt-14 w-[46%] -rotate-[3deg]" />
                        <ReelTile src="/images/ig/hair-botox-reel.jpg" alt="Hair Botox result" label="Hair Botox · ₹3,000+" className="w-[46%] rotate-[3deg]" style={{ animationDelay: '150ms' }} />
                    </div>
                }
            />

            {/* Category tabs */}
            <nav className="sticky top-18 z-20 border-b border-line bg-ivory/95 backdrop-blur-sm md:top-20" aria-label="Service categories">
                <div className="mx-auto flex max-w-7xl gap-7 overflow-x-auto px-5 [scrollbar-width:none] md:px-8">
                    {catalog.map((c) => (
                        <a
                            key={c.slug}
                            href={`#${c.slug}`}
                            className={`shrink-0 border-b-2 py-4 text-sm tracking-wide transition ${active === c.slug ? 'border-gold text-ink' : 'border-transparent text-taupe hover:text-ink'}`}
                        >
                            {c.name}
                            <span className="ml-1.5 text-xs text-taupe">{c.services.length}</span>
                        </a>
                    ))}
                </div>
            </nav>

            {promotions.length > 0 && (
                <div className="mx-auto max-w-7xl px-5 pt-12 md:px-8">
                    {promotions.map((p) => (
                        <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ink px-6 py-5 text-ivory">
                            <p>
                                <span className="font-display tracking-wide text-gold-light">{p.title}</span>
                                <span className="text-ivory/70"> · {p.discount_percent}% off {p.applies_to_all ? 'all services' : p.services.join(', ')} until {fmtDate(p.ends_on, { day: 'numeric', month: 'long' })}</span>
                            </p>
                            <span className="text-xs tracking-[0.2em] text-gold-light uppercase">Offer prices shown below</span>
                        </div>
                    ))}
                </div>
            )}

            <div className="mx-auto max-w-7xl px-5 md:px-8">
                {catalog.map((cat, ci) => {
                    const cover = cat.services.find((s) => s.image)?.image;
                    return (
                        <section key={cat.slug} id={cat.slug} className="grid scroll-mt-36 gap-10 border-b border-line py-16 last:border-0 md:py-24 lg:grid-cols-12">
                            <header className="self-start lg:sticky lg:top-40 lg:col-span-4">
                                <p className="font-serif text-5xl text-gold/50 italic">{String(ci + 1).padStart(2, '0')}</p>
                                <h2 className="display mt-2 text-3xl md:text-4xl">{cat.name}</h2>
                                {cat.description && <p className="mt-3 max-w-sm leading-relaxed text-cocoa">{cat.description}</p>}
                                {cover ? (
                                    <div className="mt-8 hidden w-36 overflow-hidden rounded-[1.5rem] ring-1 ring-line lg:block">
                                        <img src={cover} alt="" loading="lazy" className="aspect-[9/16] w-full object-cover" />
                                    </div>
                                ) : (
                                    <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-cream px-4 py-2 text-xs text-cocoa ring-1 ring-line">
                                        <span className="size-1.5 rounded-full bg-gold" /> Full menu coming soon
                                    </p>
                                )}
                            </header>

                            <ul className="lg:col-span-8">
                                {cat.services.map((s) => (
                                    <li key={s.id} className="border-b border-line/70 last:border-0">
                                        <div className="group grid gap-x-6 gap-y-3 py-7 sm:grid-cols-[1fr_auto]">
                                            <div className="min-w-0">
                                                <div className="flex items-baseline gap-3">
                                                    <h3 className="font-display text-xl tracking-[0.04em] text-ink">{s.name}</h3>
                                                    <span className="mb-1.5 hidden flex-1 border-b border-dotted border-taupe/40 sm:block" aria-hidden />
                                                </div>
                                                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                                    {s.is_sample && <span className="rounded-full bg-cream px-2.5 py-0.5 text-[0.65rem] tracking-[0.12em] text-taupe uppercase ring-1 ring-line">To be confirmed</span>}
                                                    {s.promotion && <span className="rounded-full bg-ink px-2.5 py-0.5 text-[0.65rem] tracking-wide text-gold-light">{s.promotion.discount_percent}% off</span>}
                                                    <span className="text-xs tracking-wide text-taupe">approx. {durationLabel(s.duration_minutes)}</span>
                                                </div>
                                                {s.description && <p className="mt-3 max-w-xl text-[0.95rem] leading-relaxed text-cocoa">{s.description}</p>}
                                            </div>
                                            <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end sm:justify-start">
                                                <Price s={s} />
                                                {s.is_bookable ? (
                                                    <Link
                                                        href={route('booking.create', { service: s.slug })}
                                                        className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-4 py-2 text-sm text-ink transition group-hover:border-ink group-hover:bg-ink group-hover:text-ivory"
                                                    >
                                                        Book <ArrowUpRight className="size-3.5" />
                                                    </Link>
                                                ) : (
                                                    <a href={salon.phone_href} className="text-sm text-taupe underline-offset-4 hover:underline">Call to book</a>
                                                )}
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    );
                })}
            </div>

            <section className="relative overflow-hidden bg-ink text-ivory">
                <div className="slats absolute inset-0 opacity-25" aria-hidden />
                <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:px-8 lg:grid-cols-2">
                    <div>
                        <p className="flex items-start gap-3 text-ivory/70">
                            <Info className="mt-1 size-4 shrink-0 text-gold-light" />
                            Durations are approximate. Where no price is listed, the studio quotes after a quick look at your hair or nails.
                        </p>
                        <p className="mt-6 font-display text-3xl tracking-[0.05em] md:text-4xl">Not sure what you need?</p>
                        <p className="mt-2 font-serif text-xl text-gold-light italic">Send a photo of your hair and ask.</p>
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
                        <a href={waLink(salon.whatsapp_number, `Hello ${salon.salon_name}, I'd like a quote. I'm attaching a photo of my hair.`)} target="_blank" rel="noopener" className="btn-whatsapp !py-4 sm:!px-8">
                            <WhatsAppIcon className="size-4" /> WhatsApp the studio
                        </a>
                        <Link href={route('booking.create')} className="inline-flex items-center justify-center gap-2 rounded-full bg-gold px-8 py-4 text-sm font-medium text-ink transition hover:bg-gold-light">
                            <CalendarHeart className="size-4" /> Book online
                        </Link>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
