package com.thangpht_lab.mangatool

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URI

data class Work(
    val id: String, val title: String, val author: String, val format: String,
    val synopsis: String, val chapters: List<ChapterSummary>, val tags: List<String> = emptyList(),
    val cover: String = "rain", val rating: Double = 0.0, val reads: Int = 0, val complete: Boolean = false,
)
data class ChapterSummary(val id: String, val title: String)
data class Message(val speaker: String, val text: String)
data class Chapter(
    val id: String, val title: String, val paragraphs: List<String>, val messages: List<Message>,
    val previousId: String?, val nextId: String?, val images: List<String>, val captions: List<String>,
)

class Catalog(private val context: Context, private val origin: String) {
    private val files = context.filesDir
    private val repositoryUrl = "https://raw.githubusercontent.com/thangluu37nk-pixel/mangatool_andorid_sever/main/data/catalog.json"

    suspend fun works(): List<Work> {
        val source = try {
            get("", "repository-catalog.json", preferCache = false, source = repositoryUrl)
        } catch (cancelled: kotlinx.coroutines.CancellationException) {
            throw cancelled
        } catch (_: Exception) {
            try {
                get("/works", "catalog-v2.json", preferCache = false)
            } catch (cancelled: kotlinx.coroutines.CancellationException) {
                throw cancelled
            } catch (_: Exception) {
                withContext(Dispatchers.IO) {
                    val text = context.assets.open("sample-catalog.json").bufferedReader(Charsets.UTF_8).use { it.readText() }
                    JSONObject(text).also { java.io.File(files, "repository-catalog.json").writeText(text) }
                }
            }
        }
        val result = source.getJSONArray("works")
        return result.items { getJSONObject(it).toWork() }
    }

    suspend fun chapter(workId: String, chapterId: String): Chapter {
        require(workId.matches(Regex("[a-z0-9-]+")) && chapterId.matches(Regex("[a-z0-9-]+")))
        val repository = java.io.File(files, "repository-catalog.json")
        val value = if (repository.isFile) withContext(Dispatchers.IO) {
            val works = JSONObject(repository.readText()).getJSONArray("works")
            val work = works.items { getJSONObject(it) }.first { it.getString("id") == workId }
            val chapters = work.getJSONArray("chapters").items { getJSONObject(it) }
            val index = chapters.indexOfFirst { it.getString("id") == chapterId }
            check(index >= 0) { "Chapter is unavailable" }
            JSONObject(chapters[index].toString())
                .put("previousId", chapters.getOrNull(index - 1)?.getString("id") ?: JSONObject.NULL)
                .put("nextId", chapters.getOrNull(index + 1)?.getString("id") ?: JSONObject.NULL)
        } else get("/works/$workId/chapters/$chapterId", "$workId-$chapterId.json").getJSONObject("chapter")
        return Chapter(
            value.getString("id"), value.getString("title"), value.strings("paragraphs"),
            value.optJSONArray("messages")?.items {
                val message = getJSONObject(it)
                Message(message.getString("speaker"), message.getString("text"))
            }.orEmpty(),
            value.optional("previousId"), value.optional("nextId"), value.strings("images"), value.strings("captions"),
        )
    }

    suspend fun download(workId: String, chapters: List<ChapterSummary>, onProgress: suspend (Int) -> Unit) {
        val repository = java.io.File(files, "repository-catalog.json")
        if (repository.isFile) {
            get("", "repository-catalog.json", networkRequired = true, source = repositoryUrl)
            chapters.forEachIndexed { index, item -> chapter(workId, item.id); onProgress(index + 1) }
            return
        }
        chapters.forEachIndexed { index, chapter ->
            get("/works/$workId/chapters/${chapter.id}", "$workId-${chapter.id}.json", networkRequired = true)
            onProgress(index + 1)
        }
    }

    private suspend fun get(path: String, cacheName: String, networkRequired: Boolean = false, preferCache: Boolean = true, source: String = "$origin/api/v1$path"): JSONObject = withContext(Dispatchers.IO) {
        val cached = java.io.File(files, cacheName)
        if (preferCache && !networkRequired && cached.isFile) return@withContext JSONObject(cached.readText())
        val connection = URI.create(source).toURL().openConnection() as HttpURLConnection
        try {
            connection.connectTimeout = if (cached.isFile) 2000 else 10000
            connection.readTimeout = if (cached.isFile) 2000 else 10000
            connection.instanceFollowRedirects = false
            connection.setRequestProperty("Accept", "application/json")
            check(connection.responseCode == 200) { "HTTP ${connection.responseCode}" }
            val text = connection.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
            val result = JSONObject(text)
            coroutineContext.ensureActive()
            val temporary = java.io.File.createTempFile(cacheName, ".tmp", files)
            try {
                temporary.writeText(text)
                check(temporary.renameTo(cached))
            } finally { temporary.delete() }
            result
        } catch (error: Exception) {
            coroutineContext.ensureActive()
            if (networkRequired || !cached.isFile) throw error
            JSONObject(cached.readText())
        } finally { connection.disconnect() }
    }
}

private fun JSONObject.toWork() = Work(
    getString("id"), getString("title"), getString("author"), getString("format"), getString("synopsis"),
    getJSONArray("chapters").items { getJSONObject(it).let { chapter -> ChapterSummary(chapter.getString("id"), chapter.getString("title")) } },
    strings("tags"), optString("cover", "rain"), optDouble("rating", 0.0), optInt("reads"), optString("status") == "complete",
)
private fun JSONObject.optional(name: String) = optString(name).takeUnless { isNull(name) || it.isEmpty() }
private fun JSONObject.strings(name: String) = optJSONArray(name)?.items { getString(it) }.orEmpty()
private fun <T> JSONArray.items(read: JSONArray.(Int) -> T): List<T> = List(length()) { index -> read(index) }
