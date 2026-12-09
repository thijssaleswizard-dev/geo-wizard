<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class UserInvitationNotification extends Notification
{
    use Queueable;

    public string $token;
    public ?string $invitedBy;
    public string $role;
    public array $projectNames;

    /**
     * @param  array<int, string>  $projectNames
     */
    public function __construct(
        string $token,
        ?string $invitedBy = null,
        string $role = 'klant',
        array $projectNames = []
    ) {
        $this->token = $token;
        $this->invitedBy = $invitedBy;
        $this->role = strtolower(trim($role ?: 'klant'));
        $this->projectNames = array_values(array_filter(array_map('trim', $projectNames)));
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /**
     * Build the password setup URL for this invitation.
     */
    public function invitationUrl(object $notifiable): string
    {
        $email = method_exists($notifiable, 'getEmailForPasswordReset')
            ? $notifiable->getEmailForPasswordReset()
            : ($notifiable->email ?? '');

        return url('/reset-password/' . $this->token . '?email=' . urlencode((string) $email) . '&invite=1');
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $actionUrl = $this->invitationUrl($notifiable);
        $isKlant = $this->role === 'klant';
        $roleLabel = match ($this->role) {
            'admin' => 'Beheerder',
            'medewerker' => 'Medewerker',
            default => 'Klantportaal',
        };

        $subject = $isKlant
            ? ('Uitnodiging voor het Saleswizard GEO-Wizard Portaal' . (!empty($this->projectNames) ? ' — ' . $this->projectNames[0] : ''))
            : "Uitnodiging voor Saleswizard GEO-Wizard ({$roleLabel})";

        $inviterPart = !empty($this->invitedBy)
            ? "{$this->invitedBy} van Saleswizard heeft"
            : 'Saleswizard heeft';

        $introLines = $isKlant
            ? [
                "{$inviterPart} een account voor u klaargezet in het GEO-Wizard portaal. Hiermee bekijkt u direct uw AI-zichtbaarheid, nulmeting, zoekvragen en rapportages.",
                'Klik op de onderstaande knop om zelf uw persoonlijke wachtwoord in te stellen en direct toegang te krijgen tot uw omgeving.',
            ]
            : [
                "{$inviterPart} een {$roleLabel}-account voor u aangemaakt in Saleswizard GEO-Wizard.",
                'Klik op de onderstaande knop om zelf uw wachtwoord in te stellen en direct in te loggen op het portaal.',
            ];

        $details = [
            'Inlog e-mailadres' => (string) ($notifiable->email ?? ''),
            'Rol' => $roleLabel,
        ];

        if ($isKlant && !empty($this->projectNames)) {
            $details[count($this->projectNames) > 1 ? 'Gekoppelde projecten' : 'Gekoppeld project'] = implode(', ', $this->projectNames);
        }

        $outroLines = [
            'Deze uitnodigingslink is 7 dagen geldig. Is de link verlopen? Gebruik dan op het inlogscherm de optie "Wachtwoord vergeten?" om direct een nieuwe link aan te vragen.',
        ];

        return (new MailMessage)
            ->subject($subject)
            ->view('emails.auth-action', [
                'subject' => $subject,
                'badge' => 'Account Uitnodiging',
                'heading' => 'Stel uw wachtwoord in voor GEO-Wizard',
                'recipientName' => $notifiable->name ?: 'gebruiker',
                'introLines' => $introLines,
                'details' => $details,
                'actionText' => 'Wachtwoord instellen & activeren',
                'actionUrl' => $actionUrl,
                'outroLines' => $outroLines,
            ]);
    }
}
