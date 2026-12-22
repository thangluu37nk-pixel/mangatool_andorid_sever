package com.thangpht_lab.mangatool

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

data class Entry(val id: String, val title: String, val body: String, val topic: String, val author: String)

class ReadingStore(private val context: Context) {
    private val guestPreferences = context.getSharedPreferences("reading_progress", Context.MODE_PRIVATE)
    private var preferences = ReadingData(guestPreferences)
    private val files = context.filesDir
    var revision by mutableIntStateOf(0)
        private set
    var localRevision by mutableIntStateOf(0)
        private set
    private fun changed() { revision++; localRevision++ }
    fun activate(account: Boolean) {
        preferences = if (account) ReadingData() else ReadingData(guestPreferences)
        revision++
    }
    fun guestSnapshot(): JSONObject = StoreSync.snapshot(ReadingData(guestPreferences))
    fun clearImportedGuest() { check(guestPreferences.edit().clear().commit()) }
    fun notifyChange() { changed() }
    fun snapshot(): JSONObject = StoreSync.snapshot(preferences)
    fun baseline(): JSONObject = JSONObject(preferences.getString("_sync_base", "{}")!!)
    fun applySync(data: JSONObject, baseline: JSONObject) {
        StoreSync.apply(preferences, data)
        check(preferences.edit().putString("_sync_base", baseline.toString()).commit())
        revision++
    }
    fun text(key: String, default: String = ""): String { revision; return preferences.getString(key, default).orEmpty() }
    fun number(key: String, default: Int = 0): Int { revision; return preferences.getInt(key, default) }
    fun flag(key: String): Boolean { revision; return preferences.getBoolean(key, false) }
    fun list(key: String): List<String> = JSONArray(text(key, "[]")).let { array -> List(array.length()) { array.getString(it) } }
    fun put(key: String, value: String) { preferences.edit().putString(key, value).apply(); changed() }
    fun put(key: String, value: Int) { preferences.edit().putInt(key, value).apply(); changed() }
    fun toggle(key: String) { preferences.edit().putBoolean(key, !flag(key)).apply(); changed() }
    fun visit(workId: String, chapterId: String) {
        preferences.edit().putString(workId, chapterId).putLong("time/$workId", System.currentTimeMillis()).apply()
        put("history", JSONArray(listOf(workId) + list("history").filter { it != workId }).toString())
    }
    fun searched(query: String) {
        if (query.isBlank()) return
        put("searches", JSONArray((listOf(query.trim()) + list("searches").filterNot { it.equals(query.trim(), true) }).take(12)).toString())
    }
    fun entries(key: String): List<Entry> = JSONArray(text(key, "[]")).let { array ->
        List(array.length()) { index -> array.getJSONObject(index).let {
            Entry(it.getString("id"), it.getString("title"), it.getString("body"), it.optString("topic"), it.optString("author"))
        } }
    }
    fun saveEntry(key: String, title: String, body: String, topic: String = "", id: String = UUID.randomUUID().toString()) {
        val entry = Entry(id, title.trim(), body.trim(), topic, text("name", "Bạn đọc"))
        val updated = listOf(entry) + entries(key).filterNot { it.id == id }
        put(key, JSONArray(updated.map { JSONObject().put("id", it.id).put("title", it.title).put("body", it.body).put("topic", it.topic).put("author", it.author) }).toString())
    }
    fun removeEntry(key: String, id: String) {
        put(key, JSONArray(entries(key).filterNot { it.id == id }.map { JSONObject().put("id", it.id).put("title", it.title).put("body", it.body).put("topic", it.topic).put("author", it.author) }).toString())
    }
    fun removeDownload(work: Work) {
        work.chapters.forEach { java.io.File(files, "${work.id}-${it.id}.json").delete() }
        preferences.edit().remove("download/${work.id}").apply()
        revision++
    }
}
