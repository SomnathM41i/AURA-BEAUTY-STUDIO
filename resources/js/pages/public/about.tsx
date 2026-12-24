import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, CalendarHeart } from 'lucide-react';
import { Accent, Eyebrow, PageHero, ReelTile } from '@/components/public/editorial';
import { MapFrame } from '@/components/public/visit-section';
import PublicLayout from '@/layouts/public-layout';
import type { SharedData } from '@/types';

// Each entry comes from the brief or a dated post on the studio's Instagram.
const TIMELINE: [string, string, string][] = [
    ['20 Nov', 'The announcement', 'AURA BEAUTY STUDIO tells Koregaon Park it is opening the next day.'],
    ['21 Nov', 'Doors open', 'The studio opens at Zeenath Housing Society, A Lane.'],
    ['23 Nov', 'Permanent Hair Spa', 'A new spa ritual for frizzy hair and grey strands. “Less frizz. Less fuss. More grace.”'],
    ['28 Nov', 'Blowouts', '“Nothing a good blowout can’t fix.”'],
    ['1 Dec', 'Feather cuts', '“Your next hair transformation? At Aura.”'],
    ['2–15 Dec', 'Nail art', 'Soft pinks, bows and gold detailing: nails that look like jewellery.'],
    ['10 Dec', 'Global colour', 'Rich brunettes with a cherry-red pop.'],
    ['20 Dec', 'Hair Botox', 'Hair Botox introduced from ₹3,000 onwards.'],
];

const DISCIPLINES: [string, string, string | null][] = [
    ['Hair', 'Feather and layered cuts, blowouts, global colour and highlights.', '/images/ig/haircut-reel.jpg'],
    ['Hair treatments', 'Hair Botox and the Permanent Hair Spa, for frizz, dryness and grey strands.', '/images/ig/hair-spa-reel.jpg'],
    ['Nails', 'Nail art and extensions, from soft pinks to gold “jewellery” sets.', '/images/ig/reel-dec13.jpg'],
    ['Skin & makeup', 'Skin care and makeup for special days. The full menu is coming soon.', null],
];

export default function About() {
    const { salon } = usePage<SharedData>().props;

    return (
        <PublicLayout title="About the Studio">
            <PageHero
                eyebrow={`About ${salon.salon_name}`}
                title={
                    <>
                        A studio on <span className="whitespace-nowrap"><Accent>A&nbsp;Lane</Accent></span>
                    </>
                }
                intro={
                    <>
                        <p>
                            {salon.salon_name} opened on 21 November 2026, just off German Bakery Road in Koregaon Park. It describes itself as “your complete destination for skin, hair, nails and makeup.”
                        </p>
                        <p className="mt-4 font-serif text-2xl text-ink italic">“{salon.tagline}”</p>
                    </>
                }
                actions={
                    <Link href={route('booking.create')} className="btn-gold !py-4 sm:!px-8">
                        <CalendarHeart className="size-4" /> Book an appointment
                    </Link>
                }
                aside={
                    <div className="relative mx-auto h-[440px] max-w-[460px] sm:h-[520px] lg:mr-0">
                        <ReelTile src="/images/ig/haircut-reel.jpg" alt="The studio's sea-green chair, arched mirror and wood-slat wall" label="The styling chair" className="absolute top-0 left-0 z-10 w-[58%]" />
                        <ReelTile src="/images/ig/reel-dec07.jpg" alt="A frizz-taming result in the studio" label="Frizz, tamed" className="absolute top-[22%] right-0 z-20 w-[48%] rotate-[4deg]" style={{ animationDelay: '150ms' }} />
                        <div className="reveal absolute bottom-2 left-[8%] z-30 rounded-2xl bg-ivory px-5 py-4 shadow-xl shadow-ink/10 ring-1 ring-line" style={{ animationDelay: '300ms' }}>
                            <p className="text-[0.65rem] tracking-[0.25em] text-taupe uppercase">Opened</p>
                            <p className="font-display text-2xl tracking-[0.06em]">21 · 11 · 2026</p>
                        </div>
                    </div>
                }
            />

            {/* The space */}
            <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-24 md:px-8 md:py-32 lg:grid-cols-12">
                <div className="relative mx-auto w-full max-w-sm lg:col-span-5">
                    <div className="arch ring-1 ring-gold/30 ring-offset-8 ring-offset-ivory">
                        <img src="/images/ig/reel-dec02.jpg" alt="Inside the studio: an arched backlit mirror, a sea-green chair and wood-slat walls with gold strips" loading="lazy" className="aspect-[9/14] w-full object-cover" />
                    </div>
                    <p className="mt-6 text-center font-serif text-lg text-cocoa italic">Inside the studio, A Lane</p>
                </div>
                <div className="lg:col-span-6 lg:col-start-7">
                    <Eyebrow>The space</Eyebrow>
                    <h2 className="display mt-5 text-4xl leading-tight md:text-5xl">
                        Arches, wood <Accent>&amp;</Accent> gold
                    </h2>
                    <p className="mt-5 leading-relaxed text-cocoa">
                        The room is built for a calm hour in the chair, whether you're in for a quick blow-dry or a long colour appointment.
                    </p>
                    <dl className="mt-10 divide-y divide-line border-y border-line">
                        {[
                            ['Arched mirrors', 'Backlit and oval-topped. The arch shape you see across this website comes from them.'],
                            ['Wood-slat walls', 'Warm vertical slats with thin gold inlays, the texture behind every photo.'],
                            ['Sea-green chairs', 'The mint-teal styling chairs from the reels.'],
                        ].map(([t, d], i) => (
                            <div key={t} className="grid grid-cols-[3rem_1fr] gap-4 py-5">
                                <dt className="font-serif text-2xl text-gold italic">{String(i + 1).padStart(2, '0')}</dt>
                                <dd>
                                    <span className="block font-display text-lg tracking-[0.04em] text-ink">{t}</span>
                                    <span className="mt-1 block text-sm leading-relaxed text-cocoa">{d}</span>
                                </dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </section>

            {/* What the studio does */}
            <section className="border-y border-line bg-cream/60 py-24 md:py-32">
                <div className="mx-auto max-w-7xl px-5 md:px-8">
                    <Eyebrow>What we do</Eyebrow>
                    <h2 className="display mt-5 text-4xl md:text-5xl">
                        Hair, skin <Accent>&amp;</Accent> nails
                    </h2>
                    <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {DISCIPLINES.map(([t, d, img], i) => (
                            <Link key={t} href={route('services')} className="group relative overflow-hidden rounded-[1.75rem] bg-ink text-ivory">
                                {img ? (
                                    <img src={img} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover opacity-80 transition duration-700 group-hover:scale-[1.04] group-hover:opacity-90" />
                                ) : (
                                    <div className="slats aspect-[3/4] w-full bg-gradient-to-b from-[#5a4336] to-ink opacity-90" />
                                )}
                                <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-ink via-ink/40 to-transparent p-6">
                                    <span className="font-serif text-3xl text-gold-light/70 italic">{String(i + 1).padStart(2, '0')}</span>
                                    <h3 className="mt-1 font-display text-xl tracking-[0.05em]">{t}</h3>
                                    <p className="mt-2 text-sm leading-relaxed text-ivory/75">{d}</p>
                                    <span className="mt-4 flex items-center gap-1.5 text-xs tracking-[0.2em] text-gold-light uppercase">
                                        See prices <ArrowRight className="size-3.5 transition group-hover:translate-x-1" />
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* First month */}
            <section className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
                <div className="grid gap-12 lg:grid-cols-12">
                    <div className="lg:col-span-4">
                        <Eyebrow>The first month</Eyebrow>
                        <h2 className="display mt-5 text-4xl leading-tight md:text-5xl">
                            New on <Accent>A Lane</Accent>
                        </h2>
                        <p className="mt-5 leading-relaxed text-cocoa">The studio's first weeks, as it shared them on Instagram.</p>
                        <a href={salon.instagram_url} target="_blank" rel="noopener" className="btn-outline mt-8">
                            Follow @{salon.instagram_handle}
                        </a>
                    </div>
                    <ol className="relative border-l border-gold/40 lg:col-span-8 lg:ml-6">
                        {TIMELINE.map(([date, title, text]) => (
                            <li key={date + title} className="relative pb-10 pl-8 last:pb-0 md:pl-12">
                                <span className="absolute top-1.5 -left-[5px] size-2.5 rounded-full bg-gold ring-4 ring-ivory" aria-hidden />
                                <p className="text-xs tracking-[0.25em] text-gold-deep uppercase">{date} 2026</p>
                                <h3 className="mt-1.5 font-display text-xl tracking-[0.04em]">{title}</h3>
                                <p className="mt-1 max-w-lg leading-relaxed text-cocoa">{text}</p>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            {/* Visit */}
            <section className="relative overflow-hidden bg-ink text-ivory">
                <div className="slats absolute inset-0 opacity-25" aria-hidden />
                <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:px-8 lg:grid-cols-2">
                    <div>
                        <Eyebrow light>Visit the studio</Eyebrow>
                        <p className="mt-5 font-display text-4xl tracking-[0.05em]">Koregaon Park, Pune</p>
                        <p className="mt-3 max-w-md text-ivory/70">{salon.address}</p>
                        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                            <Link href={route('booking.create')} className="inline-flex items-center justify-center gap-2 rounded-full bg-gold px-8 py-4 text-sm font-medium text-ink transition hover:bg-gold-light">
                                <CalendarHeart className="size-4" /> Book an appointment
                            </Link>
                            <Link href={route('contact')} className="inline-flex items-center justify-center rounded-full border border-ivory/30 px-8 py-4 text-sm transition hover:border-gold-light hover:text-gold-light">
                                Contact &amp; directions
                            </Link>
                        </div>
                    </div>
                    <MapFrame defaultView="street" className="h-[360px] ring-gold/30" />
                </div>
            </section>
        </PublicLayout>
    );
}
