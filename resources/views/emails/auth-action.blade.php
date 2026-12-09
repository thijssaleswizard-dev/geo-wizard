<!DOCTYPE html>
<html lang="nl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $subject ?? 'Saleswizard GEO-Wizard' }}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f5f7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f5f7; padding: 40px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #ffffff; border-radius: 14px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px rgba(15, 23, 42, 0.05);">
                    <!-- Header -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #1f143a 0%, #440099 100%); background-color: #440099; padding: 28px 32px; text-align: left;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="vertical-align: middle;">
                                        <span style="display: inline-block; width: 36px; height: 36px; line-height: 36px; text-align: center; background-color: rgba(255, 255, 255, 0.16); border-radius: 9px; color: #ffffff; font-weight: 800; font-size: 20px; margin-right: 10px;">S</span>
                                        <span style="color: #ffffff; font-size: 19px; font-weight: 800; letter-spacing: -0.3px; vertical-align: middle;">GEO-Wizard</span>
                                    </td>
                                    <td align="right" style="vertical-align: middle;">
                                        <span style="color: #c4b5fd; font-size: 12px; font-weight: 600;">Saleswizard B.V.</span>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                        <td style="padding: 32px;">
                            @if(!empty($badge))
                                <div style="margin-bottom: 14px;">
                                    <span style="display: inline-block; padding: 4px 10px; border-radius: 999px; background-color: #f5f0ff; border: 1px solid #e4d9f7; color: #440099; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px;">
                                        {{ $badge }}
                                    </span>
                                </div>
                            @endif

                            <h1 style="margin: 0 0 14px 0; font-size: 21px; font-weight: 800; color: #0f172a; line-height: 1.3;">
                                {{ $heading ?? 'Welkom bij GEO-Wizard' }}
                            </h1>

                            <p style="margin: 0 0 16px 0; font-size: 14.5px; line-height: 1.6; color: #334155;">
                                Beste {{ $recipientName ?? 'gebruiker' }},
                            </p>

                            @foreach(($introLines ?? []) as $line)
                                <p style="margin: 0 0 14px 0; font-size: 14.5px; line-height: 1.6; color: #334155;">
                                    {{ $line }}
                                </p>
                            @endforeach

                            @if(!empty($details))
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin: 18px 0; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px;">
                                    <tr>
                                        <td style="padding: 14px 18px;">
                                            @foreach($details as $label => $value)
                                                <div style="font-size: 13px; line-height: 1.7; color: #475569;">
                                                    <strong style="color: #0f172a;">{{ $label }}:</strong> {{ $value }}
                                                </div>
                                            @endforeach
                                        </td>
                                    </tr>
                                </table>
                            @endif

                            <!-- CTA Button -->
                            @if(!empty($actionUrl) && !empty($actionText))
                                <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 26px 0;">
                                    <tr>
                                        <td align="center" style="border-radius: 8px; background-color: #440099;">
                                            <a href="{{ $actionUrl }}" target="_blank" style="display: inline-block; padding: 13px 26px; font-size: 14px; font-weight: 700; color: #ffffff; text-decoration: none; border-radius: 8px; background-color: #440099;">
                                                {{ $actionText }}
                                            </a>
                                        </td>
                                    </tr>
                                </table>
                            @endif

                            @foreach(($outroLines ?? []) as $line)
                                <p style="margin: 0 0 12px 0; font-size: 13px; line-height: 1.6; color: #64748b;">
                                    {{ $line }}
                                </p>
                            @endforeach

                            <p style="margin: 22px 0 0 0; font-size: 14px; line-height: 1.6; color: #334155;">
                                Met vriendelijke groet,<br>
                                <strong style="color: #0f172a;">Team Saleswizard</strong>
                            </p>

                            @if(!empty($actionUrl))
                                <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 26px 0 16px 0;">
                                <p style="margin: 0; font-size: 11.5px; line-height: 1.5; color: #94a3b8; word-break: break-all;">
                                    Werkt de knop hierboven niet? Kopieer en plak dan deze link in uw browser:<br>
                                    <a href="{{ $actionUrl }}" style="color: #440099; text-decoration: underline;">{{ $actionUrl }}</a>
                                </p>
                            @endif
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 16px 32px; text-align: center;">
                            <p style="margin: 0; font-size: 11.5px; color: #94a3b8;">
                                &copy; {{ date('Y') }} Saleswizard B.V. &middot; GEO-Wizard AI Zichtbaarheidsportaal
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
