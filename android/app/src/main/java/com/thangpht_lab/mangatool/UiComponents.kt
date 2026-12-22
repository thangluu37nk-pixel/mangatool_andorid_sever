package com.thangpht_lab.mangatool

import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CancellationException
import java.text.Normalizer

val Ink = Color(0xFF222D3B)
val Teal = Color(0xFF176B65)
val Muted = Color(0xFF76818C)
val Paper = Color(0xFFF9FAF7)

fun formatLabel(format: String) = when (format) { "comic" -> R.string.comic; "chat" -> R.string.chat; else -> R.string.novel }
fun normalized(text: String) = Normalizer.normalize(text, Normalizer.Form.NFD).replace(Regex("\\p{M}"), "").lowercase().replace('đ', 'd')
fun artResource(name: String) = if (name == "stars") R.drawable.stars else R.drawable.rain

@Composable
fun Cover(work: Work, modifier: Modifier = Modifier) {
    RemoteArt(work.cover, work.title, modifier.clip(RoundedCornerShape(12.dp)))
}

private val artCache = object : android.util.LruCache<String, android.graphics.Bitmap>(12 * 1024 * 1024) {
    override fun sizeOf(key: String, value: android.graphics.Bitmap): Int = value.byteCount
}
@Composable
fun RemoteArt(source: String, description: String?, modifier: Modifier = Modifier, scale: ContentScale = ContentScale.Crop) {
    val context = androidx.compose.ui.platform.LocalContext.current
    val bitmap by produceState<android.graphics.Bitmap?>(artCache.get(source), source) {
        if (!source.startsWith("https://") || value != null) return@produceState
        value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
            try {
                val bytes = publicArt(context, source) ?: return@withContext null
                val bounds = android.graphics.BitmapFactory.Options().apply { inJustDecodeBounds = true }
                android.graphics.BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
                check(bounds.outWidth > 0 && bounds.outHeight > 0)
                val options = android.graphics.BitmapFactory.Options().apply { inSampleSize = 1; while (maxOf(bounds.outWidth, bounds.outHeight) / inSampleSize > 1800) inSampleSize *= 2 }
                android.graphics.BitmapFactory.decodeByteArray(bytes, 0, bytes.size, options)?.also { artCache.put(source, it) }
            } catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { null }
        }
    }
    if (bitmap != null) Image(bitmap!!.asImageBitmap(), description, modifier, contentScale = scale)
    else Image(painterResource(artResource(source)), description, modifier, contentScale = scale)
}

@Composable
fun SectionTitle(title: String, onMore: (() -> Unit)? = null) {
    Row(Modifier.fillMaxWidth().padding(vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(title, Modifier.weight(1f), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        if (onMore != null) TextButton(onClick = onMore, contentPadding = PaddingValues(horizontal = 0.dp)) {
            Text(stringResource(R.string.see_all), style = MaterialTheme.typography.labelMedium)
            Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, null, Modifier.size(16.dp))
        }
    }
}

@Composable
fun PageHeader(title: String, back: () -> Unit, action: (@Composable () -> Unit)? = null) {
    Row(Modifier.fillMaxWidth().heightIn(min = 56.dp), verticalAlignment = Alignment.CenterVertically) {
        IconButton(onClick = back) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, stringResource(R.string.back)) }
        Text(title, Modifier.weight(1f), style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
        action?.invoke()
    }
}

@Composable
fun EmptyState(message: Int, modifier: Modifier = Modifier) {
    Box(modifier.fillMaxWidth().padding(28.dp), contentAlignment = Alignment.Center) {
        Text(stringResource(message), color = Muted, style = MaterialTheme.typography.bodyMedium)
    }
}

@Composable
fun BookTile(work: Work, onOpen: () -> Unit) {
    Column(Modifier.width(126.dp).clickable(onClick = onOpen)) {
        Box {
            Cover(work, Modifier.fillMaxWidth().height(175.dp))
            Surface(Modifier.padding(7.dp).align(Alignment.BottomStart), color = Color.White.copy(alpha = .94f), shape = RoundedCornerShape(5.dp)) {
                Text(stringResource(formatLabel(work.format)), Modifier.padding(horizontal = 6.dp, vertical = 3.dp), style = MaterialTheme.typography.labelSmall)
            }
        }
        Text(work.title, Modifier.padding(top = 8.dp), fontWeight = FontWeight.SemiBold, maxLines = 2, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.bodyMedium)
        Text(work.author, Modifier.padding(top = 3.dp), color = Muted, style = MaterialTheme.typography.labelSmall)
    }
}

@Composable
fun BookRow(work: Work, onOpen: () -> Unit, trailing: (@Composable () -> Unit)? = null) {
    Row(Modifier.fillMaxWidth().clickable(onClick = onOpen).padding(vertical = 10.dp), horizontalArrangement = Arrangement.spacedBy(14.dp)) {
        Cover(work, Modifier.width(76.dp).height(105.dp))
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
            Text(work.title, style = MaterialTheme.typography.titleSmall, maxLines = 2, overflow = TextOverflow.Ellipsis)
            Text(work.author, color = Muted, style = MaterialTheme.typography.labelMedium)
            Text(work.synopsis, color = Muted, maxLines = 2, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.bodySmall)
            Text("★ ${work.rating}  ·  ${stringResource(formatLabel(work.format))}", color = Teal, style = MaterialTheme.typography.labelSmall)
        }
        trailing?.invoke()
    }
}

@Composable
fun IconAction(icon: ImageVector, label: String, onClick: () -> Unit) {
    Column(Modifier.widthIn(min = 58.dp).clickable(onClick = onClick).padding(vertical = 8.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Icon(icon, label, Modifier.size(24.dp), tint = Teal)
        Text(label, style = MaterialTheme.typography.labelSmall, maxLines = 1)
    }
}

private sealed interface LoadState<out T> {
    data object Loading : LoadState<Nothing>
    data object Error : LoadState<Nothing>
    data class Ready<T>(val value: T) : LoadState<T>
}

@Composable
fun <T> Loaded(request: String, load: suspend () -> T, render: @Composable (T) -> Unit) {
    key(request) {
        var retry by remember { mutableIntStateOf(0) }
        val result by produceState<LoadState<T>>(LoadState.Loading, retry) {
            value = LoadState.Loading
            value = try { LoadState.Ready(load()) }
            catch (cancelled: CancellationException) { throw cancelled }
            catch (_: Exception) { LoadState.Error }
        }
        when (val state = result) {
            LoadState.Loading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { CircularProgressIndicator() }
            LoadState.Error -> Column(Modifier.fillMaxWidth().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(stringResource(R.string.load_failed))
                Button(onClick = { retry++ }) { Text(stringResource(R.string.retry)) }
            }
            is LoadState.Ready -> render(state.value)
        }
    }
}
