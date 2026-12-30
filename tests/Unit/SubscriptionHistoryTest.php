<?php
// Menguji riwayat langganan pengguna.

namespace Tests\Unit;

use App\Support\SubscriptionHistory;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class SubscriptionHistoryTest extends TestCase
{
    // Label pembayaran tetap terbaca untuk setiap metode dan provider.
    #[DataProvider('methods')]
    public function test_payment_method_labels(string $method, ?string $provider, string $label): void
    {
        self::assertSame($label, (new SubscriptionHistory())->methodLabel((object) compact('method', 'provider')));
    }

    public static function methods(): array
    {
        return [
            ['qris', null, 'QRIS'], ['bank', 'bca', 'Transfer Bank / Virtual Account · BCA'],
            ['bank', null, 'Transfer Bank / Virtual Account'], ['wallet', 'gopay', 'Dompet Digital · GoPay'],
            ['wallet', 'other', 'Dompet Digital · OTHER'], ['other', null, 'Metode lainnya'],
        ];
    }

    public function test_unknown_status_has_a_readable_fallback(): void
    {
        self::assertSame('Status belum dikenal', (new SubscriptionHistory())->statusLabel('unexpected'));
    }

    // Hanya pembayaran simulasi lokal yang kedaluwarsa berdasarkan waktu server.
    public function test_local_pending_expiry_does_not_change_provider_status(): void
    {
        $history = new SubscriptionHistory();
        $row = (object) ['source' => 'local', 'status' => 'pending', 'expires_at' => '2000-01-01 00:00:00'];
        self::assertSame('expired', $history->displayStatus($row));
        $row->source = 'qris';
        self::assertSame('pending', $history->displayStatus($row));
        $row->source = 'local';
        $row->status = 'settlement';
        self::assertSame('settlement', $history->displayStatus($row));
        self::assertFalse($history->canContinue($row));
    }
}
