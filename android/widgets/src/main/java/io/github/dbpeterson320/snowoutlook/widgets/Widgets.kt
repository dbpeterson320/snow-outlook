package io.github.dbpeterson320.snowoutlook.widgets

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context

/** The eight widgets in the phone's widget picker. */
enum class Kind(val layout: Int) {
    NEXT24(R.layout.w_next24), TONIGHT(R.layout.w_tonight), STRIP(R.layout.w_strip), SPOTS(R.layout.w_spots),
    DIRECTION(R.layout.w_direction), GROUND(R.layout.w_ground), NEXTSNOW(R.layout.w_nextsnow), ALERT(R.layout.w_alert);

    val provider: Class<out AppWidgetProvider> get() = when (this) {
        NEXT24 -> Next24Widget::class.java; TONIGHT -> TonightWidget::class.java; STRIP -> StripWidget::class.java
        SPOTS -> SpotsWidget::class.java; DIRECTION -> DirectionWidget::class.java; GROUND -> GroundWidget::class.java
        NEXTSNOW -> NextSnowWidget::class.java; ALERT -> AlertWidget::class.java
    }
}

abstract class BaseWidget : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) {
        Refresher.drawAll(ctx)          // last numbers right away, then fresh ones
        val pending = goAsync()
        Thread { try { Refresher.refresh(ctx.applicationContext) } finally { pending.finish() } }.start()
    }
}

class Next24Widget : BaseWidget()
class TonightWidget : BaseWidget()
class StripWidget : BaseWidget()
class SpotsWidget : BaseWidget()
class DirectionWidget : BaseWidget()
class GroundWidget : BaseWidget()
class NextSnowWidget : BaseWidget()
class AlertWidget : BaseWidget()

/** One refresh feeds every widget, so adding all eight doesn't mean eight times the calls. */
object Refresher {
    private const val FRESH_MS = 25 * 60 * 1000L          // forecast: at most about every half hour
    private const val SLOW_MS = 3 * 60 * 60 * 1000L       // snow on the ground and best direction: NOAA updates 4 times a day

    private fun placed(ctx: Context, k: Kind) = AppWidgetManager.getInstance(ctx).getAppWidgetIds(ComponentName(ctx, k.provider)).isNotEmpty()

    fun drawAll(ctx: Context) {
        val mgr = AppWidgetManager.getInstance(ctx)
        val snap = Store.snapshot(ctx); val has = Store.spots(ctx).isNotEmpty()
        Kind.values().forEach { k ->
            val ids = mgr.getAppWidgetIds(ComponentName(ctx, k.provider))
            if (ids.isNotEmpty()) mgr.updateAppWidget(ids, Render.build(ctx, k, snap, has))
        }
    }

    @Synchronized
    fun refresh(ctx: Context, force: Boolean = false) {
        val spots = Store.spots(ctx)
        if (spots.isEmpty()) { drawAll(ctx); return }
        val old = Store.snapshot(ctx)
        val now = System.currentTimeMillis()
        val sameSpots = old != null && old.spots.map { it.spot } == spots
        if (!force && sameSpots && !old!!.failed && now - old.updatedAt < FRESH_MS) { drawAll(ctx); return }
        try {
            var list = Fetch.forecasts(spots)
            val groundFresh = sameSpots && now - Store.stamp(ctx, "groundAt") < SLOW_MS
            list = list.mapIndexed { i, sp ->
                val g = if (groundFresh) old!!.spots[i].ground
                        else try { Fetch.ground(sp.spot.lat, sp.spot.lon) } catch (e: Exception) { old?.spots?.firstOrNull { it.spot == sp.spot }?.ground }
                sp.copy(ground = g)
            }
            if (!groundFresh) Store.setStamp(ctx, "groundAt", now)

            val alerts = try { Fetch.alerts(spots[0]) } catch (e: Exception) { null }

            val dirKey = "${spots[0].lat},${spots[0].lon}|${Store.radius(ctx)}"
            var dir = if (Store.text(ctx, "dirKey") == dirKey) old?.direction else null
            if (placed(ctx, Kind.DIRECTION) && (dir == null || force || now - Store.stamp(ctx, "dirAt") > SLOW_MS)) {
                try {
                    dir = Fetch.direction(spots[0], Store.radius(ctx))
                    Store.setStamp(ctx, "dirAt", now); Store.setText(ctx, "dirKey", dirKey)
                } catch (e: Exception) { /* keep the last one */ }
            }
            Store.saveSnapshot(ctx, Snapshot(list[0], list, dir, alerts, now))
        } catch (e: Exception) {
            if (old != null && sameSpots) Store.saveSnapshot(ctx, old.copy(failed = true))
        }
        drawAll(ctx)
    }
}
