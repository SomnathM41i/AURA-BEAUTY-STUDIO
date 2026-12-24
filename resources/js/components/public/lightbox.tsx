import { ChevronLeft, ChevronRight, Instagram, X } from 'lucide-react';
import { useCallback, useEffect } from 'react';
import type { GalleryItem } from '@/types';

export function Lightbox({ items, index, onClose, onChange }: { items: GalleryItem[]; index: number | null; onClose: () => void; onChange: (i: number) => void }) {
    const open = index !== null;
    const item = open ? items[index] : null;

    const step = useCallback(
        (d: number) => {
            if (index === null) return;
            onChange((index + d + items.length) % items.length);
        },
        [index, items.length, onChange],
    );

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowRight') step(1);
            if (e.key === 'ArrowLeft') step(-1);
        };
        document.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, [open, onClose, step]);

    if (!item) return null;

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/95 p-4 animate-in fade-in duration-300" role="dialog" aria-modal="true" aria-label={item.title} onClick={onClose}>
            <button type="button" className="absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Close" onClick={onClose}>
                <X className="size-5" />
            </button>
            <button type="button" className="absolute left-3 grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 md:left-8" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); step(-1); }}>
                <ChevronLeft className="size-5" />
            </button>
            <figure className="flex max-h-full flex-col items-center" onClick={(e) => e.stopPropagation()}>
                <img key={item.src} src={item.src} alt={item.title} className="max-h-[78vh] max-w-[88vw] rounded-2xl object-contain animate-in zoom-in-95 fade-in duration-300 md:max-w-[70vw]" />
                <figcaption className="mt-4 flex items-center gap-4 text-sm text-ivory/80">
                    <span className="font-display tracking-[0.06em] text-ivory">{item.title}</span>
                    <span className="text-gold-light">{item.category}</span>
                    {item.source_url && (
                        <a href={item.source_url} target="_blank" rel="noopener" className="flex items-center gap-1.5 underline-offset-4 hover:underline">
                            <Instagram className="size-4" /> View post
                        </a>
                    )}
                </figcaption>
                <p className="mt-1 text-xs text-ivory/40">{index! + 1} / {items.length}</p>
            </figure>
            <button type="button" className="absolute right-3 grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 md:right-8" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); step(1); }}>
                <ChevronRight className="size-5" />
            </button>
        </div>
    );
}
