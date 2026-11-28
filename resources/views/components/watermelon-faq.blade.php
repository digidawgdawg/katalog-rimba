@props(['items'])
@push('metadata')
    <link rel="stylesheet" href="{{ asset('assets/watermelon-faq.css') }}?v={{ filemtime(public_path('assets/watermelon-faq.css')) }}">
@endpush
{{-- Adapted from the installed Watermelon FAQ 06: Rimba/components/ui/faq-06.tsx. --}}
<section id="faq" class="section container watermelon-faq-section" aria-labelledby="faq-heading">
    <div class="watermelon-faq6" data-faq-source="watermelon-faq-06">
        <header class="watermelon-faq6__introduction">
            <h2 id="faq-heading">{{ __('Hal yang perlu Anda ketahui.') }}</h2>
            <p>{{ __('Dari memilih desain hingga membagikan undangan, temukan jawabannya di sini.') }}</p>
            <a href="{{ route('ordering-guide') }}" class="watermelon-faq6__guide">{{ __('Baca panduan pemesanan') }}<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></a>
        </header>
        <div class="watermelon-faq6__list" data-faq-accordion>
            @foreach($items as $item)
                <details class="watermelon-faq6__item" name="rimba-faq" data-faq-item>
                    <summary id="faq-question-{{ $loop->index }}" aria-controls="faq-answer-{{ $loop->index }}" data-faq-toggle>
                        <span class="watermelon-faq6__number" aria-hidden="true">Q{{ $loop->iteration }}</span>
                        <span class="watermelon-faq6__question">{{ $item['question'] }}</span>
                        <span class="watermelon-faq6__icon" data-faq-icon aria-hidden="true"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M4 10h12"/><path class="watermelon-faq6__vertical" d="M10 4v12"/></svg></span>
                    </summary>
                    <div id="faq-answer-{{ $loop->index }}" class="watermelon-faq6__answer" aria-labelledby="faq-question-{{ $loop->index }}" role="region" data-faq-panel>
                        <div class="watermelon-faq6__answer-content"><p>{{ $item['answer'] }}</p></div>
                    </div>
                </details>
            @endforeach
        </div>
    </div>
</section>
