<x-admin-layout title="Notifikasi · Admin">
    <section class="container section admin-page-content">
        <header class="admin-page-heading"><h1>Riwayat notifikasi</h1><p>Pesanan, pembayaran, dan aktivitas pelanggan. Pilih notifikasi untuk membuka bagian terkait dan menandainya sudah dibaca.</p></header>
        <ul class="admin-inbox-list admin-inbox-history">@include('admin.partials.notification-items')</ul>
        <x-admin-pagination :paginator="$notifications" />
    </section>
</x-admin-layout>
