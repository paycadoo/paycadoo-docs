<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$created = $paycadoo->orders->create([
    'merchantId' => 'shop-' . round(microtime(true) * 1000), // the order number in your shop, always a new one
    'title' => 'Order from shop.example',
    'price' => 12900, // 129.00 PLN in grosze
    'currency' => 'PLN',
    'items' => [['name' => 'Running shoes', 'price' => 12900, 'qty' => 1]],
    'customer' => [
        'id' => 'customer-1',
        'email' => 'buyer@example.com',
        'firstName' => 'Anna',
        'lastName' => 'Nowak',
    ],
    'returnUrl' => 'https://shop.example/thank-you',
    'webhookUrl' => 'https://shop.example/webhooks/paycadoo',
]);

// Save orderId with your order, then redirect the buyer to paywallUrl.
echo "Order: {$created['orderId']}\n";
echo "Payment page: {$created['paywallUrl']}\n";
