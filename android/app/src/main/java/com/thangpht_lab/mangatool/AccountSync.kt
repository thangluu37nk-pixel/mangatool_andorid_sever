package com.thangpht_lab.mangatool

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.credentials.exceptions.GetCredentialCancellationException
import kotlinx.coroutines.CancellationException
import org.json.JSONObject

class AccountSync(context: Context, private val store: ReadingStore) {
    private val vault = SessionVault(context)
    private val social = SocialAuth(context.applicationContext)
    private val origin = BuildConfig.API_ORIGIN
    var identity by mutableStateOf<AccountIdentity?>(null)
        private set
    var busy by mutableStateOf(false)
        private set
    var error by mutableStateOf<String?>(null)
        private set
    var lastSynced by mutableStateOf<String?>(null)
        private set
    var loaded by mutableStateOf(false)
        private set
    val pending: Boolean get() { store.revision; return identity != null && loaded && !SyncDocument.equal(store.snapshot(), store.baseline()) }
    var conflicts by mutableStateOf<List<String>>(emptyList())
        private set
    private var remoteConflict = JSONObject()
    init {
        vault.load()?.let { session ->
            runCatching {
                social.restore(session)
                identity = social.identity
                if (identity != null) store.activate(true)
            }
        }
    }
    suspend fun login(provider: String, activity: MainActivity) {
        if (busy || identity != null) return
        busy = true; error = null
        try {
            val config = AccountApi.configuration(origin)
            social.signIn(provider, activity, config)
            vault.save(social.session())
            identity = social.identity ?: throw AccountFailure("invalid_session")
            store.activate(true)
            loaded = false
        } catch (cancelled: CancellationException) { throw cancelled }
        catch (_: GetCredentialCancellationException) { error = "cancelled" }
        catch (failure: Exception) { error = (failure as? AccountFailure)?.code ?: "login_failed" }
        finally { busy = false }
        if (identity != null) sync()
    }
    suspend fun sync() {
        val user = identity ?: return
        if (busy || conflicts.isNotEmpty()) return
        busy = true; error = null
        try {
            val client = AccountApi(origin, user.id) { social.token() }
            if (!loaded) {
                val remote = client.initialize(store.guestSnapshot())
                store.applySync(remote.data, remote.data)
                if (remote.created) store.clearImportedGuest()
                identity = remote.user
                loaded = true
                lastSynced = java.time.Instant.now().toString()
                return
            }
            val base = store.baseline()
            var success = false
            for (attempt in 0 until 3) {
                val remote = client.read()
                val sent = store.snapshot()
                val merged = SyncDocument.merge(base, sent, remote.data)
                val missingRemote = remote.sha == null && base.length() > 0
                if (merged.conflicts.isNotEmpty() || missingRemote) {
                    remoteConflict = remote.data
                    conflicts = if (missingRemote) (base.keys().asSequence().toList() + sent.keys().asSequence().toList()).distinct() else merged.conflicts
                    store.applySync(if (missingRemote) sent else merged.data, remote.data)
                    break
                }
                if (SyncDocument.equal(merged.data, remote.data) || client.write(merged.data, remote.sha)) {
                    val current = SyncDocument.merge(sent, store.snapshot(), merged.data)
                    store.applySync(current.data, merged.data)
                    if (current.conflicts.isNotEmpty()) { remoteConflict = merged.data; conflicts = current.conflicts }
                    lastSynced = java.time.Instant.now().toString()
                    success = true
                    break
                }
            }
            if (!success && conflicts.isEmpty()) error = "concurrent_changes"
        } catch (cancelled: CancellationException) { throw cancelled }
        catch (failure: Exception) { error = (failure as? AccountFailure)?.code ?: "network" }
        finally {
            busy = false
            if (error == null && conflicts.isEmpty() && pending) store.notifyChange()
        }
    }
    fun resolve(key: String, useRemote: Boolean) {
        if (busy || key !in conflicts) return
        val local = store.snapshot()
        if (useRemote) {
            if (remoteConflict.has(key)) local.put(key, remoteConflict.get(key)) else local.remove(key)
        }
        store.applySync(local, store.baseline())
        conflicts = conflicts.filterNot { it == key }
        if (conflicts.isEmpty()) store.notifyChange()
    }
    suspend fun signOut(): Boolean {
        if (busy) return false
        if (pending) sync()
        if (pending || conflicts.isNotEmpty()) { error = "pending_logout"; return false }
        try { social.signOut() }
        catch (cancelled: CancellationException) { throw cancelled }
        catch (failure: Exception) { error = (failure as? AccountFailure)?.code ?: "network"; return false }
        vault.clear()
        identity = null; conflicts = emptyList(); lastSynced = null; error = null; loaded = false
        store.activate(false)
        return true
    }
    fun localValue(key: String) = store.snapshot().opt(key)?.toString().orEmpty()
    fun remoteValue(key: String) = remoteConflict.opt(key)?.toString().orEmpty()
    suspend fun submissions(): JSONObject {
        check(identity != null) { "Vui lòng đăng nhập" }
        return AccountApi.submissions(origin, social.token())
    }
    suspend fun submit(type: String, title: String, body: String, topic: String = "reading", target: String = "", id: String? = null, withdraw: Boolean = false, clientId: String? = null): JSONObject {
        check(identity != null) { "Vui lòng đăng nhập" }
        val existing = submissions()
        val payload = JSONObject().put("revision", existing.opt("revision") ?: JSONObject.NULL).put("type", type).put("title", title).put("body", body).put("topic", topic).put("target", target)
        id?.let { payload.put("id", it) }
        clientId?.let { payload.put("clientId", it) }
        val result = AccountApi.submit(origin, social.token(), payload, withdraw)
        if (result.optBoolean("conflict")) throw AccountFailure("concurrent_changes")
        return result.getJSONObject("item")
    }
    suspend fun report(target: String, reason: String) {
        check(identity != null) { "Vui lòng đăng nhập" }
        val result = AccountApi.report(origin, social.token(), target, reason)
        if (result.optBoolean("conflict")) throw AccountFailure("concurrent_changes")
    }
}
