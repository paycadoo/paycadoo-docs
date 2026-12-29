<?php

// Until everything is saved the answer is 500, whatever breaks: Paycadoo sends the notification again.
http_response_code(500);
ini_set('display_errors', '0'); // details of an error go to the log, not to the response

require __DIR__ . '/vendor/autoload.php';

use Paycadoo\Client;
use Paycadoo\Webhook\WebhookVerifier;

try {
    $paycadoo = new Client(['apiKey' => getenv('PAYCADOO_API_KEY')]);
    $webhooks = new WebhookVerifier(getenv('PAYCADOO_WEBHOOK_SECRET'));

    // SQLite makes the example run without a server. Use the database of your shop here.
    $db = new PDO('sqlite:' . __DIR__ . '/shop.db');
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->exec('CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, status TEXT, paid INTEGER, refunded INTEGER)');
    $db->exec('CREATE TABLE IF NOT EXISTS events (key TEXT PRIMARY KEY)');
    $db->exec('CREATE TABLE IF NOT EXISTS shipments (order_id TEXT)');

    // 1. Check the signature. Another delivery would not repair a refused notification.
    $result = $webhooks->parse(file_get_contents('php://input'));
    if (!$result->isOk()) {
        error_log("Notification refused: {$result->getReason()}");
        http_response_code(200);
        exit;
    }

    // 2. Read the order: the signature does not cover the whole notification.
    $order = $paycadoo->orders->get($result->getEvent()['order']['id']);
    if ($order === null) {
        throw new RuntimeException('The order is not in this project');
    }

    // 3. Save everything in one transaction.
    saveOrder($db, $order);

    // 4. Only now confirm.
    http_response_code(200);
} catch (Throwable $error) {
    error_log($error->getMessage());
}

function saveOrder(PDO $db, array $order): void
{
    $db->beginTransaction();
    try {
        // Always copy the status and the amounts: a partial refund does not change the status.
        $db->prepare('INSERT OR REPLACE INTO orders VALUES (?, ?, ?, ?)')
            ->execute([$order['id'], $order['status'], $order['paidAmount'], $order['refundedAmount']]);

        // The key comes from the order you have read, not from the notification.
        $event = $db->prepare('INSERT OR IGNORE INTO events VALUES (?)');
        $event->execute(["{$order['id']}:{$order['status']}"]);
        if ($event->rowCount() === 1 && $order['status'] === 'PAID') {
            // A new key: do the work that must happen only once.
            $db->prepare('INSERT INTO shipments VALUES (?)')->execute([$order['id']]);
        }
        $db->commit();
    } catch (Throwable $error) {
        $db->rollBack();
        throw $error;
    }
}
