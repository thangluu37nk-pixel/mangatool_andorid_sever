package com.thangpht_lab.mangatool

import android.content.Intent
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable
fun DetailScreen(work: Work, catalog: Catalog, store: ReadingStore, sync: AccountSync, back: () -> Unit, read: (String) -> Unit) {
    val context = LocalContext.current
    val shareText = stringResource(R.string.share_work, work.title)
    val shareLabel = stringResource(R.string.share)
    val scope = rememberCoroutineScope()
    var downloading by remember { mutableStateOf(false) }
    var completed by remember { mutableIntStateOf(0) }
    var failed by remember { mutableStateOf(false) }
    var comments by remember { mutableStateOf(false) }
    var rating by remember { mutableStateOf(false) }
    var reporting by remember { mutableStateOf(false) }
    val savedChapter = store.text(work.id)
    val resume = work.chapters.find { it.id == savedChapter } ?: work.chapters.firstOrNull()
    Scaffold(bottomBar = {
        Surface(shadowElevation = 8.dp) {
            Row(Modifier.padding(16.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                FilledTonalIconButton(onClick = { store.toggle("saved/${work.id}") }) {
                    Icon(if (store.flag("saved/${work.id}")) Icons.Rounded.Bookmark else Icons.Rounded.BookmarkBorder, stringResource(R.string.save))
                }
                Button(onClick = { resume?.let { read(it.id) } }, enabled = resume != null, modifier = Modifier.weight(1f)) {
                    Text(stringResource(if (savedChapter.isEmpty()) R.string.start_reading else R.string.continue_reading))
                }
            }
        }
    }) { inset ->
        LazyColumn(Modifier.padding(inset), contentPadding = PaddingValues(bottom = 20.dp)) {
            item {
                PageHeader(work.title, back) {
                    IconButton(onClick = { context.startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, shareText), shareLabel)) }) { Icon(Icons.Rounded.Share, stringResource(R.string.share)) }
                }
                Row(Modifier.padding(22.dp, 14.dp), horizontalArrangement = Arrangement.spacedBy(20.dp)) {
                    Cover(work, Modifier.size(120.dp, 175.dp))
                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text(stringResource(formatLabel(work.format)), color = Teal, style = MaterialTheme.typography.labelMedium)
                        Text(work.title, style = MaterialTheme.typography.headlineSmall, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold)
                        Text(work.author, color = Muted, style = MaterialTheme.typography.bodyMedium)
                        Text(stringResource(if (work.complete) R.string.complete else R.string.ongoing), color = Teal, style = MaterialTheme.typography.labelMedium)
                    }
                }
                Row(Modifier.fillMaxWidth().padding(22.dp, 12.dp), horizontalArrangement = Arrangement.SpaceAround) {
                    DetailStat("★ ${store.number("rating/${work.id}").takeIf { it > 0 } ?: work.rating}", stringResource(R.string.rating)) { rating = true }
                    DetailStat(java.text.NumberFormat.getInstance().format(work.reads), stringResource(R.string.read_count)) {}
                    DetailStat(work.chapters.size.toString(), stringResource(R.string.chapters)) {}
                }
                Column(Modifier.padding(horizontal = 22.dp)) {
                    Text(work.tags.joinToString("   ·   "), color = Teal, style = MaterialTheme.typography.labelMedium)
                    SectionTitle(stringResource(R.string.about_story))
                    Text(work.synopsis, color = Muted, style = MaterialTheme.typography.bodyMedium)
                    Row(Modifier.fillMaxWidth().padding(vertical = 16.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                        OutlinedButton(onClick = { store.toggle("author/${work.author}") }) {
                            Text(stringResource(if (store.flag("author/${work.author}")) R.string.unfollow_author else R.string.follow_author), style = MaterialTheme.typography.labelSmall)
                        }
                        IconButton(onClick = { comments = true }) { Icon(Icons.Rounded.ChatBubbleOutline, stringResource(R.string.comments)) }
                        IconButton(onClick = { reporting = true }) { Icon(Icons.Rounded.Flag, "Báo cáo nội dung") }
                        IconButton(enabled = !downloading, onClick = {
                            scope.launch {
                                downloading = true; failed = false; completed = 0
                                try {
                                    catalog.download(work.id, work.chapters) { completed = it }
                                    store.put("download/${work.id}", work.chapters.size)
                                } catch (cancelled: CancellationException) { throw cancelled }
                                catch (_: Exception) { failed = true }
                                finally { downloading = false }
                            }
                        }) { Icon(Icons.Rounded.Download, stringResource(R.string.download)) }
                    }
                    if (downloading) { LinearProgressIndicator(modifier = Modifier.fillMaxWidth()); Text(stringResource(R.string.download_progress, completed, work.chapters.size), style = MaterialTheme.typography.labelMedium) }
                    if (failed) Text(stringResource(R.string.download_failed), color = MaterialTheme.colorScheme.error)
                    if (!downloading && store.number("download/${work.id}") > 0) Text(stringResource(R.string.download_ready, store.number("download/${work.id}")), color = Teal, style = MaterialTheme.typography.labelMedium)
                    SectionTitle(stringResource(R.string.chapter_count, work.chapters.size))
                }
            }
            items(work.chapters, key = { it.id }) { chapter ->
                Row(Modifier.fillMaxWidth().clickable { read(chapter.id) }.padding(22.dp, 17.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(chapter.title, Modifier.weight(1f), color = if (chapter.id == savedChapter) Teal else Ink, style = MaterialTheme.typography.bodyMedium)
                    if (chapter.id == savedChapter) Icon(Icons.Rounded.PlayArrow, null, Modifier.size(18.dp), tint = Teal)
                    else Icon(Icons.Rounded.ChevronRight, null, Modifier.size(18.dp), tint = Muted)
                }
                HorizontalDivider(Modifier.padding(horizontal = 22.dp), color = Color(0xFFE8EBE7))
            }
        }
    }
    if (comments) CommentsDialog("work/${work.id}", store, sync = sync) { comments = false }
    if (reporting) ReportDialog("work/${work.id}", sync) { reporting = false }
    if (rating) AlertDialog(onDismissRequest = { rating = false }, title = { Text(stringResource(R.string.rating)) }, text = {
        Row { (1..5).forEach { stars -> IconButton(onClick = { store.put("rating/${work.id}", stars); rating = false }) { Icon(Icons.Rounded.Star, "$stars", tint = Teal) } } }
    }, confirmButton = { TextButton(onClick = { rating = false }) { Text(stringResource(R.string.cancel)) } })
}

@Composable
private fun DetailStat(value: String, label: String, click: () -> Unit) {
    Column(Modifier.clickable(onClick = click).padding(4.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
        Text(label, color = Muted, style = MaterialTheme.typography.labelSmall)
    }
}

@Composable
fun LibraryScreen(works: List<Work>, store: ReadingStore, back: () -> Unit, open: (Work) -> Unit) {
    var tab by remember { mutableIntStateOf(0) }
    var deleteWork by remember { mutableStateOf<Work?>(null) }
    val history = store.list("history")
    val visible = when (tab) {
        0 -> history.mapNotNull { id -> works.find { it.id == id } }
        1 -> works.filter { store.flag("saved/${it.id}") }
        else -> works.filter { store.number("download/${it.id}") > 0 }
    }
    Column(Modifier.padding(horizontal = 22.dp)) {
        PageHeader(stringResource(R.string.library), back)
        PrimaryTabRow(tab) {
            listOf(R.string.history, R.string.saved, R.string.downloaded).forEachIndexed { index, label ->
                Tab(tab == index, { tab = index }, text = { Text(stringResource(label)) })
            }
        }
        if (visible.isEmpty()) EmptyState(when (tab) { 1 -> R.string.empty_saved; 2 -> R.string.empty_downloads; else -> R.string.no_history })
        LazyColumn {
            items(visible, key = { it.id }) { work ->
                BookRow(work, { open(work) }) {
                    if (tab == 2) IconButton(onClick = { deleteWork = work }) { Icon(Icons.Rounded.DeleteOutline, stringResource(R.string.clear_download)) }
                    if (tab == 1) IconButton(onClick = { store.toggle("saved/${work.id}") }) { Icon(Icons.Rounded.Bookmark, stringResource(R.string.unsave), tint = Teal) }
                }
            }
        }
    }
    deleteWork?.let { work -> AlertDialog(onDismissRequest = { deleteWork = null }, title = { Text(stringResource(R.string.delete_confirm)) }, confirmButton = { TextButton(onClick = { store.removeDownload(work); deleteWork = null }) { Text(stringResource(R.string.delete)) } }, dismissButton = { TextButton(onClick = { deleteWork = null }) { Text(stringResource(R.string.cancel)) } }) }
}

@Composable
fun NotificationsScreen(works: List<Work>, store: ReadingStore, appConfig: org.json.JSONObject?, back: () -> Unit, open: (Work) -> Unit) {
    LazyColumn(contentPadding = PaddingValues(22.dp)) {
        item { PageHeader(stringResource(R.string.notifications), back) }
        val notices = appConfig?.optJSONArray("announcements")
        if (notices != null) items(notices.length()) { index -> val notice = notices.getJSONObject(index); Card(Modifier.fillMaxWidth().padding(vertical = 8.dp)) { Column(Modifier.padding(18.dp)) { Text(notice.getString("title"), style = MaterialTheme.typography.titleMedium); Text(notice.getString("body"), Modifier.padding(top = 8.dp), color = Muted) } } }
        val followed = works.filter { store.flag("author/${it.author}") }
        items(followed, key = { it.id }) { work -> BookRow(work, { open(work) }) }
        if (followed.isEmpty()) item { EmptyState(R.string.empty_notifications) }
    }
}
