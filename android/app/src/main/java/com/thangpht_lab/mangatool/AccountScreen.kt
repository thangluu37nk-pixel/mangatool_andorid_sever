package com.thangpht_lab.mangatool

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import androidx.lifecycle.lifecycleScope

@Composable
fun LoginDialog(sync: AccountSync, close: () -> Unit) {
    val activity = androidx.compose.ui.platform.LocalContext.current as MainActivity
    val scope = activity.lifecycleScope
    fun login(provider: String) { scope.launch { sync.login(provider, activity); if (sync.identity != null) close() } }
    AlertDialog(onDismissRequest = { if (!sync.busy) close() }, title = { Text(stringResource(R.string.cloud_connect)) }, text = {
        Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(stringResource(R.string.cloud_description))
            OutlinedButton(onClick = { login("google") }, Modifier.fillMaxWidth(), enabled = !sync.busy) { Text(stringResource(R.string.login_google)) }
            Button(onClick = { login("facebook") }, Modifier.fillMaxWidth(), enabled = !sync.busy, colors = ButtonDefaults.buttonColors(containerColor = androidx.compose.ui.graphics.Color(0xFF1877F2))) { Text(stringResource(R.string.login_facebook)) }
            if (sync.busy) { LinearProgressIndicator(Modifier.fillMaxWidth()); Text(stringResource(R.string.server_wait)) }
            sync.error?.let { Text(serverError(it), color = MaterialTheme.colorScheme.error) }
        }
    }, confirmButton = { TextButton(onClick = close, enabled = !sync.busy) { Text(stringResource(R.string.cancel)) } })
}

@Composable
private fun serverError(code: String): String = stringResource(when (code) {
    "server_starting" -> R.string.server_starting_error
    "authentication_not_configured" -> R.string.login_not_configured
    "storage_not_configured" -> R.string.storage_not_configured
    "cancelled" -> R.string.login_cancelled
    "login_failed" -> R.string.login_failed
    "private_repository_required" -> R.string.cloud_private_required
    "invalid_session", "authentication_required" -> R.string.cloud_bad_token
    "token" -> R.string.cloud_bad_token
    "repository" -> R.string.cloud_repo_error
    "permission_limit" -> R.string.cloud_permission_error
    "too_large" -> R.string.cloud_size_error
    "document" -> R.string.cloud_document_error
    "concurrent_changes" -> R.string.cloud_race_error
    "pending_logout" -> R.string.server_pending_logout
    else -> R.string.cloud_network_error
})

@Composable
fun ServerDataNotice(sync: AccountSync) {
    val scope = rememberCoroutineScope()
    Surface(color = MaterialTheme.colorScheme.surfaceVariant) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 4.dp)) {
            Text(when {
                sync.identity == null -> stringResource(R.string.no_account)
                sync.error != null -> serverError(sync.error!!)
                sync.pending || sync.busy -> stringResource(R.string.cloud_busy)
                else -> stringResource(R.string.server_saved)
            }, Modifier.weight(1f), style = MaterialTheme.typography.labelSmall)
            if (sync.identity != null && sync.error != null) TextButton(onClick = { scope.launch { sync.sync() } }, enabled = !sync.busy) { Text(stringResource(R.string.server_retry)) }
        }
    }
    sync.conflicts.firstOrNull()?.let { key ->
        AlertDialog(onDismissRequest = {}, title = { Text(stringResource(R.string.cloud_conflict, key)) }, text = {
            Column(Modifier.verticalScroll(rememberScrollState())) {
                Text(stringResource(R.string.cloud_local, sync.localValue(key).take(600)))
                Spacer(Modifier.height(12.dp))
                Text(stringResource(R.string.cloud_remote, sync.remoteValue(key).take(600)))
            }
        }, confirmButton = { TextButton(onClick = { sync.resolve(key, false) }) { Text(stringResource(R.string.cloud_keep_local)) } }, dismissButton = { TextButton(onClick = { sync.resolve(key, true) }) { Text(stringResource(R.string.cloud_keep_remote)) } })
    }
}

@Composable
fun ServerLoadingScreen(sync: AccountSync) {
    val scope = rememberCoroutineScope()
    Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.Center) {
        Text(stringResource(R.string.server_loading), style = MaterialTheme.typography.titleLarge)
        if (sync.busy) LinearProgressIndicator(Modifier.fillMaxWidth().padding(vertical = 16.dp))
        sync.error?.let { Text(serverError(it), color = MaterialTheme.colorScheme.error) }
        Button(onClick = { scope.launch { sync.sync() } }, enabled = !sync.busy) { Text(stringResource(R.string.server_retry)) }
        TextButton(onClick = { scope.launch { sync.signOut() } }, enabled = !sync.busy) { Text(stringResource(R.string.cloud_signout)) }
    }
}
