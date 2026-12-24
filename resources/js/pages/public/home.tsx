import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, CalendarHeart, Check, CheckCheck, Instagram, Play, Quote, Sparkle } from 'lucide-react';
import { Eyebrow } from '@/components/public/editorial';
import { ContactList, DirectionsButton, MapFrame } from '@/components/public/visit-section';
import { WhatsAppIcon } from '@/components/public/whatsapp-icon';
import PublicLayout from '@/layouts/public-layout';
import { bookingMessage, durationLabel, fmtDate, priceLabel, waLink } from '@/lib/format';
import type { CatalogCategory, GalleryItem, PublicPromotion, SharedData } from '@/types';

interface Props {
    menu: CatalogCategory[];
    gallery: GalleryItem[];
    promotions: PublicPromotion[];
    testimonials: { author: string; text: string; source?: string }[];
}

// Facts published by the studio itself (Instagram, Nov–Dec 2026).
const TICKER = ['Hair Botox from ₹3,000', 'New · Permanent Hair Spa', 'Feather & layer cuts', 'Global colour & highlights', 'Nail art & extensions', 'A Lane · Koregaon Park'];

export default function Home({ menu, gallery, promotions, testimonials }: Props) {
    const { salon } = usePage<SharedData>().props;
    const wa = waLink(salon.whatsapp_number, bookingMessage(salon.salon_name));
    const reels = gallery.filter((g) => g.category !== 'Brand');
    const sampleMessage = bookingMessage(salon.salon_name, { name: 'Your name', service: 'Hair Botox', date: 'Saturday', time: '11:00 AM' });

    return (
        <PublicLayout>
            {/* ───────────── Hero ───────────── */}
            <section className="relative overflow-hidden">
                <div className="slats pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 opacity-60 lg:block" aria-hidden />
                <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pt-10 pb-20 md:px-8 lg:min-h-[calc(100svh-7rem)] lg:grid-cols-12 lg:gap-6 lg:pt-6">
                    <div className="reveal lg:col-span-6">
                        <p className="inline-flex items-center gap-2.5 rounded-full bg-ivory px-4 py-2 text-xs tracking-wide text-cocoa ring-1 ring-line">
                            <span className="size-1.5 rounded-full bg-gold" aria-hidden />
                            Newly opened · A Lane, off German Bakery Road
                        </p>

                        <h1 className="display mt-7 text-[3.6rem] leading-[0.95] sm:text-7xl lg:text-[6.2rem]">
                            Your Beauty,
                            <span className="block font-serif text-gold-deep italic">Our Passion</span>
                        </h1>

                        <p className="mt-7 max-w-lg text-[1.08rem] leading-relaxed text-cocoa">
                            A hair, skin and nail studio in Koregaon Park: feather cuts, global colour, Hair Botox and nail sets that look like jewellery, under arched mirrors and warm wood-slat walls.
                        </p>

                        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                            <Link href={route('booking.create')} className="btn-gold !py-4 sm:!px-8">
                                <CalendarHeart className="size-4" /> Book an appointment
                            </Link>
                            <a href={wa} target="_blank" rel="noopener" className="btn-whatsapp !py-4 sm:!px-8">
                                <WhatsAppIcon className="size-4" /> Message on WhatsApp
                            </a>
                        </div>

                        <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-line pt-6">
                            {[
                                ['₹3,000', 'Hair Botox, onwards'],
                                ['New', 'Permanent Hair Spa'],
                                ['21.11.26', 'Doors opened'],
                            ].map(([v, l]) => (
                                <div key={l}>
                                    <dt className="font-display text-3xl text-ink md:text-[2.2rem]">{v}</dt>
                                    <dd className="mt-1 text-xs leading-snug text-taupe">{l}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>

                    {/* Real photos from the studio: the arch echoes its backlit mirrors */}
                    <div className="relative isolate mx-auto w-full max-w-[540px] pb-12 lg:col-span-6 lg:mr-0">
                        <figure className="reveal relative w-[68%] overflow-hidden rounded-t-full rounded-b-[2rem] ring-1 ring-gold/40 ring-offset-8 ring-offset-ivory" style={{ animationDelay: '100ms' }}>
                            <img src="/images/ig/haircut-reel.jpg" alt="A feather cut finished in the studio's sea-green chair" className="aspect-[9/13] w-full object-cover object-[50%_40%]" fetchPriority="high" />
                        </figure>
                        <blockquote className="reveal absolute top-[14%] right-0 w-[30%] text-right" style={{ animationDelay: '250ms' }}>
                            <p className="font-serif text-[1.35rem] leading-[1.15] text-cocoa italic sm:text-[1.6rem]">“I’ve got feathers in my hair”</p>
                            <footer className="mt-3 text-[0.65rem] tracking-[0.25em] text-taupe uppercase">From the studio’s reels</footer>
                        </blockquote>
                        <figure className="reveal absolute right-0 bottom-0 w-[42%] overflow-hidden rounded-[1.5rem] shadow-2xl shadow-ink/20 ring-[6px] ring-ivory" style={{ animationDelay: '400ms' }}>
                            <img src="/images/ig/reel-dec15.jpg" alt="A gold-detailed nail art set" className="aspect-[4/5] w-full object-cover" />
                            <figcaption className="absolute inset-x-2.5 bottom-2.5 flex items-center gap-2 rounded-full bg-ivory/90 px-3 py-1.5 text-[0.7rem] font-medium tracking-wide text-ink backdrop-blur-sm">
                                <span className="size-1.5 rounded-full bg-gold" aria-hidden /> Nail art
                            </figcaption>
                        </figure>
                    </div>
                </div>
            </section>

            {/* ───────────── Ticker of published facts ───────────── */}
            <div className="overflow-hidden bg-ink py-4" aria-hidden>
                <div className="flex w-max animate-[marquee_45s_linear_infinite] gap-10 whitespace-nowrap">
                    {[...TICKER, ...TICKER, ...TICKER].map((m, i) => (
                        <span key={i} className="flex items-center gap-10 text-[0.8rem] tracking-[0.22em] text-ivory/80 uppercase">
                            {m} <Sparkle className="size-3 text-gold" />
                        </span>
                    ))}
                </div>
            </div>

            {/* ───────────── Live offers (only when the owner publishes one) ───────────── */}
            {promotions.length > 0 && (
                <section className="mx-auto max-w-7xl px-5 pt-16 md:px-8">
                    {promotions.map((p) => (
                        <div key={p.id} className="relative overflow-hidden rounded-3xl bg-blush px-7 py-8 md:flex md:items-center md:justify-between md:px-12">
                            <div className="slats absolute inset-0 opacity-50" aria-hidden />
                            <div className="relative">
                                <p className="eyebrow">Limited offer · until {fmtDate(p.ends_on, { day: 'numeric', month: 'long' })}</p>
                                <h2 className="display mt-2 text-2xl md:text-3xl">{p.title}</h2>
                                <p className="mt-2 text-cocoa">
                                    {p.description} {p.applies_to_all ? 'On all services.' : `On ${p.services.join(', ')}.`}
                                </p>
                            </div>
                            <div className="relative mt-6 flex items-center gap-6 md:mt-0">
                                <span className="font-display text-5xl text-gold-deep">{p.discount_percent}%</span>
                                <Link href={route('booking.create')} className="btn-gold">Book now</Link>
                            </div>
                        </div>
                    ))}
                </section>
            )}

            {/* ───────────── The menu ───────────── */}
            <section className="mx-auto grid max-w-7xl gap-12 px-5 py-24 md:px-8 md:py-32 lg:grid-cols-12" aria-labelledby="menu-heading">
                <div className="self-start lg:sticky lg:top-28 lg:col-span-4">
                    <Eyebrow>The menu</Eyebrow>
                    <h2 id="menu-heading" className="display mt-5 text-[2.75rem] leading-[1] md:text-[3.9rem]">
                        Hair, skin <span className="font-serif text-gold-deep italic">&amp;</span> nails
                    </h2>
                    <p className="mt-5 leading-relaxed text-cocoa">
                        Prices appear where the studio has published them. Everything else is quoted after a quick look at your hair, because no two heads of hair are the same.
                    </p>
                    <Link href={route('services')} className="btn-outline mt-8">
                        Full rate card <ArrowRight className="size-4" />
                    </Link>
                    <div className="arch mt-12 hidden w-64 ring-1 ring-gold/30 ring-offset-8 ring-offset-ivory lg:block">
                        <img src="/images/ig/hair-colour.jpg" alt="Global colour with soft highlights" loading="lazy" className="aspect-[3/4] w-full object-cover" />
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-10 text-ivory sm:px-10 md:px-14 md:py-14 lg:col-span-8">
                    <div className="slats absolute inset-0 opacity-25" aria-hidden />
                    <div className="relative">
                        <div className="flex items-center justify-between border-b border-gold/30 pb-6">
                            <div className="flex items-center gap-4">
                                <img src={salon.logo} alt="" className="size-12 rounded-full ring-1 ring-gold/40" />
                                <div>
                                    <p className="font-display text-lg tracking-[0.3em]">AURA</p>
                                    <p className="text-[0.6rem] tracking-[0.4em] text-gold-light uppercase">Beauty Studio</p>
                                </div>
                            </div>
                            <p className="font-serif text-lg text-gold-light italic">Menu</p>
                        </div>

                        <div className="mt-4 divide-y divide-ivory/10">
                            {menu.map((cat) => (
                                <div key={cat.id} className="py-7">
                                    <h3 className="font-display text-sm tracking-[0.3em] text-gold-light uppercase">{cat.name}</h3>
                                    <ul className="mt-4 space-y-1">
                                        {cat.services.map((s) => (
                                            <li key={s.id}>
                                                <Link
                                                    href={route('booking.create', { service: s.slug })}
                                                    className="group -mx-3 block rounded-xl px-3 py-3 transition hover:bg-ivory/[0.06]"
                                                >
                                                    <span className="flex items-baseline gap-3">
                                                        <span className="text-[1.05rem] text-ivory">
                                                            {s.name}
                                                            {s.is_sample && <span className="ml-2 align-middle text-[0.6rem] tracking-[0.15em] text-ivory/40 uppercase">to be confirmed</span>}
                                                        </span>
                                                        <span className="mb-1 flex-1 border-b border-dotted border-ivory/25" aria-hidden />
                                                        <span className={`shrink-0 font-serif text-lg italic ${s.price != null ? 'text-gold-light' : 'text-ivory/55'}`}>
                                                            {s.price != null ? priceLabel(s) : 'on consultation'}
                                                        </span>
                                                    </span>
                                                    <span className="mt-1 flex items-center justify-between gap-4 text-sm text-ivory/50">
                                                        <span className="line-clamp-1">{s.description}</span>
                                                        <span className="flex shrink-0 items-center gap-1 text-xs text-ivory/40 transition group-hover:text-gold-light">
                                                            {durationLabel(s.duration_minutes)}
                                                            <ArrowUpRight className="size-3.5 opacity-0 transition group-hover:opacity-100" />
                                                        </span>
                                                    </span>
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* ───────────── Treatment spotlight (verified from Instagram) ───────────── */}
            <section className="relative overflow-hidden bg-blush/60">
                <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-24 md:px-8 lg:grid-cols-2">
                    <div className="order-2 lg:order-1">
                        <Eyebrow>Most asked about</Eyebrow>
                        <h2 className="display mt-5 text-[2.75rem] leading-[1] md:text-[3.9rem]">Hair Botox</h2>
                        <p className="mt-3 font-serif text-2xl text-gold-deep italic">from ₹3,000 onwards</p>
                        <ul className="mt-8 space-y-4">
                            {['Tames frizz for smooth, manageable hair', 'Deep nourishment from root to tip', 'A soft, glossy shine'].map((t) => (
                                <li key={t} className="flex items-start gap-3 text-cocoa">
                                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-ivory text-gold-deep ring-1 ring-gold/30">
                                        <Check className="size-3.5" />
                                    </span>
                                    {t}
                                </li>
                            ))}
                        </ul>
                        <div className="mt-10 border-l-2 border-gold pl-5">
                            <p className="text-xs tracking-[0.25em] text-gold-deep uppercase">Just introduced</p>
                            <p className="mt-1.5 font-display text-xl">Permanent Hair Spa</p>
                            <p className="mt-1 font-serif text-lg text-cocoa italic">Less frizz. Less fuss. More grace.</p>
                        </div>
                        <div className="mt-9 flex flex-wrap gap-3">
                            <Link href={route('booking.create', { service: 'hair-botox' })} className="btn-gold">
                                <CalendarHeart className="size-4" /> Book Hair Botox
                            </Link>
                            <Link href={route('booking.create', { service: 'permanent-hair-spa' })} className="btn-outline">
                                Book Hair Spa
                            </Link>
                        </div>
                    </div>
                    <div className="order-1 flex items-start justify-center gap-4 lg:order-2">
                        <div className="w-[46%] max-w-[260px] translate-y-10 overflow-hidden rounded-[1.75rem] shadow-2xl shadow-ink/20 ring-[6px] ring-ivory">
                            <img src="/images/ig/hair-botox-reel.jpg" alt="Hair Botox result with soft, glossy waves" loading="lazy" className="aspect-[9/16] w-full object-cover" />
                        </div>
                        <div className="w-[46%] max-w-[260px] overflow-hidden rounded-[1.75rem] shadow-2xl shadow-ink/20 ring-[6px] ring-ivory">
                            <img src="/images/ig/hair-spa-reel.jpg" alt="Permanent Hair Spa treatment in progress" loading="lazy" className="aspect-[9/16] w-full object-cover" />
                        </div>
                    </div>
                </div>
            </section>

            {/* ───────────── From the chair: the studio's own reels ───────────── */}
            <section className="py-24 md:py-32" aria-labelledby="reels-heading">
                <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 md:flex-row md:items-end md:px-8">
                    <div>
                        <Eyebrow>From the chair</Eyebrow>
                        <h2 id="reels-heading" className="display mt-5 text-[2.75rem] leading-[1] md:text-[3.9rem]">Recent work</h2>
                        <p className="mt-4 max-w-md text-cocoa">Straight from the studio's Instagram. Tap any reel to watch it there.</p>
                    </div>
                    <div className="flex gap-3">
                        <Link href={route('gallery')} className="btn-outline">Gallery</Link>
                        <a href={salon.instagram_url} target="_blank" rel="noopener" className="btn-gold">
                            <Instagram className="size-4" /> @{salon.instagram_handle}
                        </a>
                    </div>
                </div>
                <div className="mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-5 pb-4 [scrollbar-width:none] md:px-8 xl:px-[calc(50vw_-_38rem)] scroll-px-5 md:scroll-px-8 xl:scroll-px-[calc(50vw_-_38rem)]">
                    {reels.map((g) => (
                        <a
                            key={g.id}
                            href={g.source_url ?? salon.instagram_url}
                            target="_blank"
                            rel="noopener"
                            className="group relative w-[62vw] max-w-[250px] shrink-0 snap-start overflow-hidden rounded-[1.5rem] bg-cream ring-1 ring-line sm:w-[230px]"
                        >
                            <img src={g.src} alt={g.title} loading="lazy" className="aspect-[9/16] w-full object-cover transition duration-700 group-hover:scale-[1.04]" />
                            <span className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-ink/40 text-ivory backdrop-blur-sm transition group-hover:bg-gold">
                                <Play className="size-3.5 fill-current" />
                            </span>
                            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 via-ink/40 to-transparent p-4 pt-16">
                                <span className="block text-[0.65rem] tracking-[0.25em] text-gold-light uppercase">{g.category}</span>
                                <span className="mt-1 block text-sm leading-snug text-ivory">{g.title}</span>
                            </span>
                        </a>
                    ))}
                </div>
            </section>

            {/* ───────────── Booking: online or a WhatsApp message ───────────── */}
            <section className="border-y border-line bg-cream/60">
                <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-24 md:px-8 lg:grid-cols-2">
                    <div>
                        <Eyebrow>Booking</Eyebrow>
                        <h2 className="display mt-5 text-[2.75rem] leading-[1] md:text-[3.9rem]">
                            Pick a slot, <span className="font-serif text-gold-deep italic">or just say hello</span>
                        </h2>
                        <ol className="mt-9 space-y-6">
                            {[
                                ['Choose a service and a time', 'Open slots update live, so you only see times that are actually free.'],
                                ['The studio confirms', 'Your request is held while the team checks the chair is ready for you.'],
                                ['Get the details on WhatsApp', 'Confirmation, directions and a reminder before you come in.'],
                            ].map(([t, d], i) => (
                                <li key={t} className="flex gap-5">
                                    <span className="font-serif text-3xl leading-none text-gold italic">{i + 1}</span>
                                    <span>
                                        <span className="block font-medium text-ink">{t}</span>
                                        <span className="mt-1 block text-sm leading-relaxed text-cocoa">{d}</span>
                                    </span>
                                </li>
                            ))}
                        </ol>
                        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                            <Link href={route('booking.create')} className="btn-gold !py-4 sm:!px-8">
                                <CalendarHeart className="size-4" /> Book online
                            </Link>
                            <a href={wa} target="_blank" rel="noopener" className="btn-whatsapp !py-4 sm:!px-8">
                                <WhatsAppIcon className="size-4" /> Open WhatsApp
                            </a>
                        </div>
                    </div>

                    {/* What the prefilled WhatsApp message looks like */}
                    <div className="mx-auto w-full max-w-sm">
                        <div className="overflow-hidden rounded-[2.25rem] bg-ink p-2.5 shadow-2xl shadow-ink/30">
                            <div className="overflow-hidden rounded-[1.8rem] bg-[#efe7dd]">
                                <div className="flex items-center gap-3 bg-[#0b6b5a] px-4 py-3 text-white">
                                    <img src={salon.logo} alt="" className="size-9 rounded-full bg-ivory" />
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium">{salon.salon_name}</p>
                                        <p className="text-[0.7rem] text-white/70">{salon.phone}</p>
                                    </div>
                                </div>
                                <div className="slats space-y-3 px-4 py-6">
                                    <p className="mx-auto w-fit rounded-md bg-white/80 px-2.5 py-1 text-[0.65rem] text-[#54656f]">Your message, ready to send</p>
                                    <div className="ml-auto max-w-[88%] rounded-xl rounded-tr-sm bg-[#d9fdd3] px-3.5 py-2.5 text-[0.82rem] leading-relaxed whitespace-pre-wrap text-[#111b21] shadow-sm">
                                        {sampleMessage}
                                        <span className="mt-1 flex items-center justify-end gap-1 text-[0.62rem] text-[#667781]">
                                            11:02 <CheckCheck className="size-3.5 text-[#53bdeb]" />
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 bg-[#f0f2f5] px-3 py-2.5">
                                    <span className="flex-1 rounded-full bg-white px-4 py-2 text-xs text-[#8696a0]">Message</span>
                                    <span className="grid size-9 place-items-center rounded-full bg-[#1f7a4d] text-white">
                                        <WhatsAppIcon className="size-4" />
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ───────────── Verified testimonials (hidden until the owner adds them) ───────────── */}
            {testimonials.length > 0 && (
                <section className="py-24">
                    <div className="mx-auto max-w-7xl px-5 md:px-8">
                        <Eyebrow>Kind words</Eyebrow>
                        <h2 className="display mt-5 text-[2.75rem] leading-[1]">From our clients</h2>
                        <div className="mt-12 grid gap-6 md:grid-cols-3">
                            {testimonials.map((t, i) => (
                                <figure key={i} className="rounded-3xl bg-ivory p-8 ring-1 ring-line">
                                    <Quote className="size-6 text-gold" />
                                    <blockquote className="mt-4 font-serif text-xl leading-snug text-ink italic">“{t.text}”</blockquote>
                                    <figcaption className="mt-6 text-sm text-cocoa">
                                        {t.author}
                                        {t.source && <span className="text-taupe"> · {t.source}</span>}
                                    </figcaption>
                                </figure>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* ───────────── Visit: Street View of A Lane ───────────── */}
            <section className="mx-auto grid max-w-7xl gap-12 px-5 py-24 md:px-8 md:py-32 lg:grid-cols-12">
                <div className="lg:col-span-5">
                    <Eyebrow>Visit</Eyebrow>
                    <h2 className="display mt-5 text-[2.75rem] leading-[1] md:text-[3.9rem]">
                        Find us on <span className="font-serif text-gold-deep italic">A Lane</span>
                    </h2>
                    <p className="mt-5 leading-relaxed text-cocoa">
                        Turn into A Lane from German Bakery Road and look for Zeenath Housing Society. The view on the right shows the lane as you arrive.
                    </p>
                    <div className="mt-8">
                        <ContactList />
                    </div>
                    <div className="mt-6">
                        <DirectionsButton />
                    </div>
                </div>
                <MapFrame defaultView="street" className="h-[420px] lg:col-span-7 lg:h-auto lg:min-h-[560px]" />
            </section>
        </PublicLayout>
    );
}
