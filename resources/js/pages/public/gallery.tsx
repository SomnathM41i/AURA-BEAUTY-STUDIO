import { Link, usePage } from '@inertiajs/react';
import { CalendarHeart, Expand, Instagram } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Accent, Eyebrow } from '@/components/public/editorial';
import { Lightbox } from '@/components/public/lightbox';
import { WhatsAppIcon } from '@/components/public/whatsapp-icon';
import PublicLayout from '@/layouts/public-layout';
import { waLink } from '@/lib/format';
import type { GalleryItem, SharedData } from '@/types';

export default function Gallery({ images }: { images: GalleryItem[] }) {
    const { salon } = usePage<SharedData>().props;
    const categories = useMemo(() => ['All', ...Array.from(new Set(images.map((i) => i.category)))], [images]);
    const [filter, setFilter] = useState('All');
    const [index, setIndex] = useState<number | null>(null);
    const visible = filter === 'All' ? images : images.filter((i) => i.category === filter);

    return (
        <PublicLayout title="Gallery">
            {/* Profile-style header */}
            <section className="relative overflow-hidden border-b border-line">
                <div className="slats pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 opacity-60 lg:block" aria-hidden />
                <div className="relative mx-auto grid max-w-7xl gap-10 px-5 pt-12 pb-14 md:px-8 md:pt-16 lg:grid-cols-12 lg:items-end">
                    <div className="reveal lg:col-span-7">
                        <Eyebrow>Gallery</Eyebrow>
                        <h1 className="display mt-6 text-[2.6rem] leading-[1.05] sm:text-6xl lg:text-[4.2rem]">
                            From the <Accent>chair</Accent>
                        </h1>
                        <p className="mt-6 max-w-xl text-[1.06rem] leading-relaxed text-cocoa">
                            Cuts, colour, treatments and nail sets, filmed in the studio and shared on Instagram. Tap any photo to see it larger.
                        </p>
                    </div>
                    <div className="reveal flex items-center gap-5 rounded-3xl bg-ivory p-5 ring-1 ring-line lg:col-span-5" style={{ animationDelay: '120ms' }}>
                        <img src={salon.logo} alt="" className="size-16 shrink-0 rounded-full ring-2 ring-gold/40 ring-offset-2 ring-offset-ivory" />
                        <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-ink">@{salon.instagram_handle}</p>
                            <p className="mt-0.5 text-sm text-taupe">Hair · Skin · Nails · Koregaon Park</p>
                        </div>
                        <a href={salon.instagram_url} target="_blank" rel="noopener" className="btn-gold shrink-0 !px-5">
                            <Instagram className="size-4" /> Follow
                        </a>
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-5 pb-24 md:px-8">
                <div className="sticky top-18 z-20 -mx-5 flex gap-7 overflow-x-auto border-b border-line bg-ivory/95 px-5 backdrop-blur-sm [scrollbar-width:none] md:top-20 md:-mx-8 md:px-8" role="tablist" aria-label="Filter photos">
                    {categories.map((c) => (
                        <button
                            key={c}
                            type="button"
                            role="tab"
                            aria-selected={filter === c}
                            onClick={() => setFilter(c)}
                            className={`shrink-0 border-b-2 py-4 text-sm tracking-wide transition ${filter === c ? 'border-gold text-ink' : 'border-transparent text-taupe hover:text-ink'}`}
                        >
                            {c}
                            <span className="ml-1.5 text-xs text-taupe">{c === 'All' ? images.length : images.filter((i) => i.category === c).length}</span>
                        </button>
                    ))}
                </div>

                <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
                    {visible.map((img, i) => (
                        <button
                            key={img.id}
                            type="button"
                            onClick={() => setIndex(i)}
                            className="group reveal relative overflow-hidden rounded-[1.25rem] bg-cream text-left ring-1 ring-line md:rounded-[1.5rem]"
                            style={{ animationDelay: `${(i % 8) * 60}ms` }}
                            aria-label={`Open photo: ${img.title}`}
                        >
                            <img src={img.src} alt={img.title} loading="lazy" className="aspect-[9/16] w-full object-cover transition duration-700 group-hover:scale-[1.04]" />
                            <span className="absolute top-3 right-3 grid size-8 place-items-center rounded-full bg-ivory/85 text-ink opacity-0 transition group-hover:opacity-100">
                                <Expand className="size-3.5" />
                            </span>
                            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 via-ink/35 to-transparent p-4 pt-14">
                                <span className="block text-[0.62rem] tracking-[0.25em] text-gold-light uppercase">{img.category}</span>
                                <span className="mt-1 block text-sm leading-snug text-ivory">{img.title}</span>
                            </span>
                        </button>
                    ))}
                </div>

                <div className="relative mt-20 overflow-hidden rounded-[2rem] bg-ink px-6 py-12 text-center text-ivory md:px-12">
                    <div className="slats absolute inset-0 opacity-25" aria-hidden />
                    <div className="relative">
                        <p className="font-display text-3xl tracking-[0.05em] md:text-4xl">Love a look?</p>
                        <p className="mt-2 font-serif text-xl text-gold-light italic">Screenshot it and bring it to your appointment.</p>
                        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                            <Link href={route('booking.create')} className="inline-flex items-center justify-center gap-2 rounded-full bg-gold px-8 py-4 text-sm font-medium text-ink transition hover:bg-gold-light">
                                <CalendarHeart className="size-4" /> Book an appointment
                            </Link>
                            <a href={waLink(salon.whatsapp_number, `Hello ${salon.salon_name}, I'd like this look. Sharing a photo.`)} target="_blank" rel="noopener" className="btn-whatsapp !py-4 sm:!px-8">
                                <WhatsAppIcon className="size-4" /> Send the photo on WhatsApp
                            </a>
                        </div>
                    </div>
                </div>
            </section>
            <Lightbox items={visible} index={index} onClose={() => setIndex(null)} onChange={setIndex} />
        </PublicLayout>
    );
}
