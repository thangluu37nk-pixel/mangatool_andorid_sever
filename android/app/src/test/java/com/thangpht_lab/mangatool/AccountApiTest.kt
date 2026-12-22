package com.thangpht_lab.mangatool

import com.sun.net.httpserver.HttpServer
import com.sun.net.httpserver.HttpExchange
import java.net.InetSocketAddress
import java.util.concurrent.atomic.AtomicInteger
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

class AccountApiTest {
    private fun HttpExchange.reply(status: Int, text: String) {
        val bytes = text.toByteArray(Charsets.UTF_8)
        sendResponseHeaders(status, bytes.size.toLong())
        responseBody.use { it.write(bytes) }
    }
    private fun server(handler: (HttpExchange) -> Unit, block: (String) -> Unit) {
        val server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        server.createContext("/") { handler(it) }
        server.start()
        try { block("http://127.0.0.1:${server.address.port}") } finally { server.stop(0) }
    }
    @Test fun aSleepingProxyIsRetriedUntilJsonIsAvailable() {
        val calls = AtomicInteger()
        server({ request -> if (calls.incrementAndGet() == 1) request.reply(503, "<html>Starting</html>") else request.reply(200, """{"ready":true}""") }) { origin ->
            runBlocking { assertTrue(AccountApi.configuration(origin).getBoolean("ready")) }
            assertEquals(2, calls.get())
        }
    }
    @Test fun anApiConfigurationErrorIsNotRetried() {
        val calls = AtomicInteger()
        server({ request -> calls.incrementAndGet(); request.reply(503, """{"error":"storage_not_configured"}""") }) { origin ->
            try { runBlocking { AccountApi.configuration(origin) }; fail("Expected configuration error") }
            catch (failure: AccountFailure) { assertEquals("storage_not_configured", failure.code) }
            assertEquals(1, calls.get())
        }
    }
    @Test fun writesAreNeverReplayedAfterAProxyFailure() {
        val calls = AtomicInteger()
        server({ request -> calls.incrementAndGet(); request.requestBody.use { it.readBytes() }; request.reply(503, "<html>Unavailable</html>") }) { origin ->
            try { runBlocking { AccountApi(origin) { "synthetic-session" }.write(JSONObject(), "old-sha") }; fail("Expected server error") }
            catch (_: AccountFailure) { }
            assertEquals(1, calls.get())
        }
    }
    @Test fun expiredSessionsFailImmediately() {
        val calls = AtomicInteger()
        server({ request -> calls.incrementAndGet(); request.reply(401, """{"error":"invalid_session"}""") }) { origin ->
            try { runBlocking { AccountApi.configuration(origin) }; fail("Expected authentication error") }
            catch (failure: AccountFailure) { assertEquals("invalid_session", failure.code) }
            assertEquals(1, calls.get())
        }
    }
}
