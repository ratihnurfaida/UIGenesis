{{-- Menampilkan manfaat paket langganan. --}}@php($policy = config('plans.'.$plan))
<ul class="subscription-benefits">
  <li>{{ $policy['generations'] }} generate AI {{ $plan === 'pro' ? 'per periode' : 'per akun, tanpa reset' }}</li>
  <li>Maksimal {{ $policy['max_pages'] }} halaman per generate</li>
  <li>Edit elemen {{ $policy['daily']['element_edit'] }} kali/hari</li>
  <li>Edit section {{ $policy['daily']['section_edit'] }} kali/hari</li>
  <li>Palet AI {{ $policy['daily']['palette'] }} kali/hari</li>
  <li>Template, editor manual, autosave, dan draft</li>
  <li>Ekspor {{ $plan === 'pro' ? 'HTML, Laravel, React, dan Next.js' : 'HTML dan Laravel' }}</li>
</ul>
