<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$products = $paycadoo->products->list(['externalIds' => ['terminal']]);

if ($products === []) {
    echo "Add the product in the panel first.\n";
} else {
    $now = time();
    $inThirtyDays = gmdate('Y-m-d\TH:i:s\Z', $now + 30 * 24 * 60 * 60);

    $subscription = $paycadoo->subscriptions->create([
        'title' => 'Terminal rental',
        'customer' => [
            'id' => 'customer-1',
            'email' => 'buyer@example.com',
            'firstName' => 'Anna',
            'lastName' => 'Nowak',
        ],
        'interval' => 'MONTHLY',
        'firstBillingDate' => $inThirtyDays,
        'paymentMethod' => 'card',
        'paymentInAdvance' => false,
        'webhookUrl' => 'https://shop.example/webhooks/paycadoo',
    ]);
    echo "Subscription: {$subscription['id']}\n";

    $item = $paycadoo->subscriptions->items->insert([
        'subscriptionId' => $subscription['id'],
        'productId' => $products[0]['id'],
        'externalProductId' => 'terminal',
        'externalId' => 'device-17', // your own id of what you bill for
        'name' => 'Terminal',
        'details' => new stdClass(),
        'startsAt' => gmdate('Y-m-d\TH:i:s\Z', $now),
        'prices' => [['price' => 4900, 'qty' => 1]],
    ]);
    echo "Item: {$item['id']}\n";
}
