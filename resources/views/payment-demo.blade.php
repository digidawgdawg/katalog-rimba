<x-layout title="Simulasi Pembayaran" :bare="true">
    <section class="container section payment-workspace">
        <a class="text-link" href="{{ route('home') }}">Rimba</a>
        <header class="customer-page-heading"><h1>QR berhasil dipindai</h1><p>Anda berada di halaman simulasi pembayaran Rimba.</p></header>
        <p class="payment-demo-notice"><strong>SIMULASI — tidak ada tagihan atau pemindahan uang.</strong><br>Ini bukan QRIS untuk aplikasi bank atau e-wallet.</p>
        <div class="payment-status-card">
            <h2>Coba alur pembayarannya</h2>
            <p>Masuk menggunakan akun yang dipakai saat checkout. Pilih hasil pembayaran untuk menguji status pesanan, struk simulasi, dan akses editor undangan.</p>
            <div class="card-actions"><a class="button" href="{{ route('payments.demo.continue') }}">{{ auth('web')->check() ? 'Lanjutkan Simulasi' : 'Masuk ke Akun' }}</a></div>
            <p class="form-help">Memindai QR saja tidak menandai pesanan sebagai lunas.</p>
        </div>
    </section>
</x-layout>
