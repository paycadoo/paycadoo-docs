<?php

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;

$paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);

// Run: php example.php <your id of the item>
$active = $paycadoo->subscriptions->items->findActive(['externalId' => $argv[1]]);
$inThirtyDays = gmdate('Y-m-d\TH:i:s\Z', time() + 30 * 24 * 60 * 60);
$item = $active === null ? null : $paycadoo->subscriptions->items->setEndsAt($active['id'], $inThirtyDays);

if ($item === null) {
    echo "There is no active item.\n";
} else {
    echo "Item {$item['id']} ends at {$item['endsAt']}\n";
}
