<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;

class MailTest extends Command
{
    protected $signature = 'mail:test {to : address to send the test email to}';

    protected $description = 'Send a test email with the current MAIL_* settings and report what happened';

    public function handle(): int
    {
        $mailer = config('mail.default');
        $this->line("Mailer: {$mailer}" . ($mailer === 'smtp' ? ' (' . config('mail.mailers.smtp.host') . ':' . config('mail.mailers.smtp.port') . ')' : ''));

        if (in_array($mailer, ['log', 'array'])) {
            $this->warn("MAIL_MAILER is '{$mailer}': nothing is delivered, the email only goes to storage/logs/laravel.log. Set MAIL_MAILER=smtp in .env first.");

            return self::FAILURE;
        }

        try {
            Mail::raw('If you can read this, FarmLinked email sending works.', fn ($m) => $m->to($this->argument('to'))->subject('FarmLinked test email'));
        } catch (\Throwable $e) {
            $this->error('Sending failed: ' . $e->getMessage());
            $this->line('Common causes: wrong app password, 2-step verification not on, or an extra space in .env. Run `php artisan config:clear` after editing .env.');

            return self::FAILURE;
        }

        $this->info('Sent. Check the inbox (and spam) of ' . $this->argument('to') . '.');

        return self::SUCCESS;
    }
}
