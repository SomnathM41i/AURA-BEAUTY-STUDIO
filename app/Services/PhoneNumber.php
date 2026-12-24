<?php

namespace App\Services;

class PhoneNumber
{
    /**
     * Normalise an Indian mobile number to E.164 digits (no "+"), e.g. 919876543210.
     * Returns null if it does not look like a valid number.
     */
    public static function normalize(?string $input): ?string
    {
        $digits = preg_replace('/\D/', '', (string) $input);

        if (strlen($digits) === 10 && preg_match('/^[6-9]/', $digits)) {
            return '91'.$digits;
        }
        if (strlen($digits) === 11 && str_starts_with($digits, '0')) {
            return self::normalize(substr($digits, 1));
        }
        if (strlen($digits) === 12 && str_starts_with($digits, '91') && preg_match('/^91[6-9]/', $digits)) {
            return $digits;
        }

        return null;
    }
}
