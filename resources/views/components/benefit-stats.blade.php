@props(['title', 'description', 'items'])
<section id="benefit" class="site-benefit" aria-labelledby="benefit-heading">
    <div class="container">
        <div class="site-benefit-grid">
        <div class="site-benefit-copy">
            <h2 id="benefit-heading">{{ $title }}</h2>
            <p class="lead">{{ $description }}</p>
            <ul class="site-benefit-list">
                @foreach($items as $item)
                    <li>
                        <h3>{{ $item['title'] }}</h3>
                        <p>{{ $item['text'] }}</p>
                    </li>
                @endforeach
            </ul>
        </div>
        <div class="site-benefit-gallery">
            @foreach([['eternal-harmony', 'Eternal Harmony'], ['arum-velours', 'Arum Velours'], ['timeless-romance', 'Timeless Romance']] as [$capture, $captureName])
                <figure class="site-benefit-phone" data-slot="benefit-{{ $loop->iteration }}" data-kind="product" data-alt="{{ $captureName }}">
                    <img src="{{ asset('assets/showcase/invitation-'.$capture.'.webp') }}" alt="{{ __('Tampilan undangan :name', ['name' => $captureName]) }}" width="780" height="1688" loading="lazy" decoding="async">
                </figure>
            @endforeach
        </div>
        </div>
    </div>
</section>
