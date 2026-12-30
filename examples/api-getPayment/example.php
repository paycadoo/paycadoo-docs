<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$payment = $paycadoo->payments->get('c2a4d8e6-1b3f-4a5c-8d7e-9f0a1b2c3d4e');

echo ($payment['status'] ?? 'No such payment') . "\n";
