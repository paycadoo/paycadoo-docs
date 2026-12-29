<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;
use Paycadoo\ErrorCode;
use Paycadoo\Exception\HttpException;
use Paycadoo\Exception\PaycadooException;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

$input = [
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
];

function createOrder(Client $paycadoo, array $input, int $attempt = 1): array
{
    try {
        return $paycadoo->orders->create($input);
    } catch (PaycadooException $error) {
        if ($error instanceof HttpException && $error->getErrorCode() === ErrorCode::ORDER_ALREADY_EXISTS) {
            // An earlier attempt created the order, only its answer was lost.
            foreach ($paycadoo->orders->listForInvoice($input['merchantId']) as $order) {
                if ($order['merchantId'] === $input['merchantId']) {
                    return [
                        'orderId' => $order['id'],
                        'paywallUrl' => $paycadoo->orders->paywallUrl($order['id']),
                    ];
                }
            }
            throw $error;
        }

        $unknown = !$error instanceof HttpException || $error->getStatus() >= 500;
        if ($unknown && $attempt < 3) {
            return createOrder($paycadoo, $input, $attempt + 1);
        }
        throw $error;
    }
}

$created = createOrder($paycadoo, $input);
echo "Order: {$created['orderId']}\n";
echo "Payment page: {$created['paywallUrl']}\n";
