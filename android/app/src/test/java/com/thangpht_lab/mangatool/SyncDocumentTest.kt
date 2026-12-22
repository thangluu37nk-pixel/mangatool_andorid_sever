package com.thangpht_lab.mangatool

import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

class SyncDocumentTest {
    private fun json(value: String) = JSONObject(value)
    @Test fun independentDraftsSurviveAnOfflineMerge() {
        val before = json("""{"name":"Reader"}""")
        val mine = json("""{"name":"Reader","draft/a":{"title":"Trạm Mưa"}}""")
        val theirs = json("""{"name":"Reader","draft/b":{"title":"Bản Đồ Sao"}}""")
        val result = SyncDocument.merge(before, mine, theirs)
        assertTrue(result.conflicts.isEmpty())
        assertEquals("Trạm Mưa", result.data.getJSONObject("draft/a").getString("title"))
        assertEquals("Bản Đồ Sao", result.data.getJSONObject("draft/b").getString("title"))
    }
    @Test fun simultaneousEditsKeepTheLocalDraftAndReportTheKey() {
        val result = SyncDocument.merge(json("""{"draft/a":"old"}"""), json("""{"draft/a":"mine"}"""), json("""{"draft/a":"theirs"}"""))
        assertEquals(listOf("draft/a"), result.conflicts)
        assertEquals("mine", result.data.getString("draft/a"))
    }
    @Test fun removalsFalseAndNullRemainDistinct() {
        assertEquals(0, SyncDocument.merge(json("""{"a":1}"""), json("{}"), json("""{"a":1}""")).data.length())
        assertFalse(SyncDocument.merge(json("""{"saved/a":true}"""), json("""{"saved/a":false}"""), json("""{"saved/a":true}""")).data.getBoolean("saved/a"))
        assertTrue(SyncDocument.merge(json("{}"), json("""{"a":null}"""), json("{}")).data.has("a"))
        assertEquals(listOf("a"), SyncDocument.merge(json("""{"a":1}"""), json("{}"), json("""{"a":null}""")).conflicts)
    }
    @Test fun reorderingObjectPropertiesIsNotAnEdit() {
        val before = json("""{"a":{"x":1,"y":2}}""")
        val mine = json("""{"a":{"y":2,"x":1}}""")
        val theirs = json("""{"a":{"x":3}}""")
        val result = SyncDocument.merge(before, mine, theirs)
        assertTrue(result.conflicts.isEmpty())
        assertEquals(3, result.data.getJSONObject("a").getInt("x"))
    }
    @Test fun changesTypedWhileUploadingSurviveResponseApplication() {
        val sent = json("""{"draft/a":"version one","saved/book":true}""")
        val current = json("""{"draft/a":"version two","saved/book":true}""")
        val uploaded = json("""{"draft/a":"version one","saved/book":true,"author/Lam":true}""")
        val result = SyncDocument.merge(sent, current, uploaded)
        assertTrue(result.conflicts.isEmpty())
        assertEquals("version two", result.data.getString("draft/a"))
        assertTrue(result.data.getBoolean("author/Lam"))
    }
}
