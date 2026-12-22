package com.thangpht_lab.mangatool

/** A durable guest store, or a RAM-only store for an authenticated session. */
class ReadingData(private val disk: android.content.SharedPreferences? = null) {
    private val values = mutableMapOf<String, Any>()
    init { disk?.all?.forEach { (key, value) -> if (value != null) values[key] = value } }
    val all: Map<String, Any> get() = values.toMap()
    fun getString(key: String, fallback: String?) = values[key] as? String ?: fallback
    fun getInt(key: String, fallback: Int) = (values[key] as? Number)?.toInt() ?: fallback
    fun getLong(key: String, fallback: Long) = (values[key] as? Number)?.toLong() ?: fallback
    fun getBoolean(key: String, fallback: Boolean) = values[key] as? Boolean ?: fallback
    fun edit() = Editor()
    inner class Editor {
        private val updates = mutableMapOf<String, Any?>()
        fun putString(key: String, value: String?) = apply { updates[key] = value }
        fun putInt(key: String, value: Int) = apply { updates[key] = value }
        fun putLong(key: String, value: Long) = apply { updates[key] = value }
        fun putBoolean(key: String, value: Boolean) = apply { updates[key] = value }
        fun remove(key: String) = apply { updates[key] = null }
        fun commit(): Boolean {
            val editor = disk?.edit()
            updates.forEach { (key, value) ->
                if (value == null) { values.remove(key); editor?.remove(key) }
                else {
                    values[key] = value
                    when (value) {
                        is String -> editor?.putString(key, value)
                        is Int -> editor?.putInt(key, value)
                        is Long -> editor?.putLong(key, value)
                        is Boolean -> editor?.putBoolean(key, value)
                    }
                }
            }
            if (editor != null) return editor.commit()
            return true
        }
        fun apply() { commit() }
    }
}
