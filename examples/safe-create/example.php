<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$result = $paycadoo->orders->createIdempotent([
    'merchantId' => 'shop-' . round(microtime(true) * 1000), // the order number in your shop: every repeat sends the same one
    'title' => 'Order from shop.example',
    'price' => 12900,
    'currency' => 'PLN',
    'items' => [['name' => 'Running shoes', 'price' => 12900, 'qty' => 1]],
    'customer' => [
        'id' => 'customer-1',
        'email' => 'buyer@example.com',
        'firstName' => 'Anna',
        'lastName' => 'Nowak',
    ],
]);

echo "Order: {$result['orderId']}\n";
if ($result['reused']) {
    echo "The order was already there, status: {$result['order']['status']}\n";
}

if ($result['paywallUrl'] === null) {
    // Paid or closed. Check the status and the payments before you create another order.
    echo "The order takes no more payments.\n";
} else {
    echo "Payment page: {$result['paywallUrl']}\n";
}
