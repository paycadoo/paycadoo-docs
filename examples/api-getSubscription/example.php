<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$subscription = $paycadoo->subscriptions->get('9d8c7b6a-5f4e-4d3c-9b2a-1f0e9d8c7b6a');

echo ($subscription['id'] ?? 'No such subscription') . "\n";
