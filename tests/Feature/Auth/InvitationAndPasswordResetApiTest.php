<?php

namespace Tests\Feature\Auth;

use App\Models\Project;
use App\Models\Role;
use App\Models\User;
use App\Notifications\UserInvitationNotification;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class InvitationAndPasswordResetApiTest extends TestCase
{
    use RefreshDatabase;

    protected function createAdmin(): User
    {
        $adminRole = Role::firstOrCreate(['name' => 'admin']);

        return User::create([
            'name' => 'Thijs Beheerder',
            'email' => 'admin@saleswizard.nl',
            'email_verified_at' => now(),
            'password' => Hash::make('secret123'),
            'role_id' => $adminRole->id,
            'role' => 'admin',
            'company_name' => 'Saleswizard B.V.',
            'subscription' => 'Saleswizard Staff',
            'payment_status' => 'paid',
        ]);
    }

    public function test_user_can_request_forgot_password_and_reset_via_api(): void
    {
        Notification::fake();

        $staff = $this->createAdmin();

        $forgotResponse = $this->postJson('/api/auth/forgot-password', [
            'email' => $staff->email,
        ]);

        $forgotResponse->assertOk()->assertJson(['success' => true]);

        $capturedToken = null;
        Notification::assertSentTo($staff, ResetPassword::class, function ($notification) use ($staff, &$capturedToken) {
            $capturedToken = $notification->token;
            $mail = $notification->toMail($staff);
            $this->assertStringContainsString('Wachtwoord opnieuw instellen', $mail->subject);

            return true;
        });

        $this->assertNotEmpty($capturedToken);

        $resetResponse = $this->postJson('/api/auth/reset-password', [
            'token' => $capturedToken,
            'email' => $staff->email,
            'password' => 'nieuwWachtwoord123',
            'password_confirmation' => 'nieuwWachtwoord123',
            'invite' => false,
        ]);

        $resetResponse
            ->assertOk()
            ->assertJson([
                'success' => true,
                'autoLogin' => true,
            ]);

        $this->assertTrue(Hash::check('nieuwWachtwoord123', $staff->fresh()->password));
    }

    public function test_employee_can_be_created_with_invitation_and_set_own_password(): void
    {
        Notification::fake();

        $admin = $this->createAdmin();

        $createRes = $this->postJson('/api/users', [
            'name' => 'Sanne Medewerker',
            'email' => 'sanne@saleswizard.nl',
            'role' => 'medewerker',
            'send_invite' => true,
            'userId' => $admin->id,
            'callerRole' => 'admin',
        ]);

        $createRes
            ->assertStatus(201)
            ->assertJson([
                'success' => true,
                'invite_sent' => true,
            ]);

        $employee = User::where('email', 'sanne@saleswizard.nl')->firstOrFail();
        $this->assertNull($employee->email_verified_at);

        $inviteToken = null;
        Notification::assertSentTo($employee, UserInvitationNotification::class, function (UserInvitationNotification $notification) use ($employee, &$inviteToken) {
            $inviteToken = $notification->token;
            $url = $notification->invitationUrl($employee);
            $this->assertStringContainsString('invite=1', $url);

            return true;
        });

        // Setting password via invitation link works
        $setPassRes = $this->postJson('/api/auth/reset-password', [
            'token' => $inviteToken,
            'email' => $employee->email,
            'password' => 'eigenWachtwoord99',
            'password_confirmation' => 'eigenWachtwoord99',
            'invite' => true,
        ]);

        $setPassRes
            ->assertOk()
            ->assertJson([
                'success' => true,
                'autoLogin' => true,
                'user' => [
                    'email' => 'sanne@saleswizard.nl',
                    'role' => 'medewerker',
                ],
            ]);

        $employee->refresh();
        $this->assertNotNull($employee->email_verified_at);
        $this->assertTrue(Hash::check('eigenWachtwoord99', $employee->password));
    }

    public function test_client_can_be_invited_via_user_management_and_project_creation_and_resend(): void
    {
        Notification::fake();

        $admin = $this->createAdmin();

        // 1. Create project with client invitation enabled
        $projRes = $this->postJson('/api/projects', [
            'company' => 'dehoutbouwers.nl',
            'name' => 'Mark de Boer',
            'email' => 'mark@dehoutbouwers.nl',
            'send_invite' => true,
            'subscription' => 'AI Pro',
            'keywords' => '',
            'generate_ai_prompts' => false,
            'custom_prompts' => [],
            'userId' => $admin->id,
            'role' => 'admin',
        ]);

        $projRes
            ->assertStatus(201)
            ->assertJson([
                'success' => true,
                'invite_sent' => true,
            ]);

        $clientUser = User::where('email', 'mark@dehoutbouwers.nl')->firstOrFail();
        $this->assertEquals('klant', $clientUser->role);
        $this->assertCount(1, $clientUser->projects);

        // 2. Resend invite immediately without throttling failure
        $resendRes = $this->postJson("/api/users/{$clientUser->id}/invite", [
            'userId' => $admin->id,
            'callerRole' => 'admin',
        ]);
        $resendRes->assertOk()->assertJson(['success' => true]);

        $latestToken = null;
        Notification::assertSentToTimes($clientUser, UserInvitationNotification::class, 2);
        Notification::assertSentTo($clientUser, UserInvitationNotification::class, function (UserInvitationNotification $notification) use (&$latestToken) {
            $latestToken = $notification->token;

            return in_array('dehoutbouwers.nl', $notification->projectNames, true);
        });

        // 3. Client sets password and receives allowedProjects login payload
        $setPassRes = $this->postJson('/api/auth/reset-password', [
            'token' => $latestToken,
            'email' => 'mark@dehoutbouwers.nl',
            'password' => 'klantGeheim2026',
            'password_confirmation' => 'klantGeheim2026',
            'invite' => true,
        ]);

        $setPassRes
            ->assertOk()
            ->assertJson([
                'success' => true,
                'autoLogin' => true,
                'user' => [
                    'email' => 'mark@dehoutbouwers.nl',
                    'role' => 'klant',
                    'company' => 'dehoutbouwers.nl',
                ],
            ]);

        // 4. Subsequent regular login works with the newly chosen password
        $loginRes = $this->postJson('/api/auth/login', [
            'email' => 'mark@dehoutbouwers.nl',
            'password' => 'klantGeheim2026',
        ]);
        $loginRes->assertOk()->assertJson(['success' => true]);
    }
}
