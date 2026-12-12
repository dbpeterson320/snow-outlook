package io.github.dbpeterson320.snowoutlook.widgets

import org.json.JSONArray
import org.json.JSONObject

/** A place the user saved. Nothing here is built in: the user picks every spot. */
data class Spot(val name: String, val region: String, val lat: Double, val lon: Double) {
    fun toJson(): JSONObject = JSONObject().put("name", name).put("region", region).put("lat", lat).put("lon", lon)

    companion object {
        fun from(o: JSONObject) = Spot(o.getString("name"), o.optString("region"), o.getDouble("lat"), o.getDouble("lon"))
    }
}

/** One day's snow, in inches. date is YYYY-MM-DD on the spot's own calendar. */
data class Day(val date: String, val snow: Double)

/** What every widget draws from, saved between refreshes. Amounts in inches. */
data class SpotSnow(
    val spot: Spot,
    val next24: Double,
    val next72: Double,
    val firstLabel: String,     // "Tonight" or "Rest of night"
    val first: Double,
    val secondLabel: String,    // "Tomorrow" or "Today"
    val second: Double,
    val days: List<Day>,        // 7 days starting today
    val ground: Double?,        // NOAA snow analysis, null outside the lower 48 or when it has no reading
) {
    /** Index of the week's snowiest day, or -1 when nothing reaches a tenth of an inch. */
    val snowiest: Int get() {
        var best = -1; var max = 0.095
        days.forEachIndexed { i, d -> if (d.snow > max) { max = d.snow; best = i } }
        return best
    }
    /** First day with snow worth mentioning. */
    val nextSnow: Day? get() = days.firstOrNull { it.snow >= 0.1 }

    fun toJson(): JSONObject = JSONObject().put("spot", spot.toJson()).put("n24", next24).put("n72", next72)
        .put("l1", firstLabel).put("v1", first).put("l2", secondLabel).put("v2", second)
        .put("days", JSONArray(days.map { JSONObject().put("d", it.date).put("s", it.snow) }))
        .put("ground", ground ?: JSONObject.NULL)

    companion object {
        fun from(o: JSONObject): SpotSnow {
            val d = o.getJSONArray("days")
            return SpotSnow(Spot.from(o.getJSONObject("spot")), o.getDouble("n24"), o.getDouble("n72"),
                o.getString("l1"), o.getDouble("v1"), o.getString("l2"), o.getDouble("v2"),
                (0 until d.length()).map { Day(d.getJSONObject(it).getString("d"), d.getJSONObject(it).getDouble("s")) },
                if (o.isNull("ground")) null else o.getDouble("ground"))
        }
    }
}

/** The best nearby town to ride, from home. */
data class Direction(val town: String, val compass: String, val miles: Int, val ground: Double?, val past: Double, val coming: Double, val worthIt: Boolean, val homeBest: Boolean) {
    fun toJson(): JSONObject = JSONObject().put("town", town).put("c", compass).put("mi", miles).put("g", ground ?: JSONObject.NULL)
        .put("p", past).put("n", coming).put("w", worthIt).put("h", homeBest)

    companion object {
        fun from(o: JSONObject) = Direction(o.getString("town"), o.getString("c"), o.getInt("mi"),
            if (o.isNull("g")) null else o.getDouble("g"), o.getDouble("p"), o.getDouble("n"), o.getBoolean("w"), o.getBoolean("h"))
    }
}

data class Snapshot(
    val home: SpotSnow?,
    val spots: List<SpotSnow>,     // home first, then the other saved spots
    val direction: Direction?,
    val alerts: List<String>?,     // null when the alert check failed or the spot is outside the US
    val updatedAt: Long,
    val failed: Boolean = false,   // the last refresh didn't get through; these are older numbers
) {
    fun toJson(): JSONObject = JSONObject().put("home", home?.toJson() ?: JSONObject.NULL)
        .put("spots", JSONArray(spots.map { it.toJson() }))
        .put("dir", direction?.toJson() ?: JSONObject.NULL)
        .put("alerts", alerts?.let { JSONArray(it) } ?: JSONObject.NULL)
        .put("at", updatedAt).put("failed", failed)

    companion object {
        fun from(o: JSONObject): Snapshot {
            val s = o.getJSONArray("spots")
            val a = o.optJSONArray("alerts")
            return Snapshot(if (o.isNull("home")) null else SpotSnow.from(o.getJSONObject("home")),
                (0 until s.length()).map { SpotSnow.from(s.getJSONObject(it)) },
                if (o.isNull("dir")) null else Direction.from(o.getJSONObject("dir")),
                a?.let { arr -> (0 until arr.length()).map { arr.getString(it) } },
                o.getLong("at"), o.optBoolean("failed"))
        }
    }
}
