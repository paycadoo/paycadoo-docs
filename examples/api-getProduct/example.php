<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$product = $paycadoo->products->get('3e5f7a9b-2c4d-4e6f-8a1b-5c7d9e0f1a2b');

echo ($product['name'] ?? 'No such product') . "\n";
