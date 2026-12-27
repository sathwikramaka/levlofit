// Bot check before email sign-up, password sign-in, a reset email and a new code (owner request 2026-12-22: only
// genuine people). Cloudflare Turnstile through Supabase Auth's own captcha setting, both free.
//
// It stays out of the way until the owner turns captcha on in Supabase: the first request goes without a token, and
// only when the server answers captcha_failed does the app show the check and send the request once more with a
// token. From then on every protected request on this screen asks for the check first, since each token works once.
// Google sign-in is not covered: Supabase does not check captcha on OAuth, and Google already vets its accounts.
//
// The check itself runs on the website (/verify/), so the app needs no web view: on Android and iOS the page opens in
// the browser and returns the token through the app's own link (com.levlofit.app://captcha-callback); in the web app
// it opens as a popup and hands the token back with postMessage to the same origin.
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart' show AuthException, ErrorCode;

import 'captcha_link_io.dart' if (dart.library.js_interop) 'captcha_link_web.dart' as link;

/// The website page that shows the Turnstile check.
const captchaPage = 'https://levlofit.pages.dev/verify/';

/// How long the app waits for the check before giving up.
const captchaWait = Duration(minutes: 5);

/// True when Supabase refused a request because it carried no valid bot-check token.
bool isCaptchaRefusal(Object e) => e is AuthException && e.code == ErrorCode.captchaFailed.code;

/// The token in the app link the check page opens, or null for any other link.
String? tokenFromLink(Uri uri) {
  if (uri.host != 'captcha-callback') return null;
  final token = uri.queryParameters['captcha_token']?.trim() ?? '';
  return token.isEmpty || token.length > 4096 ? null : token;
}

/// The refusal shown when the person closes the check or it times out.
const captchaCancelled = AuthException('Finish the quick check to continue.', code: 'captcha_cancelled');

/// Remembers whether the server asks for the check, so later requests ask for it first instead of failing once more.
class CaptchaGuard {
  bool required = false;

  /// Runs [call] without a token while the check is not known to be needed; on a captcha refusal, gets a token from
  /// [check] and runs [call] once more with it. A missing token (closed, timed out) throws [captchaCancelled].
  Future<T> run<T>(Future<T> Function(String? token) call, Future<String?> Function() check) async {
    if (!required) {
      try {
        return await call(null);
      } catch (e) {
        if (!isCaptchaRefusal(e)) rethrow;
        required = true;
      }
    }
    final token = await check();
    if (token == null) throw captchaCancelled;
    return call(token);
  }
}

/// Shows a short explanation, then opens the check when the person taps Start (a tap, so a browser lets the popup
/// open). Returns the token, or null when they close it or it does not come back in time.
Future<String?> askCaptchaToken(BuildContext context) => showDialog<String>(
  context: context,
  barrierDismissible: false,
  builder: (context) => const _CaptchaDialog(),
);

class _CaptchaDialog extends StatefulWidget {
  const _CaptchaDialog();

  @override
  State<_CaptchaDialog> createState() => _CaptchaDialogState();
}

class _CaptchaDialogState extends State<_CaptchaDialog> {
  bool _waiting = false;
  String? _error;

  Future<void> _start() async {
    setState(() {
      _waiting = true;
      _error = null;
    });
    final token = await link.openCheck(Uri.parse(captchaPage)).timeout(captchaWait, onTimeout: () => null).catchError((_) => null);
    if (!mounted) return;
    if (token != null) {
      Navigator.of(context).pop(token);
      return;
    }
    setState(() {
      _waiting = false;
      _error = 'The check did not finish. Try again.';
    });
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('A quick check first'),
    content: Text(
      _waiting
          ? 'Finish the check in the page that opened, then come back here.'
          : _error ?? 'Levlofit makes sure every account belongs to a real person. It takes a few seconds.',
    ),
    actions: [
      TextButton(onPressed: () => Navigator.of(context).pop(), child: const Text('Cancel')),
      FilledButton(onPressed: _waiting ? null : _start, child: Text(_error == null ? 'Start check' : 'Try again')),
    ],
  );
}
