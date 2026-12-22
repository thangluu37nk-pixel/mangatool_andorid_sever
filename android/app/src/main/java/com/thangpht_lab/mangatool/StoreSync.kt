package com.thangpht_lab.mangatool

import org.json.JSONArray
import org.json.JSONObject

// The protocol is per entry, so edits to two different drafts merge independently.
object StoreSync {
    private val scalarKeys = setOf("name", "fontSize", "spacing", "paper", "horizontal", "awake", "searches")
    private val prefixes = listOf("saved/", "author/", "rating/", "like/", "post-like/", "fraction/", "page/", "chat/")
    fun snapshot(preferences: ReadingData): JSONObject {
        val data = JSONObject(preferences.getString("_sync_extras", "{}")!!)
        for ((key, value) in preferences.all) {
            when {
                key in scalarKeys && value != null -> data.put(key, if (key == "searches") JSONArray(value as String) else value)
                prefixes.any { key.startsWith(it) } && value != null -> data.put(key, value)
                key == "drafts" || key == "posts" || key.startsWith("comments/") -> {
                    val collection = JSONArray(value as String)
                    val prefix = when (key) { "drafts" -> "draft/"; "posts" -> "post/"; else -> "comment/" + key.removePrefix("comments/") + "/" }
                    for (index in 0 until collection.length()) { val entry = collection.getJSONObject(index); data.put(prefix + entry.getString("id"), entry) }
                }
                key.matches(Regex("[a-z0-9-]+")) && key !in setOf("history", "drafts", "posts", "searches") && key !in scalarKeys && value is String -> {
                    data.put("progress/$key", JSONObject().put("chapterId", value).put("readAt", preferences.getLong("time/$key", 0)))
                }
            }
        }
        return data
    }
    fun apply(preferences: ReadingData, data: JSONObject) {
        val editor = preferences.edit()
        // Rebuild account fields in RAM. Device scroll coordinates are session-only.
        for (key in preferences.all.keys) {
            if (key in scalarKeys || prefixes.any { key.startsWith(it) } || key in listOf("drafts", "posts", "history") || key.startsWith("comments/") || key.startsWith("time/") || (key.matches(Regex("[a-z0-9-]+")) && preferences.all[key] is String)) editor.remove(key)
        }
        val collections = mutableMapOf<String, JSONArray>()
        val progress = mutableListOf<Pair<String, Long>>()
        val extras = JSONObject()
        for (key in data.keys()) {
            val value = data.get(key)
            when {
                key.startsWith("progress/") && value is JSONObject -> {
                    val id = key.removePrefix("progress/")
                    editor.putString(id, value.getString("chapterId")); editor.putLong("time/$id", value.optLong("readAt")); progress.add(id to value.optLong("readAt"))
                }
                key.startsWith("draft/") || key.startsWith("post/") || key.startsWith("comment/") -> {
                    val collection = when {
                        key.startsWith("draft/") -> "drafts"
                        key.startsWith("post/") -> "posts"
                        else -> "comments/" + key.removePrefix("comment/").substringBeforeLast('/')
                    }
                    check(value is JSONObject)
                    collections.getOrPut(collection) { JSONArray() }.put(value)
                }
                key == "searches" && value is JSONArray -> editor.putString(key, value.toString())
                key in scalarKeys || prefixes.any { key.startsWith(it) } -> when (value) {
                    is Boolean -> editor.putBoolean(key, value)
                    is Number -> editor.putInt(key, value.toInt())
                    is String -> editor.putString(key, value)
                    else -> extras.put(key, value)
                }
                else -> extras.put(key, value)
            }
        }
        for ((key, values) in collections) editor.putString(key, values.toString())
        editor.putString("history", JSONArray(progress.sortedByDescending { it.second }.map { it.first }).toString())
        editor.putString("_sync_extras", extras.toString())
        check(editor.commit())
    }
}
