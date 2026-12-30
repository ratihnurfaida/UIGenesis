{{-- Menampilkan konfirmasi pembatalan perubahan. --}}<dialog class="workspace-dialog" id="workspaceCancelDialog" aria-labelledby="workspaceCancelTitle" aria-describedby="workspaceCancelDescription">
  <div class="workspace-dialog-head">
    <div>
      <h2 id="workspaceCancelTitle">Batalkan perubahan?</h2>
      <p id="workspaceCancelDescription">Draft perubahan akan dihapus. Proyek tersimpan dan riwayat versinya tetap tersedia.</p>
    </div>
  </div>
  <div class="workspace-confirm-actions">
    <button type="button" class="workspace-confirm-secondary" data-cancel-dismiss>Kembali</button>
    <button type="button" class="workspace-confirm-danger" data-cancel-confirm>Batalkan perubahan</button>
  </div>
</dialog>
