<?php

namespace App\Services;

use App\Models\Appointment;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;

/**
 * Generates bookable time slots from the configured opening hours, slot
 * interval, chair capacity and existing appointments.
 */
class AvailabilityService
{
    public function __construct(private SalonSettings $settings) {}

    /** @return array{0: CarbonImmutable, 1: CarbonImmutable}|null */
    public function hoursFor(CarbonInterface $date): ?array
    {
        $date = CarbonImmutable::parse($date->toDateString());

        if (in_array($date->toDateString(), (array) $this->settings->get('closed_dates', []), true)) {
            return null;
        }

        $day = strtolower($date->format('D'));
        $hours = $this->settings->get('opening_hours')[$day] ?? null;

        if (! $hours || ($hours['closed'] ?? false)) {
            return null;
        }

        return [
            $date->setTimeFromTimeString($hours['open']),
            $date->setTimeFromTimeString($hours['close']),
        ];
    }

    public function earliestStart(): CarbonImmutable
    {
        return CarbonImmutable::now()->addMinutes((int) $this->settings->get('min_notice_minutes', 60));
    }

    public function lastBookableDate(): CarbonImmutable
    {
        return CarbonImmutable::today()->addDays((int) $this->settings->get('max_advance_days', 45));
    }

    /**
     * @return list<array{time: string, available: bool}>
     */
    public function slotsFor(int $durationMinutes, CarbonInterface $date, ?int $ignoreAppointmentId = null): array
    {
        $hours = $this->hoursFor($date);
        if (! $hours || CarbonImmutable::parse($date)->startOfDay()->gt($this->lastBookableDate())) {
            return [];
        }

        [$open, $close] = $hours;
        $interval = max(5, (int) $this->settings->get('slot_interval_minutes', 30));
        $earliest = $this->earliestStart();

        $existing = Appointment::query()
            ->whereIn('status', Appointment::BLOCKING)
            ->overlapping($open, $close)
            ->when($ignoreAppointmentId, fn ($q) => $q->whereKeyNot($ignoreAppointmentId))
            ->get(['id', 'starts_at', 'ends_at']);

        $slots = [];
        for ($start = $open; $start->addMinutes($durationMinutes)->lte($close); $start = $start->addMinutes($interval)) {
            if ($start->lt($earliest)) {
                continue;
            }
            $end = $start->addMinutes($durationMinutes);
            $slots[] = [
                'time' => $start->format('H:i'),
                'available' => $this->peakConcurrency($existing, $start, $end) < $this->capacity(),
            ];
        }

        return $slots;
    }

    /**
     * Validate a requested start time. Returns an error message, or null when bookable.
     *
     * @param  list<string>  $blockingStatuses
     */
    public function check(
        CarbonInterface $start,
        int $durationMinutes,
        ?int $ignoreAppointmentId = null,
        array $blockingStatuses = Appointment::BLOCKING,
        bool $enforceNotice = true,
    ): ?string {
        $start = CarbonImmutable::parse($start);
        $end = $start->addMinutes($durationMinutes);

        if ($enforceNotice && $start->lt($this->earliestStart())) {
            return 'This time is too soon. Please choose a later slot.';
        }
        if (! $enforceNotice && $start->isPast()) {
            return 'This time is in the past.';
        }
        if ($enforceNotice && $start->startOfDay()->gt($this->lastBookableDate())) {
            return 'Bookings can be made up to '.$this->settings->get('max_advance_days').' days ahead.';
        }

        $hours = $this->hoursFor($start);
        if (! $hours) {
            return 'The salon is closed on this day.';
        }
        if ($start->lt($hours[0]) || $end->gt($hours[1])) {
            return 'This appointment would fall outside opening hours ('.$hours[0]->format('g:i A').' – '.$hours[1]->format('g:i A').').';
        }

        $existing = Appointment::query()
            ->whereIn('status', $blockingStatuses)
            ->overlapping($start, $end)
            ->when($ignoreAppointmentId, fn ($q) => $q->whereKeyNot($ignoreAppointmentId))
            ->get(['id', 'starts_at', 'ends_at']);

        if ($this->peakConcurrency($existing, $start, $end) >= $this->capacity()) {
            return 'This time overlaps with other appointments and the salon is fully booked then.';
        }

        return null;
    }

    /**
     * Month view for the booking calendar: which days are open and have at least one free slot.
     *
     * @return list<array{date: string, open: bool, available: int}>
     */
    public function month(int $durationMinutes, CarbonInterface $month): array
    {
        $first = CarbonImmutable::parse($month)->startOfMonth();
        $days = [];
        $today = CarbonImmutable::today();

        for ($d = $first; $d->month === $first->month; $d = $d->addDay()) {
            $inRange = $d->gte($today) && $d->lte($this->lastBookableDate());
            $slots = $inRange ? $this->slotsFor($durationMinutes, $d) : [];
            $days[] = [
                'date' => $d->toDateString(),
                'open' => $inRange && $this->hoursFor($d) !== null,
                'available' => count(array_filter($slots, fn ($s) => $s['available'])),
            ];
        }

        return $days;
    }

    public function capacity(): int
    {
        return max(1, (int) $this->settings->get('capacity', 1));
    }

    /** Highest number of existing appointments running at the same moment within [start, end). */
    private function peakConcurrency($appointments, CarbonInterface $start, CarbonInterface $end): int
    {
        $points = [$start];
        foreach ($appointments as $a) {
            if ($a->starts_at->gt($start) && $a->starts_at->lt($end)) {
                $points[] = $a->starts_at;
            }
        }

        $peak = 0;
        foreach ($points as $p) {
            $count = $appointments->filter(fn ($a) => $a->starts_at->lte($p) && $a->ends_at->gt($p))->count();
            $peak = max($peak, $count);
        }

        return $peak;
    }
}
