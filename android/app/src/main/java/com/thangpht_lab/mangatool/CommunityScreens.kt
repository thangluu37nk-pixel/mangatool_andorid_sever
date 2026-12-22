package com.thangpht_lab.mangatool

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject

private data class ManagedEntry(val entry: Entry, val status: String = "approved", val note: String = "", val type: String = "post", val target: String = "")
private fun JSONObject.toManaged() = ManagedEntry(Entry(getString("id"), optString("title"), optString("body", optJSONArray("chapters")?.optJSONObject(0)?.optJSONArray("paragraphs")?.let { paragraphs -> (0 until paragraphs.length()).joinToString("\n\n") { paragraphs.getString(it) } }.orEmpty()), optString("topic", "reading"), optString("author")), optString("status", "approved"), optString("reviewNote"), optString("type", "post"), optString("target"))
private fun JSONArray.managed() = List(length()) { getJSONObject(it).toManaged() }
private fun stateLabel(status: String) = when (status) { "pending" -> "Chờ quản trị duyệt"; "rejected" -> "Bị từ chối"; "approved", "published" -> "Đã duyệt đăng"; "archived" -> "Đã gỡ"; else -> status }
fun publishingError(error: Exception) = when ((error as? AccountFailure)?.code) {
    "authentication_required", "invalid_session" -> "Vui lòng đăng nhập lại."
    "account_disabled" -> "Tài khoản đã bị khóa hoặc xóa."
    "concurrent_changes" -> "Danh sách vừa thay đổi. Vui lòng tải lại và thử lại."
    "invalid_fields", "invalid_target" -> "Nội dung chưa hợp lệ hoặc không còn công khai."
    "server_starting" -> "Server đang khởi động. Vui lòng thử lại sau."
    "submission_archived" -> "Bài này đã được gỡ. Hãy tạo một bài mới."
    else -> "Chưa hoàn tất thao tác. Kiểm tra mạng và thử lại."
}

@Composable
fun CommunityScreen(store: ReadingStore, sync: AccountSync) {
    val scope = rememberCoroutineScope()
    var tab by remember { mutableIntStateOf(0) }
    var refresh by remember { mutableIntStateOf(0) }
    var published by remember { mutableStateOf<List<ManagedEntry>>(emptyList()) }
    var mine by remember { mutableStateOf<List<ManagedEntry>>(emptyList()) }
    var error by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var writing by remember { mutableStateOf(false) }
    var editing by remember { mutableStateOf<ManagedEntry?>(null) }
    var opened by remember { mutableStateOf<Entry?>(null) }
    var report by remember { mutableStateOf<Entry?>(null) }
    var withdrawing by remember { mutableStateOf<ManagedEntry?>(null) }
    var query by remember { mutableStateOf("") }
    LaunchedEffect(refresh, sync.identity?.id) {
        loading = true; error = ""
        try { published = AccountApi.publicPosts(BuildConfig.API_ORIGIN).getJSONArray("posts").managed(); mine = if (sync.identity != null) sync.submissions().getJSONArray("items").managed() else emptyList() }
        catch (cancelled: CancellationException) { throw cancelled }
        catch (failure: Exception) { error = publishingError(failure) }
        finally { loading = false }
    }
    val local = store.entries("posts").map { ManagedEntry(it, "local") }
    val visible = (when (tab) { 1 -> mine; 2 -> local; else -> published }).filter { normalized("${it.entry.title} ${it.entry.body} ${it.entry.author}").contains(normalized(query)) }
    LazyColumn(contentPadding = PaddingValues(22.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Row { Text("Cộng đồng", Modifier.weight(1f), style = MaterialTheme.typography.headlineMedium); IconButton(onClick = { refresh++ }, enabled = !loading) { Icon(Icons.Rounded.Refresh, "Tải lại") }; FilledTonalIconButton(onClick = { writing = true }) { Icon(Icons.Rounded.Edit, "Viết bài") } }
            Text("Bài gửi sẽ được quản trị duyệt trước khi đăng công khai.", color = Muted, modifier = Modifier.padding(vertical = 10.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(5.dp)) { listOf("Bài đã duyệt", "Bài của tôi", "Bản cục bộ").forEachIndexed { index, title -> FilterChip(tab == index, { tab = index }, label = { Text(title, style = MaterialTheme.typography.labelSmall) }) } }
            OutlinedTextField(query, { query = it.take(160) }, Modifier.fillMaxWidth(), label = { Text("Tìm bài viết") }, singleLine = true)
            if (loading) LinearProgressIndicator(Modifier.fillMaxWidth().padding(top = 12.dp))
            if (error.isNotEmpty()) Text(error, color = MaterialTheme.colorScheme.error)
            if (tab == 1 && sync.identity == null) Text("Đăng nhập để gửi bài và xem trạng thái duyệt.", color = Teal)
        }
        if (visible.isEmpty() && !loading) item { Text("Chưa có bài viết phù hợp.", color = Muted) }
        items(visible, key = { it.entry.id }) { item ->
            val post = item.entry
            Card(Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)) {
                Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(post.author, color = Teal, style = MaterialTheme.typography.labelMedium)
                    Text(post.title, style = MaterialTheme.typography.titleLarge)
                    Text(post.body, maxLines = 5, color = Muted)
                    if (tab == 1) { Text(stateLabel(item.status), color = Teal); if (item.note.isNotBlank()) Text("Ghi chú duyệt: ${item.note}", color = MaterialTheme.colorScheme.error) }
                    Row {
                        if (tab == 0) {
                            TextButton(onClick = { opened = post }) { Text("Bình luận") }
                            TextButton(onClick = { report = post }) { Text("Báo cáo") }
                        } else if (item.status != "archived") {
                            TextButton(onClick = { editing = item }) { Text(if (tab == 2) "Mở & gửi duyệt" else "Sửa & gửi lại") }
                            if (tab == 1) TextButton(onClick = { withdrawing = item }) { Text("Rút bài") }
                            else TextButton(onClick = { store.removeEntry("posts", post.id) }) { Text("Xóa bản cục bộ") }
                        }
                    }
                }
            }
        }
    }
    if (writing || editing != null) SubmitPostDialog(store, sync, editing, { writing = false; editing = null }, { writing = false; editing = null; refresh++; tab = 1 })
    opened?.let { post -> CommentsDialog("post/${post.id}", store, post, sync) { opened = null } }
    report?.let { post -> ReportDialog("post/${post.id}", sync) { report = null } }
    withdrawing?.let { item -> AlertDialog(onDismissRequest = { withdrawing = null }, title = { Text("Rút nội dung khỏi app?") }, text = { Text(item.entry.title) }, confirmButton = { TextButton(onClick = { scope.launch { try { sync.submit(item.type, "", "", id = item.entry.id, withdraw = true); withdrawing = null; refresh++ } catch (cancelled: CancellationException) { throw cancelled } catch (failure: Exception) { error = publishingError(failure); withdrawing = null } } }) { Text("Rút bài") } }, dismissButton = { TextButton(onClick = { withdrawing = null }) { Text("Hủy") } }) }
}

@Composable
private fun SubmitPostDialog(store: ReadingStore, sync: AccountSync, original: ManagedEntry?, close: () -> Unit, submitted: () -> Unit) {
    var title by remember { mutableStateOf(original?.entry?.title.orEmpty()) }
    var body by remember { mutableStateOf(original?.entry?.body.orEmpty()) }
    var creative by remember { mutableStateOf(original?.entry?.topic == "creative") }
    var error by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var login by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    AlertDialog(onDismissRequest = { if (!busy) close() }, title = { Text("Gửi nội dung duyệt đăng") }, text = {
        Column(Modifier.heightIn(max = 430.dp).verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(if (sync.identity == null) "Chưa đăng nhập: bạn có thể lưu bản cục bộ hoặc đăng nhập để gửi duyệt." else "Nội dung chỉ công khai sau khi quản trị duyệt.", color = Muted)
            OutlinedTextField(title, { title = it.take(160) }, label = { Text("Tiêu đề") }, enabled = !busy)
            OutlinedTextField(body, { body = it.take(20000) }, label = { Text("Nội dung") }, minLines = 6, enabled = !busy)
            Row { Checkbox(creative, { creative = it }); Text("Chủ đề sáng tác", Modifier.padding(top = 12.dp)) }
            if (error.isNotBlank()) Text(error, color = MaterialTheme.colorScheme.error)
            if (sync.identity == null) TextButton(onClick = { login = true }) { Text("Đăng nhập Google / Facebook") }
            if (busy) LinearProgressIndicator(Modifier.fillMaxWidth())
        }
    }, confirmButton = { TextButton(enabled = !busy && title.isNotBlank() && body.isNotBlank(), onClick = {
        if (sync.identity == null) { store.saveEntry("posts", title, body, if (creative) "creative" else "reading", original?.entry?.id ?: java.util.UUID.randomUUID().toString()); close() }
        else scope.launch { busy = true; error = ""; try { sync.submit(original?.type ?: "post", title, body, if (creative) "creative" else "reading", target = original?.target.orEmpty(), id = original?.takeIf { it.status != "local" }?.entry?.id, clientId = original?.takeIf { it.status == "local" }?.entry?.id); submitted() } catch (cancelled: CancellationException) { throw cancelled } catch (failure: Exception) { error = publishingError(failure) } finally { busy = false } }
    }) { Text(if (sync.identity == null) "Lưu bản cục bộ" else "Gửi duyệt") } }, dismissButton = { TextButton(onClick = close, enabled = !busy) { Text("Đóng") } })
    if (login) LoginDialog(sync) { login = false }
}

@Composable
fun CommentsDialog(target: String, store: ReadingStore, post: Entry? = null, sync: AccountSync? = null, close: () -> Unit) {
    var body by remember { mutableStateOf("") }
    var entries by remember { mutableStateOf<List<ManagedEntry>>(emptyList()) }
    var status by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var login by remember { mutableStateOf(false) }
    var refresh by remember { mutableIntStateOf(0) }
    val scope = rememberCoroutineScope()
    LaunchedEffect(target, refresh) { try { entries = AccountApi.publicPosts(BuildConfig.API_ORIGIN, target).getJSONArray("posts").managed() } catch (cancelled: CancellationException) { throw cancelled } catch (failure: Exception) { status = publishingError(failure) } }
    AlertDialog(onDismissRequest = close, title = { Text(post?.title ?: "Bình luận") }, text = {
        Column(Modifier.heightIn(max = 420.dp).verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            post?.let { Text(it.body) }
            if (entries.isEmpty()) Text("Chưa có bình luận đã duyệt.", color = Muted)
            entries.forEach { item -> Column { Text(item.entry.author, color = Teal); Text(item.entry.body) } }
            val local = store.entries("comments/$target")
            if (local.isNotEmpty()) { Text("Ghi chú cá nhân đã lưu trước đây", color = Muted); local.forEach { entry -> Text(entry.body) } }
            OutlinedTextField(body, { body = it.take(2000) }, label = { Text("Viết bình luận") }, enabled = !busy)
            if (status.isNotBlank()) Text(status, color = Teal)
            if (sync?.identity == null) Text("Đăng nhập để gửi bình luận duyệt đăng.", color = Muted)
        }
    }, confirmButton = { TextButton(enabled = !busy && body.isNotBlank() && sync != null, onClick = {
        if (sync?.identity == null) login = true else scope.launch { busy = true; try { sync.submit("comment", "Bình luận", body, target = target); body = ""; status = "Đã gửi. Bình luận sẽ hiển thị sau khi được duyệt."; refresh++ } catch (cancelled: CancellationException) { throw cancelled } catch (failure: Exception) { status = publishingError(failure) } finally { busy = false } }
    }) { Text(if (sync?.identity == null) "Đăng nhập" else "Gửi duyệt") } }, dismissButton = { TextButton(onClick = close) { Text("Đóng") } })
    if (login && sync != null) LoginDialog(sync) { login = false }
}

@Composable
fun ReportDialog(target: String, sync: AccountSync, close: () -> Unit) {
    var reason by remember { mutableStateOf("") }
    var status by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var login by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    AlertDialog(onDismissRequest = close, title = { Text("Báo cáo nội dung") }, text = { Column(verticalArrangement = Arrangement.spacedBy(12.dp)) { OutlinedTextField(reason, { reason = it.take(1000) }, label = { Text("Lý do báo cáo") }, minLines = 3); if (status.isNotBlank()) Text(status, color = Teal) } }, confirmButton = { TextButton(enabled = !busy && reason.isNotBlank(), onClick = { if (sync.identity == null) login = true else scope.launch { busy = true; try { sync.report(target, reason); status = "Đã gửi báo cáo tới quản trị."; reason = "" } catch (cancelled: CancellationException) { throw cancelled } catch (failure: Exception) { status = publishingError(failure) } finally { busy = false } } }) { Text(if (sync.identity == null) "Đăng nhập" else "Gửi báo cáo") } }, dismissButton = { TextButton(onClick = close) { Text("Đóng") } })
    if (login) LoginDialog(sync) { login = false }
}
