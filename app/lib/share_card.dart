// Share cards: a small picture of a week or a level, drawn on the phone and handed to the share sheet as a PNG.
// Only what the person chose to share: sessions, minutes, lifts, levels. Never weight or calories.
import 'dart:typed_data';
import 'dart:ui' show ImageByteFormat;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:share_plus/share_plus.dart';

import 'icons.dart';
import 'mark.dart';
import 'theme.dart';

/// Where the picture is going: a feed post (square), a story or status (9:16), or a story over the person's own photo.
enum ShareFormat { square, story, photo }

/// Printed on every tall picture and sent with every share, so a share leads somewhere.
const shareSite = 'levlofit.pages.dev';

/// An always-dark card: a label, one big line, a line under it and up to three facts. Square by default; [format]
/// story is 9:16 for Instagram, WhatsApp status and Reels, and photo puts the same facts over [photo], darkened at
/// the bottom so the text always reads (the photo stays on the phone).
class ShareCard extends StatelessWidget {
  const ShareCard({
    super.key,
    required this.kicker,
    required this.big,
    required this.line,
    this.facts = const [],
    this.format = ShareFormat.square,
    this.photo,
  });
  final String kicker; // e.g. 'MY WEEK  ·  3 TO 9 NOV'
  final String big; // e.g. '4 of 4 sessions'
  final String line;
  final List<(String, String)> facts; // (value, label)
  final ShareFormat format;
  final Uint8List? photo;

  /// The same card in another format.
  ShareCard as(ShareFormat format, {Uint8List? photo}) =>
      ShareCard(kicker: kicker, big: big, line: line, facts: facts, format: format, photo: format == ShareFormat.photo ? photo : null);

  @override
  Widget build(BuildContext context) {
    final tall = format != ShareFormat.square;
    final onPhoto = photo != null;
    return Theme(
      data: darkTheme,
      child: Builder(
        builder: (context) {
          final c = Theme.of(context).colorScheme;
          final content = Padding(
            padding: EdgeInsets.all(tall ? 28 : 24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // The wordmark takes the surrounding text colour; the sheet around the card is light.
                DefaultTextStyle(
                  style: const TextStyle(color: cloud),
                  child: LevloWordmark(fontSize: tall ? 22 : 18),
                ),
                const Spacer(),
                Text(kicker, style: monoLabel(context).copyWith(color: onPhoto ? accent : c.tertiary)),
                const SizedBox(height: 8),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Text(
                    big,
                    maxLines: 1,
                    style: GoogleFonts.unbounded(fontSize: tall ? 44 : 34, fontWeight: FontWeight.w700, letterSpacing: -1, color: cloud),
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  line,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: tall ? 17 : 15, color: onPhoto ? cloud : c.onSurfaceVariant),
                ),
                if (facts.isNotEmpty) ...[
                  SizedBox(height: tall ? 24 : 20),
                  Row(
                    children: [
                      for (final (value, label) in facts.take(3))
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                value,
                                style: monoNumber(context, size: tall ? 26 : 22).copyWith(color: cloud),
                              ),
                              Text(label, style: onPhoto ? monoLabel(context).copyWith(color: cloud.withValues(alpha: 0.8)) : monoLabel(context)),
                            ],
                          ),
                        ),
                    ],
                  ),
                ],
                if (tall) ...[const SizedBox(height: 28), Text(shareSite, style: monoLabel(context).copyWith(color: cloud.withValues(alpha: 0.7)))],
              ],
            ),
          );
          // Laid out at one design size (360 wide) and scaled to the space given: the preview and the 1080 px export
          // are the same picture at any phone size.
          return AspectRatio(
            aspectRatio: tall ? 9 / 16 : 1,
            child: FittedBox(
              child: SizedBox(
                width: 360,
                height: tall ? 640 : 360,
                child: ColoredBox(
                  color: graphite,
                  child: !onPhoto
                      ? content
                      : Stack(
                          fit: StackFit.expand,
                          children: [
                            Image.memory(photo!, fit: BoxFit.cover, gaplessPlayback: true),
                            // Dark from the bottom (where the facts sit) and a little at the top (the wordmark): the text reads
                            // on any photo without a box around it.
                            const DecoratedBox(
                              decoration: BoxDecoration(
                                gradient: LinearGradient(
                                  begin: Alignment.topCenter,
                                  end: Alignment.bottomCenter,
                                  stops: [0, 0.18, 0.42, 1],
                                  colors: [Color(0x99000000), Color(0x00000000), Color(0x00000000), Color(0xE60E0E10)],
                                ),
                              ),
                            ),
                            content,
                          ],
                        ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

/// Shows [card] in a sheet with a choice of Square, Story and Your photo; Share sends it as a PNG 1080 px wide
/// (1080 x 1920 for the tall ones) with [text] and the site's link beside it.
Future<void> showShareSheet(BuildContext context, ShareCard card, {required String fileName, required String text}) {
  final key = GlobalKey();
  var format = ShareFormat.square;
  Uint8List? photo;
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    builder: (sheet) => StatefulBuilder(
      builder: (sheet, setSheet) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              SegmentedButton<ShareFormat>(
                showSelectedIcon: false,
                segments: const [
                  ButtonSegment(value: ShareFormat.square, label: Text('Square')),
                  ButtonSegment(value: ShareFormat.story, label: Text('Story')),
                  ButtonSegment(value: ShareFormat.photo, label: Text('Your photo')),
                ],
                selected: {format},
                onSelectionChanged: (picked) async {
                  final next = picked.single;
                  if (next == ShareFormat.photo && photo == null) {
                    // The photo is only drawn under the card on this phone; it is never uploaded.
                    final file = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 1440, imageQuality: 88);
                    if (file == null) return;
                    photo = await file.readAsBytes();
                  }
                  if (sheet.mounted) setSheet(() => format = next);
                },
              ),
              const SizedBox(height: 14),
              // A tall card is previewed smaller so Share stays on screen; it is still drawn 1080 px wide.
              ConstrainedBox(
                constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(sheet).height * 0.56),
                child: Center(
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(cardRadius),
                    child: RepaintBoundary(
                      key: key,
                      child: card.as(format, photo: photo),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Builder(
                builder: (button) => FilledButton.icon(
                  icon: const Icon(LvIcons.shareNetwork, size: 18),
                  label: const Text('Share'),
                  onPressed: () async {
                    final box = button.findRenderObject() as RenderBox?;
                    try {
                      final boundary = key.currentContext!.findRenderObject()! as RenderRepaintBoundary;
                      final image = await boundary.toImage(pixelRatio: 1080 / boundary.size.width);
                      final png = await image.toByteData(format: ImageByteFormat.png);
                      image.dispose();
                      await SharePlus.instance.share(
                        ShareParams(
                          // The link travels with the picture: a share is how most people will first hear of the app.
                          text: shareText(text),
                          files: [XFile.fromData(png!.buffer.asUint8List(), mimeType: 'image/png', name: fileName)],
                          fileNameOverrides: [fileName],
                          sharePositionOrigin: box == null ? null : box.localToGlobal(Offset.zero) & box.size,
                        ),
                      );
                    } catch (_) {
                      if (sheet.mounted) {
                        ScaffoldMessenger.of(sheet).showSnackBar(const SnackBar(content: Text('Could not open sharing on this device.')));
                      }
                    }
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

/// What goes beside the picture: the caller's line, then the link.
String shareText(String text) => '$text\nhttps://$shareSite';
