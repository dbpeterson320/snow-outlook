package io.github.dbpeterson320.snowoutlook.widgets

import android.view.ViewGroup
import android.widget.FrameLayout
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.android.resources.NightMode
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.junit.runners.Parameterized

/** Pictures of every widget at home-screen size, light and dark, filled with SAMPLE numbers (not a real forecast). */
@RunWith(Parameterized::class)
class WidgetShots(private val night: Boolean) {
    companion object {
        @JvmStatic @Parameterized.Parameters(name = "night={0}")
        fun modes() = listOf(false, true)

        private val days = listOf(0.0, 0.4, 0.0, 0.0, 3.4, 1.2, 0.0)
            .mapIndexed { i, v -> Day("2026-12-%02d".format(11 + i), v) }
        private fun spot(name: String, n24: Double, n72: Double, g: Double?) =
            SpotSnow(Spot(name, "Minnesota", 0.0, 0.0), n24, n72, "Tonight", 0.2, "Tomorrow", 0.4, days, g)
        val sample = Snapshot(
            home = spot("Glencoe", 0.6, 1.0, 2.0),
            spots = listOf(spot("Glencoe", 0.6, 1.0, 2.0), spot("Brainerd", 1.1, 2.4, 6.3), spot("Duluth", 2.0, 4.6, 9.4), spot("Lutsen", 3.2, 7.8, 14.0)),
            direction = Direction("Litchfield", "NW", 31, 4.3, 1.2, 0.8, worthIt = true, homeBest = false),
            alerts = listOf("Winter Storm Watch", "Wind Chill Advisory"),
            updatedAt = 1797022800000L,
        )
        // widget sizes in dp (a 4x5 grid cell is about 73 x 76 dp on a Pixel)
        val sizes = mapOf(Kind.NEXT24 to (76 to 76), Kind.TONIGHT to (160 to 92), Kind.STRIP to (330 to 92), Kind.SPOTS to (330 to 180),
            Kind.DIRECTION to (160 to 180), Kind.GROUND to (160 to 92), Kind.NEXTSNOW to (160 to 92), Kind.ALERT to (330 to 76))
    }

    @get:Rule
    val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.PIXEL_6.copy(nightMode = if (night) NightMode.NIGHT else NightMode.NOTNIGHT, softButtons = false),
        renderingMode = com.android.ide.common.rendering.api.SessionParams.RenderingMode.SHRINK,
        showSystemUi = false,
    )

    @Test
    fun all() {
        Kind.values().forEach { k -> shot(k, sample, k.name.lowercase()) }
        shot(Kind.ALERT, sample.copy(alerts = emptyList()), "alert_none")
        shot(Kind.NEXT24, null, "next24_setup", hasSpots = false)
    }

    private fun shot(k: Kind, s: Snapshot?, name: String, hasSpots: Boolean = true) {
        val ctx = paparazzi.context
        val (w, h) = sizes.getValue(k)
        val d = ctx.resources.displayMetrics.density
        val frame = FrameLayout(ctx).apply { setBackgroundColor(if (night) 0xFF202124.toInt() else 0xFFDDE3EA.toInt()); setPadding((8 * d).toInt(), (8 * d).toInt(), (8 * d).toInt(), (8 * d).toInt()) }
        val rv = Render.build(ctx, k, s, hasSpots, interactive = false)
        val view = rv.apply(ctx, frame)
        frame.addView(view, FrameLayout.LayoutParams((w * d).toInt(), (h * d).toInt()))
        frame.layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        paparazzi.snapshot(frame, name)
    }
}
