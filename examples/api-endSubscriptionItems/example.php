<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$ended = $paycadoo->subscriptions->items->end(
    ['externalId' => 'device-17'],
    '2027-02-01T00:00:00Z'
);

echo "Ended: {$ended}\n";
