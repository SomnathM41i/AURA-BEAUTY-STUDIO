import { Link, usePage } from '@inertiajs/react';
import { CalendarHeart } from 'lucide-react';
import type { SharedData } from '@/types';
import { bookingMessage, waLink } from '@/lib/format';
import { WhatsAppIcon } from './whatsapp-icon';

/** Thumb-reach booking actions for phone visitors arriving from Instagram. */
export function MobileActionBar() {
    const { salon } = usePage<SharedData>().props;

    return (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ivory/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm md:hidden">
            <div className="grid grid-cols-2 gap-3">
                <a href={waLink(salon.whatsapp_number, bookingMessage(salon.salon_name))} target="_blank" rel="noopener" className="btn-whatsapp !px-3">
                    <WhatsAppIcon className="size-4" /> WhatsApp
                </a>
                <Link href={route('booking.create')} className="btn-gold !px-3">
                    <CalendarHeart className="size-4" /> Book now
                </Link>
            </div>
        </div>
    );
}
