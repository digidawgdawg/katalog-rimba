<?php

namespace App\Policies;

use App\Models\Invitation;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class InvitationPolicy
{
    public function review(User $user, Invitation $invitation): Response
    {
        if ($user->id !== $invitation->user_id || $user->id !== $invitation->order->user_id) {
            return Response::denyAsNotFound();
        }

        return ! $user->is_admin && $user->hasVerifiedEmail() && $invitation->order->isPaid()
            && ! $invitation->order->is_demo && $invitation->first_published_at !== null
            ? Response::allow() : Response::deny('Ulasan tersedia setelah pembayaran lunas dan undangan pertama kali diterbitkan.');
    }

    public function update(User $user, Invitation $invitation): Response
    {
        if ($user->id !== $invitation->user_id) {
            return Response::denyAsNotFound();
        }

        return $invitation->order->allowsInvitationAccess() && ! $invitation->isExpired() ? Response::allow() : Response::deny('Undangan belum dibayar atau sudah tidak aktif.');
    }
}
