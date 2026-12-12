package io.github.dbpeterson320.snowoutlook.widgets

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.os.Bundle
import android.view.Gravity
import android.view.inputmethod.EditorInfo
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/**
 * Your spots for every widget: home first, then up to five more. Opens the first time a widget is added
 * (after that, new widgets reuse the same spots) and from a long-press on the Snow Outlook icon.
 */
class SettingsActivity : Activity() {
    private var widgetId = AppWidgetManager.INVALID_APPWIDGET_ID
    private lateinit var list: LinearLayout
    private lateinit var results: LinearLayout
    private lateinit var input: EditText
    private lateinit var radiusRow: LinearLayout
    private val navy = Color.parseColor("#10243A"); private val ink = Color.parseColor("#F2F5F9")
    private val muted = Color.parseColor("#A9BBD0"); private val blaze = Color.parseColor("#E8590C")
    private val dp by lazy { resources.displayMetrics.density }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        widgetId = intent?.extras?.getInt(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID) ?: AppWidgetManager.INVALID_APPWIDGET_ID
        val adding = widgetId != AppWidgetManager.INVALID_APPWIDGET_ID
        if (adding) setResult(RESULT_CANCELED, done())
        // Spots are already set: a new widget just uses them.
        if (adding && Store.spots(this).isNotEmpty() && savedInstanceState == null) {
            setResult(RESULT_OK, done()); refreshAndFinish(); return
        }
        build()
    }

    private fun done() = Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId)
    private fun px(v: Int) = (v * dp).toInt()
    private fun text(t: String, size: Float, color: Int, bold: Boolean = false) = TextView(this).apply {
        text = t; textSize = size; setTextColor(color); if (bold) typeface = Typeface.create("sans-serif-condensed", Typeface.BOLD)
    }

    private fun build() {
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(px(18), px(28), px(18), px(18)) }
        root.addView(text("Your snow spots", 26f, ink, true))
        root.addView(text("Every Snow Outlook widget uses these. The first one is home.", 14f, muted).apply { setPadding(0, px(4), 0, px(14)) })
        list = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        root.addView(list)

        root.addView(text("Add a spot", 15f, ink, true).apply { setPadding(0, px(18), 0, px(6)) })
        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        input = EditText(this).apply {
            hint = "Town or ZIP code"; setSingleLine(); imeOptions = EditorInfo.IME_ACTION_SEARCH
            setTextColor(navy); setHintTextColor(Color.GRAY); setBackgroundColor(Color.WHITE); setPadding(px(10), px(10), px(10), px(10))
            setOnEditorActionListener { _, a, _ -> if (a == EditorInfo.IME_ACTION_SEARCH) { search(); true } else false }
        }
        row.addView(input, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        row.addView(Button(this).apply { text = "Search"; setOnClickListener { search() } })
        root.addView(row)
        results = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        root.addView(results)

        root.addView(text("Best direction: how far to look", 15f, ink, true).apply { setPadding(0, px(18), 0, px(6)) })
        radiusRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        root.addView(radiusRow)

        root.addView(Button(this).apply {
            text = "Done"; setBackgroundColor(blaze); setTextColor(Color.WHITE)
            setOnClickListener {
                if (Store.spots(this@SettingsActivity).isEmpty()) { message("Add at least one spot first."); return@setOnClickListener }
                if (widgetId != AppWidgetManager.INVALID_APPWIDGET_ID) setResult(RESULT_OK, done())
                refreshAndFinish(force = true)
            }
        }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = px(24) })

        // Android 15+ draws apps under the status and navigation bars; keep the content clear of them.
        setContentView(ScrollView(this).apply { setBackgroundColor(navy); fitsSystemWindows = true; addView(root) })
        drawList(); drawRadius()
    }

    private fun drawList() {
        list.removeAllViews()
        val spots = Store.spots(this)
        if (spots.isEmpty()) list.addView(text("No spots yet. Search for your home town below.", 14f, muted))
        spots.forEachIndexed { i, s ->
            val r = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(0, px(4), 0, px(4)) }
            r.addView(LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                addView(text(s.name, 17f, ink, true))
                addView(text(if (i == 0) "Home" else s.region, 12f, if (i == 0) blaze else muted))
            }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            if (i > 0) r.addView(Button(this).apply { text = "Make home"; isAllCaps = false; setOnClickListener { move(i) } })
            r.addView(Button(this).apply { text = "Remove"; isAllCaps = false; setOnClickListener { remove(i) } })
            list.addView(r)
        }
    }

    private fun drawRadius() {
        radiusRow.removeAllViews()
        val cur = Store.radius(this)
        Store.RADII.forEach { r ->
            radiusRow.addView(Button(this).apply {
                text = "$r mi"; isAllCaps = false
                if (r == cur) { setBackgroundColor(ink); setTextColor(navy) }
                setOnClickListener { Store.saveRadius(this@SettingsActivity, r); drawRadius() }
            })
        }
    }

    private fun move(i: Int) { val l = Store.spots(this).toMutableList(); l.add(0, l.removeAt(i)); Store.saveSpots(this, l); drawList() }
    private fun remove(i: Int) { val l = Store.spots(this).toMutableList(); l.removeAt(i); Store.saveSpots(this, l); drawList() }

    private fun message(t: String) { results.removeAllViews(); results.addView(text(t, 14f, muted).apply { setPadding(0, px(8), 0, 0) }) }

    private fun search() {
        val q = input.text.toString().trim()
        if (q.length < 2) { message("Type at least two characters."); return }
        if (Store.spots(this).size >= Store.MAX_SPOTS) { message("That's ${Store.MAX_SPOTS} spots, the most widgets can show. Remove one first."); return }
        message("Searching…")
        Thread {
            val found = try { Fetch.search(q) } catch (e: Exception) { null }
            runOnUiThread {
                when {
                    found == null -> message("Search didn't go through. Check your connection and try again.")
                    found.isEmpty() -> message("No places found for “$q”. Try a nearby town or a ZIP code.")
                    else -> {
                        results.removeAllViews()
                        found.forEach { s ->
                            results.addView(Button(this).apply {
                                text = if (s.region.isBlank()) s.name else "${s.name}, ${s.region}"; isAllCaps = false
                                setOnClickListener {
                                    val l = Store.spots(this@SettingsActivity).filterNot { it.name == s.name && Math.abs(it.lat - s.lat) < 0.01 } + s
                                    Store.saveSpots(this@SettingsActivity, l); input.setText(""); results.removeAllViews(); drawList()
                                }
                            })
                        }
                    }
                }
            }
        }.start()
    }

    private fun refreshAndFinish(force: Boolean = false) {
        val app = applicationContext
        Refresher.drawAll(app)
        Thread { Refresher.refresh(app, force) }.start()
        finish()
    }
}
