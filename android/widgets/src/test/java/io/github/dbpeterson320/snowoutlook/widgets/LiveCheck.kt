package io.github.dbpeterson320.snowoutlook.widgets

import app.cash.paparazzi.Paparazzi
import org.junit.Assume
import org.junit.Rule
import org.junit.Test

/** Calls the real services. Runs only when asked: ./gradlew :widgets:testDebugUnitTest -Plive (sets LIVE_CHECK). */
class LiveCheck {
    @get:Rule val paparazzi = Paparazzi()   // gives the test a working Android runtime

    @Test
    fun realData() {
        Assume.assumeTrue(System.getenv("LIVE_CHECK") == "1")
        val home = Spot("Glencoe", "Minnesota", 44.769, -94.152)
        val spots = listOf(home, Spot("Duluth", "Minnesota", 46.783, -92.107))
        val f = Fetch.forecasts(spots)
        f.forEach { println("LIVE ${it.spot.name}: 24h=${Render.inches(it.next24)} 72h=${Render.inches(it.next72)} ${it.firstLabel}=${Render.inches(it.first)} ${it.secondLabel}=${Render.inches(it.second)} days=${it.days.map { d -> d.date.takeLast(2) + ":" + Render.inches(d.snow) }} next=${it.nextSnow} peak=${it.snowiest}") }
        println("LIVE ground Glencoe=${Fetch.ground(home.lat, home.lon)} Duluth=${Fetch.ground(46.783, -92.107)}")
        println("LIVE alerts=${Fetch.alerts(home)}")
        println("LIVE direction 50mi=${Fetch.direction(home, 50)}")
    }
}
