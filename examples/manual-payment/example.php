<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

// Run: php example.php <order id>
$created = $paycadoo->payments->createManual([
    'orderId' => $argv[1],
    'paymentMethodId' => 'bank_transfer',
    'externalId' => 'statement-2027-01-15', // your own reference, for example a line of the statement
]);

echo "Payment recorded: {$created['paymentId']}\n";
