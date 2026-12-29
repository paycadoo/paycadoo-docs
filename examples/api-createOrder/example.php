<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$created = $paycadoo->orders->create([
    'merchantId' => 'shop-1001', // the order number in your shop
    'title' => 'Order from shop.example',
    'price' => 12900, // 129.00 PLN in grosze
    'currency' => 'PLN',
    'customer' => [
        'id' => 'customer-1',
        'email' => 'buyer@example.com',
        'firstName' => 'Anna',
        'lastName' => 'Nowak',
    ],
    'returnUrl' => 'https://shop.example/thank-you',
    'webhookUrl' => 'https://shop.example/webhooks/paycadoo',
]);

echo "{$created['orderId']} {$created['paywallUrl']}\n";
