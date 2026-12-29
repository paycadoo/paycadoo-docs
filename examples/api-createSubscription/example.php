<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$subscription = $paycadoo->subscriptions->create([
    'title' => 'Terminal rental',
    'customer' => [
        'id' => 'customer-1',
        'email' => 'buyer@example.com',
        'firstName' => 'Anna',
        'lastName' => 'Nowak',
    ],
    'interval' => 'MONTHLY',
    'firstBillingDate' => '2027-02-01T00:00:00Z',
    'paymentMethod' => 'card',
    'paymentInAdvance' => false,
    'webhookUrl' => 'https://shop.example/webhooks/paycadoo',
]);

echo "{$subscription['id']}\n";
