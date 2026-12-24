import { Link, usePage } from '@inertiajs/react';
import { CalendarHeart, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { SharedData } from '@/types';
import { SalonLogo } from './logo';

const NAV = [
    { label: 'Home', route: 'home' },
    { label: 'Services', route: 'services' },
    { label: 'Gallery', route: 'gallery' },
    { label: 'About', route: 'about' },
    { label: 'Contact', route: 'contact' },
];

export function SiteHeader() {
    const { salon } = usePage<SharedData>().props;
    const [open, setOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 12);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        document.body.style.overflow = open ? 'hidden' : '';
        return () => {
            document.body.style.overflow = '';
        };
    }, [open]);

    return (
        <header className={`sticky top-0 z-40 transition-all duration-500 ${scrolled ? 'bg-ivory/95 shadow-[0_1px_0_var(--color-line)] backdrop-blur-sm' : 'bg-ivory'}`}>
            <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 md:h-20 md:px-8">
                <SalonLogo />

                <nav className="hidden items-center gap-9 lg:flex" aria-label="Main">
                    {NAV.map((item) => {
                        const active = route().current(item.route);
                        return (
                            <Link
                                key={item.route}
                                href={route(item.route)}
                                className={`relative text-[0.8rem] font-medium tracking-[0.18em] uppercase transition-colors hover:text-gold-deep ${active ? 'text-gold-deep' : 'text-cocoa'}`}
                            >
                                {item.label}
                                <span className={`absolute -bottom-1.5 left-0 h-px bg-gold transition-all duration-500 ${active ? 'w-full' : 'w-0'}`} />
                            </Link>
                        );
                    })}
                </nav>

                <div className="flex items-center gap-3">
                    <Link href={route('booking.create')} className="btn-gold hidden !px-5 !py-2.5 sm:inline-flex">
                        <CalendarHeart className="size-4" /> Book Appointment
                    </Link>
                    <button
                        type="button"
                        onClick={() => setOpen(true)}
                        className="grid size-11 place-items-center rounded-full border border-line text-ink lg:hidden"
                        aria-label="Open menu"
                        aria-expanded={open}
                    >
                        <Menu className="size-5" />
                    </button>
                </div>
            </div>

            {/* Mobile menu */}
            <div
                className={`fixed inset-0 z-50 flex flex-col bg-ivory transition-all duration-500 lg:hidden ${open ? 'visible opacity-100' : 'invisible opacity-0'}`}
                role="dialog"
                aria-modal="true"
                aria-label="Menu"
            >
                <div className="slats absolute inset-y-0 right-0 w-1/3 opacity-60" aria-hidden />
                <div className="relative flex h-18 items-center justify-between px-5">
                    <SalonLogo compact />
                    <button type="button" onClick={() => setOpen(false)} className="grid size-11 place-items-center rounded-full border border-line" aria-label="Close menu">
                        <X className="size-5" />
                    </button>
                </div>
                <nav className="relative flex flex-1 flex-col justify-center gap-2 px-8" aria-label="Mobile">
                    {NAV.map((item, i) => (
                        <Link
                            key={item.route}
                            href={route(item.route)}
                            onClick={() => setOpen(false)}
                            className={`font-display text-3xl tracking-[0.12em] transition-all duration-500 ${open ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'} ${route().current(item.route) ? 'text-gold-deep' : 'text-ink'}`}
                            style={{ transitionDelay: open ? `${80 + i * 60}ms` : '0ms' }}
                        >
                            {item.label}
                        </Link>
                    ))}
                </nav>
                <div className="relative space-y-3 px-8 pb-10">
                    <Link href={route('booking.create')} onClick={() => setOpen(false)} className="btn-gold w-full !py-4">
                        <CalendarHeart className="size-4" /> Book Appointment
                    </Link>
                    <a href={salon.phone_href} className="btn-outline w-full !py-4">
                        Call {salon.phone}
                    </a>
                </div>
            </div>
        </header>
    );
}
