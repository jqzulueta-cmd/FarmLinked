<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** One plain email per order event: a subject, one sentence, and a button to the page where you act on it. */
class OrderUpdate extends Notification
{
    public function __construct(public string $subject, public string $text, public string $url)
    {
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject($this->subject)
            ->greeting('Hi ' . $notifiable->name . ',')
            ->line($this->text)
            ->action('Open FarmLinked', url($this->url))
            ->line('You can turn these emails off in Settings > Profile.');
    }
}
