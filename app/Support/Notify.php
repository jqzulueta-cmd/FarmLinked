<?php

namespace App\Support;

use App\Models\User;
use App\Notifications\OrderUpdate;

use function Illuminate\Support\defer;

/** Order emails. Sent after the response (mail goes out inside the request, the queue is sync), and a mail error never breaks the action. */
class Notify
{
    public static function send(?int $userId, string $subject, string $text, string $url): void
    {
        if (! $userId) {
            return;
        }

        defer(function () use ($userId, $subject, $text, $url) {
            $user = User::find($userId);
            if (! $user || ! $user->email_order_updates || $user->suspended_at) {
                return;
            }
            try {
                $user->notify(new OrderUpdate($subject, $text, $url));
            } catch (\Throwable $e) {
                report($e); // the order change already happened; the bell still shows it
            }
        });
    }

    /** FL-00042 */
    public static function number(int $orderId): string
    {
        return 'FL-' . str_pad((string) $orderId, 5, '0', STR_PAD_LEFT);
    }
}
