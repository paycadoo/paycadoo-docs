<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client([
    'apiKey' => getenv('PAYCADOO_API_KEY'),
    'timeoutMs' => 5000, // one attempt
    'totalTimeoutMs' => 15000, // the whole call with its repeats
]);

// No order has this id, so a working key gives null. A wrong key throws an error.
$order = $paycadoo->orders->get('00000000-0000-0000-0000-000000000000');

if ($order === null) {
    echo "The key works.\n";
}
