<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

// One key for one attempt to pay. Save it before you send the request.
$idempotencyKey = bin2hex(random_bytes(16));

// Run: php example.php <order id>
$result = $paycadoo->payments->create(
    [
        'orderId' => $argv[1],
        'paymentMethodId' => 'pay_by_link_blik',
        'ip' => '203.0.113.10', // the buyer's address and browser headers, not your server's
        'userAgentHeader' => 'Mozilla/5.0',
        'acceptHeader' => 'text/html',
    ],
    ['idempotencyKey' => $idempotencyKey]
);

if ($result['payment']['status'] === 'REJECTED') {
    echo "Payment {$result['paymentId']} was rejected: {$result['rejectReason']}\n";
} elseif ($result['redirectUrl'] !== null) {
    echo "Redirect the buyer to: {$result['redirectUrl']}\n";
} else {
    echo "Payment {$result['paymentId']}: {$result['payment']['status']}. Wait for the notification.\n";
}
