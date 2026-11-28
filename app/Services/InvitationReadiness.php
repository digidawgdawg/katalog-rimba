<?php

namespace App\Services;

class InvitationReadiness
{
    /** @param array<string, mixed> $details
     * @return array{completed: int, total: int, next: ?string, checks: array<string, bool>}
     */
    public function forDetails(array $details): array
    {
        $has = fn (string $field): bool => is_string($details[$field] ?? null) && trim($details[$field]) !== '';
        $names = $has('bride') && $has('groom');
        $checks = ['names' => $names && $has('title'), 'date' => $has('date'), 'venue' => $has('venue')];
        $next = ! $checks['names'] ? ($names ? 'cover' : 'couple') : (! $checks['date'] || ! $checks['venue'] ? 'event' : null);

        return ['completed' => count(array_filter($checks)), 'total' => count($checks), 'next' => $next, 'checks' => $checks];
    }
}
