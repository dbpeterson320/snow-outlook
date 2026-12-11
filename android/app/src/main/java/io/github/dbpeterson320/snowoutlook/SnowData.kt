package io.github.dbpeterson320.snowoutlook

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.time.Instant
import java.time.ZoneOffset

/** A place the widget shows. */
data class Spot(val name: String, val region: String, val lat: Double, val lon: Double)

/** Snow totals, in inches, for one spot. */
data class Snow(val next24: Double, val next72: Double, val fetchedAt: Long)

object SnowData {
    private const val PREFS = "snow_widget"

    // ---------- saved settings, one spot per widget ----------
    fun saveSpot(ctx: Context, widgetId: Int, s: Spot) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString("name_$widgetId", s.name).putString("region_$widgetId", s.region)
            .putString("lat_$widgetId", s.lat.toString()).putString("lon_$widgetId", s.lon.toString())
            .apply()
    }

    fun spot(ctx: Context, widgetId: Int): Spot? {
        val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val name = p.getString("name_$widgetId", null) ?: return null
        val lat = p.getString("lat_$widgetId", null)?.toDoubleOrNull() ?: return null
        val lon = p.getString("lon_$widgetId", null)?.toDoubleOrNull() ?: return null
        return Spot(name, p.getString("region_$widgetId", "") ?: "", lat, lon)
    }

    fun saveSnow(ctx: Context, widgetId: Int, s: Snow) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString("s24_$widgetId", s.next24.toString()).putString("s72_$widgetId", s.next72.toString())
            .putLong("at_$widgetId", s.fetchedAt).apply()
    }

    fun lastSnow(ctx: Context, widgetId: Int): Snow? {
        val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val a = p.getString("s24_$widgetId", null)?.toDoubleOrNull() ?: return null
        val b = p.getString("s72_$widgetId", null)?.toDoubleOrNull() ?: return null
        return Snow(a, b, p.getLong("at_$widgetId", 0))
    }

    fun forget(ctx: Context, widgetId: Int) {
        val e = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
        listOf("name", "region", "lat", "lon", "s24", "s72", "at").forEach { e.remove("${it}_$widgetId") }
        e.apply()
    }

    // ---------- network (call off the main thread) ----------
    private fun getJson(url: String): String {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 10_000
        c.readTimeout = 15_000
        try {
            if (c.responseCode != 200) throw RuntimeException("HTTP ${c.responseCode}")
            return c.inputStream.bufferedReader().use { it.readText() }
        } finally {
            c.disconnect()
        }
    }

    /** Same numbers as the website: ECMWF first, the default blend where ECMWF has a gap. */
    fun fetch(s: Spot): Snow {
        val base = "https://api.open-meteo.com/v1/forecast?latitude=%.4f&longitude=%.4f&hourly=snowfall&forecast_days=4&precipitation_unit=inch&timezone=auto"
            .format(java.util.Locale.US, s.lat, s.lon)
        val j = JSONObject(getJson("$base&models=ecmwf_ifs,best_match"))
        val h = j.getJSONObject("hourly")
        val times = h.getJSONArray("time")
        val main = h.optJSONArray("snowfall_ecmwf_ifs") ?: h.optJSONArray("snowfall")
        val backup = h.optJSONArray("snowfall_best_match")
        val unit = j.optJSONObject("hourly_units")?.let { it.optString("snowfall_ecmwf_ifs", it.optString("snowfall", "inch")) } ?: "inch"
        val k = when (unit.lowercase()) { "cm" -> 1 / 2.54; "mm" -> 1 / 25.4; else -> 1.0 }

        // "now" on the spot's own clock, to find our place in the hourly list
        val offset = j.optInt("utc_offset_seconds", 0)
        val localNow = Instant.now().atOffset(ZoneOffset.ofTotalSeconds(offset)).toLocalDateTime().toString().take(13)
        var idx = times.length() - 1
        for (i in 0 until times.length()) if (times.getString(i).take(13) >= localNow) { idx = i; break }

        fun value(i: Int): Double {
            if (main != null && !main.isNull(i)) return main.getDouble(i)
            if (backup != null && !backup.isNull(i)) return backup.getDouble(i)
            return 0.0
        }
        fun sum(hours: Int): Double {
            var t = 0.0
            for (i in idx + 1..minOf(times.length() - 1, idx + hours)) t += value(i)
            return t * k
        }
        return Snow(sum(24), sum(72), System.currentTimeMillis())
    }

    fun search(q: String): List<Spot> {
        val url = "https://geocoding-api.open-meteo.com/v1/search?count=8&language=en&format=json&name=" + URLEncoder.encode(q, "UTF-8")
        val list = JSONObject(getJson(url)).optJSONArray("results") ?: JSONArray()
        return (0 until list.length()).mapNotNull { i ->
            val r = list.getJSONObject(i)
            if (!r.has("latitude") || !r.has("longitude")) return@mapNotNull null
            val cc = r.optString("country_code")
            val region = listOf(r.optString("admin1"), if (cc != "US") r.optString("country") else "").filter { it.isNotBlank() }.joinToString(", ")
            Spot(r.optString("name"), region, r.getDouble("latitude"), r.getDouble("longitude"))
        }
    }

    fun fmt(v: Double): String = when {
        v < 0.05 -> "0"
        v >= 10 -> Math.round(v).toString()
        else -> String.format(java.util.Locale.US, "%.1f", v)
    }
}
