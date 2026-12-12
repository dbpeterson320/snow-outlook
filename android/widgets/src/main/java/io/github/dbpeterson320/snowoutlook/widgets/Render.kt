package io.github.dbpeterson320.snowoutlook.widgets

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.view.View
import android.widget.RemoteViews
import java.text.DateFormat
import java.time.LocalDate
import java.time.format.TextStyle
import java.util.Date
import java.util.Locale

/** Turns the saved forecast into each widget's picture. */
object Render {

    fun inches(v: Double?): String = when {
        v == null || v.isNaN() -> "–"
        v < 0.05 -> "0"
        v >= 10 -> Math.round(v).toString()
        else -> String.format(Locale.US, "%.1f", v)
    }

    private fun weekday(date: String, today: String?): String =
        if (date == today) "Today" else LocalDate.parse(date).dayOfWeek.getDisplayName(TextStyle.SHORT, Locale.US)

    fun clock(t: Long): String = DateFormat.getTimeInstance(DateFormat.SHORT).format(Date(t))

    private fun updatedText(s: Snapshot) = if (s.failed) "Offline · from ${clock(s.updatedAt)}" else "Updated ${clock(s.updatedAt)}"

    /** Every widget opens the app; with no spots saved yet, it opens the spot picker instead. */
    private fun tap(ctx: Context, v: RemoteViews, setup: Boolean, code: Int) {
        val i = if (setup) Intent(ctx, SettingsActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                else ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: Intent()
        v.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(ctx, code, i, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
    }

    fun build(ctx: Context, kind: Kind, s: Snapshot?, hasSpots: Boolean, interactive: Boolean = true): RemoteViews {
        val v = RemoteViews(ctx.packageName, kind.layout)
        if (interactive) tap(ctx, v, !hasSpots, kind.ordinal)
        val home = s?.home
        if (!hasSpots || s == null || home == null) {
            placeholder(kind, v, if (!hasSpots) "Tap to pick your spots" else "Getting the forecast…")
            return v
        }
        val today = home.days.firstOrNull()?.date
        when (kind) {
            Kind.NEXT24 -> {
                v.setTextViewText(R.id.place, home.spot.name)
                v.setTextViewText(R.id.big, inches(home.next24))
            }
            Kind.TONIGHT -> {
                v.setTextViewText(R.id.place, home.spot.name)
                v.setTextViewText(R.id.v1, inches(home.first) + " in"); v.setTextViewText(R.id.l1, home.firstLabel)
                v.setTextViewText(R.id.v2, inches(home.second) + " in"); v.setTextViewText(R.id.l2, home.secondLabel)
                val p = home.snowiest
                v.setTextViewText(R.id.peak, if (p < 0) "Dry week" else "Peak ${weekday(home.days[p].date, today)} ${inches(home.days[p].snow)}")
            }
            Kind.STRIP -> {
                v.setTextViewText(R.id.place, home.spot.name)
                v.setTextViewText(R.id.big, inches(home.days.sumOf { it.snow }))
                v.setImageViewBitmap(R.id.bars, bars(ctx, home))
            }
            Kind.SPOTS -> {
                val rows = listOf(R.id.row0, R.id.row1, R.id.row2, R.id.row3)
                val n = listOf(R.id.n0, R.id.n1, R.id.n2, R.id.n3); val a = listOf(R.id.a0, R.id.a1, R.id.a2, R.id.a3); val b = listOf(R.id.b0, R.id.b1, R.id.b2, R.id.b3)
                rows.forEachIndexed { i, r ->
                    val sp = s.spots.getOrNull(i)
                    v.setViewVisibility(r, if (sp == null) View.INVISIBLE else View.VISIBLE)
                    if (sp != null) { v.setTextViewText(n[i], sp.spot.name); v.setTextViewText(a[i], inches(sp.next24)); v.setTextViewText(b[i], inches(sp.next72)) }
                }
                v.setTextViewText(R.id.updated, updatedText(s) + if (s.spots.size > 4) " · first 4 spots" else "")
            }
            Kind.DIRECTION -> {
                val d = s.direction
                v.setTextViewText(R.id.label, "Best direction to ride")
                when {
                    d == null -> { v.setTextViewText(R.id.big, "–"); v.setTextViewText(R.id.town, "Checking nearby towns…"); v.setTextViewText(R.id.detail, "") }
                    !d.worthIt -> { v.setTextViewText(R.id.big, "No snow nearby"); v.setTextViewText(R.id.town, "Nowhere's better yet"); v.setTextViewText(R.id.detail, "Little or nothing on the ground or coming within ${Store.radius(ctx)} mi") }
                    d.homeBest -> { v.setTextViewText(R.id.big, "Stay close"); v.setTextViewText(R.id.town, "Home has the most snow"); v.setTextViewText(R.id.detail, "Within ${Store.radius(ctx)} mi of ${home.spot.name}") }
                    else -> {
                        v.setTextViewText(R.id.big, "Head ${d.compass}")
                        v.setTextViewText(R.id.town, "${d.town} · ${d.miles} mi")
                        v.setTextViewText(R.id.detail, listOfNotNull(d.ground?.let { "${inches(it)} in on the ground" }, "${inches(d.past)} last 3 days", "${inches(d.coming)} coming").joinToString(" · "))
                    }
                }
            }
            Kind.GROUND -> {
                v.setTextViewText(R.id.label, "On the ground · ${home.spot.name}")
                v.setTextViewText(R.id.big, inches(home.ground))
                val others = s.spots.drop(1).joinToString("  ·  ") { "${it.spot.name} ${inches(it.ground)}" }
                v.setTextViewText(R.id.others, others.ifBlank { "NOAA snow analysis" })
            }
            Kind.NEXTSNOW -> {
                v.setTextViewText(R.id.label, "Next snow · ${home.spot.name}")
                val n = home.nextSnow
                v.setTextViewText(R.id.big, if (n == null) "No snow in 7 days" else "${weekday(n.date, today)} · ${inches(n.snow)} in")
                v.setTextViewText(R.id.detail, updatedText(s))
            }
            Kind.ALERT -> {
                val al = s.alerts
                val active = !al.isNullOrEmpty()
                v.setViewVisibility(R.id.mark, if (active) View.VISIBLE else View.GONE)
                v.setTextViewText(R.id.big, when { al == null -> "Alerts unavailable"; active -> al!!.first(); else -> "No alerts" })
                v.setTextViewText(R.id.detail, when {
                    active && al!!.size > 1 -> "${home.spot.name} · and ${al.size - 1} more"
                    active -> "${home.spot.name} · National Weather Service"
                    al == null -> "Couldn't check the National Weather Service"
                    else -> "${home.spot.name} · National Weather Service"
                })
            }
        }
        return v
    }

    private fun placeholder(kind: Kind, v: RemoteViews, msg: String) {
        when (kind) {
            Kind.NEXT24 -> { v.setTextViewText(R.id.place, "Snow Outlook"); v.setTextViewText(R.id.big, "–"); v.setTextViewText(R.id.label, if (msg.startsWith("Tap")) "Tap to set up" else "Loading…") }
            Kind.TONIGHT -> { v.setTextViewText(R.id.place, "Snow Outlook"); v.setTextViewText(R.id.peak, msg) }
            Kind.STRIP -> { v.setTextViewText(R.id.place, "Snow Outlook"); v.setTextViewText(R.id.big, "–"); v.setTextViewText(R.id.label, msg) }
            Kind.SPOTS -> {
                listOf(R.id.row0, R.id.row1, R.id.row2, R.id.row3).forEach { v.setViewVisibility(it, View.INVISIBLE) }
                v.setTextViewText(R.id.updated, msg)
            }
            Kind.DIRECTION, Kind.NEXTSNOW, Kind.GROUND -> { v.setTextViewText(R.id.label, "Snow Outlook"); v.setTextViewText(R.id.big, "–"); setIf(kind, v, msg) }
            Kind.ALERT -> { v.setViewVisibility(R.id.mark, View.GONE); v.setTextViewText(R.id.big, "Snow Outlook"); v.setTextViewText(R.id.detail, msg) }
        }
    }
    private fun setIf(kind: Kind, v: RemoteViews, msg: String) {
        when (kind) { Kind.GROUND -> v.setTextViewText(R.id.others, msg); else -> v.setTextViewText(R.id.detail, msg) }
    }

    /** Seven little bars with day letters; the week's snowiest day in orange. */
    fun bars(ctx: Context, s: SpotSnow): Bitmap {
        val dm = ctx.resources.displayMetrics.density
        val w = (220 * dm).toInt(); val h = (64 * dm).toInt()
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val flake = ctx.getColor(R.color.w_flake); val blaze = ctx.getColor(R.color.w_blaze)
        val muted = ctx.getColor(R.color.w_muted); val ink = ctx.getColor(R.color.w_ink); val rule = ctx.getColor(R.color.w_rule)
        val text = Paint(Paint.ANTI_ALIAS_FLAG).apply { textAlign = Paint.Align.CENTER; textSize = 11 * dm; typeface = Typeface.create("sans-serif-condensed", Typeface.NORMAL) }
        val bar = Paint(Paint.ANTI_ALIAS_FLAG)
        val days = s.days.take(7); val n = maxOf(1, days.size)
        val max = maxOf(1.0, days.maxOfOrNull { it.snow } ?: 0.0)
        val slot = w / n.toFloat(); val top = 14 * dm; val base = h - 15 * dm
        val peak = s.snowiest
        bar.color = rule; c.drawRect(0f, base, w.toFloat(), base + 1 * dm, bar)
        days.forEachIndexed { i, d ->
            val cx = slot * i + slot / 2
            val bh = ((d.snow / max) * (base - top)).toFloat()
            if (d.snow >= 0.05) {
                bar.color = if (i == peak) blaze else flake
                c.drawRoundRect(RectF(cx - slot * 0.28f, base - maxOf(bh, 2 * dm), cx + slot * 0.28f, base), 2 * dm, 2 * dm, bar)
                text.color = if (i == peak) blaze else ink; text.isFakeBoldText = true
                c.drawText(inches(d.snow), cx, base - maxOf(bh, 2 * dm) - 3 * dm, text)
            }
            text.color = muted; text.isFakeBoldText = false
            val letter = if (i == 0) "Tod" else LocalDate.parse(d.date).dayOfWeek.getDisplayName(TextStyle.SHORT, Locale.US).take(2)
            c.drawText(letter, cx, h - 2 * dm, text)
        }
        return bmp
    }
}
