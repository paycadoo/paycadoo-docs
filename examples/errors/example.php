<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;
use Paycadoo\ErrorCode;
use Paycadoo\Exception\HttpException;
use Paycadoo\Exception\PaycadooException;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

try {
    $created = $paycadoo->orders->create([
        'merchantId' => 'shop-1001',
        'title' => 'Order 1001',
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
    echo "Payment page: {$created['paywallUrl']}\n";
} catch (PaycadooException $error) {
    if (!$error instanceof HttpException || $error->getStatus() >= 500) {
        // Time limit, lost connection or 5xx: the order may exist.
        echo "Result unknown: {$error->getMessage()}\n";
    } elseif ($error->getErrorCode() === ErrorCode::ORDER_ALREADY_EXISTS) {
        echo "This number already has an order.\n";
    } else {
        echo "Refused: {$error->getStatus()} {$error->getErrorCode()}, request {$error->getRequestId()}\n";
        if ($error->getDetails()) {
            print_r($error->getDetails()); // the fields of a VALIDATION_ERROR
        }
    }
}
