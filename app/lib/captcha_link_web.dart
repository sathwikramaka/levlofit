// Web app: the check page opens as a popup on the same site and posts the token back to this window. Only a message
// from this origin that starts with the agreed prefix is taken.
import 'dart:async';
import 'dart:js_interop';

import 'package:web/web.dart' as web;

const _prefix = 'levlofit-captcha:';

Future<String?> openCheck(Uri page) {
  final done = Completer<String?>();
  final listener = ((web.MessageEvent e) {
    if (e.origin != web.window.location.origin) return;
    final data = e.data.dartify();
    if (data is! String || !data.startsWith(_prefix)) return;
    final token = data.substring(_prefix.length).trim();
    if (token.isEmpty || token.length > 4096 || done.isCompleted) return;
    done.complete(token);
  }).toJS;
  web.window.addEventListener('message', listener);
  final popup = web.window.open(page.replace(queryParameters: {'return': 'web'}).toString(), 'levlofit_check', 'popup,width=440,height=640');
  if (popup == null && !done.isCompleted) done.complete(null); // blocked by the browser
  return done.future.whenComplete(() => web.window.removeEventListener('message', listener));
}
