<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$orders = $paycadoo->orders->listForInvoice('invoice-2027-01', [
    'onlyWithPayments' => true,
]);

echo 'Orders: ' . count($orders) . "\n";
