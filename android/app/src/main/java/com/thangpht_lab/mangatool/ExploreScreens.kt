package com.thangpht_lab.mangatool

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.MenuBook
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun HomeScreen(works: List<Work>, store: ReadingStore, open: (Work) -> Unit, search: () -> Unit, ranking: () -> Unit, genres: () -> Unit, notifications: () -> Unit, appConfig: org.json.JSONObject? = null) {
    var selected by remember { mutableStateOf("all") }
    val visible = works.filter { selected == "all" || it.format == selected }
    LazyColumn(contentPadding = PaddingValues(bottom = 24.dp)) {
        item {
            Row(Modifier.padding(horizontal = 22.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(stringResource(R.string.app_name), Modifier.weight(1f), style = MaterialTheme.typography.headlineSmall, fontFamily = FontFamily.Serif, fontWeight = FontWeight.Bold)
                IconButton(onClick = notifications) { Icon(Icons.Rounded.NotificationsNone, stringResource(R.string.notifications)) }
            }
            Surface(onClick = search, modifier = Modifier.padding(horizontal = 22.dp).fillMaxWidth(), shape = RoundedCornerShape(14.dp), color = Color(0xFFEDF0ED)) {
                Row(Modifier.padding(14.dp), horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Rounded.Search, null, tint = Muted, modifier = Modifier.size(19.dp))
                    Text(stringResource(R.string.search_placeholder), style = MaterialTheme.typography.bodySmall, color = Muted)
                }
            }
            Row(Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 22.dp, vertical = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("all" to R.string.recommended, "comic" to R.string.comic, "novel" to R.string.novel, "chat" to R.string.chat).forEach { (value, label) ->
                    FilterChip(selected = selected == value, onClick = { selected = value }, label = { Text(stringResource(label)) })
                }
            }
        }
        item {
            val banners = appConfig?.optJSONArray("banners")
            val featuredId = banners?.optJSONObject(0)?.optString("workId")
            val featured = visible.find { it.id == featuredId } ?: visible.firstOrNull() ?: return@item
            Box(Modifier.padding(horizontal = 22.dp).fillMaxWidth().height(205.dp).clip(RoundedCornerShape(22.dp)).clickable { open(featured) }) {
                RemoteArt(banners?.optJSONObject(0)?.takeIf { featured.id == featuredId }?.optString("image") ?: featured.cover, featured.title, Modifier.fillMaxSize())
                Box(Modifier.fillMaxSize().background(Brush.horizontalGradient(listOf(Color(0xF0192938), Color(0xA0192938), Color.Transparent))))
                Column(Modifier.width(230.dp).padding(20.dp).align(Alignment.CenterStart), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(stringResource(R.string.today_pick), color = Color(0xFFE8C991), fontSize = 10.sp, letterSpacing = 1.5.sp)
                    Text(featured.title, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold, color = Color.White, fontFamily = FontFamily.Serif)
                    Text(featured.synopsis, maxLines = 2, color = Color(0xFFDBDFE4), style = MaterialTheme.typography.bodySmall)
                    Text(stringResource(R.string.start_reading) + "  →", color = Color.White, style = MaterialTheme.typography.labelMedium)
                }
            }
            Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 14.dp), horizontalArrangement = Arrangement.SpaceAround) {
                IconAction(Icons.Rounded.AutoStories, stringResource(R.string.comic)) { selected = "comic" }
                IconAction(Icons.AutoMirrored.Rounded.MenuBook, stringResource(R.string.novel)) { selected = "novel" }
                IconAction(Icons.Rounded.ChatBubbleOutline, stringResource(R.string.chat)) { selected = "chat" }
                IconAction(Icons.Rounded.Leaderboard, stringResource(R.string.ranking), ranking)
            }
        }
        val history = store.list("history").mapNotNull { id -> works.find { it.id == id } }
        if (history.isNotEmpty()) item {
            Column(Modifier.padding(horizontal = 22.dp)) {
                SectionTitle(stringResource(R.string.continue_reading))
                history.take(1).forEach { work ->
                    Surface(onClick = { open(work) }, color = Color(0xFFEAF0E9), shape = RoundedCornerShape(16.dp)) {
                        Row(Modifier.fillMaxWidth().padding(12.dp), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                            Cover(work, Modifier.size(44.dp, 60.dp))
                            Column(Modifier.weight(1f)) {
                                Text(work.title, style = MaterialTheme.typography.titleSmall)
                                Text(work.chapters.find { it.id == store.text(work.id) }?.title.orEmpty(), color = Muted, style = MaterialTheme.typography.bodySmall)
                            }
                            Icon(Icons.Rounded.PlayCircleOutline, null, tint = Teal)
                        }
                    }
                }
            }
        }
        item { Column(Modifier.padding(horizontal = 22.dp)) { SectionTitle(stringResource(R.string.recommended), genres) } }
        item { LazyRow(contentPadding = PaddingValues(horizontal = 22.dp), horizontalArrangement = Arrangement.spacedBy(14.dp)) { items(visible, key = { it.id }) { work -> BookTile(work) { open(work) } } } }
        item { Column(Modifier.padding(horizontal = 22.dp)) { SectionTitle(stringResource(R.string.hot_now), ranking) } }
        items(visible.sortedByDescending { it.reads }.take(3), key = { "popular/${it.id}" }) { work ->
            Box(Modifier.padding(horizontal = 22.dp)) { BookRow(work, { open(work) }) }
        }
    }
}

@Composable
fun GenresScreen(works: List<Work>, store: ReadingStore, search: () -> Unit, appConfig: org.json.JSONObject? = null, open: (Work) -> Unit) {
    var format by remember { mutableStateOf("all") }
    var tag by remember { mutableStateOf("") }
    var status by remember { mutableIntStateOf(0) }
    var sort by remember { mutableIntStateOf(0) }
    var unread by remember { mutableStateOf(false) }
    val filtered = works.filter {
        (format == "all" || it.format == format) && (tag.isEmpty() || tag in it.tags) &&
            (status == 0 || it.complete == (status == 2)) && (!unread || store.text(it.id).isEmpty())
    }
    val visible = when (sort) { 1 -> filtered.sortedByDescending { it.rating }; 2 -> filtered.sortedBy { it.title }; else -> filtered.sortedByDescending { it.reads } }
    LazyColumn(contentPadding = PaddingValues(22.dp, 8.dp, 22.dp, 24.dp)) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(stringResource(R.string.classify), Modifier.weight(1f), style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
                IconButton(onClick = search) { Icon(Icons.Rounded.Search, stringResource(R.string.search)) }
            }
            FormatFilters(format) { format = it }
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                (listOf("") + (appConfig?.optJSONArray("categories")?.let { array -> (0 until array.length()).map { array.getJSONObject(it).getString("name") } } ?: works.flatMap { it.tags }.distinct())).forEach { value ->
                    FilterChip(tag == value, { tag = value }, label = { Text(value.ifEmpty { stringResource(R.string.all) }) })
                }
            }
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(R.string.all, R.string.ongoing, R.string.complete).forEachIndexed { index, label ->
                    FilterChip(status == index, { status = index }, label = { Text(stringResource(label)) })
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Checkbox(unread, { unread = it })
                Text(stringResource(R.string.unread_only), Modifier.weight(1f), style = MaterialTheme.typography.bodySmall)
                var expanded by remember { mutableStateOf(false) }
                Box {
                    TextButton(onClick = { expanded = true }) { Text(stringResource(R.string.sort)); Icon(Icons.Rounded.ExpandMore, null, Modifier.size(18.dp)) }
                    DropdownMenu(expanded, { expanded = false }) {
                        listOf(R.string.sort_popular, R.string.sort_rating, R.string.sort_title).forEachIndexed { index, label ->
                            DropdownMenuItem(text = { Text(stringResource(label)) }, onClick = { sort = index; expanded = false })
                        }
                    }
                }
            }
        }
        if (visible.isEmpty()) item { EmptyState(R.string.no_results) }
        items(visible, key = { it.id }) { work -> BookRow(work, { open(work) }) }
    }
}

@Composable
fun FormatFilters(selected: String, change: (String) -> Unit) {
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        listOf("all" to R.string.all, "comic" to R.string.comic, "novel" to R.string.novel, "chat" to R.string.chat).forEach { (value, label) ->
            FilterChip(selected == value, { change(value) }, label = { Text(stringResource(label)) })
        }
    }
}

@Composable
fun SearchScreen(works: List<Work>, store: ReadingStore, back: () -> Unit, open: (Work) -> Unit) {
    var query by remember { mutableStateOf("") }
    var submitted by remember { mutableStateOf("") }
    var format by remember { mutableStateOf("all") }
    val terms = normalized(submitted).split(Regex("\\s+")).filter { it.isNotBlank() }
    val results = works.filter { work -> (format == "all" || work.format == format) && terms.all { it in normalized("${work.title} ${work.author} ${work.tags.joinToString(" ")}") } }
    Column(Modifier.padding(horizontal = 22.dp)) {
        PageHeader(stringResource(R.string.search), back)
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(query, { query = it }, Modifier.weight(1f), placeholder = { Text(stringResource(R.string.search_placeholder), style = MaterialTheme.typography.bodySmall) }, singleLine = true, shape = RoundedCornerShape(14.dp))
            Button(onClick = { submitted = query.trim(); store.searched(submitted) }, contentPadding = PaddingValues(horizontal = 12.dp)) { Icon(Icons.Rounded.Search, stringResource(R.string.search)) }
        }
        if (submitted.isNotEmpty()) {
            FormatFilters(format) { format = it }
            LazyColumn { if (results.isEmpty()) item { EmptyState(R.string.no_results) }; items(results, key = { it.id }) { work -> BookRow(work, { open(work) }) } }
        } else {
            SectionTitle(stringResource(R.string.search_history)) { store.put("searches", "[]") }
            Column {
                store.list("searches").take(5).forEach { value -> TextButton(onClick = { query = value; submitted = value; store.searched(value) }) { Icon(Icons.Rounded.History, null, Modifier.size(18.dp)); Spacer(Modifier.width(10.dp)); Text(value) } }
            }
            SectionTitle(stringResource(R.string.search_suggestions))
            works.take(3).forEach { work -> BookRow(work, { store.searched(work.title); open(work) }) }
        }
    }
}

@Composable
fun RankingScreen(works: List<Work>, back: () -> Unit, open: (Work) -> Unit) {
    var format by remember { mutableStateOf("all") }
    LazyColumn(contentPadding = PaddingValues(horizontal = 22.dp)) {
        item { PageHeader(stringResource(R.string.ranking), back); FormatFilters(format) { format = it } }
        itemsIndexed(works.filter { format == "all" || it.format == format }.sortedByDescending { it.reads }, key = { _, it -> it.id }) { index, work ->
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                Text("${index + 1}".padStart(2, '0'), color = if (index < 3) Teal else Muted, style = MaterialTheme.typography.headlineSmall, fontFamily = FontFamily.Serif)
                Box(Modifier.weight(1f)) { BookRow(work, { open(work) }) }
            }
        }
    }
}

@Composable
fun FollowScreen(works: List<Work>, store: ReadingStore, discover: () -> Unit, open: (Work) -> Unit) {
    val authors = works.map { it.author }.distinct().filter { store.flag("author/$it") }
    LazyColumn(contentPadding = PaddingValues(22.dp)) {
        item { SectionTitle(stringResource(R.string.following)); Text(stringResource(R.string.author_feed), color = Muted); Spacer(Modifier.height(18.dp)) }
        if (authors.isEmpty()) item {
            EmptyState(R.string.empty_follow)
            Button(onClick = discover) { Text(stringResource(R.string.discover_authors)) }
        }
        authors.forEach { author ->
            item { Text(author, Modifier.padding(top = 18.dp), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold) }
            items(works.filter { it.author == author }, key = { it.id }) { work -> BookRow(work, { open(work) }) }
        }
    }
}
