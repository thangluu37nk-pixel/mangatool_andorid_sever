package com.thangpht_lab.mangatool

import android.app.Activity
import android.view.WindowManager
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.List
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.flow.first

@Composable
fun ReaderScreen(work: Work, chapter: Chapter, store: ReadingStore, back: () -> Unit, open: (String) -> Unit) {
    var settings by remember { mutableStateOf(false) }
    var chapters by remember { mutableStateOf(false) }
    var comments by remember { mutableStateOf(false) }
    var revealed by remember { mutableIntStateOf(store.number("chat/${work.id}/${chapter.id}", 1).coerceIn(1, chapter.messages.size.coerceAtLeast(1))) }
    val scroll = rememberScrollState(store.number("offset/${work.id}/${chapter.id}"))
    val size = store.number("fontSize", 18).coerceIn(14, 28)
    val spacing = store.number("spacing", 8).coerceIn(4, 16)
    val dark = store.number("paper") == 2
    val background = when (store.number("paper")) { 1 -> Color.White; 2 -> Color(0xFF1B232A); else -> Color(0xFFF7F1E5) }
    val foreground = if (dark) Color(0xFFE4E8E4) else Ink
    val window = (LocalContext.current as? Activity)?.window
    val awake = store.flag("awake")
    DisposableEffect(awake) {
        if (awake) window?.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        onDispose { window?.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) }
    }
    LaunchedEffect(work.id, chapter.id) { store.visit(work.id, chapter.id) }
    val savedFraction = remember(work.id, chapter.id) { store.number("fraction/${work.id}/${chapter.id}", -1) }
    LaunchedEffect(scroll) {
        val max = snapshotFlow { scroll.maxValue }.first { it != Int.MAX_VALUE }
        if (savedFraction >= 0 && max > 0) scroll.scrollTo((max.toLong() * savedFraction.coerceIn(0, 10000) / 10000).toInt())
        snapshotFlow { scroll.value }.collect {
            store.put("offset/${work.id}/${chapter.id}", it)
            if (scroll.maxValue > 0 && scroll.maxValue != Int.MAX_VALUE) store.put("fraction/${work.id}/${chapter.id}", (it.toLong() * 10000 / scroll.maxValue).toInt())
        }
    }
    val horizontal = store.flag("horizontal") && work.format != "chat"
    val pages = if (work.format == "comic") chapter.images.size.coerceAtLeast(1) else chapter.paragraphs.size.coerceAtLeast(1)
    val pager = rememberPagerState(initialPage = store.number("page/${work.id}/${chapter.id}").coerceIn(0, pages - 1)) { pages }
    LaunchedEffect(pager) { snapshotFlow { pager.currentPage }.collect { store.put("page/${work.id}/${chapter.id}", it) } }
    Column(Modifier.fillMaxSize().background(background)) {
        Surface(color = background, contentColor = foreground) {
            PageHeader(chapter.title, back) { IconButton(onClick = { settings = true }) { Icon(Icons.Rounded.Tune, stringResource(R.string.reader_settings)) } }
        }
        if (horizontal) {
            HorizontalPager(pager, modifier = Modifier.weight(1f)) { index ->
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(22.dp)) {
                    if (work.format == "comic") Image(painterResource(artResource(chapter.images[index])), chapter.title, Modifier.fillMaxWidth(), contentScale = ContentScale.FillWidth)
                    else Text(chapter.paragraphs[index], color = foreground, fontFamily = FontFamily.Serif, fontSize = size.sp, lineHeight = (size + spacing).sp)
                }
            }
            Text(stringResource(R.string.page_number, pager.currentPage + 1, pages), Modifier.align(Alignment.CenterHorizontally), color = foreground, style = MaterialTheme.typography.labelSmall)
        } else {
            Column(Modifier.weight(1f).verticalScroll(scroll).padding(horizontal = if (work.format == "comic") 0.dp else 22.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
                if (work.format == "comic") {
                    chapter.images.forEach { image -> Image(painterResource(artResource(image)), chapter.title, Modifier.fillMaxWidth(), contentScale = ContentScale.FillWidth) }
                    chapter.captions.forEach { Text(it, Modifier.padding(horizontal = 22.dp), color = foreground, fontSize = size.sp, lineHeight = (size + spacing).sp) }
                }
                chapter.paragraphs.forEach { Text(it, fontFamily = FontFamily.Serif, color = foreground, fontSize = size.sp, lineHeight = (size + spacing).sp) }
                chapter.messages.take(revealed).forEachIndexed { index, message ->
                    Column(Modifier.fillMaxWidth(.86f).align(if (index % 2 == 0) Alignment.Start else Alignment.End)) {
                        Text(message.speaker, Modifier.padding(4.dp), color = if (dark) Color(0xFFB1CCC1) else Muted, style = MaterialTheme.typography.labelSmall)
                        Surface(shape = RoundedCornerShape(16.dp), color = if (index % 2 == 0) Color(0xFFE1EBE5) else Color(0xFFE5DDEB)) {
                            Text(message.text, Modifier.padding(14.dp), color = Ink, fontSize = size.sp, lineHeight = (size + spacing).sp)
                        }
                    }
                }
                if (work.format == "chat" && revealed < chapter.messages.size) OutlinedButton(onClick = { revealed++; store.put("chat/${work.id}/${chapter.id}", revealed) }, modifier = Modifier.fillMaxWidth()) { Text(stringResource(R.string.tap_to_continue)) }
                if (work.format != "chat" || revealed >= chapter.messages.size) Text(stringResource(if (chapter.nextId == null) R.string.end_of_work else R.string.chapter_end), Modifier.padding(22.dp), color = Muted, style = MaterialTheme.typography.labelMedium)
                Spacer(Modifier.height(12.dp))
            }
        }
        Surface(color = background, contentColor = foreground, shadowElevation = 3.dp) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceAround, verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = { chapters = true }) { Icon(Icons.AutoMirrored.Rounded.List, stringResource(R.string.chapters)) }
                IconButton(onClick = { comments = true }) { Icon(Icons.Rounded.ChatBubbleOutline, stringResource(R.string.comments)) }
                IconButton(onClick = { store.toggle("like/${work.id}/${chapter.id}") }) { Icon(if (store.flag("like/${work.id}/${chapter.id}")) Icons.Rounded.Favorite else Icons.Rounded.FavoriteBorder, stringResource(R.string.like)) }
                IconButton(onClick = { chapter.previousId?.let(open) }, enabled = chapter.previousId != null) { Icon(Icons.Rounded.ChevronLeft, stringResource(R.string.previous_chapter)) }
                IconButton(onClick = { chapter.nextId?.let(open) }, enabled = chapter.nextId != null) { Icon(Icons.Rounded.ChevronRight, stringResource(R.string.next_chapter)) }
            }
        }
    }
    if (settings) AlertDialog(onDismissRequest = { settings = false }, title = { Text(stringResource(R.string.reader_settings)) }, text = {
        Column(Modifier.verticalScroll(rememberScrollState())) {
            SettingStepper(R.string.font_size, size, { store.put("fontSize", (size - 1).coerceAtLeast(14)) }, { store.put("fontSize", (size + 1).coerceAtMost(28)) })
            SettingStepper(R.string.line_spacing, spacing, { store.put("spacing", (spacing - 2).coerceAtLeast(4)) }, { store.put("spacing", (spacing + 2).coerceAtMost(16)) })
            Text(stringResource(R.string.paper_color))
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf(R.string.cream, R.string.white, R.string.night).forEachIndexed { index, label -> FilterChip(store.number("paper") == index, { store.put("paper", index) }, label = { Text(stringResource(label)) }) }
            }
            if (work.format != "chat") Row(verticalAlignment = Alignment.CenterVertically) { Text(stringResource(R.string.horizontal_mode), Modifier.weight(1f)); Switch(store.flag("horizontal"), { store.toggle("horizontal") }) }
            Row(verticalAlignment = Alignment.CenterVertically) { Text(stringResource(R.string.keep_awake), Modifier.weight(1f)); Switch(awake, { store.toggle("awake") }) }
        }
    }, confirmButton = { TextButton(onClick = { settings = false }) { Text(stringResource(R.string.confirm)) } })
    if (chapters) AlertDialog(onDismissRequest = { chapters = false }, title = { Text(stringResource(R.string.chapters)) }, text = {
        Column(Modifier.verticalScroll(rememberScrollState())) { work.chapters.forEach { item -> TextButton(onClick = { chapters = false; open(item.id) }) { Text(item.title) } } }
    }, confirmButton = { TextButton(onClick = { chapters = false }) { Text(stringResource(R.string.cancel)) } })
    if (comments) CommentsDialog("chapter/${work.id}/${chapter.id}", store) { comments = false }
}

@Composable
private fun SettingStepper(label: Int, value: Int, decrease: () -> Unit, increase: () -> Unit) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Text(stringResource(label), Modifier.weight(1f))
        IconButton(onClick = decrease) { Icon(Icons.Rounded.Remove, stringResource(R.string.decrease)) }
        Text(value.toString())
        IconButton(onClick = increase) { Icon(Icons.Rounded.Add, stringResource(R.string.increase)) }
    }
}
