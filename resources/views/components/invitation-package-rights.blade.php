@props(['snapshot'])
@php
    $limits = $snapshot['limits'];
    $capabilities = [
        ['label' => 'Cerita cinta, dresscode, resepsi terpisah, dan teks pembuka', 'enabled' => $limits['story'] ?? false],
        ['label' => 'Unggah musik sendiri', 'enabled' => $limits['custom_music'] ?? false],
        ['label' => 'Satu video undangan', 'enabled' => $limits['video'] ?? false],
        ['label' => 'Warna, huruf, animasi, turut mengundang, dan rundown', 'enabled' => $limits['custom_style'] ?? false],
    ];
@endphp
<details class="invitation-package-rights">
    <summary><span>Hak edit paket {{ $snapshot['name'] }}</span><span>Lihat rincian <span aria-hidden="true">+</span></span></summary>
    <div class="package-rights-content">
        <h2>Bisa Anda ubah</h2>
        <ul>
            <li>Semua pilihan template, nama pasangan, judul, dan bahasa</li>
            <li>Tanggal, waktu, lokasi, peta, dan Instagram</li>
            <li>{{ ($limits['photos'] ?? null) === null ? 'Foto tanpa batas jumlah' : 'Maksimal '.$limits['photos'].' foto' }}, musik katalog, dan rekening amplop digital</li>
            @foreach($capabilities as $capability)
                @if($capability['enabled'])<li>{{ $capability['label'] }}</li>@endif
            @endforeach
        </ul>
        @if(collect($capabilities)->contains('enabled', false))
            <h3>Belum termasuk dalam paket Anda</h3>
            <ul class="package-rights-unavailable">
                @foreach($capabilities as $capability)
                    @if(!$capability['enabled'])<li>{{ $capability['label'] }}</li>@endif
                @endforeach
            </ul>
        @endif
        <p>Hak edit mengikuti paket saat pemesanan. Anda dapat menyimpan perubahan berkali-kali selama undangan masih aktif.</p>
    </div>
</details>
