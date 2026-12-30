<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$item = $paycadoo->subscriptions->items->setEndsAt(
    '4a6b8c0d-3e5f-4a7b-9c1d-7e9f0a2b4c6d',
    '2027-02-01T00:00:00Z'
);

echo ($item['id'] ?? 'No such item') . "\n";
