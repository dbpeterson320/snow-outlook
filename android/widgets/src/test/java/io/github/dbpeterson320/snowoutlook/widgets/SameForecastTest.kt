package io.github.dbpeterson320.snowoutlook.widgets

import app.cash.paparazzi.Paparazzi
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import java.io.File
import java.time.Instant

/**
 * The widgets' 3-day total for Glencoe must equal the website's. Uses the made-up forecast that
 * tools/checks/same-forecast.mjs feeds the website (NWS for the first 66 hours, then 4 models), at the same time
 * of day, and the total that check worked out independently. Run that check first if you change its data.
 */
class SameForecastTest {
    @get:Rule val paparazzi = Paparazzi()   // gives the test a working Android runtime (org.json)

    private val dir = File("../../tools/checks/fixtures")
    private fun json(name: String) = JSONObject(File(dir, name).readText())

    @Test
    fun widgetsShowTheWebsitesThreeDayTotal() {
        val expected = json("glencoe-expected.json")
        val nws = Fetch.parseNws(json("glencoe-nws.json"))
        val glencoe = Spot("Glencoe", "Minnesota", 44.769, -94.152)
        val s = Fetch.summarize(glencoe, json("glencoe-open-meteo.json"), nws, Instant.parse(expected.getString("now")))
        assertEquals("3-day total, inches", expected.getDouble("next72"), s.next72, 1e-6)
        assertEquals("3-day total as shown", expected.getString("shown"), Render.inches(s.next72))
    }

    @Test
    fun withoutNwsTheWidgetsUseTheModelAverage() {
        // With no NWS forecast, every hour is the plain average of the 4 models, like the website.
        val om = json("glencoe-open-meteo.json")
        val h = om.getJSONObject("hourly")
        val blended = Fetch.blend(om, null)
        val i = 40
        val avg = listOf("ecmwf_ifs", "gfs_seamless", "gem_seamless", "icon_seamless").sumOf { h.getJSONArray("snowfall_$it").getDouble(i) } / 4
        assertEquals(avg, blended.snow[i], 1e-12)
    }
}
