<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$items = $paycadoo->subscriptions->items->list(['externalId' => 'device-17']);

echo 'Items: ' . count($items) . "\n";
