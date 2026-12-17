@props(['label' => null])

<button type="button" class="photo-crop-trigger" data-photo-crop-trigger aria-haspopup="dialog" aria-controls="photo-crop-dialog" @if($label) data-photo-crop-label="{{ $label }}" @endif hidden>Pangkas foto</button>
