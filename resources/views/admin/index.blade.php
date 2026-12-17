<x-admin-layout :title="$heading.' · Admin'" :theme-library="$section === 'themes'" :inline-notifications="$section === 'auth-pages'">
    <section class="container section admin-page-content">
        <header @class(['admin-page-heading', 'theme-library-heading' => $section === 'themes'])>
            <div><h1>{{ $heading }}</h1>@if($section !== 'overview')<p>{{ $description }}</p>@endif</div>
            @if($section === 'themes')<a class="button" href="{{ route('admin.themes.create', ['return_to' => request()->getRequestUri()]) }}">Tambah Desain</a>@endif
        </header>
        @include('admin.sections.'.$section)
    </section>
</x-admin-layout>
