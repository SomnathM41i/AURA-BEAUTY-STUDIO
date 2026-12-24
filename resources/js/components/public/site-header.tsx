import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { CalendarHeart, Menu, Phone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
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
        <>
            <header
                className={`sticky top-0 z-40 transition-all duration-500 ${scrolled ? 'bg-ivory/95 shadow-[0_1px_0_var(--color-line)] backdrop-blur-sm' : 'bg-ivory'}`}
            >
                <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 md:h-20 md:px-8">
                    <SalonLogo />

                    <nav className="hidden items-center gap-9 lg:flex" aria-label="Main">
                        {NAV.map((item) => {
                            const active = route().current(item.route);
                            return (
                                <Link
                                    key={item.route}
                                    href={route(item.route)}
                                    className={`hover:text-gold-deep relative text-[0.8rem] font-medium tracking-[0.18em] uppercase transition-colors ${active ? 'text-gold-deep' : 'text-cocoa'}`}
                                >
                                    {item.label}
                                    <span
                                        className={`bg-gold absolute -bottom-1.5 left-0 h-px transition-all duration-500 ${active ? 'w-full' : 'w-0'}`}
                                    />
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
                            className="border-line text-ink grid size-11 place-items-center rounded-full border lg:hidden"
                            aria-label="Open menu"
                            aria-expanded={open}
                        >
                            <Menu className="size-5" />
                        </button>
                    </div>
                </div>
            </header>

            {/* Mobile menu: kept outside <header> because the header gets backdrop-blur on scroll, which would trap a fixed child inside it */}
            <div
                className={`bg-ivory fixed inset-0 z-50 flex flex-col transition-all duration-500 lg:hidden ${open ? 'visible opacity-100' : 'invisible opacity-0'}`}
                role="dialog"
                aria-modal="true"
                aria-label="Menu"
            >
                <div className="slats absolute inset-y-0 right-0 w-1/3 opacity-60" aria-hidden />
                <div className="relative flex h-18 items-center justify-between px-5">
                    <SalonLogo compact />
                    <button
                        type="button"
                        onClick={() => setOpen(false)}
                        className="border-line grid size-11 place-items-center rounded-full border"
                        aria-label="Close menu"
                    >
                        <X className="size-5" />
                    </button>
                </div>
                <nav className="relative flex-1 overflow-y-auto px-6 pt-6" aria-label="Mobile">
                    <ul className="border-line border-t">
                        {NAV.map((item, i) => {
                            const active = route().current(item.route);
                            return (
                                <li key={item.route} className="border-line border-b">
                                    <Link
                                        href={route(item.route)}
                                        onClick={() => setOpen(false)}
                                        aria-current={active ? 'page' : undefined}
                                        className={`flex items-baseline gap-4 py-4 transition-all duration-500 ${open ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}
                                        style={{ transitionDelay: open ? `${60 + i * 50}ms` : '0ms' }}
                                    >
                                        <span className="text-taupe w-6 font-sans text-xs">{String(i + 1).padStart(2, '0')}</span>
                                        <span className={`font-display text-[2.6rem] leading-none ${active ? 'text-gold-deep italic' : 'text-ink'}`}>
                                            {item.label}
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                    <p className="text-cocoa mt-8 text-sm leading-relaxed">
                        {salon.address_lines.map((l) => (
                            <span key={l} className="block">
                                {l}
                            </span>
                        ))}
                    </p>
                </nav>
                <div className="border-line bg-ivory relative grid grid-cols-2 gap-3 border-t px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                    <Link href={route('booking.create')} onClick={() => setOpen(false)} className="btn-gold !py-3.5">
                        <CalendarHeart className="size-4" /> Book
                    </Link>
                    <a href={salon.phone_href} className="btn-outline !py-3.5">
                        <Phone className="size-4" /> Call
                    </a>
                </div>
            </div>
        </>
    );
}
