import type { CSSProperties, ReactNode } from 'react';

export function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
    return (
        <p className={`eyebrow flex items-center gap-3 ${light ? '!text-gold-light' : ''}`}>
            <span className={`h-px w-8 ${light ? 'bg-gold-light' : 'bg-gold'}`} aria-hidden />
            {children}
        </p>
    );
}

/** Italic gold accent used inside display headings. */
export function Accent({ children }: { children: ReactNode }) {
    return <span className="font-serif font-medium tracking-normal text-gold-deep italic">{children}</span>;
}

/** A vertical, phone-shaped frame: the studio's photos are 9:16 reel captures. */
export function ReelTile({ src, alt, label, className = '', style }: { src: string; alt: string; label?: string; className?: string; style?: CSSProperties }) {
    return (
        <figure className={`reveal ${/\babsolute\b/.test(className) ? '' : 'relative'} overflow-hidden rounded-[1.75rem] bg-cream shadow-2xl shadow-ink/25 ring-[6px] ring-ivory ${className}`} style={style}>
            <img src={src} alt={alt} className="aspect-[9/16] w-full object-cover" />
            {label && (
                <figcaption className="absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-full bg-ivory/90 px-3 py-1.5 text-[0.7rem] font-medium tracking-wide text-ink backdrop-blur-sm">
                    <span className="size-1.5 rounded-full bg-gold" aria-hidden />
                    {label}
                </figcaption>
            )}
        </figure>
    );
}

/** Left-aligned page opening with an optional visual on the right. */
export function PageHero({ eyebrow, title, intro, actions, aside }: { eyebrow: string; title: ReactNode; intro?: ReactNode; actions?: ReactNode; aside?: ReactNode }) {
    return (
        <section className="relative overflow-hidden border-b border-line">
            <div className="slats pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 opacity-60 lg:block" aria-hidden />
            <div className={`relative mx-auto grid max-w-7xl items-center gap-12 px-5 pt-12 pb-16 md:px-8 md:pt-16 md:pb-20 ${aside ? 'lg:grid-cols-12' : ''}`}>
                <div className={`reveal ${aside ? 'lg:col-span-6' : 'max-w-3xl'}`}>
                    <Eyebrow>{eyebrow}</Eyebrow>
                    <h1 className="display mt-6 text-[2.6rem] leading-[1.05] sm:text-6xl lg:text-[4.2rem]">{title}</h1>
                    {intro && <div className="mt-6 max-w-xl text-[1.06rem] leading-relaxed text-cocoa">{intro}</div>}
                    {actions && <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">{actions}</div>}
                </div>
                {aside && <div className="relative lg:col-span-6">{aside}</div>}
            </div>
        </section>
    );
}
