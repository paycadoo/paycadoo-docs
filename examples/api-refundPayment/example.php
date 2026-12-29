<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$refund = $paycadoo->payments->refund([
    'paymentId' => 'c2a4d8e6-1b3f-4a5c-8d7e-9f0a1b2c3d4e',
    'amount' => 5000, // 50.00 PLN in grosze
    'reason' => 'Returned item',
]);

echo "{$refund['refundId']} {$refund['status']}\n";
