import { usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Clock, Eye, Instagram, MapPin, Navigation, Phone } from 'lucide-react';
import type { SharedData } from '@/types';
import { bookingMessage, hhmmTo12, waLink } from '@/lib/format';
import { WhatsAppIcon } from './whatsapp-icon';

const DAYS: [string, string][] = [
    ['mon', 'Monday'],
    ['tue', 'Tuesday'],
    ['wed', 'Wednesday'],
    ['thu', 'Thursday'],
    ['fri', 'Friday'],
    ['sat', 'Saturday'],
    ['sun', 'Sunday'],
];

export function OpeningHours() {
    const { salon } = usePage<SharedData>().props;
    if (!salon.hours_verified) {
        return <p className="text-sm leading-relaxed text-cocoa">Opening hours are being confirmed. Please call or WhatsApp before visiting.</p>;
    }
    return (
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
            {DAYS.map(([key, label]) => {
                const h = salon.opening_hours[key];
                return (
                    <div key={key} className="contents">
                        <dt className="text-cocoa">{label}</dt>
                        <dd className="text-ink">{!h || h.closed ? 'Closed' : `${hhmmTo12(h.open)} – ${hhmmTo12(h.close)}`}</dd>
                    </div>
                );
            })}
        </dl>
    );
}

export function MapFrame({ className = '', defaultView = 'map' }: { className?: string; defaultView?: 'map' | 'street' }) {
    const { salon } = usePage<SharedData>().props;
    const [view, setView] = useState<'map' | 'street'>(defaultView);
    const street = view === 'street' && salon.street_view_embed_url;
    const tab = (active: boolean) =>
        `rounded-full px-3.5 py-1.5 text-xs font-medium tracking-wide transition ${active ? 'bg-ink text-ivory' : 'text-cocoa hover:text-ink'}`;
    return (
        <div className={`relative overflow-hidden rounded-3xl bg-cream ring-1 ring-line ${className}`}>
            <iframe
                key={street ? 'street' : 'map'}
                title={street ? `Street view outside ${salon.salon_name}` : `Map showing ${salon.salon_name}`}
                src={street ? salon.street_view_embed_url! : salon.map_embed_url}
                className={`block h-full min-h-[320px] w-full ${street ? '' : 'grayscale-[35%] sepia-[15%]'}`}
                style={{ width: '100%', height: '100%', border: 0 }}
                loading="lazy"
                allowFullScreen
                allow="accelerometer; gyroscope; fullscreen"
                referrerPolicy="strict-origin-when-cross-origin"
            />
            {salon.street_view_embed_url && (
                <div role="tablist" aria-label="Map view" className="absolute right-3 bottom-3 flex gap-1 rounded-full bg-ivory/95 p-1 shadow-md ring-1 ring-line">
                    <button type="button" role="tab" aria-selected={view === 'map'} className={tab(view === 'map')} onClick={() => setView('map')}>
                        <MapPin className="mr-1 inline size-3.5" />Map
                    </button>
                    <button type="button" role="tab" aria-selected={view === 'street'} className={tab(view === 'street')} onClick={() => setView('street')}>
                        <Eye className="mr-1 inline size-3.5" />Street view
                    </button>
                </div>
            )}
        </div>
    );
}

export function ContactList() {
    const { salon } = usePage<SharedData>().props;
    const row = 'flex items-start gap-4 rounded-2xl p-3 -mx-3 transition hover:bg-cream';
    const icon = 'grid size-10 shrink-0 place-items-center rounded-full bg-blush text-gold-deep';
    return (
        <div className="space-y-1">
            <a href={salon.directions_url} target="_blank" rel="noopener" className={row}>
                <span className={icon}><MapPin className="size-4" /></span>
                <span>
                    <span className="block text-xs tracking-[0.2em] text-taupe uppercase">Address</span>
                    {salon.address_lines.map((l) => <span key={l} className="block text-ink">{l}</span>)}
                </span>
            </a>
            <a href={salon.phone_href} className={row}>
                <span className={icon}><Phone className="size-4" /></span>
                <span>
                    <span className="block text-xs tracking-[0.2em] text-taupe uppercase">Call</span>
                    <span className="text-ink">{salon.phone}</span>
                </span>
            </a>
            <a href={waLink(salon.whatsapp_number, bookingMessage(salon.salon_name))} target="_blank" rel="noopener" className={row}>
                <span className={icon}><WhatsAppIcon className="size-4" /></span>
                <span>
                    <span className="block text-xs tracking-[0.2em] text-taupe uppercase">WhatsApp</span>
                    <span className="text-ink">Message to book or ask a question</span>
                </span>
            </a>
            <a href={salon.instagram_url} target="_blank" rel="noopener" className={row}>
                <span className={icon}><Instagram className="size-4" /></span>
                <span>
                    <span className="block text-xs tracking-[0.2em] text-taupe uppercase">Instagram</span>
                    <span className="text-ink">@{salon.instagram_handle}</span>
                </span>
            </a>
            <div className={row.replace('transition hover:bg-cream', '')}>
                <span className={icon}><Clock className="size-4" /></span>
                <span className="flex-1">
                    <span className="mb-1 block text-xs tracking-[0.2em] text-taupe uppercase">Opening hours</span>
                    <OpeningHours />
                </span>
            </div>
        </div>
    );
}

export function DirectionsButton() {
    const { salon } = usePage<SharedData>().props;
    return (
        <a href={salon.directions_url} target="_blank" rel="noopener" className="btn-outline">
            <Navigation className="size-4" /> Get directions
        </a>
    );
}
