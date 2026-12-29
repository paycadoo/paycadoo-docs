<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

// Run: php example.php <campaign id>
$voucher = $paycadoo->vouchers->generateOne([
    'groupId' => $argv[1],
    'startBalance' => 10000, // 100.00 in the currency of the campaign
]);

echo "Code: {$voucher['code']}\n";
echo "Balance: {$voucher['startBalance']} {$voucher['currency']}\n";
echo 'Valid until: ' . ($voucher['endsAt'] ?? 'no end date') . "\n";
