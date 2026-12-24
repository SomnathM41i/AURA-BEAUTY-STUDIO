import { usePage } from '@inertiajs/react';
import { Instagram } from 'lucide-react';
import type { GalleryItem, SharedData } from '@/types';

export function InstagramStrip({ items }: { items: GalleryItem[] }) {
    const { salon } = usePage<SharedData>().props;
    return (
        <section className="bg-blush/60 py-20 md:py-24" aria-labelledby="ig-heading">
            <div className="mx-auto max-w-7xl px-5 md:px-8">
                <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
                    <div>
                        <p className="eyebrow">On Instagram</p>
                        <h2 id="ig-heading" className="display mt-3 text-3xl md:text-4xl">@{salon.instagram_handle}</h2>
                        <p className="mt-3 max-w-md text-cocoa">Fresh transformations, nail sets and studio moments, posted by the team.</p>
                    </div>
                    <a href={salon.instagram_url} target="_blank" rel="noopener" className="btn-gold">
                        <Instagram className="size-4" /> Follow on Instagram
                    </a>
                </div>
                <div className="mt-10 grid grid-cols-3 gap-2 md:grid-cols-6 md:gap-3">
                    {items.slice(0, 6).map((g) => (
                        <a key={g.id} href={g.source_url ?? salon.instagram_url} target="_blank" rel="noopener" className="group relative block overflow-hidden rounded-xl">
                            <img src={g.src} alt={g.title} loading="lazy" className="aspect-square w-full object-cover transition duration-700 group-hover:scale-105" />
                            <span className="absolute inset-0 grid place-items-center bg-ink/0 text-white opacity-0 transition group-hover:bg-ink/40 group-hover:opacity-100">
                                <Instagram className="size-5" />
                            </span>
                        </a>
                    ))}
                </div>
            </div>
        </section>
    );
}
