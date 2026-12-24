import { usePage } from '@inertiajs/react';
import type { SharedData } from '@/types';

export default function AppLogo() {
    const { salon } = usePage<SharedData>().props;
    return (
        <>
            <img src={salon.logo} alt="" className="size-8 shrink-0 rounded-full object-cover ring-1 ring-gold/40" />
            <div className="ml-1 grid flex-1 text-left leading-none">
                <span className="truncate font-display text-[0.95rem] font-semibold tracking-[0.2em] text-ink">AURA</span>
                <span className="mt-1 truncate text-[0.55rem] tracking-[0.3em] text-gold-deep uppercase">Studio Manager</span>
            </div>
        </>
    );
}
