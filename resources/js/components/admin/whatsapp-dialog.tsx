import { router } from '@inertiajs/react';
import { AlertTriangle, Check, Copy, ExternalLink, Info } from 'lucide-react';
import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { WhatsAppIcon } from '@/components/public/whatsapp-icon';
import type { MessageLog } from '@/types';
import { Btn } from './ui';

export const TEMPLATE_LABELS: Record<string, string> = {
    customer_booking_request: 'Customer booking request',
    booking_acknowledgement: 'Booking request received',
    booking_confirmation: 'Appointment confirmed',
    appointment_reminder: 'Appointment reminder',
    appointment_cancellation: 'Appointment cancelled',
    appointment_rescheduled: 'Appointment rescheduled',
    follow_up: 'Follow-up after visit',
    owner_new_booking: 'Salon alert: new booking',
    test_message: 'Test message',
};

export const MESSAGE_STATUS: Record<MessageLog['status'], { label: string; className: string }> = {
    queued: { label: 'Due to send', className: 'bg-amber-50 text-amber-800 ring-amber-200' },
    prepared: { label: 'Ready to send', className: 'bg-sky-50 text-sky-800 ring-sky-200' },
    sent: { label: 'Sent', className: 'bg-teal-50 text-teal-800 ring-teal-200' },
    simulated: { label: 'Simulated', className: 'bg-violet-50 text-violet-800 ring-violet-200' },
    failed: { label: 'Failed', className: 'bg-rose-50 text-rose-700 ring-rose-200' },
    skipped: { label: 'Not sent', className: 'bg-stone-100 text-stone-600 ring-stone-200' },
};

export function MessageStatus({ status }: { status: MessageLog['status'] }) {
    const m = MESSAGE_STATUS[status];
    return <span className={`inline-flex rounded-full px-2 py-0.5 text-[0.7rem] font-medium ring-1 ring-inset ${m.className}`}>{m.label}</span>;
}

/** Opens a prepared click-to-chat message and lets staff record that it was sent. */
export function openAndMark(m: MessageLog) {
    window.open(m.url, '_blank', 'noopener');
    if (m.status === 'queued' || m.status === 'prepared') {
        router.patch(route('admin.whatsapp.messages.update', m.id), { status: 'sent' }, { preserveScroll: true, preserveState: true });
    }
}

export function WhatsAppDialog({ message, onClose }: { message: MessageLog | null; onClose: () => void }) {
    const [copied, setCopied] = useState(false);
    if (!message) return null;

    const skipped = message.status === 'skipped' || message.status === 'failed';
    const sendable = message.status === 'prepared' || message.status === 'queued';

    return (
        <Dialog open={!!message} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-w-lg min-w-0 overflow-hidden">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <WhatsAppIcon className="size-5 text-[#1f7a4d]" /> {TEMPLATE_LABELS[message.template_key] ?? 'WhatsApp message'}
                    </DialogTitle>
                    <DialogDescription>
                        To {message.customer?.name ?? 'recipient'} · +{message.recipient}
                    </DialogDescription>
                </DialogHeader>

                {skipped ? (
                    <div className="flex gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                        <AlertTriangle className="size-4 shrink-0" />
                        <p>
                            <strong>Not sent.</strong> {message.error}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="rounded-2xl bg-[#e7f3ec] p-3">
                            <div className="ml-auto max-w-[92%] rounded-xl rounded-tr-sm bg-[#d9fdd3] px-3.5 py-2.5 text-[0.85rem] leading-relaxed whitespace-pre-wrap text-[#111b21] shadow-sm [overflow-wrap:anywhere]">{message.body}</div>
                        </div>
                        {message.status === 'simulated' && (
                            <p className="flex items-center gap-2 text-xs text-violet-700">
                                <Info className="size-3.5" /> Simulated mode: this message was logged, not sent.
                            </p>
                        )}
                        {message.channel === 'click_to_chat' && sendable && (
                            <p className="flex items-start gap-2 text-xs text-muted-foreground">
                                <Info className="mt-0.5 size-3.5 shrink-0" /> Click-to-chat mode: WhatsApp opens with this message written. Press send in WhatsApp to deliver it.
                            </p>
                        )}
                    </>
                )}

                <div className="flex flex-wrap justify-end gap-2">
                    {!skipped && (
                        <Btn
                            variant="outline"
                            onClick={() => {
                                navigator.clipboard?.writeText(message.body);
                                setCopied(true);
                            }}
                        >
                            {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? 'Copied' : 'Copy text'}
                        </Btn>
                    )}
                    {sendable && (
                        <Btn
                            variant="whatsapp"
                            onClick={() => {
                                openAndMark(message);
                                onClose();
                            }}
                        >
                            <ExternalLink className="size-4" /> Open in WhatsApp
                        </Btn>
                    )}
                    <Btn variant="ghost" onClick={onClose}>
                        Close
                    </Btn>
                </div>
            </DialogContent>
        </Dialog>
    );
}
