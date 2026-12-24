import { Link, usePage } from '@inertiajs/react';
import { type SharedData } from '@/types';

interface AuthLayoutProps {
    children: React.ReactNode;
    title?: string;
    description?: string;
}

export default function AuthSplitLayout({ children, title, description }: AuthLayoutProps) {
    const { salon } = usePage<SharedData>().props;

    return (
        <div className="grid min-h-dvh bg-ivory lg:grid-cols-2">
            <div className="relative hidden overflow-hidden bg-ink lg:block">
                <img src="/images/ig/haircut-reel.jpg" alt="" className="absolute inset-0 size-full object-cover opacity-55" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-ink/10" />
                <div className="relative flex h-full flex-col justify-between p-12 text-ivory">
                    <Link href={route('home')} className="flex items-center gap-3">
                        <img src={salon.logo} alt="" className="size-12 rounded-full ring-1 ring-gold/50" />
                        <span className="flex flex-col leading-none">
                            <span className="font-display text-xl tracking-[0.22em] text-gold-light">AURA</span>
                            <span className="mt-1 text-[0.58rem] tracking-[0.34em] text-ivory/70 uppercase">Beauty Studio</span>
                        </span>
                    </Link>
                    <div>
                        <p className="font-serif text-4xl leading-tight italic">{salon.tagline}</p>
                        <p className="mt-3 text-sm tracking-[0.25em] text-gold-light uppercase">Studio management</p>
                    </div>
                </div>
            </div>
            <div className="flex items-center justify-center px-6 py-12">
                <div className="w-full max-w-sm space-y-8">
                    <Link href={route('home')} className="flex justify-center lg:hidden">
                        <img src={salon.logo} alt={salon.salon_name} className="size-20 rounded-full ring-1 ring-gold/40" />
                    </Link>
                    <div className="text-center">
                        <h1 className="font-display text-2xl tracking-[0.06em] text-ink">{title}</h1>
                        <p className="mt-2 text-sm text-balance text-muted-foreground">{description}</p>
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
}
