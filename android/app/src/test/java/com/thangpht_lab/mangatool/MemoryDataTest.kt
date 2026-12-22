package com.thangpht_lab.mangatool

import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

class ReadingDataTest {
    @Test fun serverDocumentRoundTripsInMemoryIncludingUnicodeAndFutureFields() {
        val remote = JSONObject("""{"name":"Bạn đọc","saved/story":false,"paper":2,"progress/story":{"chapterId":"two","readAt":1234},"draft/a":{"id":"a","title":"Bản thảo","body":"Nội dung"},"comment/chapter/story/two/c":{"id":"c","title":"","body":"Hay"},"future/field":{"keep":true}}""")
        val memory = ReadingData()
        StoreSync.apply(memory, remote)
        assertTrue(SyncDocument.equal(remote, StoreSync.snapshot(memory)))
    }
    @Test fun aNewSessionContainsNoPreviousAccountData() {
        val first = ReadingData()
        StoreSync.apply(first, JSONObject("""{"name":"Account A"}"""))
        val second = ReadingData()
        assertEquals(0, StoreSync.snapshot(second).length())
        assertEquals("Account A", first.getString("name", null))
    }
    @Test fun aServerDeletionRemovesOldDraftsAndKeepsOnlyEphemeralCoordinates() {
        val memory = ReadingData()
        StoreSync.apply(memory, JSONObject("""{"draft/a":{"id":"a","title":"Old","body":"Old"}}"""))
        memory.edit().putInt("offset/story/two", 250).commit()
        StoreSync.apply(memory, JSONObject())
        assertEquals(0, StoreSync.snapshot(memory).length())
        assertEquals(250, memory.getInt("offset/story/two", 0))
    }
}
