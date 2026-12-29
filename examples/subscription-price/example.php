<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$result = $paycadoo->subscriptions->calculatePrice([
    'interval' => 'MONTHLY',
    'startDate' => '2027-01-15T00:00:00Z',
    'billingDate' => '2027-02-01T00:00:00Z',
    'paymentInAdvance' => false,
    'items' => [
        ['id' => 'terminal', 'price' => 4900],
        ['id' => 'sim-card', 'price' => 3000],
    ],
]);

echo "To pay: {$result['sum']}\n";
foreach ($result['items'] as $item) {
    echo "{$item['id']}: {$item['price']}\n";
}
