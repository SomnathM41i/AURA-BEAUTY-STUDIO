import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, CalendarHeart, Clock, ExternalLink, Instagram, Navigation, Phone } from 'lucide-react';
import { Accent, Eyebrow } from '@/components/public/editorial';
import { MapFrame, OpeningHours } from '@/components/public/visit-section';
import { WhatsAppIcon } from '@/components/public/whatsapp-icon';
import PublicLayout from '@/layouts/public-layout';
import { bookingMessage, waLink } from '@/lib/format';
import type { SharedData } from '@/types';

export default function Contact() {
    const { salon } = usePage<SharedData>().props;
    const wa = waLink(salon.whatsapp_number, bookingMessage(salon.salon_name));

    const tiles = [
        { href: salon.phone_href, icon: Phone, label: 'Call', value: salon.phone, external: false },
        { href: wa, icon: WhatsAppIcon, label: 'WhatsApp', value: 'Message to book', external: true },
        { href: salon.instagram_url, icon: Instagram, label: 'Instagram', value: `@${salon.instagram_handle}`, external: true },
        { href: salon.directions_url, icon: Navigation, label: 'Directions', value: 'Open in Google Maps', external: true },
    ];

    return (
        <PublicLayout title="Contact & Location">
            {/* Hero: Street View of the lane */}
            <section className="relative overflow-hidden border-b border-line">
                <div className="slats pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 opacity-60 lg:block" aria-hidden />
                <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pt-12 pb-16 md:px-8 md:pt-16 lg:grid-cols-12">
                    <div className="reveal lg:col-span-5">
                        <Eyebrow>Contact &amp; location</Eyebrow>
                        <h1 className="display mt-6 text-[2.6rem] leading-[1.05] sm:text-6xl">
                            Come <Accent>say hello</Accent>
                        </h1>
                        <address className="mt-7 text-[1.1rem] leading-relaxed text-ink not-italic">
                            {salon.address_lines.map((l) => (
                                <span key={l} className="block">{l}</span>
                            ))}
                        </address>
                        <a href={salon.phone_href} className="mt-6 inline-block font-display text-3xl tracking-[0.06em] text-ink transition hover:text-gold-deep">
                            {salon.phone}
                        </a>
                        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                            <Link href={route('booking.create')} className="btn-gold !py-4 sm:!px-8">
                                <CalendarHeart className="size-4" /> Book online
                            </Link>
                            <a href={wa} target="_blank" rel="noopener" className="btn-whatsapp !py-4 sm:!px-8">
                                <WhatsAppIcon className="size-4" /> WhatsApp
                            </a>
                        </div>
                    </div>
                    <MapFrame defaultView="street" className="reveal h-[380px] shadow-2xl shadow-ink/15 sm:h-[460px] lg:col-span-7 lg:h-[540px]" />
                </div>
            </section>

            {/* Quick actions */}
            <section className="mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-20">
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {tiles.map(({ href, icon: Icon, label, value, external }) => (
                        <li key={label}>
                            <a
                                href={href}
                                {...(external ? { target: '_blank', rel: 'noopener' } : {})}
                                className="group flex h-full flex-col justify-between gap-6 rounded-3xl bg-ivory p-5 sm:gap-10 sm:p-6 ring-1 ring-line transition hover:-translate-y-0.5 hover:bg-ink hover:text-ivory hover:shadow-xl hover:shadow-ink/15"
                            >
                                <span className="flex items-center justify-between">
                                    <span className="grid size-11 place-items-center rounded-full bg-blush text-gold-deep transition group-hover:bg-gold/20 group-hover:text-gold-light">
                                        <Icon className="size-5" />
                                    </span>
                                    <ArrowUpRight className="size-5 text-taupe transition group-hover:text-gold-light" />
                                </span>
                                <span>
                                    <span className="block text-xs tracking-[0.25em] text-taupe uppercase group-hover:text-ivory/60">{label}</span>
                                    <span className="mt-1 block truncate font-display text-lg tracking-[0.04em]">{value}</span>
                                </span>
                            </a>
                        </li>
                    ))}
                </ul>
            </section>

            {/* Finding the studio + hours */}
            <section className="border-t border-line bg-cream/60">
                <div className="mx-auto grid max-w-7xl gap-14 px-5 py-20 md:px-8 md:py-24 lg:grid-cols-12">
                    <div className="lg:col-span-5">
                        <Eyebrow>Finding us</Eyebrow>
                        <h2 className="display mt-5 text-4xl leading-tight">
                            Off German <Accent>Bakery Road</Accent>
                        </h2>
                        <ol className="mt-9 space-y-6">
                            {[
                                ['Head to German Bakery Road', 'In Koregaon Park, near North Main Road.'],
                                ['Turn into A Lane', 'The lane runs off German Bakery Road. The Street View above shows it as you arrive.'],
                                ['Look for Zeenath Housing Society', `The studio is inside. If you can't spot it, call ${salon.phone}.`],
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

                        <div className="mt-10 rounded-3xl bg-ivory p-6 ring-1 ring-line">
                            <p className="flex items-center gap-2 text-xs tracking-[0.25em] text-taupe uppercase">
                                <Clock className="size-3.5" /> Opening hours
                            </p>
                            <div className="mt-3">
                                <OpeningHours />
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-col gap-4 lg:col-span-7">
                        <MapFrame className="h-[420px] flex-1" />
                        <div className="flex flex-wrap gap-3">
                            <a href={salon.directions_url} target="_blank" rel="noopener" className="btn-gold">
                                <Navigation className="size-4" /> Get directions
                            </a>
                            <a href={salon.google_maps_url} target="_blank" rel="noopener" className="btn-outline">
                                <ExternalLink className="size-4" /> View on Google
                            </a>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
