import { Link, usePage } from '@inertiajs/react';
import { CalendarDays, Clock, Copy, Hourglass, MapPin, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { WhatsAppIcon } from '@/components/public/whatsapp-icon';
import PublicLayout from '@/layouts/public-layout';
import { durationLabel } from '@/lib/format';
import type { SharedData } from '@/types';

interface Props {
    booking: {
        reference: string;
        status: string;
        service: string;
        date: string;
        time: string;
        duration_minutes: number;
        first_name: string;
        whatsapp_updates: boolean;
    };
    whatsappUrl: string;
}

export default function BookingConfirmed({ booking, whatsappUrl }: Props) {
    const { salon } = usePage<SharedData>().props;
    const [copied, setCopied] = useState(false);
    const confirmed = booking.status === 'confirmed';

    return (
        <PublicLayout title="Booking request received">
            <section className="relative overflow-hidden">
                <div className="slats absolute inset-0 opacity-50" aria-hidden />
                <div className="relative mx-auto max-w-2xl px-5 py-16 text-center md:py-24">
                    <div className="reveal mx-auto grid size-20 place-items-center rounded-full bg-blush ring-8 ring-blush/40">
                        {confirmed ? <Sparkles className="size-8 text-gold-deep" /> : <Hourglass className="size-8 text-gold-deep" />}
                    </div>
                    <p className="eyebrow mt-8">{confirmed ? 'Appointment confirmed' : 'Request received'}</p>
                    <h1 className="display mt-3 text-3xl md:text-4xl">Thank you, {booking.first_name}</h1>
                    <p className="mx-auto mt-4 max-w-md text-cocoa">
                        {confirmed
                            ? 'Your appointment is confirmed. We look forward to seeing you.'
                            : `Your booking request has reached ${salon.salon_name}. It is pending until the studio confirms it${booking.whatsapp_updates ? ', and you will receive the confirmation on WhatsApp' : ''}.`}
                    </p>

                    <div className="reveal mt-10 overflow-hidden rounded-3xl bg-white text-left ring-1 ring-line" style={{ animationDelay: '150ms' }}>
                        <div className="flex items-center justify-between gap-4 bg-ink px-6 py-4 text-ivory">
                            <div>
                                <p className="text-[0.65rem] tracking-[0.25em] text-gold-light uppercase">Booking reference</p>
                                <p className="font-display text-xl tracking-[0.12em]">{booking.reference}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    navigator.clipboard?.writeText(booking.reference);
                                    setCopied(true);
                                }}
                                className="flex items-center gap-1.5 rounded-full border border-ivory/25 px-3 py-1.5 text-xs transition hover:border-gold-light"
                            >
                                <Copy className="size-3.5" /> {copied ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                        <dl className="grid gap-5 p-6 sm:grid-cols-2">
                            <Item icon={Sparkles} label="Service" value={booking.service} />
                            <Item icon={Hourglass} label="Status" value={confirmed ? 'Confirmed' : 'Pending confirmation'} />
                            <Item icon={CalendarDays} label="Date" value={booking.date} />
                            <Item icon={Clock} label="Time" value={`${booking.time} · approx. ${durationLabel(booking.duration_minutes)}`} />
                            <div className="sm:col-span-2">
                                <Item icon={MapPin} label="Where" value={salon.address} />
                            </div>
                        </dl>
                    </div>

                    <div className="reveal mt-8 rounded-3xl bg-cream/80 p-6" style={{ animationDelay: '300ms' }}>
                        <p className="text-sm text-cocoa">Want a faster reply? Send your request to the studio on WhatsApp. The message is already written for you.</p>
                        <a href={whatsappUrl} target="_blank" rel="noopener" className="btn-whatsapp mt-4 w-full !py-4 sm:w-auto sm:!px-8">
                            <WhatsAppIcon className="size-4" /> Send on WhatsApp
                        </a>
                    </div>

                    <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
                        <a href={salon.directions_url} target="_blank" rel="noopener" className="btn-outline">
                            <MapPin className="size-4" /> Directions
                        </a>
                        <Link href={route('home')} className="btn-outline">
                            Back to home
                        </Link>
                    </div>
                    <p className="mt-8 text-xs text-taupe">Please keep your reference. To change or cancel, message the studio on WhatsApp or call {salon.phone}.</p>
                </div>
            </section>
        </PublicLayout>
    );
}

function Item({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: string }) {
    return (
        <div className="flex gap-3">
            <Icon className="mt-0.5 size-4 shrink-0 text-gold" />
            <div>
                <dt className="text-xs tracking-[0.15em] text-taupe uppercase">{label}</dt>
                <dd className="mt-0.5 text-ink">{value}</dd>
            </div>
        </div>
    );
}
