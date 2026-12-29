<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$result = $paycadoo->payments->create(
    [
        'orderId' => '7b0f1a52-6f0c-4f3e-9f57-3f1d5f2f6a10',
        'paymentMethodId' => 'pay_by_link_blik',
        'ip' => '203.0.113.10', // the buyer's, not your server's
        'userAgentHeader' => 'Mozilla/5.0',
        'acceptHeader' => 'text/html',
    ],
    ['idempotencyKey' => 'shop-1001-attempt-1'] // a new key for each attempt to pay
);

$next = $result['redirectUrl'] ?? $result['rejectReason'] ?? 'Wait for the notification.';
echo "{$result['paymentId']} {$next}\n";
