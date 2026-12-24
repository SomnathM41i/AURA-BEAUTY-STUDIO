export interface SalonProfile {
    salon_name: string;
    tagline: string;
    short_intro: string;
    logo: string;
    phone: string;
    phone_href: string;
    whatsapp_number: string;
    email: string | null;
    address_lines: string[];
    address: string;
    instagram_handle: string;
    instagram_url: string;
    google_maps_url: string;
    directions_url: string;
    map_embed_url: string;
    street_view_embed_url: string | null;
    hours_verified: boolean;
    opening_hours: Record<string, { open: string; close: string; closed: boolean }>;
    booking_policy: string;
    demo_mode: boolean;
}

export interface FlashMessage {
    success?: string | null;
    error?: string | null;
    whatsapp?: MessageLog | null;
}

export interface PublicService {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    image: string | null;
    duration_minutes: number;
    price: number | null;
    price_suffix: string | null;
    promo_price: number | null;
    promotion: { title: string; discount_percent: number; ends_on: string } | null;
    is_sample: boolean;
    is_bookable: boolean;
    is_featured: boolean;
    category: string;
    category_slug: string;
}

export interface CatalogCategory {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    services: PublicService[];
}

export interface PublicPromotion {
    id: number;
    title: string;
    description: string | null;
    discount_percent: number;
    ends_on: string;
    applies_to_all: boolean;
    services: string[];
}

export interface GalleryItem {
    id: number;
    title: string;
    category: string;
    src: string;
    source_url: string | null;
}

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';

export interface CustomerSummary {
    id: number;
    name: string;
    phone: string;
    phone_display: string;
    email: string | null;
    is_demo: boolean;
}

export interface Customer extends CustomerSummary {
    notes: string | null;
    whatsapp_updates_consent: boolean;
    marketing_consent: boolean;
    marketing_consent_at: string | null;
    whatsapp_opted_out_at: string | null;
    source: string;
    created_at: string;
    total_visits: number | null;
    total_bookings: number | null;
    last_visit: string | null;
}

export interface Appointment {
    id: number;
    reference: string;
    service_id: number | null;
    service_name: string;
    starts_at: string;
    ends_at: string;
    date: string;
    time: string;
    duration_minutes: number;
    price_quoted: number | null;
    discount_percent: number | null;
    status: AppointmentStatus;
    source: string;
    customer_notes: string | null;
    internal_notes: string | null;
    confirmed_at: string | null;
    completed_at: string | null;
    cancelled_at: string | null;
    cancellation_reason: string | null;
    previous_starts_at: string | null;
    follow_up_at: string | null;
    is_demo: boolean;
    created_at: string;
    customer: CustomerSummary | null;
}

export interface MessageLog {
    id: number;
    template_key: string;
    recipient: string;
    body: string;
    channel: string;
    status: 'queued' | 'prepared' | 'sent' | 'simulated' | 'failed' | 'skipped';
    error: string | null;
    due_at: string | null;
    sent_at: string | null;
    created_at: string;
    url: string;
    appointment: { id: number; reference: string; service_name: string; starts_at: string } | null;
    customer: { id: number; name: string } | null;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: { url: string | null; label: string; active: boolean }[];
}

export interface Slot {
    time: string;
    available: boolean;
    reason?: string | null;
}
