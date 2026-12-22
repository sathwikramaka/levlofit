// Android and iOS: the check page opens in the browser and comes back through the app's own link,
// com.levlofit.app://captcha-callback?captcha_token=... (AndroidManifest.xml; the scheme is already in Info.plist).
import 'package:app_links/app_links.dart';
import 'package:url_launcher/url_launcher.dart';

import 'captcha.dart' show tokenFromLink;

Future<String?> openCheck(Uri page) async {
  // Listen before the browser opens, so a fast return is not missed.
  final back = AppLinks().uriLinkStream.map(tokenFromLink).firstWhere((t) => t != null);
  final opened = await launchUrl(page.replace(queryParameters: {'return': 'app'}), mode: LaunchMode.externalApplication);
  if (!opened) return null;
  return back;
}
