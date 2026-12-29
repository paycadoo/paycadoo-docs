<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;
use Paycadoo\Exception\HttpException;
use Paycadoo\Exception\PaycadooException;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

// Run: php example.php <order id>
$orderId = $argv[1];

try {
    $result = $paycadoo->payments->create(
        [
            'orderId' => $orderId,
            'paymentMethodId' => 'pay_by_link_blik',
            'ip' => '203.0.113.10',
            'userAgentHeader' => 'Mozilla/5.0',
            'acceptHeader' => 'text/html',
        ],
        ['idempotencyKey' => bin2hex(random_bytes(16))]
    );
    echo "Payment {$result['paymentId']}: {$result['payment']['status']}\n";
} catch (PaycadooException $error) {
    // Only a 4xx other than 409, on the first attempt, says that no payment was started.
    $refused = $error instanceof HttpException
        && $error->getStatus() < 500
        && $error->getStatus() !== 409
        && $error->getAttempts() === 1
        && $error->getPaymentId() === null;

    if ($refused) {
        echo "Refused: {$error->getErrorCode()}\n";
    } else {
        // A payment may exist, also after 409 ORDER_INVALID_STATUS. The order knows.
        $order = $paycadoo->orders->get($orderId);
        if ($order !== null && $order['status'] === 'PAID') {
            echo "The order is paid.\n";
        } elseif ($order !== null && in_array('PENDING', array_column($order['payments'], 'status'), true)) {
            echo "A payment is still open. Wait for the notification.\n";
        } else {
            echo 'No payment is open. Order status: ' . ($order['status'] ?? 'none') . "\n";
        }
    }
}
