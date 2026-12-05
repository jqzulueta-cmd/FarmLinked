<?php

namespace App\Mail;

use Illuminate\Support\Facades\Http;
use Symfony\Component\Mailer\SentMessage;
use Symfony\Component\Mailer\Transport\AbstractTransport;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\MessageConverter;

/**
 * Sends mail through Brevo's HTTP API. Render's free plan blocks outgoing SMTP ports (25/465/587),
 * so Gmail SMTP times out there; HTTPS (443) is still open.
 * shortcut: attachments are not sent, add Brevo's "attachment" field if an email ever needs one.
 */
class BrevoTransport extends AbstractTransport
{
    public function __construct(private string $key)
    {
        parent::__construct();
    }

    protected function doSend(SentMessage $message): void
    {
        $email = MessageConverter::toEmail($message->getOriginalMessage());
        $who = fn (Address $a) => array_filter(['email' => $a->getAddress(), 'name' => $a->getName()]);

        Http::withHeaders(['api-key' => $this->key])->acceptJson()->timeout(15)
            ->post('https://api.brevo.com/v3/smtp/email', array_filter([
                'sender' => $who($email->getFrom()[0]),
                'to' => array_map($who, $email->getTo()),
                'cc' => array_map($who, $email->getCc()),
                'bcc' => array_map($who, $email->getBcc()),
                'replyTo' => isset($email->getReplyTo()[0]) ? $who($email->getReplyTo()[0]) : null,
                'subject' => $email->getSubject(),
                'htmlContent' => $email->getHtmlBody(),
                'textContent' => $email->getTextBody(),
            ]))
            ->throw(); // a bad key or unverified sender must surface as an error, not vanish
    }

    public function __toString(): string
    {
        return 'brevo+api://api.brevo.com';
    }
}
