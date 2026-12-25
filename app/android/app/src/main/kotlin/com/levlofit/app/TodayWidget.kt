package com.levlofit.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.view.View
import android.widget.RemoteViews
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** The game numbers the app last wrote (lib/home_widget.dart). Null until it has synced once. */
private data class Game(val level: Long, val rank: String, val share: Int)

private fun today() = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date()) // the phone's local day, as the app writes it

private fun prefs(context: Context): SharedPreferences =
    // Flutter's shared_preferences file; its keys carry a "flutter." prefix.
    context.getSharedPreferences("FlutterSharedPreferences", Context.MODE_PRIVATE)

private fun game(p: SharedPreferences): Game? {
    if (!p.contains("flutter.widget_level")) return null
    val need = p.getLong("flutter.widget_need", 1).coerceAtLeast(1)
    return Game(
        p.getLong("flutter.widget_level", 1),
        p.getString("flutter.widget_rank", "") ?: "",
        (1000 * p.getLong("flutter.widget_into", 0) / need).toInt().coerceIn(0, 1000),
    )
}

private fun openApp(context: Context): PendingIntent = PendingIntent.getActivity(
    context, 0, Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
)

/** Home screen widget: today's session and the week so far, then the level, as the app last wrote them. */
class TodayWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        val prefs = prefs(context)
        // Lines written on another day are stale (yesterday's "done"): ask for an open instead.
        val fresh = prefs.getString("flutter.widget_day", null) == today()
        val g = game(prefs)
        for (id in ids) {
            val views = RemoteViews(context.packageName, R.layout.today_widget)
            views.setTextViewText(R.id.widget_today, if (fresh) prefs.getString("flutter.widget_today", null) else "Open Levlofit to see today")
            views.setTextViewText(R.id.widget_week, if (fresh) prefs.getString("flutter.widget_week", null) ?: "" else "")
            // Set both ways: a launcher reuses the drawn view, so after signing out the old level would stay. No empty bar on day one.
            val shown = g != null && (g.level > 1 || g.share > 0)
            views.setViewVisibility(R.id.widget_game, if (shown) View.VISIBLE else View.GONE)
            if (g != null && shown) {
                views.setTextViewText(R.id.widget_level, "Level ${g.level}, ${g.rank}")
                views.setProgressBar(R.id.widget_bar, 1000, g.share, false)
            }
            views.setOnClickPendingIntent(R.id.widget_root, openApp(context))
            manager.updateAppWidget(id, views)
        }
    }

    companion object {
        const val CHANNEL = "levlofit/widget"

        /** Redraws both widgets. */
        fun refresh(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val today = manager.getAppWidgetIds(ComponentName(context, TodayWidget::class.java))
            if (today.isNotEmpty()) TodayWidget().onUpdate(context, manager, today)
            val streak = manager.getAppWidgetIds(ComponentName(context, StreakWidget::class.java))
            if (streak.isNotEmpty()) StreakWidget().onUpdate(context, manager, streak)
        }
    }
}

/** The small widget: the ball on its level and the weeks kept. The class keeps its old name: a widget already on a home screen is tied to it. */
class StreakWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        val p = prefs(context)
        val weeks = if (p.contains("flutter.widget_weeks")) p.getLong("flutter.widget_weeks", 0) else null
        for (id in ids) {
            val views = RemoteViews(context.packageName, R.layout.streak_widget)
            // No zero to look at: before the first kept week the widget names the week instead.
            views.setTextViewText(R.id.streak_days, if (weeks == null) "Levlofit" else if (weeks == 0L) "Week 1" else "$weeks")
            views.setTextViewText(R.id.streak_level, if (weeks == null) "Open to start" else if (weeks == 0L) "under way" else if (weeks == 1L) "week kept" else "weeks kept")
            views.setOnClickPendingIntent(R.id.streak_root, openApp(context))
            manager.updateAppWidget(id, views)
        }
    }
}
