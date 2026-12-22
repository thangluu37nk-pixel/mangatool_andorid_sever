package com.thangpht_lab.mangatool

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.drop

class ReaderSession(application: android.app.Application) : AndroidViewModel(application) {
    val store = ReadingStore(application)
    val sync = AccountSync(application, store)
}

class MainActivity : ComponentActivity() {
    val facebookCallbacks = com.facebook.CallbackManager.Factory.create()
    @Suppress("DEPRECATION")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: android.content.Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        facebookCallbacks.onActivityResult(requestCode, resultCode, data)
    }
    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        // Account content is fetched again from the server after process recreation.
        outState.clear()
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val catalog = Catalog(this, BuildConfig.API_ORIGIN)
        val session = ViewModelProvider(this)[ReaderSession::class.java]
        val store = session.store
        val sync = session.sync
        setContent {
            MaterialTheme(colorScheme = lightColorScheme(primary = Teal, background = Paper, surface = Paper, onSurface = Ink, surfaceVariant = androidx.compose.ui.graphics.Color(0xFFEEF2EE))) {
                AutoSync(sync, store, lifecycle)
                Column(Modifier.windowInsetsPadding(WindowInsets.statusBars)) {
                    ServerDataNotice(sync)
                    Box(Modifier.weight(1f)) {
                        if (sync.identity != null && !sync.loaded) ServerLoadingScreen(sync)
                        else key(sync.identity?.id, sync.identity?.provider) { MangaTool(catalog, store, sync) }
                    }
                }
            }
        }
    }
}

@Composable
private fun MangaTool(catalog: Catalog, store: ReadingStore, sync: AccountSync) {
    var contentRevision by remember { mutableIntStateOf(0) }
    var appConfig by remember { mutableStateOf<org.json.JSONObject?>(null) }
    val lifecycleOwner = androidx.lifecycle.compose.LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner) {
        val observer = androidx.lifecycle.LifecycleEventObserver { _, event -> if (event == Lifecycle.Event.ON_RESUME) contentRevision++ }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }
    LaunchedEffect(contentRevision) { try { appConfig = AccountApi.appConfig(BuildConfig.API_ORIGIN) } catch (cancelled: kotlinx.coroutines.CancellationException) { throw cancelled } catch (_: Exception) {} }
    var tab by remember { mutableIntStateOf(0) }
    var page by remember { mutableStateOf("") }
    var workId by remember { mutableStateOf<String?>(null) }
    var chapterId by remember { mutableStateOf<String?>(null) }
    fun back() { when { chapterId != null -> chapterId = null; workId != null -> workId = null; else -> page = "" } }
    BackHandler(page.isNotEmpty() || workId != null) { back() }
    val labels = listOf(R.string.home, R.string.classify, R.string.following, R.string.community, R.string.profile)
    val icons = listOf(Icons.Rounded.Explore, Icons.Rounded.GridView, Icons.Rounded.BookmarkBorder, Icons.Rounded.Forum, Icons.Rounded.PersonOutline)
    val pageIds = listOf("home", "classify", "following", "community", "profile")
    val managedPages = appConfig?.optJSONArray("pages")?.let { array -> (0 until array.length()).map { array.getJSONObject(it) } }
    val visibleTabs = managedPages?.mapNotNull { item -> pageIds.indexOf(item.optString("id")).takeIf { it >= 0 } } ?: labels.indices.toList()
    LaunchedEffect(visibleTabs) { if (tab !in visibleTabs) tab = visibleTabs.firstOrNull() ?: 4 }
    Scaffold(
        bottomBar = {
            if (workId == null && page.isEmpty()) NavigationBar(containerColor = MaterialTheme.colorScheme.surface, tonalElevation = 0.dp) {
                visibleTabs.forEach { index ->
                    NavigationBarItem(selected = tab == index, onClick = { tab = index }, icon = { Icon(icons[index], null, Modifier.size(22.dp)) }, label = { Text(managedPages?.find { it.optString("id") == pageIds[index] }?.optString("title") ?: stringResource(labels[index]), maxLines = 1) })
                }
            }
        },
    ) { insets ->
        Box(Modifier.fillMaxSize().padding(insets)) {
            Loaded("catalog/$contentRevision", { catalog.works() }) { works ->
                val active = works.find { it.id == workId }
                val chapter = chapterId
                when {
                    active != null && chapter != null -> Loaded("chapter/${active.id}/$chapter", { catalog.chapter(active.id, chapter) }) { content ->
                        key(active.id, chapter) { ReaderScreen(active, content, store, sync, ::back) { chapterId = it } }
                    }
                    active != null -> DetailScreen(active, catalog, store, sync, ::back) { chapterId = it }
                    page == "search" -> SearchScreen(works, store, ::back) { workId = it.id }
                    page == "ranking" -> RankingScreen(works, ::back) { workId = it.id }
                    page == "library" -> LibraryScreen(works, store, ::back) { workId = it.id }
                    page == "settings" -> SettingsScreen(store, ::back)
                    page == "profile" -> EditProfileScreen(store, ::back)
                    page == "drafts" -> DraftScreen(store, sync, ::back)
                    page == "notifications" -> NotificationsScreen(works, store, appConfig, ::back) { workId = it.id }
                    else -> when (tab) {
                        0 -> HomeScreen(works, store, { workId = it.id }, { page = "search" }, { page = "ranking" }, { tab = 1 }, { page = "notifications" }, appConfig)
                        1 -> GenresScreen(works, store, { page = "search" }, appConfig) { workId = it.id }
                        2 -> FollowScreen(works, store, { tab = 0 }) { workId = it.id }
                        3 -> CommunityScreen(store, sync)
                        else -> ProfileScreen(works, store, sync, { page = it })
                    }
                }
            }
        }
    }
}

@OptIn(kotlinx.coroutines.FlowPreview::class)
@Composable
private fun AutoSync(sync: AccountSync, store: ReadingStore, lifecycle: Lifecycle) {
    LaunchedEffect(sync, lifecycle) {
        lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) {
            launch { snapshotFlow { store.localRevision }.drop(1).debounce(500).collect { sync.sync() } }
            while (true) { sync.sync(); delay(15000) }
        }
    }
}
