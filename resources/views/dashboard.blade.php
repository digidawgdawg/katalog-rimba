<x-customer-workspace title="Dashboard">
    <section class="customer-dashboard">
        @php
            $confirmedPayment = (request()->query('payment') === 'confirmed' || session('payment_confirmed'))
                ? $orders->first(fn ($order) => $order->isPaid()) : null;
        @endphp
        @if($confirmedPayment)
            <section class="rimba-payment-success" data-payment-success role="status" aria-live="polite">
                <x-payment-art state="paid" />
                <div><h2>{{ __($confirmedPayment->is_demo ? 'Simulasi pembayaran berhasil.' : 'Pembayaran berhasil.') }}</h2><p>{{ __($confirmedPayment->is_demo ? 'Simulasi selesai tanpa memindahkan uang. Anda dapat mencoba editor undangan.' : 'Terima kasih. Undangan Anda sudah aktif dan siap dilengkapi melalui editor.') }}</p></div>
            </section>
        @endif
        <div class="customer-page-heading customer-dashboard-heading">
            <div><h1>{{ __('Undangan Anda') }}</h1><p>{{ __('Halo, :name.', ['name' => auth()->user()->name]) }} {{ __('Lanjutkan dari bagian yang masih perlu dilengkapi.') }}</p></div>
            @if($reviewInvitation)
                <a class="button button-outline" href="#review" data-customer-review-trigger>{{ __($canReview ? ($customerReview ? 'Lihat Penilaian' : 'Beri Penilaian') : 'Info Penilaian') }}</a>
            @endif
        </div>
        @unless(auth()->user()->hasVerifiedEmail())
            <div class="notice"><p>{{ __('Verifikasi email Anda sebelum melakukan pemesanan.') }}</p><a class="text-link" href="{{ route('verification.notice') }}">{{ __('Verifikasi email') }}</a></div>
        @endunless
        <div class="customer-invitations">
            @forelse($orders as $order)
                @php
                    $invitation = $order->invitation;
                    $canEdit = $invitation && $order->allowsInvitationAccess() && !$invitation->isExpired();
                    $thumbnailUrl = $invitation?->theme?->catalogPreviewUrl();
                    $readiness = app(\App\Services\InvitationReadiness::class)->forDetails($invitation?->details ?? []);
                @endphp
                <article class="customer-invitation">
                    @if($thumbnailUrl)
                        <img class="customer-invitation-cover" src="{{ $thumbnailUrl }}" alt="{{ __('Tampilan undangan :name', ['name' => $invitation->theme->name]) }}" width="1080" height="1350" decoding="async">
                    @endif
                    <div class="customer-invitation-detail">
                        <p class="customer-status">
                            @if($order->is_demo) {{ __('Simulasi') }} · @endif
                            @if($invitation?->isExpired()) {{ __('Masa aktif berakhir') }}
                            @elseif($canEdit) {{ __($invitation->published_at ? 'Terbit' : 'Draf') }}
                            @else {{ __(['pending' => 'Menunggu pembayaran', 'awaiting_confirmation' => 'Menunggu konfirmasi admin', 'payment_rejected' => 'Konfirmasi ditolak', 'preview' => 'Menunggu aktivasi', 'expired' => 'Pembayaran kedaluwarsa', 'failed' => 'Pembayaran gagal', 'refunded' => 'Dikembalikan', 'paid' => 'Lunas'][$order->status] ?? $order->status) }}
                            @endif
                        </p>
                        <h2>{{ $invitation?->details['title'] ?? __('Undangan Anda') }}</h2>
                        @if($canEdit && !$invitation->published_at)
                            <div class="customer-readiness">
                                <p>{{ __('Data utama') }} <strong>{{ $readiness['completed'] }} / {{ $readiness['total'] }}</strong></p>
                                <progress max="{{ $readiness['total'] }}" value="{{ $readiness['completed'] }}" aria-label="{{ __('Kelengkapan data utama') }}"></progress>
                                <ul>@foreach(['names' => 'Nama & judul', 'date' => 'Tanggal acara', 'venue' => 'Lokasi acara'] as $key => $label)<li data-complete="{{ $readiness['checks'][$key] ? 'true' : 'false' }}"><span>{{ __($label) }}</span><small>{{ __($readiness['checks'][$key] ? 'Lengkap' : 'Belum diisi') }}</small></li>@endforeach</ul>
                                <p class="customer-next-task">{{ __($readiness['next'] === 'couple' ? 'Lengkapi nama pasangan untuk memulai.' : ($readiness['next'] === 'cover' ? 'Lengkapi judul undangan Anda.' : ($readiness['next'] === 'event' ? 'Lengkapi tanggal dan lokasi acara.' : 'Data utama lengkap. Periksa hasil undangan sebelum dibagikan.'))) }}</p>
                            </div>
                        @endif
                        <div class="customer-invitation-actions">
                            @if($canEdit)
                                @if($invitation->isPublic())
                                    <a class="button" href="{{ route('invitations.show', $invitation->slug) }}" target="_blank" rel="noopener">{{ __('Lihat Undangan') }}</a>
                                    <a class="text-link" href="{{ route('invitations.edit', $invitation) }}">{{ __('Edit Undangan') }}</a>
                                @else
                                    <a class="button" href="{{ route('invitations.edit', $invitation) }}#{{ $readiness['next'] ?? 'publication' }}">{{ __($readiness['next'] ? 'Lanjutkan pengisian' : 'Periksa & bagikan') }}</a>
                                @endif
                                <a class="text-link" href="{{ route('invitations.edit', $invitation) }}#responses">{{ __('RSVP & Ucapan') }}</a>
                                <a class="button button-outline" href="{{ route('invitations.edit', $invitation) }}#share">{{ __('Bagikan Undangan') }}</a>
                            @elseif(config('rimba.payments_enabled') && !$order->isPaid())
                                <a class="button button-outline" href="{{ route('orders.show', $order->reference) }}">{{ __('Lihat Pembayaran') }}</a>
                            @else<p>{{ __('Undangan tidak aktif.') }}</p>@endif
                        </div>
                        @if($canEdit)<x-invitation-getting-started :invitation="$invitation" :readiness="$readiness" :compact="true" />@endif
                        <details class="customer-invitation-info"><summary>{{ __('Detail undangan & paket') }}</summary>
                        <dl class="customer-invitation-facts">
                            <div><dt>{{ __('Paket') }}</dt><dd>{{ $order->plan_snapshot['name'] }}</dd></div>
                            @if($invitation)<div><dt>{{ __('Template') }}</dt><dd>{{ $invitation->theme->name }}</dd></div>@endif
                            <div><dt>{{ __('Masa aktif') }}</dt><dd>{{ $invitation?->first_published_at ? ($invitation->expires_at ? __('Aktif sampai :date', ['date' => $invitation->expires_at->format('d/m/Y')]) : __('Masa aktif selamanya')) : __('Masa aktif belum dimulai.') }}</dd></div>
                        </dl>
                        <div class="customer-secondary-actions">
                            @if($canEdit)
                                <a class="text-link" href="{{ route('invitations.edit', $invitation) }}#template">{{ __('Ganti Template') }}</a>
                            @endif
                            @if($order->isPaid())<a class="text-link" href="{{ route('orders.receipt', $order->reference) }}">{{ __('Struk') }}</a>@endif
                        </div>
                        </details>
                    </div>
                </article>
                @if($canEdit)
                    <section class="customer-section-menu" data-customer-section-menu data-dashboard-menu-for="{{ route('invitations.edit', $invitation) }}" aria-labelledby="customer-sections-{{ $invitation->id }}">
                        <div class="customer-section-menu-heading"><h2 id="customer-sections-{{ $invitation->id }}">Edit bagian undangan</h2><p>Mulai dari data pasangan, lalu lanjutkan sesuai kebutuhan Anda.</p></div>
                        <div class="customer-section-grid">
                            @foreach(app(\App\Services\InvitationEditorNavigation::class)->sections($invitation) as $sectionId => $section)
                                <a class="customer-section-tile" href="{{ route('invitations.edit', $invitation).'#'.$sectionId }}"><span><strong>{{ __($section['label']) }}</strong><small>{{ __($section['description']) }}</small></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></a>
                            @endforeach
                        </div>
                    </section>
                @endif
            @empty
                <div class="empty-state customer-first-order"><h2>{{ __('Cerita Anda dimulai di sini.') }}</h2><p>{{ __('Pilih desain, lanjutkan ke paket, lalu lengkapi pesanan. Setelah akses aktif, isi undangan dan bagikan tautannya kepada tamu.') }}</p><a class="button" href="{{ route('catalog') }}">{{ __('Pilih desain') }}</a><a class="text-link" href="{{ route('ordering-guide') }}">{{ __('Cara memesan') }}</a></div>
            @endforelse
        </div>
        @if($orders->hasPages())<div class="pagination">{{ $orders->links() }}</div>@endif
        @if($inlineEditor)
            <dialog id="customer-editor-dialog" class="customer-editor-modal" data-dashboard-editor-dialog aria-labelledby="dashboard-editor-title">
                <x-invitation-editor-workspace :invitation="$inlineEditor['invitation']" :themes="$inlineEditor['themes']" :tracks="$inlineEditor['tracks']" :responses="$inlineEditor['responses']" :upload-max-bytes="$inlineEditor['uploadMaxBytes']" :post-max-bytes="$inlineEditor['postMaxBytes']" :upload-max-files="$inlineEditor['uploadMaxFiles']" :inline="true" />
            </dialog>
        @endif
        @if($canReview)
            <x-customer-review-form :invitation="$reviewInvitation" :review="$customerReview" />
        @elseif($reviewInvitation)
            <section id="review" class="customer-review-section" aria-labelledby="customer-review-title">
                <h2 id="customer-review-title">{{ __('Penilaian pelanggan') }}</h2>
                @if($reviewInvitation->order->is_demo)
                    <p>{{ __('Pesanan simulasi tidak dapat mengirim ulasan pelanggan.') }} {{ __('Penilaian tersedia untuk pesanan pelanggan yang lunas dan pernah diterbitkan.') }}</p>
                @elseif(!auth()->user()->hasVerifiedEmail())
                    <p>{{ __('Verifikasi akun Anda untuk mengirim penilaian.') }}</p><a class="text-link" href="{{ route('verification.notice') }}">{{ __('Verifikasi email') }}</a>
                @else
                    <p>{{ __('Penilaian tersedia untuk pesanan pelanggan yang lunas dan pernah diterbitkan.') }}</p>
                @endif
            </section>
        @endif
    </section>
</x-customer-workspace>
