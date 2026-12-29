<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;
use Paycadoo\Exception\HttpException;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

// Run: php example.php <order id>
$order = $paycadoo->orders->get($argv[1]);
$payment = null;
foreach ($order['payments'] ?? [] as $candidate) {
    if ($candidate['status'] === 'PAID') {
        $payment = $candidate;
        break;
    }
}

if ($payment === null) {
    echo "This order has no paid payment.\n";
} else {
    try {
        $refund = $paycadoo->payments->refund([
            'paymentId' => $payment['id'],
            'amount' => 5000, // 50.00 PLN in grosze
            'reason' => 'Returned item',
        ]);
        echo "Refund {$refund['refundId']}: {$refund['status']}\n";
    } catch (HttpException $error) {
        if ($error->getStatus() >= 500) {
            throw $error;
        }
        echo "Refund refused: {$error->getErrorCode()}\n";
    }
}
