package io.github.dbpeterson320.snowoutlook.widgets

import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneOffset
import java.util.Locale
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

/** Network calls. The same sources as the website: Open-Meteo (ECMWF first), NOAA's snow analysis, NWS alerts. Call off the main thread. */
object Fetch {
    private const val SITE = "https://dbpeterson320.github.io/snow-outlook/"
    private const val NSA = "https://mapservices.weather.noaa.gov/raster/rest/services/snow/NOHRSC_Snow_Analysis/MapServer/identify"

    fun get(url: String, timeoutMs: Int = 15_000): String {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 10_000
        c.readTimeout = timeoutMs
        c.setRequestProperty("User-Agent", "SnowOutlook-Android")
        c.setRequestProperty("Accept", "application/json, application/geo+json")
        try {
            if (c.responseCode != 200) throw RuntimeException("HTTP ${c.responseCode}")
            return c.inputStream.bufferedReader().use { it.readText() }
        } finally {
            c.disconnect()
        }
    }

    /** Some calls once more after a pause, so a brief hiccup doesn't blank a widget. */
    private fun <T> retry(block: () -> T): T = try { block() } catch (e: Exception) { Thread.sleep(2500); block() }

    private fun enc(s: String) = URLEncoder.encode(s, "UTF-8")
    private fun coords(list: List<Pair<Double, Double>>) =
        "latitude=" + list.joinToString(",") { "%.3f".format(Locale.US, it.first) } +
        "&longitude=" + list.joinToString(",") { "%.3f".format(Locale.US, it.second) }

    /** Open-Meteo answers several places with a list, one place with a single object. */
    private fun many(text: String): List<JSONObject> = text.trim().let {
        if (it.startsWith("[")) JSONArray(it).let { a -> (0 until a.length()).map { i -> a.getJSONObject(i) } } else listOf(JSONObject(it))
    }

    /** First non-null of ECMWF, then the default blend, for each slot. */
    private fun merged(sec: JSONObject?, base: String): DoubleArray {
        if (sec == null) return DoubleArray(0)
        val main = sec.optJSONArray("${base}_ecmwf_ifs") ?: sec.optJSONArray(base)
        val backup = sec.optJSONArray("${base}_best_match")
        val n = main?.length() ?: backup?.length() ?: 0
        return DoubleArray(n) { i ->
            when {
                main != null && !main.isNull(i) -> main.getDouble(i)
                backup != null && !backup.isNull(i) -> backup.getDouble(i)
                else -> 0.0
            }
        }
    }

    // ---------- forecast for every saved spot, in one call ----------
    fun forecasts(spots: List<Spot>): List<SpotSnow> {
        if (spots.isEmpty()) return emptyList()
        val url = "https://api.open-meteo.com/v1/forecast?" + coords(spots.map { it.lat to it.lon }) +
            "&hourly=snowfall&daily=snowfall_sum&models=ecmwf_ifs,best_match&forecast_days=8&precipitation_unit=inch&timezone=auto"
        val answers = many(retry { get(url, 20_000) })
        if (answers.size != spots.size) throw RuntimeException("bad response")
        return spots.mapIndexed { i, s -> summarize(s, answers[i]) }
    }

    fun summarize(s: Spot, j: JSONObject, nowUtc: Instant = Instant.now()): SpotSnow {
        val h = j.getJSONObject("hourly"); val times = h.getJSONArray("time")
        val snow = merged(h, "snowfall")
        val d = j.getJSONObject("daily"); val dTimes = d.getJSONArray("time"); val dSnow = merged(d, "snowfall_sum")
        val local = nowUtc.atOffset(ZoneOffset.ofTotalSeconds(j.optInt("utc_offset_seconds", 0))).toLocalDateTime()
        val nowKey = local.toString().take(13)
        var idx = times.length() - 1
        for (i in 0 until times.length()) if (times.getString(i).take(13) >= nowKey) { idx = i; break }

        // each hourly value covers the hour before its time stamp
        fun sumUntil(endExclusive: LocalDateTime, from: Int = idx + 1): Double {
            var t = 0.0
            for (i in from until times.length()) {
                val ts = LocalDateTime.parse(times.getString(i))
                if (ts > endExclusive) break
                t += snow.getOrElse(i) { 0.0 }
            }
            return t
        }
        fun sumHours(n: Int): Double { var t = 0.0; for (i in idx + 1..minOf(times.length() - 1, idx + n)) t += snow[i]; return t }
        fun indexAt(ts: LocalDateTime): Int { for (i in 0 until times.length()) if (LocalDateTime.parse(times.getString(i)) > ts) return i; return times.length() }

        val today = local.toLocalDate()
        val l1: String; val v1: Double; val l2: String; val v2: Double
        if (local.hour < 7) {
            l1 = "Rest of night"; v1 = sumUntil(today.atTime(7, 0))
            l2 = "Today"; v2 = sumUntil(today.atTime(19, 0), indexAt(today.atTime(7, 0)))
        } else {
            val start = if (local.hour < 18) indexAt(today.atTime(18, 0)) else idx + 1
            l1 = "Tonight"; v1 = sumUntil(today.plusDays(1).atTime(7, 0), start)
            l2 = "Tomorrow"; v2 = sumUntil(today.plusDays(1).atTime(19, 0), indexAt(today.plusDays(1).atTime(7, 0)))
        }
        val days = (0 until minOf(7, dTimes.length())).map { Day(dTimes.getString(it), dSnow.getOrElse(it) { 0.0 }) }
        return SpotSnow(s, sumHours(24), sumHours(72), l1, v1, l2, v2, days, null)
    }

    // ---------- snow on the ground ----------
    fun inLower48(lat: Double, lon: Double) = lat > 24 && lat < 50 && lon > -125.5 && lon < -66.5

    /** NOAA's National Snow Analysis depth at a point, in inches. Null when it has no reading. */
    fun ground(lat: Double, lon: Double): Double? {
        if (!inLower48(lat, lon)) return null
        val f = { v: Double -> "%.4f".format(Locale.US, v) }
        val url = "$NSA?geometry=${f(lon)},${f(lat)}&geometryType=esriGeometryPoint&sr=4326&layers=all&tolerance=1" +
            "&imageDisplay=400,400,96&returnGeometry=false&f=json&mapExtent=${f(lon - 0.5)},${f(lat - 0.5)},${f(lon + 0.5)},${f(lat + 0.5)}"
        val res = JSONObject(get(url, 12_000)).optJSONArray("results") ?: return null
        for (i in 0 until res.length()) {
            val r = res.getJSONObject(i)
            if (r.optInt("layerId") == 3) {
                val v = r.optJSONObject("attributes")?.optString("Service Pixel Value")?.toDoubleOrNull() ?: return null
                return if (v < 0) null else v * 39.3701   // meters; -99999 is open water or no data
            }
        }
        return null
    }

    // ---------- National Weather Service alerts ----------
    fun alerts(s: Spot): List<String>? {
        if (!(s.lat > 17 && s.lat < 72 && s.lon > -180 && s.lon < -64)) return null
        val j = JSONObject(get("https://api.weather.gov/alerts/active?point=%.4f,%.4f".format(Locale.US, s.lat, s.lon), 12_000))
        val f = j.optJSONArray("features") ?: return emptyList()
        return (0 until f.length()).mapNotNull { f.getJSONObject(it).optJSONObject("properties")?.optString("event")?.takeIf { e -> e.isNotBlank() } }.distinct()
    }

    // ---------- best direction to ride ----------
    private val COMPASS = listOf("N", "NE", "E", "SE", "S", "SW", "W", "NW")
    private fun rad(d: Double) = Math.toRadians(d)
    fun miles(aLat: Double, aLon: Double, bLat: Double, bLon: Double): Double {
        val dLat = rad(bLat - aLat); val dLon = rad(bLon - aLon)
        val x = sin(dLat / 2) * sin(dLat / 2) + cos(rad(aLat)) * cos(rad(bLat)) * sin(dLon / 2) * sin(dLon / 2)
        return 3958.8 * 2 * atan2(sqrt(x), sqrt(1 - x))
    }
    fun bearing(aLat: Double, aLon: Double, bLat: Double, bLon: Double): Double {
        val y = sin(rad(bLon - aLon)) * cos(rad(bLat))
        val x = cos(rad(aLat)) * sin(rad(bLat)) - sin(rad(aLat)) * cos(rad(bLat)) * cos(rad(bLon - aLon))
        return (Math.toDegrees(atan2(y, x)) + 360) % 360
    }

    private data class Town(val name: String, val lat: Double, val lon: Double, val pop: Int, val mi: Double, val brg: Double)

    /** Same ranking as the website's card: snow on the ground + last 3 days + half of the next 3. */
    fun direction(home: Spot, radius: Int): Direction? {
        if (!inLower48(home.lat, home.lon)) return null
        val dLat = radius / 69.0; val dLon = radius / (69.0 * cos(rad(home.lat)))
        val index = JSONObject(retry { get(SITE + "towns/index.json") })
        val towns = mutableListOf<Town>()
        index.keys().forEach { st ->
            val b = index.getJSONArray(st)
            if (b.getDouble(0) <= home.lat + dLat && b.getDouble(2) >= home.lat - dLat && b.getDouble(1) <= home.lon + dLon && b.getDouble(3) >= home.lon - dLon) {
                val list = JSONArray(retry { get(SITE + "towns/$st.json") })
                for (i in 0 until list.length()) {
                    val t = list.getJSONArray(i)
                    val lat = t.getDouble(1); val lon = t.getDouble(2)
                    val mi = miles(home.lat, home.lon, lat, lon)
                    if (mi in 4.0..radius.toDouble()) towns += Town(t.getString(0), lat, lon, t.optInt(3), mi, bearing(home.lat, home.lon, lat, lon))
                }
            }
        }
        // the biggest town in the near half and the far half of each of 8 directions
        val picked = towns.groupBy { ((it.brg / 45).roundToInt() % 8).toString() + (if (it.mi > radius * 0.55) "far" else "near") }
            .values.map { g -> g.maxBy { it.pop } }
        if (picked.isEmpty()) return null
        val places = listOf(home.lat to home.lon) + picked.map { it.lat to it.lon }
        val url = "https://api.open-meteo.com/v1/forecast?" + coords(places) +
            "&daily=snowfall_sum&past_days=3&forecast_days=4&models=ecmwf_ifs&precipitation_unit=inch&timezone=auto"
        val fc = many(retry { get(url, 20_000) })
        if (fc.size != places.size) throw RuntimeException("bad response")
        fun sums(o: JSONObject): Pair<Double, Double> {
            val a = merged(o.optJSONObject("daily"), "snowfall_sum")
            return (0..2).sumOf { a.getOrElse(it) { 0.0 } } to (3..6).sumOf { a.getOrElse(it) { 0.0 } }
        }
        val groundAll = places.map { (la, lo) -> try { ground(la, lo) } catch (e: Exception) { null } }
        val (hp, hn) = sums(fc[0])
        val homeScore = (groundAll[0] ?: 0.0) + hp + 0.5 * hn
        val ranked = picked.mapIndexed { i, t ->
            val (p, n) = sums(fc[i + 1]); val g = groundAll[i + 1]
            Triple(t, (g ?: 0.0) + p + 0.5 * n, Triple(g, p, n))
        }.sortedByDescending { it.second }
        val top = ranked.first()
        return Direction(top.first.name, COMPASS[(top.first.brg / 45).roundToInt() % 8], top.first.mi.roundToInt(),
            top.third.first, top.third.second, top.third.third, worthIt = top.second >= 0.5, homeBest = homeScore >= top.second)
    }

    // ---------- town search (settings screen) ----------
    fun search(q: String): List<Spot> {
        val list = JSONObject(get("https://geocoding-api.open-meteo.com/v1/search?count=8&language=en&format=json&name=" + enc(q))).optJSONArray("results") ?: JSONArray()
        return (0 until list.length()).mapNotNull { i ->
            val r = list.getJSONObject(i)
            if (!r.has("latitude") || !r.has("longitude")) return@mapNotNull null
            val cc = r.optString("country_code")
            Spot(r.optString("name"), listOf(r.optString("admin1"), if (cc != "US") r.optString("country") else "").filter { it.isNotBlank() }.joinToString(", "),
                r.getDouble("latitude"), r.getDouble("longitude"))
        }
    }
}
