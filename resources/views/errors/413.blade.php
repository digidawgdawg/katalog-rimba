<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title>Unggahan terlalu besar — Rimba</title>
    <link rel="stylesheet" href="{{ asset('assets/rimba.css') }}">
</head>
<body>
    <main style="max-width: 38rem; margin: auto; padding: clamp(3rem, 12vh, 8rem) 1.5rem;">
        <a class="brand" href="{{ route('home') }}" aria-label="Rimba beranda"><img src="{{ asset('assets/rimba-wordmark.webp') }}" alt="Rimba" width="150" height="72"></a>
        <p class="eyebrow" style="margin-top: 3rem;">Unggahan belum disimpan</p>
        <h1 style="font-size: clamp(2rem, 6vw, 3rem); margin-block: 1rem;">Ukuran unggahan terlalu besar</h1>
        <p>Total file melebihi batas server. Kurangi jumlah file atau unggah foto, musik, dan video secara bertahap.</p>
        <p class="form-help" style="margin-block: 1rem 2rem;">Jika formulir sebelumnya masih terbuka, gunakan tombol Kembali pada browser untuk memeriksa isian. Perubahan terakhir belum tersimpan; file mungkin perlu dipilih ulang.</p>
        <a class="button" href="{{ $returnUrl }}">{{ str_contains($returnUrl, '/edit') ? 'Buka editor undangan' : 'Kembali ke dashboard' }}</a>
    </main>
</body>
</html>
