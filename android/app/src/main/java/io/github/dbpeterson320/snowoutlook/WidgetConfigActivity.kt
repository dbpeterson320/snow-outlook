package io.github.dbpeterson320.snowoutlook

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.view.Gravity
import android.view.inputmethod.EditorInfo
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/** Shown when the widget is added: search for a town or ZIP code and pick it. */
class WidgetConfigActivity : Activity() {
    private var widgetId = AppWidgetManager.INVALID_APPWIDGET_ID
    private lateinit var results: LinearLayout
    private lateinit var input: EditText

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setResult(RESULT_CANCELED)   // backing out doesn't add the widget
        widgetId = intent?.extras?.getInt(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)
            ?: AppWidgetManager.INVALID_APPWIDGET_ID
        if (widgetId == AppWidgetManager.INVALID_APPWIDGET_ID) { finish(); return }

        val pad = (16 * resources.displayMetrics.density).toInt()
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(pad, pad * 2, pad, pad); setBackgroundColor(Color.parseColor("#10243A")) }
        root.addView(TextView(this).apply { text = "Which spot should the widget show?"; textSize = 20f; setTextColor(Color.WHITE) })
        root.addView(TextView(this).apply { text = "Type a town or ZIP code, like Glencoe or 55336."; setTextColor(Color.parseColor("#A9BBD0")); setPadding(0, pad / 2, 0, pad / 2) })
        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        input = EditText(this).apply {
            hint = "Town or ZIP"; setSingleLine(); imeOptions = EditorInfo.IME_ACTION_SEARCH
            setTextColor(Color.parseColor("#10243A")); setHintTextColor(Color.GRAY); setBackgroundColor(Color.WHITE); setPadding(pad / 2, pad / 2, pad / 2, pad / 2)
            setOnEditorActionListener { _, a, _ -> if (a == EditorInfo.IME_ACTION_SEARCH) { search(); true } else false }
        }
        row.addView(input, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        row.addView(Button(this).apply { text = "Search"; setOnClickListener { search() } })
        root.addView(row)
        results = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(0, pad / 2, 0, 0) }
        root.addView(ScrollView(this).apply { addView(results) }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
        setContentView(root)
    }

    private fun message(t: String) {
        results.removeAllViews()
        results.addView(TextView(this).apply { text = t; setTextColor(Color.parseColor("#A9BBD0")); setPadding(0, 16, 0, 0) })
    }

    private fun search() {
        val q = input.text.toString().trim()
        if (q.length < 2) { message("Type at least two characters."); return }
        message("Searching…")
        Thread {
            val found = try { SnowData.search(q) } catch (e: Exception) { null }
            runOnUiThread {
                when {
                    found == null -> message("Search didn’t go through. Check your connection and try again.")
                    found.isEmpty() -> message("No places found for “$q”. Try a nearby town or a ZIP code.")
                    else -> {
                        results.removeAllViews()
                        found.forEach { s ->
                            results.addView(Button(this).apply {
                                text = if (s.region.isBlank()) s.name else "${s.name}, ${s.region}"
                                isAllCaps = false
                                setOnClickListener { pick(s) }
                            })
                        }
                    }
                }
            }
        }.start()
    }

    private fun pick(s: Spot) {
        SnowData.saveSpot(this, widgetId, s)
        val mgr = AppWidgetManager.getInstance(this)
        SnowWidget.draw(this, mgr, widgetId, s, null, false)
        Thread { SnowWidget.refresh(applicationContext, mgr, widgetId) }.start()
        setResult(RESULT_OK, Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId))
        finish()
    }
}
