import { Link, usePage } from '@inertiajs/react';
import { Instagram, MapPin, Phone } from 'lucide-react';
import type { SharedData } from '@/types';
import { bookingMessage, waLink } from '@/lib/format';
import { SalonLogo } from './logo';
import { WhatsAppIcon } from './whatsapp-icon';

export function SiteFooter() {
    const { salon } = usePage<SharedData>().props;

    return (
        <footer className="relative overflow-hidden bg-ink text-ivory/80">
            <div className="slats absolute inset-0 opacity-40" aria-hidden />
            <div className="relative mx-auto max-w-7xl px-5 pt-16 pb-28 md:px-8 md:pb-12">
                <div className="grid gap-12 md:grid-cols-12">
                    <div className="md:col-span-5">
                        <SalonLogo inverted />
                        <p className="mt-6 max-w-sm font-serif text-2xl leading-snug text-ivory italic">{salon.tagline}</p>
                        <p className="mt-3 text-xs tracking-[0.3em] text-gold-light uppercase">Hair · Skin · Nails</p>
                    </div>

                    <div className="md:col-span-3">
                        <h2 className="text-[0.7rem] font-medium tracking-[0.3em] text-gold-light uppercase">Explore</h2>
                        <ul className="mt-5 space-y-3 text-sm">
                            {[
                                ['Services & Rates', 'services'],
                                ['Gallery', 'gallery'],
                                ['About the Studio', 'about'],
                                ['Contact & Location', 'contact'],
                                ['Book an Appointment', 'booking.create'],
                            ].map(([label, r]) => (
                                <li key={r}>
                                    <Link href={route(r)} className="transition hover:text-gold-light">
                                        {label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="space-y-4 text-sm md:col-span-4">
                        <h2 className="text-[0.7rem] font-medium tracking-[0.3em] text-gold-light uppercase">Visit</h2>
                        <a href={salon.directions_url} target="_blank" rel="noopener" className="flex gap-3 transition hover:text-gold-light">
                            <MapPin className="mt-0.5 size-4 shrink-0 text-gold-light" />
                            <span>
                                {salon.address_lines.map((l) => (
                                    <span key={l} className="block">
                                        {l}
                                    </span>
                                ))}
                            </span>
                        </a>
                        <a href={salon.phone_href} className="flex items-center gap-3 transition hover:text-gold-light">
                            <Phone className="size-4 text-gold-light" /> {salon.phone}
                        </a>
                        <a href={waLink(salon.whatsapp_number, bookingMessage(salon.salon_name))} target="_blank" rel="noopener" className="flex items-center gap-3 transition hover:text-gold-light">
                            <WhatsAppIcon className="size-4 text-gold-light" /> WhatsApp us
                        </a>
                        <a href={salon.instagram_url} target="_blank" rel="noopener" className="flex items-center gap-3 transition hover:text-gold-light">
                            <Instagram className="size-4 text-gold-light" /> @{salon.instagram_handle}
                        </a>
                    </div>
                </div>

                <div className="gold-rule mt-14 opacity-40" />
                <div className="mt-6 flex flex-col gap-3 text-xs text-ivory/50 md:flex-row md:items-center md:justify-between">
                    <p>© {new Date().getFullYear()} {salon.salon_name}, Koregaon Park, Pune.</p>
                    <div className="flex gap-5">
                        {salon.demo_mode && <span>Demo website, pending owner approval</span>}
                        <Link href={route('login')} className="transition hover:text-gold-light">
                            Staff login
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
