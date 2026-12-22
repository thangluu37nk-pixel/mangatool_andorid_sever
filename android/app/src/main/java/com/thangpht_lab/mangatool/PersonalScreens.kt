package com.thangpht_lab.mangatool

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch

@Composable
fun ProfileScreen(works: List<Work>, store: ReadingStore, sync: AccountSync, navigate: (String) -> Unit) {
    var login by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    if (login) LoginDialog(sync) { login = false }
    LazyColumn(contentPadding = PaddingValues(22.dp)) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(stringResource(R.string.profile), Modifier.weight(1f), style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
                IconButton(onClick = { navigate("settings") }) { Icon(Icons.Rounded.Settings, stringResource(R.string.settings)) }
            }
            Row(Modifier.padding(vertical = 24.dp), horizontalArrangement = Arrangement.spacedBy(16.dp), verticalAlignment = Alignment.CenterVertically) {
                Surface(shape = CircleShape, color = Teal) { Box(Modifier.size(64.dp), contentAlignment = Alignment.Center) { Icon(Icons.Rounded.PersonOutline, null, tint = androidx.compose.ui.graphics.Color.White, modifier = Modifier.size(34.dp)) } }
                Column {
                    Text(store.text("name", stringResource(R.string.guest_name)), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    TextButton(onClick = { navigate("profile") }, contentPadding = PaddingValues(0.dp)) { Text(stringResource(R.string.edit_profile)) }
                }
            }
            if (sync.identity == null) Button(onClick = { login = true }) { Text(stringResource(R.string.cloud_connect)) }
            else Row {
                Text(sync.identity!!.name, Modifier.weight(1f), color = Muted)
                TextButton(onClick = { scope.launch { sync.signOut() } }, enabled = !sync.busy) { Text(stringResource(R.string.cloud_signout)) }
            }
            Text(stringResource(R.string.profile_subtitle), color = Muted)
            Spacer(Modifier.height(22.dp))
            Surface(shape = androidx.compose.foundation.shape.RoundedCornerShape(18.dp), color = MaterialTheme.colorScheme.surfaceVariant) {
                Row(Modifier.fillMaxWidth().padding(18.dp), horizontalArrangement = Arrangement.SpaceAround) {
                    ProfileNumber(store.list("history").size, R.string.history) { navigate("library") }
                    ProfileNumber(works.count { store.flag("saved/${it.id}") }, R.string.saved) { navigate("library") }
                    ProfileNumber(store.entries("drafts").size, R.string.my_drafts) { navigate("drafts") }
                }
            }
            Spacer(Modifier.height(24.dp))
            SectionTitle(stringResource(R.string.library)) { navigate("library") }
            Text(stringResource(R.string.offline_notice), color = Muted, style = MaterialTheme.typography.bodySmall)
            ProfileLink(R.string.library, Icons.Rounded.Bookmarks) { navigate("library") }
            ProfileLink(R.string.writing, Icons.Rounded.EditNote) { navigate("drafts") }
            ProfileLink(R.string.notifications, Icons.Rounded.NotificationsNone) { navigate("notifications") }
            ProfileLink(R.string.settings, Icons.Rounded.Tune) { navigate("settings") }
            Text(stringResource(if (sync.identity == null) R.string.no_account else R.string.cloud_connected), Modifier.padding(top = 20.dp), style = MaterialTheme.typography.bodySmall, color = Muted)
        }
    }
}

@Composable
private fun ProfileNumber(count: Int, label: Int, click: () -> Unit) {
    Column(Modifier.clickable(onClick = click), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(count.toString(), style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Text(stringResource(label), style = MaterialTheme.typography.labelSmall, color = Muted)
    }
}

@Composable
private fun ProfileLink(label: Int, icon: androidx.compose.ui.graphics.vector.ImageVector, click: () -> Unit) {
    Row(Modifier.fillMaxWidth().clickable(onClick = click).padding(vertical = 18.dp), horizontalArrangement = Arrangement.spacedBy(14.dp), verticalAlignment = Alignment.CenterVertically) {
        Icon(icon, null, tint = Teal)
        Text(stringResource(label), Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium)
        Icon(Icons.Rounded.ChevronRight, null, tint = Muted)
    }
    HorizontalDivider(color = MaterialTheme.colorScheme.surfaceVariant)
}

@Composable
fun EditProfileScreen(store: ReadingStore, back: () -> Unit) {
    var name by remember { mutableStateOf(store.text("name")) }
    Column(Modifier.padding(horizontal = 22.dp)) {
        PageHeader(stringResource(R.string.local_profile), back)
        Spacer(Modifier.height(20.dp))
        OutlinedTextField(name, { name = it.take(60) }, Modifier.fillMaxWidth(), label = { Text(stringResource(R.string.display_name)) }, singleLine = true)
        Button(onClick = { store.put("name", name.trim()); back() }, enabled = name.isNotBlank(), modifier = Modifier.padding(top = 18.dp)) { Text(stringResource(R.string.save_changes)) }
    }
}

@Composable
fun SettingsScreen(store: ReadingStore, back: () -> Unit) {
    Column(Modifier.verticalScroll(rememberScrollState()).padding(horizontal = 22.dp)) {
        PageHeader(stringResource(R.string.settings), back)
        SectionTitle(stringResource(R.string.reader))
        Row(verticalAlignment = Alignment.CenterVertically) { Text(stringResource(R.string.keep_awake), Modifier.weight(1f)); Switch(store.flag("awake"), { store.toggle("awake") }) }
        SectionTitle(stringResource(R.string.storage))
        Text(stringResource(R.string.local_description), color = Muted)
        SectionTitle(stringResource(R.string.about))
        Text(stringResource(R.string.about_description), color = Muted)
    }
}

@Composable
fun DraftScreen(store: ReadingStore, back: () -> Unit) {
    var editing by remember { mutableStateOf(false) }
    var draftId by remember { mutableStateOf("") }
    var title by remember { mutableStateOf("") }
    var body by remember { mutableStateOf("") }
    var delete by remember { mutableStateOf<String?>(null) }
    androidx.activity.compose.BackHandler(editing) { editing = false }
    Column(Modifier.fillMaxSize().padding(horizontal = 22.dp)) {
        PageHeader(stringResource(if (editing) R.string.writing else R.string.my_drafts), { if (editing) editing = false else back() })
        if (editing) {
            // Each edit is persisted, including an empty body, so interrupted writing is recoverable.
            fun persist(newTitle: String = title, newBody: String = body) {
                if (draftId.isEmpty()) draftId = java.util.UUID.randomUUID().toString()
                store.saveEntry("drafts", newTitle, newBody, id = draftId)
            }
            OutlinedTextField(title, { title = it.take(120); persist(newTitle = title) }, Modifier.fillMaxWidth(), label = { Text(stringResource(R.string.draft_title)) }, singleLine = true)
            OutlinedTextField(body, { body = it; persist(newBody = body) }, Modifier.weight(1f).fillMaxWidth().padding(top = 12.dp), label = { Text(stringResource(R.string.draft_body)) })
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                Text(stringResource(R.string.word_count, body.split(Regex("\\s+")).count { it.isNotBlank() }), Modifier.weight(1f), color = Muted, style = MaterialTheme.typography.bodySmall)
                TextButton(onClick = { persist(); editing = false }) { Text(stringResource(R.string.save_draft)) }
            }
        } else {
            Button(onClick = { draftId = ""; title = ""; body = ""; editing = true }, Modifier.padding(vertical = 12.dp)) { Icon(Icons.Rounded.Add, null); Text(stringResource(R.string.create_draft)) }
            val drafts = store.entries("drafts")
            if (drafts.isEmpty()) EmptyState(R.string.draft_empty)
            LazyColumn { items(drafts, key = { it.id }) { draft ->
                Row(Modifier.fillMaxWidth().clickable { draftId = draft.id; title = draft.title; body = draft.body; editing = true }.padding(vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) { Text(draft.title.ifEmpty { stringResource(R.string.draft_default) }, style = MaterialTheme.typography.titleMedium); Text(draft.body.take(90), maxLines = 2, color = Muted, style = MaterialTheme.typography.bodySmall) }
                    IconButton(onClick = { delete = draft.id }) { Icon(Icons.Rounded.DeleteOutline, stringResource(R.string.delete)) }
                }
                HorizontalDivider()
            } }
        }
    }
    delete?.let { id -> AlertDialog(onDismissRequest = { delete = null }, title = { Text(stringResource(R.string.delete_draft)) }, confirmButton = { TextButton(onClick = { store.removeEntry("drafts", id); delete = null }) { Text(stringResource(R.string.delete)) } }, dismissButton = { TextButton(onClick = { delete = null }) { Text(stringResource(R.string.cancel)) } }) }
}

@Composable
fun CommunityScreen(store: ReadingStore) {
    var topic by remember { mutableStateOf("") }
    var writing by remember { mutableStateOf(false) }
    var opened by remember { mutableStateOf<Entry?>(null) }
    val entries = store.entries("posts")
    val topics = listOf("" to R.string.topic_all, "reading" to R.string.topic_reading, "creative" to R.string.topic_creative)
    LazyColumn(contentPadding = PaddingValues(22.dp)) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(stringResource(R.string.community), Modifier.weight(1f), style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
                FilledTonalIconButton(onClick = { writing = true }) { Icon(Icons.Rounded.Edit, stringResource(R.string.new_post)) }
            }
            Text(stringResource(R.string.new_post_heading), Modifier.padding(vertical = 12.dp), color = Muted)
            Text(stringResource(R.string.post_local), color = Teal, style = MaterialTheme.typography.labelMedium)
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) { topics.forEach { (key, label) -> FilterChip(topic == key, { topic = key }, label = { Text(stringResource(label), style = MaterialTheme.typography.labelSmall) }) } }
        }
        val visible = entries.filter { topic.isEmpty() || it.topic == topic }
        if (visible.isEmpty()) item { EmptyState(R.string.no_posts); Button(onClick = { writing = true }) { Text(stringResource(R.string.new_post)) } }
        items(visible, key = { it.id }) { post ->
            Card(onClick = { opened = post }, modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)) {
                Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(post.author, color = Teal, style = MaterialTheme.typography.labelMedium)
                    Text(post.title, style = MaterialTheme.typography.titleLarge)
                    Text(post.body, maxLines = 4, style = MaterialTheme.typography.bodyMedium, color = Muted)
                    Row {
                        TextButton(onClick = { store.toggle("post-like/${post.id}") }) { Icon(if (store.flag("post-like/${post.id}")) Icons.Rounded.Favorite else Icons.Rounded.FavoriteBorder, null, Modifier.size(18.dp)); Text(stringResource(if (store.flag("post-like/${post.id}")) R.string.liked else R.string.like)) }
                        TextButton(onClick = { opened = post }) { Text(stringResource(R.string.comments)) }
                    }
                }
            }
        }
    }
    if (writing) ComposePostDialog(store) { writing = false }
    opened?.let { post -> CommentsDialog("post/${post.id}", store, post) { opened = null } }
}

@Composable
private fun ComposePostDialog(store: ReadingStore, close: () -> Unit) {
    var title by remember { mutableStateOf("") }
    var body by remember { mutableStateOf("") }
    var creative by remember { mutableStateOf(false) }
    AlertDialog(onDismissRequest = close, title = { Text(stringResource(R.string.new_post)) }, text = {
        Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            OutlinedTextField(title, { title = it.take(120) }, label = { Text(stringResource(R.string.post_title)) })
            OutlinedTextField(body, { body = it.take(5000) }, label = { Text(stringResource(R.string.post_body)) }, minLines = 4)
            Row(verticalAlignment = Alignment.CenterVertically) { Checkbox(creative, { creative = it }); Text(stringResource(R.string.topic_creative)) }
        }
    }, confirmButton = { TextButton(enabled = title.isNotBlank() && body.isNotBlank(), onClick = { store.saveEntry("posts", title, body, if (creative) "creative" else "reading"); close() }) { Text(stringResource(R.string.post_submit)) } }, dismissButton = { TextButton(onClick = close) { Text(stringResource(R.string.cancel)) } })
}

@Composable
fun CommentsDialog(target: String, store: ReadingStore, post: Entry? = null, close: () -> Unit) {
    var body by remember { mutableStateOf("") }
    val key = "comments/$target"
    AlertDialog(onDismissRequest = close, title = { Text(post?.title ?: stringResource(R.string.comments)) }, text = {
        Column(Modifier.heightIn(max = 380.dp).verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            post?.let { Text(it.body) }
            val entries = store.entries(key)
            if (entries.isEmpty()) Text(stringResource(R.string.no_comments), color = Muted)
            entries.forEach { entry -> Column { Text(entry.author, color = Teal, style = MaterialTheme.typography.labelMedium); Text(entry.body); TextButton(onClick = { store.removeEntry(key, entry.id) }) { Text(stringResource(R.string.delete)) } } }
            OutlinedTextField(body, { body = it.take(2000) }, label = { Text(stringResource(R.string.comment_hint)) })
        }
    }, confirmButton = { TextButton(enabled = body.isNotBlank(), onClick = { store.saveEntry(key, "", body); body = "" }) { Text(stringResource(R.string.send)) } }, dismissButton = { TextButton(onClick = close) { Text(stringResource(R.string.back)) } })
}
