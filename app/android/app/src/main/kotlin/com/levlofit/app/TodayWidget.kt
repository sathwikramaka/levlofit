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
private data class Game(val level: Long, val rank: String, val share: Int, val streak: Long, val lit: Boolean)

private fun today() = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date()) // the phone's local day, as the app writes it

private fun prefs(context: Context): SharedPreferences =
    // Flutter's shared_preferences file; its keys carry a "flutter." prefix.
    context.getSharedPreferences("FlutterSharedPreferences", Context.MODE_PRIVATE)

private fun game(p: SharedPreferences): Game? {
    if (!p.contains("flutter.widget_level")) return null
    val need = p.getLong("flutter.widget_need", 1).coerceAtLeast(1)
    // "Lit" means today counted; on a new day the flame waits until the app syncs again.
    val lit = p.getBoolean("flutter.widget_lit", false) && p.getString("flutter.widget_game_day", null) == today()
    return Game(
        p.getLong("flutter.widget_level", 1),
        p.getString("flutter.widget_rank", "") ?: "",
        (1000 * p.getLong("flutter.widget_into", 0) / need).toInt().coerceIn(0, 1000),
        p.getLong("flutter.widget_streak", 0),
        lit,
    )
}

private fun openApp(context: Context): PendingIntent = PendingIntent.getActivity(
    context, 0, Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
)

/** Home screen widget: today's session and the week so far, then the streak and level, as the app last wrote them. */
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
            if (g != null) {
                views.setViewVisibility(R.id.widget_game, View.VISIBLE)
                views.setImageViewResource(R.id.widget_flame, if (g.lit && g.streak > 0) R.drawable.ic_flame_lit else R.drawable.ic_flame_off)
                views.setTextViewText(R.id.widget_streak, "${g.streak}")
                views.setTextViewText(R.id.widget_level, "Lv ${g.level}  ${g.rank}")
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

/** The small widget: the flame, the streak in days and the level. */
class StreakWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        val g = game(prefs(context))
        for (id in ids) {
            val views = RemoteViews(context.packageName, R.layout.streak_widget)
            views.setImageViewResource(R.id.streak_flame, if (g != null && g.lit && g.streak > 0) R.drawable.ic_flame_lit else R.drawable.ic_flame_off)
            views.setTextViewText(R.id.streak_days, if (g == null) "-" else "${g.streak}")
            views.setTextViewText(R.id.streak_level, if (g == null) "Open Levlofit" else "day streak  ·  Lv ${g.level}")
            views.setOnClickPendingIntent(R.id.streak_root, openApp(context))
            manager.updateAppWidget(id, views)
        }
    }
}
