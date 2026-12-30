<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$item = $paycadoo->subscriptions->items->insert([
    'subscriptionId' => '9d8c7b6a-5f4e-4d3c-9b2a-1f0e9d8c7b6a',
    'productId' => '3e5f7a9b-2c4d-4e6f-8a1b-5c7d9e0f1a2b',
    'externalProductId' => 'terminal',
    'externalId' => 'device-17', // your own id of what you bill for
    'name' => 'Terminal',
    'details' => new stdClass(),
    'startsAt' => '2027-01-15T00:00:00Z',
    'prices' => [['price' => 4900, 'qty' => 1]],
]);

echo "{$item['id']}\n";
