import type { ReactNode } from 'react';

export function SectionHeading({ eyebrow, title, children, align = 'center', as: Tag = 'h2' }: { eyebrow?: string; title: ReactNode; children?: ReactNode; align?: 'center' | 'left'; as?: 'h1' | 'h2' }) {
    const center = align === 'center';
    return (
        <div className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
            {eyebrow && (
                <p className={`eyebrow flex items-center gap-3 ${center ? 'justify-center' : ''}`}>
                    <span className="h-px w-8 bg-gold" aria-hidden />
                    {eyebrow}
                    {center && <span className="h-px w-8 bg-gold" aria-hidden />}
                </p>
            )}
            <Tag className="display mt-4 text-3xl leading-tight md:text-[2.6rem]">{title}</Tag>
            {children && <div className="mt-4 text-[1.02rem] leading-relaxed text-cocoa">{children}</div>}
        </div>
    );
}
