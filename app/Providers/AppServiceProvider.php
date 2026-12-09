<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Vite::prefetch(concurrency: 3);

        ResetPassword::toMailUsing(function (object $notifiable, string $token): MailMessage {
            $email = method_exists($notifiable, 'getEmailForPasswordReset')
                ? $notifiable->getEmailForPasswordReset()
                : ($notifiable->email ?? '');

            $resetUrl = url('/reset-password/' . $token . '?email=' . urlencode((string) $email));
            $expireMinutes = (int) config('auth.passwords.users.expire', 60);
            $subject = 'Wachtwoord opnieuw instellen — Saleswizard GEO-Wizard';

            return (new MailMessage)
                ->subject($subject)
                ->view('emails.auth-action', [
                    'subject' => $subject,
                    'badge' => 'Wachtwoord Herstel',
                    'heading' => 'Stel een nieuw wachtwoord in',
                    'recipientName' => $notifiable->name ?: 'gebruiker',
                    'introLines' => [
                        'U ontvangt deze e-mail omdat er een verzoek is ingediend om het wachtwoord van uw GEO-Wizard account opnieuw in te stellen.',
                        'Klik op de onderstaande knop om een nieuw wachtwoord te kiezen.',
                    ],
                    'details' => [
                        'Account' => (string) $email,
                    ],
                    'actionText' => 'Nieuw wachtwoord instellen',
                    'actionUrl' => $resetUrl,
                    'outroLines' => [
                        "Deze herstellink verloopt na {$expireMinutes} minuten.",
                        'Heeft u geen nieuw wachtwoord aangevraagd? Dan hoeft u niets te doen; uw huidige wachtwoord blijft gewoon actief.',
                    ],
                ]);
        });

        try {
            if (\Illuminate\Support\Facades\Schema::hasTable('keywords') && !\Illuminate\Support\Facades\Schema::hasColumn('keywords', 'is_archived')) {
                \Illuminate\Support\Facades\Schema::table('keywords', function (\Illuminate\Database\Schema\Blueprint $table) {
                    $table->boolean('is_archived')->default(false)->index();
                });
            }
        } catch (\Throwable $e) {
            // Safe fallback if database is not migrated yet or offline
        }
    }
}
