@props(['title', 'description', 'items'])
@push('metadata')
    <link rel="stylesheet" href="{{ asset('assets/benefit-stats.css') }}?v={{ app(\App\Services\InvitationAssetVersion::class)->file(public_path('assets/benefit-stats.css')) }}">
@endpush
@php
    $highlights = [
        ['label' => __('Personalisasi'), 'value' => __('Mandiri')],
        ['label' => __('Berbagi'), 'value' => __('1 tautan')],
        ['label' => __('Kehadiran'), 'value' => 'RSVP'],
    ];
@endphp
{{-- Adapted from Watermelon Stats 2; product benefits replace the sample engineering metrics. --}}
<section id="benefit" class="section design-benefit text-benefit benefit-stats" aria-labelledby="benefit-heading" data-benefit-source="watermelon-stats-2">
    <div class="container">
        <div class="section-heading benefit-stats-heading">
            <h2 id="benefit-heading">{{ $title }}</h2>
            <p>{{ $description }}</p>
        </div>
        <div class="benefit-points benefit-stats-grid">
            @foreach($items as $item)
                <article class="benefit-stat" aria-labelledby="benefit-title-{{ $loop->index }}">
                    @if(isset($highlights[$loop->index]))
                        <div class="benefit-stat-label">
                            <span class="benefit-stat-badge">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    @if($loop->index === 0)
                                        <path d="m15 5 4 4M5 19l4-1 11-11a2.8 2.8 0 0 0-4-4L5 14l-1 6Z"/>
                                    @elseif($loop->index === 1)
                                        <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/>
                                    @else
                                        <path d="m15 16 2 2 4-4M3 21v-2a4 4 0 0 1 4-4h3M16 9a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z"/>
                                    @endif
                                </svg>
                                {{ $highlights[$loop->index]['label'] }}
                            </span>
                        </div>
                        <p class="benefit-stat-value">{{ $highlights[$loop->index]['value'] }}</p>
                    @endif
                    <div class="benefit-stat-caption">
                        <h3 id="benefit-title-{{ $loop->index }}">{{ $item['title'] }}</h3>
                    </div>
                    <p class="benefit-stat-description">{{ $item['text'] }}</p>
                </article>
            @endforeach
        </div>
    </div>
</section>
