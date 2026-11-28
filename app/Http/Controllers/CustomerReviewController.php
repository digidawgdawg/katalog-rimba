<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCustomerReviewRequest;
use App\Models\CustomerReview;
use App\Models\Invitation;
use App\Services\AdminCustomerActivities;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;

class CustomerReviewController extends Controller
{
    public function store(StoreCustomerReviewRequest $request, Invitation $invitation, AdminCustomerActivities $activities): RedirectResponse
    {
        DB::transaction(function () use ($request, $invitation, $activities): void {
            $locked = Invitation::with('order')->lockForUpdate()->findOrFail($invitation->id);
            Gate::authorize('review', $locked);
            $review = CustomerReview::where('user_id', $request->user()->id)->lockForUpdate()->first();
            $event = $review ? 'review_updated' : 'review_submitted';
            $data = $request->safe()->only(['display_name', 'rating', 'text']) + [
                'user_id' => $request->user()->id, 'invitation_id' => $locked->id, 'status' => 'pending',
                'revision' => ($review?->revision ?? 0) + 1, 'consented_at' => now(), 'reviewed_by' => null, 'reviewed_at' => null,
            ];
            if ($review) {
                $review->update($data);
            } else {
                CustomerReview::create($data);
            }
            $activities->record($locked, $event);
        });

        return redirect()->to(route('dashboard').'#review')->with('status', 'Ulasan Anda terkirim dan menunggu persetujuan admin. Terima kasih sudah berbagi pengalaman.');
    }

    public function moderate(Request $request, CustomerReview $review): RedirectResponse
    {
        Gate::authorize('admin');
        $data = $request->validate(['action' => ['required', 'in:approve,hide'], 'revision' => ['required', 'integer', 'min:1']]);
        DB::transaction(function () use ($request, $review, $data): void {
            $locked = CustomerReview::with('user', 'invitation.order')->lockForUpdate()->findOrFail($review->id);
            abort_unless($locked->revision === (int) $data['revision'], 422, 'Pelanggan sudah mengubah ulasan ini. Muat ulang halaman untuk memeriksa versi terbaru.');
            if ($data['action'] === 'approve') {
                abort_unless(Gate::forUser($locked->user)->allows('review', $locked->invitation), 422, 'Ulasan ini tidak lagi memenuhi syarat untuk ditampilkan.');
            }
            $status = $data['action'] === 'approve' ? 'approved' : 'hidden';
            if ($locked->status === $status) {
                return;
            }
            $locked->update(['status' => $status, 'reviewed_by' => $request->user('admin')->id, 'reviewed_at' => now()]);
        });
        Log::info('rimba.review.moderated', ['review_id' => $review->id, 'admin_id' => $request->user('admin')->id, 'action' => $data['action']]);

        return back()->with('status', $data['action'] === 'approve' ? 'Ulasan disetujui dan ditampilkan di beranda.' : 'Ulasan disembunyikan dari beranda.');
    }
}
