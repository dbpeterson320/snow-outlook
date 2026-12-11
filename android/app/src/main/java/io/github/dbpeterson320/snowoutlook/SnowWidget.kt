package io.github.dbpeterson320.snowoutlook

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import java.text.DateFormat
import java.util.Date

/** Home-screen widget: snow in the next 24 hours and 3 days at one spot. Refreshes about every 30 minutes. */
class SnowWidget : AppWidgetProvider() {

    override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) {
        val pending = goAsync()
        Thread {
            try {
                ids.forEach { refresh(ctx, mgr, it) }
            } finally {
                pending.finish()
            }
        }.start()
    }

    override fun onDeleted(ctx: Context, ids: IntArray) {
        ids.forEach { SnowData.forget(ctx, it) }
    }

    companion object {
        /** Fetch and draw one widget. Runs off the main thread. */
        fun refresh(ctx: Context, mgr: AppWidgetManager, id: Int) {
            val spot = SnowData.spot(ctx, id) ?: return
            var error = false
            try {
                SnowData.saveSnow(ctx, id, SnowData.fetch(spot))
            } catch (e: Exception) {
                error = true   // no signal: keep showing the last numbers
            }
            draw(ctx, mgr, id, spot, SnowData.lastSnow(ctx, id), error)
        }

        fun draw(ctx: Context, mgr: AppWidgetManager, id: Int, spot: Spot, snow: Snow?, error: Boolean) {
            val v = RemoteViews(ctx.packageName, R.layout.widget_snow)
            v.setTextViewText(R.id.place, spot.name)
            v.setTextViewText(R.id.snow24, snow?.let { SnowData.fmt(it.next24) } ?: "–")
            v.setTextViewText(R.id.snow72, snow?.let { SnowData.fmt(it.next72) } ?: "–")
            val time = snow?.let { DateFormat.getTimeInstance(DateFormat.SHORT).format(Date(it.fetchedAt)) }
            v.setTextViewText(R.id.updated, when {
                snow == null && error -> "Can’t reach the forecast. Will retry."
                error -> "Offline · from $time"
                time != null -> "Updated $time · ECMWF"
                else -> ""
            })
            // Tap opens the full app
            val open = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: Intent()
            v.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(ctx, id, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
            mgr.updateAppWidget(id, v)
        }

        fun refreshAll(ctx: Context) {
            val mgr = AppWidgetManager.getInstance(ctx)
            val ids = mgr.getAppWidgetIds(ComponentName(ctx, SnowWidget::class.java))
            Thread { ids.forEach { refresh(ctx, mgr, it) } }.start()
        }
    }
}
