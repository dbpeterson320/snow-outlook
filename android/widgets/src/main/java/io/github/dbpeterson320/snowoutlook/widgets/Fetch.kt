package io.github.dbpeterson320.snowoutlook.widgets

import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.time.Instant
import java.time.LocalDateTime
import java.time.OffsetDateTime
import java.time.ZoneOffset
import java.util.Locale
import java.util.concurrent.Callable
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

/** Network calls. The same sources and the same snow recipe as the website: the National Weather Service forecast,
 *  then the average of 4 models from Open-Meteo; NOAA's snow analysis; NWS alerts. Call off the main thread. */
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

    // ---------- snow for each hour: the website's recipe (hourlySnow in index.html) ----------
    private const val H = 3_600_000L
    private val MODELS = listOf("ecmwf_ifs", "gfs_seamless", "gem_seamless", "icon_seamless")
    private const val MODEL_LIST = "ecmwf_ifs,gfs_seamless,gem_seamless,icon_seamless"

    /** First non-null of the models, ECMWF first, for each slot (the website's fallback for whole days). */
    private fun merged(sec: JSONObject?, base: String): DoubleArray {
        if (sec == null) return DoubleArray(0)
        val arrays = MODELS.mapNotNull { sec.optJSONArray("${base}_$it") } + listOfNotNull(sec.optJSONArray(base))
        val n = arrays.maxOfOrNull { it.length() } ?: 0
        return DoubleArray(n) { i -> arrays.firstOrNull { i < it.length() && !it.isNull(i) }?.getDouble(i) ?: 0.0 }
    }

    /** The NWS snow forecast spread over hours: inches[b] is the hour that starts at from + b hours (UTC ms). */
    class Nws(val from: Long, val inches: Array<Double?>)

    private fun isoMs(s: String): Long {   // "PT6H", "P1DT3H" -> milliseconds
        val m = Regex("^P(?:(\\d+)D)?(?:T(?:(\\d+)H)?(?:(\\d+)M)?)?$").find(s) ?: return 0
        fun g(i: Int) = m.groupValues[i].toDoubleOrNull() ?: 0.0
        return ((g(1) * 24 + g(2) + g(3) / 60) * H).toLong()
    }

    /** NWS gridpoint JSON -> snow per hour, each forecast period spread evenly over its hours. */
    fun parseNws(j: JSONObject): Nws? {
        val sa = j.optJSONObject("properties")?.optJSONObject("snowfallAmount") ?: return null
        val uom = sa.optString("uom")
        val k = if (uom.endsWith("cm")) 1 / 2.54 else if (uom.endsWith("in")) 1.0 else 1 / 25.4   // NWS sends millimeters
        val vals = sa.optJSONArray("values") ?: return null
        class P(val start: Long, val end: Long, val inches: Double)
        val parts = (0 until vals.length()).mapNotNull { i ->
            val v = vals.optJSONObject(i) ?: return@mapNotNull null
            val t = v.optString("validTime").split("/")
            if (t.size != 2 || v.isNull("value")) return@mapNotNull null
            val start = try { OffsetDateTime.parse(t[0]).toInstant().toEpochMilli() } catch (e: Exception) { return@mapNotNull null }
            val dur = isoMs(t[1]); val value = v.optDouble("value")
            if (dur <= 0 || value.isNaN() || value.isInfinite()) null else P(start, start + dur, maxOf(0.0, value) * k)
        }
        if (parts.isEmpty()) return null
        val from = Math.floorDiv(parts.minOf { it.start }, H) * H
        val to = parts.maxOf { it.end }
        var n = 0; while (from + n * H < to) n++
        val inches = arrayOfNulls<Double>(n)
        parts.forEach { p ->
            var x = Math.floorDiv(p.start - from, H).toInt()
            while (x < n && from + x * H < p.end) {
                val lap = minOf(p.end, from + (x + 1) * H) - maxOf(p.start, from + x * H)
                if (lap > 0) inches[x] = (inches[x] ?: 0.0) + p.inches * lap / (p.end - p.start)
                x++
            }
        }
        return Nws(from, inches)
    }

    private val grids = ConcurrentHashMap<String, String>()   // "lat,lon" -> NWS forecast grid address
    private fun inUS(lat: Double, lon: Double) = lat > 17 && lat < 72 && lon > -180 && lon < -64

    /** The NWS snow forecast for a place, or null outside the US or when it has none. */
    fun nws(lat: Double, lon: Double, timeoutMs: Int = 10_000): Nws? {
        if (!inUS(lat, lon)) return null
        val key = "%.4f,%.4f".format(Locale.US, lat, lon)
        val u = grids[key] ?: JSONObject(get("https://api.weather.gov/points/$key", timeoutMs)).optJSONObject("properties")
            ?.optString("forecastGridData")?.takeIf { it.startsWith("https://api.weather.gov/") }?.also { grids[key] = it } ?: return null
        return try { parseNws(JSONObject(get(u, timeoutMs))) } catch (e: Exception) { grids.remove(key); throw e }
    }

    /** Several jobs at once, giving up on any not back within the time limit (a widget refresh has about a minute). */
    private fun <T> parallel(jobs: List<() -> T?>, limitMs: Long): List<T?> {
        if (jobs.isEmpty()) return emptyList()
        val pool = Executors.newFixedThreadPool(minOf(8, jobs.size))
        try {
            val futures = pool.invokeAll(jobs.map { job -> Callable { try { job() } catch (e: Exception) { null } } }, limitMs, TimeUnit.MILLISECONDS)
            return futures.map { f -> if (f.isCancelled) null else try { f.get() } catch (e: Exception) { null } }
        } finally { pool.shutdownNow() }
    }

    /** Snow each hour: NWS where it has a number, else the average of the 4 models. Same as the website. */
    class Hourly(val times: List<String>, val snow: DoubleArray, val off: Int)
    fun blend(j: JSONObject, nws: Nws?): Hourly {
        val h = j.optJSONObject("hourly"); val off = j.optInt("utc_offset_seconds", 0)
        val ta = h?.optJSONArray("time"); val times = (0 until (ta?.length() ?: 0)).map { ta!!.getString(it) }
        val per = MODELS.mapNotNull { h?.optJSONArray("snowfall_$it") }
        val plain = h?.optJSONArray("snowfall")
        val zone = ZoneOffset.ofTotalSeconds(off)
        val snow = DoubleArray(times.size) { i ->
            if (nws != null) {
                val b = Math.round((LocalDateTime.parse(times[i]).toEpochSecond(zone) * 1000 - H - nws.from).toDouble() / H).toInt()
                val v = if (b >= 0 && b < nws.inches.size) nws.inches[b] else null
                if (v != null) return@DoubleArray v
            }
            var s = 0.0; var n = 0
            per.forEach { a -> if (i < a.length() && !a.isNull(i)) { s += a.getDouble(i); n++ } }
            when {
                n > 0 -> s / n
                plain != null && i < plain.length() && !plain.isNull(i) -> plain.getDouble(i)
                else -> 0.0
            }
        }
        return Hourly(times, snow, off)
    }

    /** The stamp at the top of this hour on the place's own clock; "next 3 days" is the 72 hours after it. */
    fun nowIndex(times: List<String>, off: Int, nowUtc: Instant): Int {
        val nowKey = nowUtc.atOffset(ZoneOffset.ofTotalSeconds(off)).toLocalDateTime().toString().take(13)
        for (i in times.indices) if (times[i].take(13) >= nowKey) return i
        return times.size - 1
    }

    // ---------- forecast for every saved spot, in one call ----------
    fun forecasts(spots: List<Spot>): List<SpotSnow> {
        if (spots.isEmpty()) return emptyList()
        val url = "https://api.open-meteo.com/v1/forecast?" + coords(spots.map { it.lat to it.lon }) +
            "&hourly=snowfall&daily=snowfall_sum&models=$MODEL_LIST&forecast_days=8&precipitation_unit=inch&timezone=auto"
        val pool = Executors.newSingleThreadExecutor()
        try {
            val nwsLater = pool.submit(Callable { parallel(spots.map { s -> { nws(s.lat, s.lon) } }, 15_000) })
            val answers = many(retry { get(url, 20_000) })
            if (answers.size != spots.size) throw RuntimeException("bad response")
            val nws = try { nwsLater.get(20, TimeUnit.SECONDS) } catch (e: Exception) { spots.map { null } }
            return spots.mapIndexed { i, s -> summarize(s, answers[i], nws[i]) }
        } finally { pool.shutdownNow() }
    }

    fun summarize(s: Spot, j: JSONObject, nws: Nws? = null, nowUtc: Instant = Instant.now()): SpotSnow {
        val hourly = blend(j, nws)
        val tl = hourly.times; val snow = hourly.snow
        val d = j.getJSONObject("daily"); val dTimes = d.getJSONArray("time"); val dSnow = merged(d, "snowfall_sum")
        val local = nowUtc.atOffset(ZoneOffset.ofTotalSeconds(hourly.off)).toLocalDateTime()
        val idx = nowIndex(tl, hourly.off, nowUtc)

        // each hourly value covers the hour before its time stamp
        fun sumUntil(endExclusive: LocalDateTime, from: Int = idx + 1): Double {
            var t = 0.0
            for (i in from until tl.size) {
                val ts = LocalDateTime.parse(tl[i])
                if (ts > endExclusive) break
                t += snow.getOrElse(i) { 0.0 }
            }
            return t
        }
        fun sumHours(n: Int): Double { var t = 0.0; for (i in idx + 1..minOf(tl.size - 1, idx + n)) t += snow[i]; return t }
        fun indexAt(ts: LocalDateTime): Int { for (i in 0 until tl.size) if (LocalDateTime.parse(tl[i]) > ts) return i; return tl.size }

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
        // whole days from the same hourly snow, like the website's 10-day list; a day with too few hours uses the models' daily total
        val dayTotals = HashMap<String, Pair<Double, Int>>()
        tl.forEachIndexed { i, t ->
            val day = LocalDateTime.parse(t).minusHours(1).toLocalDate().toString()   // each value covers the hour before its stamp
            val x = dayTotals[day] ?: (0.0 to 0); dayTotals[day] = (x.first + snow[i]) to (x.second + 1)
        }
        val days = (0 until minOf(7, dTimes.length())).map {
            val day = dTimes.getString(it); val x = dayTotals[day]
            Day(day, if (x != null && x.second >= 20) x.first else dSnow.getOrElse(it) { 0.0 })
        }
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
        // the same hour-by-hour snow as the forecast: NWS first, then the 4-model average
        val url = "https://api.open-meteo.com/v1/forecast?" + coords(places) +
            "&hourly=snowfall&past_days=3&forecast_days=5&models=$MODEL_LIST&precipitation_unit=inch&timezone=auto"
        val fc = many(retry { get(url, 20_000) })
        if (fc.size != places.size) throw RuntimeException("bad response")
        val extra = parallel(places.map { (la, lo) -> { nws(la, lo) } } + places.map { (la, lo) -> { ground(la, lo) } }, 20_000)
        val nwsAll = extra.take(places.size).map { it as Nws? }
        val groundAll = extra.drop(places.size).map { it as Double? }
        val now = Instant.now()
        // the 72 hours before and after the top of this hour, the same hours as "3 days" everywhere else
        fun sums(i: Int): Pair<Double, Double> {
            val hr = blend(fc[i], nwsAll[i]); val idx = nowIndex(hr.times, hr.off, now)
            var past = 0.0; var next = 0.0
            for (k in maxOf(0, idx - 71)..idx) if (k < hr.snow.size) past += hr.snow[k]
            for (k in idx + 1..idx + 72) if (k < hr.snow.size) next += hr.snow[k]
            return past to next
        }
        val (hp, hn) = sums(0)
        val homeScore = (groundAll[0] ?: 0.0) + hp + 0.5 * hn
        val ranked = picked.mapIndexed { i, t ->
            val (p, n) = sums(i + 1); val g = groundAll[i + 1]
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
