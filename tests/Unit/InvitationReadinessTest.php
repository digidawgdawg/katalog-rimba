<?php

namespace Tests\Unit;

use App\Services\InvitationReadiness;
use PHPUnit\Framework\TestCase;

class InvitationReadinessTest extends TestCase
{
    public function test_empty_and_partial_data_point_to_the_next_real_missing_field(): void
    {
        $readiness = new InvitationReadiness;
        $empty = $readiness->forDetails([]);
        $this->assertSame(0, $empty['completed']);
        $this->assertSame('couple', $empty['next']);
        $names = ['bride' => 'Sari', 'groom' => 'Liber', 'title' => 'Pernikahan Sari & Liber'];
        $this->assertSame('event', $readiness->forDetails($names)['next']);
        $this->assertSame(2, $readiness->forDetails($names + ['date' => '2027-06-20'])['completed']);
        $this->assertSame('cover', $readiness->forDetails(['bride' => 'Sari', 'groom' => 'Liber'])['next']);
    }

    public function test_optional_content_never_inflates_required_progress(): void
    {
        $details = ['bride' => 'Sari', 'groom' => 'Liber', 'title' => 'Pernikahan Sari & Liber', 'date' => '2027-06-20', 'venue' => 'Jakarta', 'section_visibility' => ['gallery' => false], 'story' => ''];
        $summary = (new InvitationReadiness)->forDetails($details);
        $this->assertSame(3, $summary['completed']);
        $this->assertSame(3, $summary['total']);
        $this->assertNull($summary['next']);
        $this->assertSame(0, (new InvitationReadiness)->forDetails(['bride' => ' ', 'date' => null, 'venue' => []])['completed']);
    }
}
