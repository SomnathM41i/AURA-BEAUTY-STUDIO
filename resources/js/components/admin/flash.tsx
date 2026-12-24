import { usePage } from '@inertiajs/react';
import { CheckCircle2, X, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { MessageLog, SharedData } from '@/types';
import { WhatsAppDialog } from './whatsapp-dialog';

/** Toasts for flash messages and the WhatsApp "message ready" dialog. */
export function AdminFlash() {
    const { flash, errors } = usePage<SharedData & { errors: Record<string, string> }>().props;
    const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [message, setMessage] = useState<MessageLog | null>(null);

    useEffect(() => {
        if (flash.error) setToast({ type: 'error', text: flash.error });
        else if (flash.success) setToast({ type: 'success', text: flash.success });
        if (flash.whatsapp) setMessage(flash.whatsapp);
    }, [flash]);

    // Workflow errors (e.g. a confirmation that would double-book a slot) arrive as validation errors.
    useEffect(() => {
        if (errors?.status) setToast({ type: 'error', text: errors.status });
    }, [errors]);

    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(null), 4500);
        return () => clearTimeout(t);
    }, [toast]);

    return (
        <>
            {toast && (
                <div role="status" className="fixed right-4 bottom-4 z-[60] flex max-w-sm items-start gap-3 rounded-xl border border-border bg-white p-4 shadow-xl animate-in slide-in-from-bottom-4 fade-in">
                    {toast.type === 'success' ? <CheckCircle2 className="size-5 shrink-0 text-teal" /> : <XCircle className="size-5 shrink-0 text-destructive" />}
                    <p className="text-sm text-ink">{toast.text}</p>
                    <button type="button" onClick={() => setToast(null)} className="text-muted-foreground hover:text-ink" aria-label="Dismiss">
                        <X className="size-4" />
                    </button>
                </div>
            )}
            <WhatsAppDialog message={message} onClose={() => setMessage(null)} />
        </>
    );
}
