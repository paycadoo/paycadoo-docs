<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$changed = $paycadoo->orders->fillEmptyTitles([
    ['id' => '7b0f1a52-6f0c-4f3e-9f57-3f1d5f2f6a10', 'title' => 'Order from shop.example'],
]);

echo "Changed: {$changed}\n";
