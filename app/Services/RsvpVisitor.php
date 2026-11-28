<?php

namespace App\Services;

use Illuminate\Http\Request;

class RsvpVisitor
{
    public function key(Request $request, string $slug): string
    {
        if (! $request->hasHeader('X-Rimba-Visitor') && ! $request->hasHeader('X-Rimba-Timestamp') && ! $request->hasHeader('X-Rimba-Signature')) {
            return 'ip|'.$request->ip();
        }
        $key = config('services.rsvp_proxy.key');
        $visitor = $request->header('X-Rimba-Visitor', '');
        $timestamp = $request->header('X-Rimba-Timestamp', '');
        $signature = $request->header('X-Rimba-Signature', '');
        abort_unless(is_string($key) && strlen($key) >= 32
            && preg_match('/\A[a-f0-9]{64}\z/D', $visitor)
            && preg_match('/\A[0-9]{1,12}\z/D', $timestamp)
            && preg_match('/\A[a-f0-9]{64}\z/D', $signature)
            && abs(now()->timestamp - (int) $timestamp) <= 60, 403);
        $payload = $timestamp."\n".$slug."\n".$visitor."\n".$request->getContent();
        abort_unless(hash_equals(hash_hmac('sha256', $payload, $key), $signature), 403);

        return 'proxy|'.$visitor;
    }
}
