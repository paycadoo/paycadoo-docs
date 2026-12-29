<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$voucher = $paycadoo->vouchers->generateOne([
    'groupId' => '5b7c9d1e-4f6a-4b8c-8d2e-8f0a1b3c5d7e',
    'startBalance' => 10000, // 100.00 in the currency of the campaign
]);

echo "{$voucher['code']}\n";
