package com.thangpht_lab.mangatool

import android.content.Context
import java.net.HttpURLConnection
import java.net.URI
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext

suspend fun publicArt(context: Context, source: String): ByteArray? = withContext(Dispatchers.IO) {
    if (!source.startsWith("https://")) return@withContext null
    val directory = java.io.File(context.filesDir, "public-art").apply { mkdirs() }
    val hash = java.security.MessageDigest.getInstance("SHA-256").digest(source.toByteArray()).joinToString("") { "%02x".format(it) }
    val cached = java.io.File(directory, "$hash.image")
    if (cached.isFile) return@withContext cached.readBytes()
    val connection = URI.create(source).toURL().openConnection() as HttpURLConnection
    try {
        connection.connectTimeout = 8000; connection.readTimeout = 8000; connection.instanceFollowRedirects = false
        check(connection.responseCode == 200)
        val output = java.io.ByteArrayOutputStream()
        connection.inputStream.use { stream -> val buffer = ByteArray(8192); while (true) { val length = stream.read(buffer); if (length < 0) break; check(output.size() + length <= 8 * 1024 * 1024); output.write(buffer, 0, length); coroutineContext.ensureActive() } }
        val bytes = output.toByteArray()
        val bounds = android.graphics.BitmapFactory.Options().apply { inJustDecodeBounds = true }
        android.graphics.BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
        check(bounds.outWidth > 0 && bounds.outHeight > 0)
        coroutineContext.ensureActive()
        val temporary = java.io.File.createTempFile("image-", ".tmp", directory)
        try { temporary.writeBytes(bytes); check(temporary.renameTo(cached)) } finally { temporary.delete() }
        bytes
    } finally { connection.disconnect() }
}
