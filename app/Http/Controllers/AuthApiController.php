<?php

namespace App\Http\Controllers;

use App\Models\Role;
use App\Models\User;
use App\Services\MollieService;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

class AuthApiController extends Controller
{
    protected MollieService $mollieService;

    const PACKAGES = [
        'starter' => ['name' => 'AI/GEO Starter pakket', 'price' => 195.00, 'totalFirst' => 945.00],
        'pro' => ['name' => 'AI/GEO Pro pakket', 'price' => 350.00, 'totalFirst' => 1100.00],
        'top' => ['name' => 'AI/GEO Top pakket', 'price' => 700.00, 'totalFirst' => 1450.00],
    ];

    public function __construct(MollieService $mollieService)
    {
        $this->mollieService = $mollieService;
    }

    /**
     * Build the authenticated session payload (or payment/project error response) for a given User.
     *
     * @return array{ok: bool, status?: int, payload: array<string, mixed>}
     */
    protected function buildLoginPayload(User $user): array
    {
        if ($user->role === 'klant' && $user->payment_status === 'pending' && !empty($user->mollie_customer_id)) {
            $packageKey = strtolower(trim(str_replace(['ai/geo ', ' pakket'], '', (string) $user->subscription)));
            $pack = self::PACKAGES[$packageKey] ?? self::PACKAGES['pro'];

            $firstPayment = $this->mollieService->createFirstPayment([
                'customerId' => $user->mollie_customer_id,
                'amount' => number_format($pack['totalFirst'], 2, '.', ''),
                'description' => "Eerste betaling + Opstartkosten: {$pack['name']}",
                'userId' => $user->id,
            ]);

            return [
                'ok' => false,
                'status' => 402,
                'payload' => [
                    'success' => false,
                    'needs_payment' => true,
                    'checkoutUrl' => $firstPayment['_links']['checkout']['href'] ?? '',
                    'userId' => $user->id,
                    'customerId' => $user->mollie_customer_id,
                    'error' => 'Betaling is nog niet afgerond. U wordt omgeleid naar de betaalpagina.',
                ],
            ];
        }

        $normalizedRole = strtolower(trim((string) ($user->role ?: 'klant')));
        $companyName = $user->company_name ?: 'Saleswizard B.V.';
        $resolvedSubscription = $user->subscription ?: 'AI Pro';
        $allowedProjectsPayload = [];

        if ($normalizedRole === 'klant') {
            $allowedIds = $user->getAllowedProjectIds() ?? [];
            $allowedProjects = !empty($allowedIds)
                ? \App\Models\Project::whereIn('id', $allowedIds)->orderBy('company')->get(['id', 'company', 'subscription'])
                : collect();

            if ($allowedProjects->isEmpty()) {
                return [
                    'ok' => false,
                    'status' => 403,
                    'payload' => [
                        'error' => 'Aan dit klantaccount is nog geen project gekoppeld. Neem contact op met Saleswizard.',
                    ],
                ];
            }

            $firstProject = $allowedProjects->first();
            $companyName = $firstProject->company;
            if (!empty($firstProject->subscription)) {
                $resolvedSubscription = $firstProject->subscription;
            }
            $allowedProjectsPayload = $allowedProjects->map(fn($p) => [
                'id' => (int) $p->id,
                'company' => $p->company,
                'subscription' => $p->subscription ?: 'AI Pro',
            ])->values()->all();
        }

        $avatarSource = $normalizedRole === 'klant' ? $companyName : ($user->name ?: 'S');
        $avatar = !empty($avatarSource) ? strtoupper($avatarSource[0]) : 'U';

        $token = $user->createToken('auth_token')->plainTextToken;

        return [
            'ok' => true,
            'status' => 200,
            'payload' => [
                'success' => true,
                'token' => $token,
                'user' => [
                    'id' => $user->id,
                    'role' => $normalizedRole,
                    'name' => $user->name,
                    'company' => $normalizedRole === 'klant' ? $companyName : 'Saleswizard B.V.',
                    'email' => $user->email,
                    'subscription' => $resolvedSubscription,
                    'addonPrompts' => $user->addon_prompts ?: 0,
                    'avatar' => $avatar,
                    'allowedProjects' => $allowedProjectsPayload,
                ],
            ],
        ];
    }

    public function login(Request $request): JsonResponse
    {
        $email = strtolower(trim($request->input('email', '')));
        $password = $request->input('password', '');

        if (empty($email) || empty($password)) {
            return response()->json(['error' => 'Vul alstublieft alle velden in.'], 400);
        }

        $user = User::whereRaw('LOWER(email) = ?', [$email])->first();
        if (!$user) {
            return response()->json(['error' => 'Ongeldige e-mail of wachtwoord. Probeer het opnieuw.'], 401);
        }

        if (!Hash::check($password, $user->password) && $user->password !== $password) {
            return response()->json(['error' => 'Ongeldige e-mail of wachtwoord. Probeer het opnieuw.'], 401);
        }

        $result = $this->buildLoginPayload($user);

        return response()->json($result['payload'], $result['status']);
    }

    /**
     * Send a password reset link email.
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $email = strtolower(trim((string) $request->input('email', '')));

        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return response()->json([
                'success' => false,
                'error' => 'Voer een geldig e-mailadres in.',
            ], 400);
        }

        $user = User::whereRaw('LOWER(email) = ?', [$email])->first();

        if ($user) {
            try {
                $status = Password::broker('users')->sendResetLink(['email' => $user->email]);
                if ($status === Password::RESET_THROTTLED) {
                    return response()->json([
                        'success' => false,
                        'error' => 'Er is zojuist al een herstelmail verstuurd. Controleer uw inbox (en spamfolder) of wacht een minuut voordat u het opnieuw probeert.',
                    ], 429);
                }
            } catch (\Throwable $e) {
                Log::error('Fout bij versturen wachtwoord-herstelmail: ' . $e->getMessage(), [
                    'email' => $email,
                ]);

                return response()->json([
                    'success' => false,
                    'error' => 'De herstelmail kon momenteel niet worden verzonden. Controleer de mailconfiguratie of neem contact op met Saleswizard.',
                ], 500);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Als dit e-mailadres bij ons bekend is, ontvangt u binnen enkele minuten een e-mail met een link om uw wachtwoord in te stellen.',
        ]);
    }

    /**
     * Set or reset a user's password using a password reset or invitation token.
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $token = trim((string) $request->input('token', ''));
        $email = strtolower(trim((string) $request->input('email', '')));
        $password = (string) $request->input('password', '');
        $passwordConfirmation = (string) $request->input('password_confirmation', '');
        $isInvite = $request->boolean('invite');

        if ($token === '' || $email === '') {
            return response()->json([
                'success' => false,
                'error' => 'Ongeldige of onvolledige herstellink.',
            ], 400);
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return response()->json([
                'success' => false,
                'error' => 'Voer een geldig e-mailadres in.',
            ], 400);
        }

        if (strlen($password) < 6) {
            return response()->json([
                'success' => false,
                'error' => 'Het wachtwoord moet uit minimaal 6 tekens bestaan.',
            ], 400);
        }

        if ($password !== $passwordConfirmation) {
            return response()->json([
                'success' => false,
                'error' => 'De ingevoerde wachtwoorden komen niet overeen.',
            ], 400);
        }

        // Lookup canonical email casing in DB if present
        $existingUser = User::whereRaw('LOWER(email) = ?', [$email])->first();
        $canonicalEmail = $existingUser ? $existingUser->email : $email;

        $brokerName = $isInvite ? 'invitations' : 'users';
        $resetUser = null;

        $status = Password::broker($brokerName)->reset(
            [
                'email' => $canonicalEmail,
                'password' => $password,
                'password_confirmation' => $passwordConfirmation,
                'token' => $token,
            ],
            function (User $user) use ($password, &$resetUser) {
                $user->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                    'email_verified_at' => $user->email_verified_at ?? now(),
                ])->save();

                event(new PasswordReset($user));
                $resetUser = $user;
            }
        );

        if ($status !== Password::PASSWORD_RESET || !$resetUser) {
            $errorMsg = $isInvite
                ? 'Deze uitnodigingslink is ongeldig of verlopen. Vraag een nieuwe link aan via "Wachtwoord vergeten?" op het inlogscherm.'
                : 'Deze herstellink is ongeldig of verlopen. Vraag een nieuwe herstellink aan.';

            if ($status === Password::INVALID_USER) {
                $errorMsg = 'Er is geen account gevonden met dit e-mailadres.';
            }

            return response()->json([
                'success' => false,
                'error' => $errorMsg,
            ], 400);
        }

        $loginResult = $this->buildLoginPayload($resetUser);
        if ($loginResult['ok']) {
            return response()->json([
                'success' => true,
                'autoLogin' => true,
                'message' => $isInvite
                    ? 'Welkom! Uw wachtwoord is ingesteld en uw account is geactiveerd.'
                    : 'Uw nieuwe wachtwoord is opgeslagen.',
                'token' => $loginResult['payload']['token'],
                'user' => $loginResult['payload']['user'],
            ]);
        }

        return response()->json([
            'success' => true,
            'autoLogin' => false,
            'message' => 'Uw wachtwoord is succesvol ingesteld. U kunt nu inloggen.',
        ]);
    }

    public function register(Request $request): JsonResponse
    {
        $username = trim($request->input('username', ''));
        $email = strtolower(trim($request->input('email', '')));
        $password = $request->input('password', '');
        $companyName = trim($request->input('companyName', ''));
        $subscriptionKey = strtolower(trim($request->input('subscriptionKey', '')));

        if (empty($username) || empty($email) || empty($password) || empty($companyName) || empty($subscriptionKey)) {
            return response()->json(['error' => 'Vul alstublieft alle verplichte velden in.'], 400);
        }

        $pack = self::PACKAGES[$subscriptionKey] ?? null;
        if (!$pack) {
            return response()->json(['error' => 'Ongeldig pakket geselecteerd.'], 400);
        }

        if (User::where('email', $email)->exists()) {
            return response()->json(['error' => 'Dit e-mailadres is al in gebruik.'], 400);
        }

        $klantRole = Role::firstOrCreate(['name' => 'klant']);
        $mollieCustomer = $this->mollieService->createCustomer($email, $username);

        $user = User::create([
            'name' => $username,
            'email' => $email,
            'password' => Hash::make($password),
            'role_id' => $klantRole->id,
            'role' => 'klant',
            'company_name' => $companyName,
            'subscription' => $pack['name'],
            'addon_prompts' => 0,
            'payment_status' => 'pending',
            'mollie_customer_id' => $mollieCustomer['id'] ?? null,
        ]);

        $firstPayment = $this->mollieService->createFirstPayment([
            'customerId' => $mollieCustomer['id'] ?? '',
            'amount' => number_format($pack['totalFirst'], 2, '.', ''),
            'description' => "Eerste betaling + Opstartkosten: {$pack['name']}",
            'userId' => $user->id,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Registratie succesvol. Rond de betaling af om uw account te activeren.',
            'userId' => $user->id,
            'customerId' => $mollieCustomer['id'] ?? '',
            'checkoutUrl' => $firstPayment['_links']['checkout']['href'] ?? '',
        ], 201);
    }
}
