<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$products = $paycadoo->products->list([
    'externalIds' => ['terminal', 'sim-card'],
    'sortBy' => 'name',
]);

echo 'Products: ' . count($products) . "\n";
