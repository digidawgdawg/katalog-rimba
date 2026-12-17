<?php

namespace App\Http\Controllers;

use App\Services\AdminOrderFeed;
use App\Services\AdminOrderInbox;
use Illuminate\Contracts\View\View;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class AdminNotificationController extends Controller
{
    public function index(Request $request, AdminOrderInbox $inbox): View
    {
        Gate::authorize('admin');
        $notifications = $inbox->query($request->user('admin'))->orderByDesc('id')->paginate(20);

        return view('admin.notifications', ['notifications' => $notifications, 'items' => $notifications->getCollection()->map($inbox->present(...))]);
    }

    public function feed(Request $request, AdminOrderInbox $inbox, AdminOrderFeed $feed): JsonResponse
    {
        Gate::authorize('admin');
        $input = $request->validate([
            'section' => ['nullable', Rule::in(['overview', 'orders'])],
            'page' => ['nullable', 'integer', 'min:1', 'max:100000'],
        ]);
        $data = $inbox->summary($request->user('admin'));
        $section = $input['section'] ?? null;
        $fragment = null;
        if ($section === 'overview') {
            $fragment = view('admin.sections.overview', $feed->overview())->render();
        } elseif ($section === 'orders') {
            $filters = $feed->filters($request);
            $fragment = view('admin.partials.orders-live', ['orders' => $feed->orders($filters), 'filters' => $filters])->render();
        }

        return response()->json($data + [
            'inbox_html' => view('admin.partials.notification-items', ['items' => $data['items']])->render(),
            'follow_ups_html' => view('admin.partials.notification-follow-ups', ['followUps' => $data['follow_ups']])->render(),
            'fragment_html' => $fragment,
        ]);
    }

    public function open(Request $request, string $notification, AdminOrderInbox $inbox): RedirectResponse
    {
        Gate::authorize('admin');
        $item = $inbox->query($request->user('admin'))->findOrFail($notification);
        $item->markAsRead();

        if (in_array($item->data['event'] ?? '', ['customer_registered', 'customer_logged_in'], true)) {
            return redirect()->route('admin.section', ['section' => 'customers', 'customer' => $item->data['customer_id']]);
        }

        if (in_array($item->data['event'] ?? '', ['review_submitted', 'review_updated'], true)) {
            return redirect()->route('admin.section', ['section' => 'reviews', 'status' => '']);
        }

        return redirect()->route('admin.section', ['section' => 'orders', 'q' => $item->data['order_reference']]);
    }
}
