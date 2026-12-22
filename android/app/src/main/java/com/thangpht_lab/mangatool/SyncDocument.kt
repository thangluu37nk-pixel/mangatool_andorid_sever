package com.thangpht_lab.mangatool

import org.json.JSONArray
import org.json.JSONObject

data class MergeResult(val data: JSONObject, val conflicts: List<String>)

object SyncDocument {
    private fun same(first: Any?, second: Any?): Boolean {
        if (first === second) return true
        if (first == null || second == null || first === JSONObject.NULL || second === JSONObject.NULL) return false
        if (first is JSONObject && second is JSONObject) {
            val keys = first.keys().asSequence().toSet()
            return keys == second.keys().asSequence().toSet() && keys.all { same(first.opt(it), second.opt(it)) }
        }
        if (first is JSONArray && second is JSONArray) return first.length() == second.length() && (0 until first.length()).all { same(first.opt(it), second.opt(it)) }
        if (first is Number && second is Number) return first.toDouble() == second.toDouble()
        return first == second
    }
    fun equal(first: JSONObject, second: JSONObject) = same(first, second)
    fun merge(base: JSONObject, local: JSONObject, remote: JSONObject): MergeResult {
        val result = JSONObject()
        val conflicts = mutableListOf<String>()
        val keys = base.keys().asSequence().toSet() + local.keys().asSequence().toSet() + remote.keys().asSequence().toSet()
        for (key in keys) {
            val before = base.opt(key)
            val mine = local.opt(key)
            val theirs = remote.opt(key)
            val selected = when {
                same(mine, before) -> theirs
                same(theirs, before) || same(mine, theirs) -> mine
                else -> { conflicts.add(key); mine }
            }
            if (selected != null) result.put(key, selected)
        }
        return MergeResult(result, conflicts)
    }
}
