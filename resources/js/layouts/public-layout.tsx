import { Head, usePage } from '@inertiajs/react';
import { Sparkles, X } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { MobileActionBar } from '@/components/public/mobile-action-bar';
import { SiteFooter } from '@/components/public/site-footer';
import { SiteHeader } from '@/components/public/site-header';
import type { SharedData } from '@/types';

export default function PublicLayout({ title, children, hideActionBar = false }: { title?: string; children: ReactNode; hideActionBar?: boolean }) {
    const { salon } = usePage<SharedData>().props;
    const [showDemo, setShowDemo] = useState(false);

    useEffect(() => {
        setShowDemo(salon.demo_mode && sessionStorage.getItem('aura-demo-note') !== 'hidden');
    }, [salon.demo_mode]);

    return (
        <div className="min-h-screen bg-ivory text-ink">
            <Head title={title} />
            <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-ivory">
                Skip to content
            </a>
            {showDemo && (
                <div className="relative bg-cream px-10 py-2 text-center text-[0.72rem] leading-snug text-cocoa">
                    <Sparkles className="mr-1.5 inline size-3.5 text-gold" />
                    Demo website prepared for {salon.salon_name}. Items marked <em>“awaiting confirmation”</em> need the owner's approval.
                    <button
                        type="button"
                        onClick={() => {
                            sessionStorage.setItem('aura-demo-note', 'hidden');
                            setShowDemo(false);
                        }}
                        className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-taupe hover:text-ink"
                        aria-label="Dismiss demo note"
                    >
                        <X className="size-3.5" />
                    </button>
                </div>
            )}
            <SiteHeader />
            <main id="main">{children}</main>
            <SiteFooter />
            {!hideActionBar && <MobileActionBar />}
        </div>
    );
}
