<?php
/**
 * cPanel PHP form handler for Adhunik Finserve mandate enquiries.
 * Returns JSON for fetch() requests and redirects back on standard HTML POST.
 */

declare(strict_types=1);

$recipient = 'srsharma@adhunikfinserve.com';
$fromAddress = 'noreply@adhunikfinserve.com';

$acceptsJson = isset($_SERVER['HTTP_ACCEPT']) && stripos($_SERVER['HTTP_ACCEPT'], 'application/json') !== false;

function respond(bool $ok, string $message, int $code = 200, bool $jsonMode = true): void
{
    if ($jsonMode) {
        http_response_code($code);
        header('Content-Type: application/json; charset=UTF-8');
        echo json_encode(['ok' => $ok, 'message' => $message], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $target = $ok ? '/contact?sent=1' : '/contact?error=1';
    header('Location: ' . $target, true, 303);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(false, 'Method not allowed.', 405, $acceptsJson);
}

// Honeypot check: silently accept bot submissions without sending mail.
if (!empty($_POST['website'])) {
    respond(true, 'Thank you. Your mandate outline has been received.', 200, $acceptsJson);
}

$slice = static function (string $value, int $maxLen): string {
    return function_exists('mb_substr')
        ? mb_substr($value, 0, $maxLen, 'UTF-8')
        : substr($value, 0, $maxLen);
};

$cleanLine = static function (string $key, int $maxLen = 200) use ($slice): string {
    $val = trim((string) ($_POST[$key] ?? ''));
    $val = str_replace(["\r", "\n", "\0"], ' ', $val);
    return $slice($val, $maxLen);
};

$name = $cleanLine('name', 120);
$company = $cleanLine('company', 160);
$email = $cleanLine('email', 160);
$phone = $cleanLine('phone', 40);
$interest = $cleanLine('interest', 120);
$ticketSize = $cleanLine('ticket_size', 80);
$sector = $cleanLine('sector', 120);
$bankRejected = $cleanLine('bank_rejected', 120);
$message = $slice(trim((string) ($_POST['message'] ?? '')), 4000);

$phoneDigits = preg_replace('/\D+/', '', $phone);
if (
    $name === '' ||
    !filter_var($email, FILTER_VALIDATE_EMAIL) ||
    strlen($phoneDigits) < 7 ||
    $interest === '' ||
    $ticketSize === '' ||
    $sector === ''
) {
    respond(false, 'Please complete all required fields with a valid email and phone number.', 422, $acceptsJson);
}

$subject = sprintf('Mandate enquiry: %s (%s) - %s', $interest, $ticketSize, $name);
$encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';

$body = implode("\r\n", [
    'New mandate enquiry from adhunikfinserve.com',
    '--------------------------------------------------',
    'Name: ' . $name,
    'Company: ' . ($company !== '' ? $company : 'Not specified'),
    'Email: ' . $email,
    'Phone: ' . $phone,
    'Requirement type: ' . $interest,
    'Ticket size band: ' . $ticketSize,
    'Sector / industry: ' . $sector,
    'Previously bank-declined: ' . ($bankRejected !== '' ? $bankRejected : 'Not specified'),
    '',
    'Mandate outline:',
    ($message !== '' ? $message : '(No additional message provided)'),
]);

$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    'From: Adhunik Finserve Website <' . $fromAddress . '>',
    'Reply-To: ' . $email,
    'X-Mailer: PHP/' . PHP_VERSION,
];

$sent = @mail($recipient, $encodedSubject, $body, implode("\r\n", $headers), '-f' . $fromAddress);

if (!$sent) {
    // Retry without -f flag in case shared cPanel PHP restricts sendmail -f
    $sent = @mail($recipient, $encodedSubject, $body, implode("\r\n", $headers));
}

if (!$sent) {
    respond(false, 'Server mail is not configured on this host. Please email ' . $recipient . ' directly.', 500, $acceptsJson);
}

respond(true, 'Thank you. Your mandate outline has been received; our advisory desk will respond within one business day.', 200, $acceptsJson);
