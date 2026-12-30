<?php
// Menandai permintaan yang melampaui batas anggaran AI.

namespace App\Support;

use RuntimeException;

final class AiBudgetException extends RuntimeException
{
}
