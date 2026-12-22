package com.thangpht_lab.mangatool

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URI
import java.io.IOException

data class AccountIdentity(val id: String, val name: String, val provider: String)
data class RemoteData(val data: JSONObject, val sha: String?)
data class AccountData(val user: AccountIdentity, val data: JSONObject, val created: Boolean)
class AccountFailure(val code: String) : Exception(code)

class AccountApi(private val origin: String, private val expectedUser: String? = null, private val getToken: suspend () -> String) {
    companion object {
        suspend fun configuration(origin: String): JSONObject = fetch(origin.trimEnd('/') + "/api/v1/auth/config")
        suspend fun signIn(origin: String, provider: String, credential: String): JSONObject = fetch(origin.trimEnd('/') + "/api/v1/auth/login", method = "POST", body = JSONObject().put("provider", provider).put("credential", credential).put("channel", "android"))
        suspend fun signOut(origin: String, token: String): JSONObject = fetch(origin.trimEnd('/') + "/api/v1/auth/logout", token, "POST")
        suspend fun appConfig(origin: String): JSONObject = fetch(origin.trimEnd('/') + "/api/v1/app/config")
        suspend fun publicPosts(origin: String, target: String? = null): JSONObject = fetch(origin.trimEnd('/') + "/api/v1/posts" + (target?.let { "?target=" + java.net.URLEncoder.encode(it, "UTF-8") } ?: ""))
        suspend fun submissions(origin: String, token: String): JSONObject = fetch(origin.trimEnd('/') + "/api/v1/me/submissions", token)
        suspend fun submit(origin: String, token: String, body: JSONObject, withdraw: Boolean = false): JSONObject = fetch(origin.trimEnd('/') + "/api/v1/me/submissions", token, if (withdraw) "DELETE" else "POST", body)
        suspend fun report(origin: String, token: String, target: String, reason: String): JSONObject = fetch(origin.trimEnd('/') + "/api/v1/me/reports", token, "POST", JSONObject().put("target", target).put("reason", reason))
        private suspend fun fetch(url: String, token: String? = null, method: String = "GET", body: JSONObject? = null): JSONObject = withContext(Dispatchers.IO) {
            if (url.startsWith('/')) throw AccountFailure("authentication_not_configured")
            val read = method == "GET"
            val deadline = System.nanoTime() + (if (read) 90000L else 25000L) * 1_000_000L
            var attempt = 0
            while (System.nanoTime() < deadline) {
                val remaining = ((deadline - System.nanoTime()) / 1_000_000L).coerceAtLeast(1)
                val connection = URI.create(url).toURL().openConnection() as HttpURLConnection
                try {
                    connection.connectTimeout = minOf(10000L, remaining).toInt()
                    connection.readTimeout = minOf(25000L, remaining).toInt()
                    connection.instanceFollowRedirects = false; connection.useCaches = false
                    connection.requestMethod = method
                    connection.setRequestProperty("Cache-Control", "no-store")
                    connection.setRequestProperty("Accept", "application/json")
                    token?.let { connection.setRequestProperty("Authorization", "Bearer $it") }
                    if (body != null) {
                        connection.doOutput = true; connection.setRequestProperty("Content-Type", "application/json")
                        connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
                    }
                    val status = connection.responseCode
                    if (status == 409) return@withContext JSONObject().put("conflict", true)
                    val stream = if (status in 200..299) connection.inputStream else connection.errorStream
                    val text = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
                    val result = runCatching { JSONObject(text) }.getOrNull()
                    val sleepingProxy = read && result?.has("error") != true && (status in listOf(502, 503, 504) || (status in 200..299 && result == null))
                    if (!sleepingProxy) {
                        if (status !in 200..299) throw AccountFailure(result?.optString("error", "network") ?: "network")
                        return@withContext result ?: throw AccountFailure("document")
                    }
                } catch (failure: IOException) {
                    // A write may already have committed. Recover by reading on the next sync.
                    if (!read) throw AccountFailure("network")
                } finally { connection.disconnect() }
                val budget = ((deadline - System.nanoTime()) / 1_000_000L).coerceAtLeast(0)
                if (budget <= 0) break
                val step = attempt.coerceAtMost(3)
                attempt++
                delay(minOf(1500L * (1L shl step), 8000L, budget))
            }
            throw AccountFailure("server_starting")
        }
    }
    private suspend fun request(method: String, body: JSONObject? = null): JSONObject {
        val result = fetch(origin.trimEnd('/') + "/api/v1/me/data", getToken(), method, body)
        if (!result.optBoolean("conflict")) {
            val user = result.getJSONObject("user")
            if (expectedUser != null && user.getString("id") != expectedUser) throw AccountFailure("invalid_session")
        }
        return result
    }
    suspend fun initialize(guest: JSONObject): AccountData {
        val existing = request("GET")
        val result = if (!existing.isNull("sha") && existing.optString("sha").isNotBlank()) existing
            else request("POST", JSONObject().put("data", guest))
        if (result.optBoolean("conflict")) throw AccountFailure("concurrent_changes")
        val user = result.getJSONObject("user")
        return AccountData(AccountIdentity(user.getString("id"), user.optString("name"), user.getString("provider")), result.getJSONObject("data"), result.optBoolean("created"))
    }
    suspend fun read(): RemoteData {
        val result = request("GET")
        return RemoteData(result.getJSONObject("data"), result.optString("sha").takeUnless { result.isNull("sha") || it.isBlank() })
    }
    suspend fun write(data: JSONObject, sha: String?): Boolean {
        val result = request("PUT", JSONObject().put("data", data).put("sha", sha ?: JSONObject.NULL))
        return !result.optBoolean("conflict")
    }
}
