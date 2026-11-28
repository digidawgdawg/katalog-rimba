<?php

namespace App\Services;

use App\Models\Invitation;

class InvitationEditorNavigation
{
    /** @return array<string, array{label: string, description: string}> */
    public function sections(Invitation $invitation): array
    {
        $limits = $invitation->order->plan_snapshot['limits'];
        $schema = app(InvitationTemplateContent::class)->schema($invitation->theme);
        $sections = [
            'template' => ['label' => 'Ganti Template', 'description' => $invitation->theme->name],
            $schema['profileEmbedded'] ? 'greeting' : 'couple' => ['label' => 'Data Pasangan', 'description' => 'Nama, foto & orang tua'],
            'cover' => ['label' => 'Sampul Undangan', 'description' => 'Judul & sambutan awal'],
            'event' => ['label' => 'Akad/Pemberkatan & Resepsi', 'description' => 'Tanggal, jam & lokasi'],
            'gallery' => ['label' => 'Galeri Foto', 'description' => 'Kenangan dalam foto'],
            'sound' => ['label' => 'Musik Undangan', 'description' => 'Lagu latar undangan'],
        ];
        foreach (['video' => ['Video Pernikahan', 'Tautan video YouTube'], 'story' => ['Kisah Kami', 'Bab cerita & foto'], 'dresscode' => ['Dresscode', 'Busana & palet warna']] as $id => [$label, $description]) {
            if ($limits[$id === 'video' ? 'video' : 'story'] ?? false) {
                $sections[$id] = compact('label', 'description');
            }
        }
        $sections['gift'] = ['label' => 'Amplop Digital', 'description' => 'Informasi tanda kasih'];
        if (! $schema['profileEmbedded']) {
            $sections['greeting'] = ['label' => 'Salam Pembuka', 'description' => 'Sapaan untuk tamu'];
        }
        if (isset(app(InvitationTemplateContent::class)->photos($invitation->theme, $limits)['hero_photo'])) {
            $sections['hero'] = ['label' => 'Foto Pembuka', 'description' => 'Foto utama undangan'];
        }
        if ($invitation->theme->isWorkspace()) {
            $sections['copy'] = ['label' => 'Teks Lainnya', 'description' => 'Teks & label khas template'];
        }
        if ($limits['custom_style'] ?? false) {
            $sections['style'] = ['label' => 'Warna & Tampilan', 'description' => 'Warna, font & animasi'];
            $sections[$schema['extras'] ? 'extras' : 'rundown'] = ['label' => 'Susunan Acara', 'description' => 'Rundown & keluarga'];
            if (! $schema['extras']) {
                $sections['inviting'] = ['label' => 'Turut Mengundang', 'description' => 'Keluarga & kerabat'];
            }
        }
        $sections += [
            'closing' => ['label' => 'Penutup Undangan', 'description' => 'Ucapan terima kasih'],
            'rsvp' => ['label' => 'Konfirmasi Kehadiran', 'description' => 'Pengaturan RSVP'],
            'responses' => ['label' => 'RSVP & Ucapan', 'description' => 'Lihat respons tamu'],
            'share' => ['label' => 'Nama Tamu & Bagikan', 'description' => 'Tamu biasa & tamu spesial'],
            'publication' => ['label' => 'Periksa & bagikan', 'description' => 'Kelengkapan & publikasi'],
        ];

        return $sections;
    }
}
