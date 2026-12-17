<x-customer-workspace title="Dashboard">
    @push('metadata')<script defer src="{{ asset('assets/customer-dashboard.js') }}?v={{ filemtime(public_path('assets/customer-dashboard.js')) }}"></script>@endpush
    <section class="customer-dashboard">
        @php
            $confirmedPayment = (request()->query('payment') === 'confirmed' || session('payment_confirmed'))
                ? $orders->first(fn ($order) => $order->isPaid()) : null;
            $customerName = trim(strtok((string) auth()->user()->name, ' ') ?: '');
        @endphp
        @if($confirmedPayment)
            <section class="rimba-payment-success" data-payment-success role="status" aria-live="polite">
                <x-payment-art state="paid" />
                <div><h2>{{ __($confirmedPayment->is_demo ? 'Simulasi pembayaran berhasil.' : 'Pembayaran berhasil.') }}</h2><p>{{ __($confirmedPayment->is_demo ? 'Simulasi selesai tanpa memindahkan uang. Anda dapat mencoba editor undangan.' : 'Terima kasih. Undangan Anda sudah aktif dan siap dilengkapi melalui editor.') }}</p></div>
            </section>
        @endif
        <div class="customer-page-heading customer-dashboard-heading">
            <div>
                @if($customerName !== '')<p class="customer-greeting">{{ __('Halo, :name.', ['name' => $customerName]) }}</p>@endif
                <h1>{{ __('Undangan Anda') }}</h1>
            </div>
        </div>
        @unless(auth()->user()->hasVerifiedEmail())
            <div class="notice"><p>{{ __('Verifikasi email Anda sebelum melakukan pemesanan.') }}</p><a class="text-link" href="{{ route('verification.notice') }}">{{ __('Verifikasi email') }}</a></div>
        @endunless
        <div class="customer-invitations">
            @forelse($orders as $order)
                @php
                    $invitation = $order->invitation;
                    $summary = $summaries[$order->id];
                    $canEdit = $summary['canEdit'];
                    $readiness = $summary['readiness'];
                    $editUrl = $invitation ? route('invitations.edit', $invitation) : null;
                    $responses = $summary['responses'];
                @endphp
                <article class="customer-invitation" data-stage="{{ $summary['stage'] }}">
                    @if($summary['coverUrl'])
                        <figure @class(['customer-template-preview', 'is-own-photo' => $summary['coverIsOwnPhoto']])>
                            <img class="customer-invitation-cover" src="{{ $summary['coverUrl'] }}" alt="" width="1080" height="1350" decoding="async" @unless($loop->first) loading="lazy" @endunless>
                            @unless($summary['coverIsOwnPhoto'])
                                <figcaption><span>{{ __('Contoh desain') }}</span><strong>{{ $invitation->theme->name }}</strong></figcaption>
                            @endunless
                        </figure>
                    @endif
                    <div class="customer-invitation-detail">
                        <header class="customer-invitation-heading">
                            <p class="customer-status" data-stage="{{ $summary['stage'] }}">
                                @if($order->is_demo){{ __('Simulasi') }} · @endif{{ __($summary['statusLabel']) }}
                            </p>
                            <h2>{{ $invitation?->details['title'] ?? __('Undangan Anda') }}</h2>
                            <p class="customer-invitation-meta">
                                <span>{{ $invitation->theme->name }}</span>
                                <span @class(['customer-expiry', 'is-warning' => $summary['expiringSoon']])>
                                    @if($summary['stage'] === 'expired' && $summary['expiresAt'])
                                        {{ __('Berakhir :date', ['date' => $summary['expiresAt']->format('d/m/Y')]) }}
                                    @elseif($summary['expiringSoon'])
                                        {{ __('Berakhir dalam :days hari (:date)', ['days' => $summary['daysLeft'], 'date' => $summary['expiresAt']->format('d/m/Y')]) }}
                                    @elseif($canEdit && $invitation->first_published_at)
                                        {{ $summary['expiresAt'] ? __('Aktif sampai :date', ['date' => $summary['expiresAt']->format('d/m/Y')]) : __('Masa aktif selamanya') }}
                                    @elseif($canEdit)
                                        {{ __('Masa aktif dimulai saat terbit') }}
                                    @endif
                                </span>
                            </p>
                        </header>

                        @if($summary['stage'] === 'published')
                            <a class="customer-response-stats" href="{{ $editUrl }}#responses" aria-label="{{ __('Lihat RSVP dan ucapan: :attending hadir, :declined tidak hadir, :wishes ucapan', ['attending' => $responses['attending'], 'declined' => $responses['declined'], 'wishes' => $responses['wishes']]) }}">
                                <span><strong>{{ $responses['attending'] }}</strong><small>{{ __('Hadir') }}@if($responses['attendingGuests'] > $responses['attending']) · {{ __(':count orang', ['count' => $responses['attendingGuests']]) }}@endif</small></span>
                                <span><strong>{{ $responses['declined'] }}</strong><small>{{ __('Tidak hadir') }}</small></span>
                                <span><strong>{{ $responses['wishes'] }}</strong><small>{{ __('Ucapan') }}</small></span>
                            </a>
                            <div class="customer-invitation-actions" data-invitation-share>
                                <button type="button" class="button" data-native-share data-share-url="{{ route('invitations.show', $invitation->slug) }}" data-share-title="{{ $invitation->details['title'] ?? '' }}">{{ __('Bagikan Undangan') }}</button>
                                <button type="button" class="button button-outline" data-copy-text="{{ route('invitations.show', $invitation->slug) }}">{{ __('Salin tautan') }}</button>
                                <a class="text-link" href="{{ route('invitations.show', $invitation->slug) }}" target="_blank" rel="noopener">{{ __('Lihat Undangan') }}<span class="sr-only"> {{ __('Terbuka di tab baru') }}</span></a>
                                <p class="customer-share-feedback" data-share-feedback role="status" aria-live="polite"></p>
                            </div>
                        @elseif($canEdit)
                            <div class="customer-readiness">
                                <p>{{ __('Data utama') }} <strong>{{ $readiness['completed'] }} / {{ $readiness['total'] }}</strong></p>
                                <progress max="{{ $readiness['total'] }}" value="{{ $readiness['completed'] }}" aria-label="{{ __('Kelengkapan data utama') }}"></progress>
                                <ul>@foreach(['names' => 'Nama & judul', 'date' => 'Tanggal acara', 'venue' => 'Lokasi acara'] as $key => $label)<li data-complete="{{ $readiness['checks'][$key] ? 'true' : 'false' }}"><span>{{ __($label) }}</span><small>{{ __($readiness['checks'][$key] ? 'Lengkap' : 'Belum diisi') }}</small></li>@endforeach</ul>
                                <p class="customer-next-task">{{ __(match ($readiness['next']) {
                                    'couple' => 'Lengkapi nama pasangan untuk memulai.',
                                    'cover' => 'Lengkapi judul undangan Anda.',
                                    'event' => 'Lengkapi tanggal dan lokasi acara.',
                                    default => 'Data utama lengkap. Periksa pratinjau, lalu terbitkan agar tamu bisa membuka undangan.',
                                }) }}</p>
                            </div>
                            <div class="customer-invitation-actions">
                                <a class="button" href="{{ $editUrl }}#{{ $readiness['next'] ?? 'publication' }}">{{ __($readiness['next'] ? 'Lanjutkan pengisian' : 'Periksa & bagikan') }}</a>
                                <a class="text-link" href="{{ route('invitations.preview', $invitation) }}" target="_blank" rel="noopener">{{ __('Pratinjau') }}<span class="sr-only"> {{ __('Terbuka di tab baru') }}</span></a>
                            </div>
                        @elseif($summary['stage'] === 'expired')
                            <p class="customer-stage-note">{{ __('Undangan tidak lagi tampil untuk tamu. Data dan respons tamu tetap tersimpan.') }}</p>
                        @elseif($summary['canPay'])
                            <div class="customer-invitation-actions">
                                <a class="button button-outline" href="{{ route('orders.show', $order->reference) }}">{{ __('Lihat Pembayaran') }}</a>
                            </div>
                        @else
                            <p class="customer-stage-note">{{ __($order->is_demo ? 'Pesanan simulasi ini tidak lagi aktif.' : 'Undangan tidak aktif.') }}</p>
                        @endif

                        <details class="customer-invitation-info"><summary>{{ __('Detail undangan & paket') }}</summary>
                            <dl class="customer-invitation-facts">
                                <div><dt>{{ __('Paket') }}</dt><dd>{{ $order->plan_snapshot['name'] }}</dd></div>
                                <div><dt>{{ __('Template') }}</dt><dd>{{ $invitation->theme->name }}</dd></div>
                                <div><dt>{{ __('Masa aktif') }}</dt><dd>{{ $invitation->first_published_at ? ($summary['expiresAt'] ? __('Aktif sampai :date', ['date' => $summary['expiresAt']->format('d/m/Y')]) : __('Masa aktif selamanya')) : __('Masa aktif belum dimulai.') }}</dd></div>
                            </dl>
                            @if($order->isPaid())
                                <div class="customer-secondary-actions"><a class="text-link" href="{{ route('orders.receipt', $order->reference) }}">{{ __('Struk') }}</a></div>
                            @endif
                        </details>
                    </div>

                    @if($canEdit)
                        <section class="customer-section-menu" data-customer-section-menu data-dashboard-menu-for="{{ $editUrl }}" aria-labelledby="customer-sections-{{ $invitation->id }}">
                            <div class="customer-section-menu-heading">
                                <h3 id="customer-sections-{{ $invitation->id }}">{{ __('Edit bagian undangan') }}</h3>
                            </div>
                            <div class="customer-section-groups">
                                @foreach(app(\App\Services\CustomerInvitationSummary::class)->sectionGroups($invitation) as $groupId => $group)
                                    <details class="customer-section-group" open data-dashboard-group="{{ $groupId }}" data-needs-attention="{{ $group['needsAttention'] ? 'true' : 'false' }}">
                                        <summary>
                                            <span>{{ __($group['label']) }}</span>
                                            @if($group['tracked'] > 0)
                                                <small @class(['is-attention' => $group['needsAttention']])>{{ __(':filled/:tracked terisi', ['filled' => $group['filled'], 'tracked' => $group['tracked']]) }}</small>
                                            @endif
                                        </summary>
                                        <ul>
                                            @foreach($group['items'] as $item)
                                                <li>
                                                    <a class="customer-section-tile" href="{{ $editUrl.'#'.$item['id'] }}">
                                                        <span><strong>{{ __($item['label']) }}</strong><small>{{ __($item['description']) }}</small></span>
                                                        @if($item['state'])
                                                            <em class="customer-section-state" data-state="{{ $item['state'] }}">{{ __(['done' => 'Terisi', 'todo' => 'Belum diisi', 'required' => 'Wajib diisi'][$item['state']]) }}</em>
                                                        @endif
                                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
                                                    </a>
                                                </li>
                                            @endforeach
                                        </ul>
                                    </details>
                                @endforeach
                            </div>
                            <x-invitation-getting-started :invitation="$invitation" :readiness="$readiness" :compact="true" />
                        </section>
                    @endif
                </article>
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
        @if($reviewInvitation)
            <p class="customer-review-prompt">{{ __('Bagaimana pengalaman Anda bersama Rimba?') }} <a class="text-link" href="#review" data-customer-review-trigger>{{ __($canReview ? ($customerReview ? 'Lihat Penilaian' : 'Beri Penilaian') : 'Info Penilaian') }}</a></p>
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
