<?php
// Menandai penolakan tagihan dari Midtrans.

namespace App\Support;

use RuntimeException;

final class MidtransChargeRejected extends RuntimeException {}
