<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\MessageLog;
use App\Models\MessageTemplate;
use App\Services\PhoneNumber;
use App\Services\SalonSettings;
use App\Services\WhatsApp\MessageDispatcher;
use App\Services\WhatsApp\WhatsAppService;
use App\Support\Presenters;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class WhatsAppController extends Controller
{
    public function __construct(private WhatsAppService $whatsapp, private SalonSettings $settings) {}

    public function index(Request $request): Response
    {
        $tab = $request->query('status', 'outbox');

        $messages = MessageLog::with(['customer:id,name', 'appointment'])
            ->when($tab === 'outbox', fn ($q) => $q->whereIn('status', ['queued', 'prepared'])->orderByRaw('coalesce(due_at, created_at)'))
            ->when($tab !== 'outbox', fn ($q) => $q->latest())
            ->paginate(25)->withQueryString()->through(fn ($m) => Presenters::message($m));

        return Inertia::render('admin/whatsapp/index', [
            'tab' => $tab,
            'messages' => $messages,
            'templates' => MessageTemplate::orderBy('id')->get(),
            'templateLabels' => WhatsAppService::TEMPLATES,
            'placeholders' => WhatsAppService::PLACEHOLDERS,
            'automation' => [
                'whatsapp_number' => $this->settings->get('whatsapp_number'),
                'reminder_hours_before' => array_values((array) $this->settings->get('reminder_hours_before', [])),
                'follow_up_hours_after' => (int) $this->settings->get('follow_up_hours_after'),
                'notify_owner_on_new_booking' => (bool) $this->settings->get('notify_owner_on_new_booking'),
            ],
            'connection' => $this->whatsapp->connectionStatus(),
            'sample' => $this->whatsapp->customerToSalonLink(['name' => 'Sample Customer', 'service' => 'Hair Botox', 'date' => 'Saturday, 26 December 2026', 'time' => '11:00 AM']),
        ]);
    }

    public function updateTemplate(Request $request, MessageTemplate $template): RedirectResponse
    {
        $data = $request->validate([
            'body' => ['required', 'string', 'max:1000'],
            'is_active' => ['boolean'],
        ]);
        $template->update($data);

        return back()->with('success', "Template \"{$template->name}\" saved.");
    }

    public function updateAutomation(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'whatsapp_number' => ['required', 'string', 'max:20'],
            'reminder_hours_before' => ['array', 'max:3'],
            'reminder_hours_before.*' => ['integer', 'min:1', 'max:168'],
            'follow_up_hours_after' => ['required', 'integer', 'min:1', 'max:720'],
            'notify_owner_on_new_booking' => ['boolean'],
        ]);

        $wa = PhoneNumber::normalize($data['whatsapp_number']);
        if (! $wa) {
            throw ValidationException::withMessages(['whatsapp_number' => 'Enter a valid Indian WhatsApp number.']);
        }
        $data['whatsapp_number'] = $wa;
        $data['reminder_hours_before'] = collect($data['reminder_hours_before'] ?? [])->unique()->sortDesc()->values()->all();

        $this->settings->set($data);

        return back()->with('success', 'WhatsApp automation settings saved.');
    }

    /** Render the test template for any number, without creating a customer. */
    public function test(Request $request): RedirectResponse
    {
        $data = $request->validate(['phone' => ['required', 'string', 'max:20']]);
        $phone = PhoneNumber::normalize($data['phone']);
        if (! $phone) {
            throw ValidationException::withMessages(['phone' => 'Enter a valid Indian mobile number.']);
        }

        $template = $this->whatsapp->template('test_message');
        $log = MessageLog::create([
            'template_key' => 'test_message',
            'recipient' => $phone,
            'body' => $this->whatsapp->render($template?->body ?? 'Test message from {salon_name}.'),
            'channel' => $this->whatsapp->gateway()->channel(),
            'status' => 'queued',
        ]);
        $this->whatsapp->gateway()->deliver($log);
        $log->refresh();

        return back()->with([
            $log->status === 'failed' ? 'error' : 'success' => $log->status === 'failed' ? 'Test failed: '.$log->error : 'Test message '.$log->status.'.',
            'whatsapp' => Presenters::message($log),
        ]);
    }

    public function dispatchDue(MessageDispatcher $dispatcher): RedirectResponse
    {
        $counts = $dispatcher->run();

        return back()->with('success', "Checked for due messages: {$counts['reminders']} reminder(s) and {$counts['follow_ups']} follow-up(s) queued.");
    }

    /** Staff confirm they sent (or chose to skip) a click-to-chat message. */
    public function updateMessage(Request $request, MessageLog $message): RedirectResponse
    {
        $data = $request->validate(['status' => ['required', Rule::in(['sent', 'skipped', 'prepared'])]]);

        if ($data['status'] === 'prepared') {
            // Opening a queued reminder: deliver through the gateway.
            $this->whatsapp->gateway()->deliver($message);
        } else {
            $message->update(['status' => $data['status'], 'sent_at' => $data['status'] === 'sent' ? now() : null]);
            if ($message->customer) {
                Activity::record('whatsapp.'.$data['status'], (WhatsAppService::TEMPLATES[$message->template_key] ?? 'Message').' '.$data['status'].' to '.$message->customer->name, $message->customer, $message->appointment);
            }
        }

        return back()->with('success', 'Message marked '.$data['status'].'.');
    }
}
