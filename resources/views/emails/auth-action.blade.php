<!DOCTYPE html>
<html lang="nl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $subject ?? 'SalesWizard GEO-Wizard' }}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F6F6F9; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1C1B22;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #F6F6F9; padding: 40px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #FFFFFF; border-radius: 14px; overflow: hidden; border: 1px solid #E6E5EE;">
                    <!-- Clean Dashboard-style Header -->
                    <tr>
                        <td style="background-color: #FFFFFF; border-bottom: 1px solid #EEEDF3; padding: 22px 32px; text-align: left;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="vertical-align: middle;">
                                        <span style="display: inline-block; width: 32px; height: 32px; line-height: 32px; text-align: center; background-color: #440099; border-radius: 9px; color: #FFFFFF; font-weight: 600; font-size: 16px; margin-right: 10px; vertical-align: middle;">S</span>
                                        <span style="color: #1C1B22; font-size: 17px; font-weight: 600; letter-spacing: -0.2px; vertical-align: middle;">GEO-Wizard</span>
                                    </td>
                                    <td align="right" style="vertical-align: middle;">
                                        <span style="color: #6B6979; font-size: 12.5px; font-weight: 500;">SalesWizard</span>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                        <td style="padding: 30px 32px;">
                            @if(!empty($badge))
                                <div style="margin-bottom: 14px;">
                                    <span style="display: inline-block; padding: 4px 11px; border-radius: 999px; background-color: #F4F1FD; border: 1px solid #DCD7FA; color: #440099; font-size: 12px; font-weight: 500;">
                                        {{ $badge }}
                                    </span>
                                </div>
                            @endif

                            <h1 style="margin: 0 0 14px 0; font-size: 20px; font-weight: 600; color: #1C1B22; line-height: 1.3; letter-spacing: -0.2px;">
                                {{ $heading ?? 'Welkom bij GEO-Wizard' }}
                            </h1>

                            <p style="margin: 0 0 14px 0; font-size: 14px; line-height: 1.6; color: #5E5C6E;">
                                Beste {{ $recipientName ?? 'gebruiker' }},
                            </p>

                            @foreach(($introLines ?? []) as $line)
                                <p style="margin: 0 0 14px 0; font-size: 14px; line-height: 1.6; color: #5E5C6E;">
                                    {{ $line }}
                                </p>
                            @endforeach

                            @if(!empty($details))
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin: 18px 0; background-color: #FAFAFC; border: 1px solid #E6E5EE; border-radius: 10px;">
                                    <tr>
                                        <td style="padding: 14px 18px;">
                                            @foreach($details as $label => $value)
                                                <div style="font-size: 13px; line-height: 1.75; color: #5E5C6E;">
                                                    <strong style="color: #1C1B22; font-weight: 600;">{{ $label }}:</strong> {{ $value }}
                                                </div>
                                            @endforeach
                                        </td>
                                    </tr>
                                </table>
                            @endif

                            <!-- CTA Button -->
                            @if(!empty($actionUrl) && !empty($actionText))
                                <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 24px 0;">
                                    <tr>
                                        <td align="center" style="border-radius: 10px; background-color: #440099;">
                                            <a href="{{ $actionUrl }}" target="_blank" style="display: inline-block; padding: 12px 24px; font-size: 14px; font-weight: 500; color: #FFFFFF; text-decoration: none; border-radius: 10px; background-color: #440099;">
                                                {{ $actionText }}
                                            </a>
                                        </td>
                                    </tr>
                                </table>
                            @endif

                            @foreach(($outroLines ?? []) as $line)
                                <p style="margin: 0 0 12px 0; font-size: 13px; line-height: 1.6; color: #6B6979;">
                                    {{ $line }}
                                </p>
                            @endforeach

                            <p style="margin: 22px 0 0 0; font-size: 14px; line-height: 1.6; color: #5E5C6E;">
                                Met vriendelijke groet,<br>
                                <strong style="color: #1C1B22; font-weight: 600;">Team SalesWizard</strong>
                            </p>

                            @if(!empty($actionUrl))
                                <hr style="border: none; border-top: 1px solid #EEEDF3; margin: 24px 0 16px 0;">
                                <p style="margin: 0; font-size: 11.5px; line-height: 1.55; color: #8C8A99; word-break: break-all;">
                                    Werkt de knop hierboven niet? Kopieer en plak dan deze link in je browser:<br>
                                    <a href="{{ $actionUrl }}" style="color: #440099; text-decoration: underline;">{{ $actionUrl }}</a>
                                </p>
                            @endif
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #FAFAFC; border-top: 1px solid #EEEDF3; padding: 14px 32px; text-align: center;">
                            <p style="margin: 0; font-size: 11.5px; color: #8C8A99;">
                                &copy; {{ date('Y') }} SalesWizard &middot; GEO-Wizard AI-zichtbaarheidsdashboard
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
