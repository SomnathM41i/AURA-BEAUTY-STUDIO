import { Link, usePage } from '@inertiajs/react';
import type { SharedData } from '@/types';

export function SalonLogo({ inverted = false, compact = false }: { inverted?: boolean; compact?: boolean }) {
    const { salon } = usePage<SharedData>().props;

    return (
        <Link href={route('home')} className="group flex items-center gap-3" aria-label={`${salon.salon_name} home`}>
            <img
                src={salon.logo}
                alt=""
                width={48}
                height={48}
                className={`rounded-full object-cover ring-1 transition duration-500 group-hover:ring-gold ${compact ? 'size-10' : 'size-11 md:size-12'} ${inverted ? 'ring-gold/50' : 'ring-gold/30'}`}
            />
            <span className="flex flex-col leading-none">
                <span className={`font-display text-xl font-semibold tracking-[0.22em] md:text-[1.35rem] ${inverted ? 'text-gold-light' : 'text-ink'}`}>AURA</span>
                <span className={`mt-1 text-[0.58rem] font-medium tracking-[0.34em] uppercase ${inverted ? 'text-ivory/70' : 'text-gold-deep'}`}>Beauty Studio</span>
            </span>
        </Link>
    );
}
