// The sign-up bot check (owner request 2026-12-22): no check while Supabase does not ask for one, one check and one
// retry when it does, and only a well-formed app link counts as a token.
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/captcha.dart';
import 'package:supabase_flutter/supabase_flutter.dart' show AuthException;

const refusal = AuthException('captcha protection: request disallowed (no captcha_token found)', statusCode: '400', code: 'captcha_failed');

void main() {
  test('with captcha off in Supabase, the request goes once with no token and no check is shown', () async {
    final guard = CaptchaGuard();
    final sent = <String?>[];
    var checks = 0;
    final out = await guard.run((t) async {
      sent.add(t);
      return 'ok';
    }, () async {
      checks++;
      return 'tok';
    });
    expect(out, 'ok');
    expect(sent, [null]);
    expect(checks, 0);
    expect(guard.required, isFalse);
  });

  test('a captcha refusal shows the check once and retries with its token; later requests ask first', () async {
    final guard = CaptchaGuard();
    final sent = <String?>[];
    Future<String> call(String? t) async {
      sent.add(t);
      if (t == null) throw refusal;
      return 'ok';
    }

    var n = 0;
    Future<String?> check() async => 'tok${++n}';
    expect(await guard.run(call, check), 'ok');
    expect(sent, [null, 'tok1']);
    expect(guard.required, isTrue);
    expect(await guard.run(call, check), 'ok');
    expect(sent, [null, 'tok1', 'tok2'], reason: 'each token works once, so the next request gets a fresh one and no wasted try');
  });

  test('closing the check ends with a plain message, and other errors pass through untouched', () async {
    final guard = CaptchaGuard();
    await expectLater(guard.run<String>((t) async => throw refusal, () async => null), throwsA(same(captchaCancelled)));
    final other = CaptchaGuard();
    const wrong = AuthException('Invalid login credentials', code: 'invalid_credentials');
    await expectLater(other.run<String>((t) async => throw wrong, () async => 'tok'), throwsA(same(wrong)));
    expect(other.required, isFalse);
  });

  test('only the captcha-callback link with a token counts', () {
    expect(tokenFromLink(Uri.parse('com.levlofit.app://captcha-callback?captcha_token=abc.DEF-1_2')), 'abc.DEF-1_2');
    expect(tokenFromLink(Uri.parse('com.levlofit.app://captcha-callback')), isNull);
    expect(tokenFromLink(Uri.parse('com.levlofit.app://captcha-callback?captcha_token=')), isNull);
    expect(tokenFromLink(Uri.parse('com.levlofit.app://login-callback?captcha_token=abc')), isNull);
    expect(tokenFromLink(Uri.parse('com.levlofit.app://captcha-callback?captcha_token=${'a' * 5000}')), isNull);
    expect(isCaptchaRefusal(refusal), isTrue);
    expect(isCaptchaRefusal(const AuthException('x', code: 'invalid_credentials')), isFalse);
    expect(isCaptchaRefusal(StateError('x')), isFalse);
  });
}
