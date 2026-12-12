package io.github.dbpeterson320.snowoutlook.widgets

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** The user's spots and the last forecast, kept on the phone. */
object Store {
    private const val PREFS = "snow_widgets"
    const val MAX_SPOTS = 6
    val RADII = listOf(25, 50, 75)

    private fun p(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    /** Home first, then the other spots. */
    fun spots(ctx: Context): List<Spot> {
        val a = p(ctx).getString("spots", null) ?: return emptyList()
        return try { JSONArray(a).let { arr -> (0 until arr.length()).map { Spot.from(arr.getJSONObject(it)) } } } catch (e: Exception) { emptyList() }
    }

    fun saveSpots(ctx: Context, list: List<Spot>) {
        p(ctx).edit().putString("spots", JSONArray(list.take(MAX_SPOTS).map { it.toJson() }).toString()).apply()
    }

    fun radius(ctx: Context): Int = p(ctx).getInt("radius", 50).takeIf { it in RADII } ?: 50
    fun saveRadius(ctx: Context, r: Int) = p(ctx).edit().putInt("radius", r).apply()

    fun snapshot(ctx: Context): Snapshot? {
        val s = p(ctx).getString("snapshot", null) ?: return null
        return try { Snapshot.from(JSONObject(s)) } catch (e: Exception) { null }
    }

    fun saveSnapshot(ctx: Context, s: Snapshot) = p(ctx).edit().putString("snapshot", s.toJson().toString()).apply()
    fun clearSnapshot(ctx: Context) = p(ctx).edit().remove("snapshot").remove("groundAt").remove("dirAt").apply()

    // Snow on the ground and the best direction change slowly; fetch them less often than the forecast.
    fun stamp(ctx: Context, key: String): Long = p(ctx).getLong(key, 0)
    fun setStamp(ctx: Context, key: String, t: Long) = p(ctx).edit().putLong(key, t).apply()
    fun text(ctx: Context, key: String): String? = p(ctx).getString(key, null)
    fun setText(ctx: Context, key: String, v: String) = p(ctx).edit().putString(key, v).apply()
}
