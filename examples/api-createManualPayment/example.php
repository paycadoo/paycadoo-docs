<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$created = $paycadoo->payments->createManual([
    'orderId' => '7b0f1a52-6f0c-4f3e-9f57-3f1d5f2f6a10',
    'paymentMethodId' => 'bank_transfer',
    'externalId' => 'statement-2027-01-15', // your own reference
]);

echo "{$created['paymentId']}\n";
