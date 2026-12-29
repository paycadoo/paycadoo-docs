<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

// Run: php example.php <order id>
$order = $paycadoo->orders->get($argv[1]);

if ($order === null) {
    echo "There is no such order.\n";
} elseif ($order['status'] === 'PAID') {
    echo "Paid: {$order['paidAmount']} {$order['currency']}\n";
} else {
    echo "Status: {$order['status']}, left to pay: {$order['remainingAmount']} {$order['currency']}\n";
}
