package com.thangpht_lab.mangatool

import android.content.Context
import androidx.credentials.CredentialManager
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.facebook.FacebookSdk
import com.facebook.FacebookCallback
import com.facebook.FacebookException
import com.facebook.login.LoginManager
import com.facebook.login.LoginResult
import kotlinx.coroutines.suspendCancellableCoroutine
import org.json.JSONObject
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

class SocialAuth(private val context: Context) {
    private var savedSession: JSONObject? = null
    val identity: AccountIdentity? get() = savedSession?.optJSONObject("user")?.let {
        AccountIdentity(it.getString("id"), it.optString("name"), it.getString("provider"))
    }
    fun restore(value: JSONObject) {
        val user = value.optJSONObject("user") ?: return
        val provider = user.optString("provider")
        if (!value.optString("token").matches(Regex("mt1_[A-Za-z0-9_-]{43}")) ||
            !user.optString("id").matches(Regex("(google|facebook)_[a-f0-9]{64}")) ||
            provider !in listOf("google.com", "facebook.com") ||
            !user.optString("id").startsWith(provider.substringBefore('.') + "_") ||
            value.optLong("expiresAt") <= 0) return
        savedSession = JSONObject(value.toString())
    }
    fun session(): JSONObject = savedSession ?: throw AccountFailure("invalid_session")
    suspend fun signIn(provider: String, activity: MainActivity, config: JSONObject) {
        if (!config.getJSONObject("providers").optBoolean(provider)) throw AccountFailure("authentication_not_configured")
        if (!config.optBoolean("storageReady")) throw AccountFailure("storage_not_configured")
        val credential = when (provider) {
            "google" -> {
                val id = config.optString("googleClientId")
                if (id.isBlank()) throw AccountFailure("authentication_not_configured")
                val option = GetSignInWithGoogleOption.Builder(id).build()
                val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
                val result = CredentialManager.create(activity).getCredential(activity, request).credential
                if (result !is CustomCredential || result.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) throw AccountFailure("invalid_session")
                GoogleIdTokenCredential.createFrom(result.data).idToken
            }
            "facebook" -> {
                val facebook = config.getJSONObject("facebook")
                if (facebook.optString("appId").isBlank() || facebook.optString("clientToken").isBlank()) throw AccountFailure("authentication_not_configured")
                FacebookSdk.setApplicationId(facebook.getString("appId"))
                FacebookSdk.setClientToken(facebook.getString("clientToken"))
                FacebookSdk.setGraphApiVersion(facebook.getString("version"))
                @Suppress("DEPRECATION")
                FacebookSdk.sdkInitialize(context)
                val token = suspendCancellableCoroutine<String> { continuation ->
                    val manager = LoginManager.getInstance()
                    val callback = activity.facebookCallbacks
                    manager.registerCallback(callback, object : FacebookCallback<LoginResult> {
                        override fun onSuccess(result: LoginResult) {
                            manager.unregisterCallback(callback)
                            if (continuation.isActive) continuation.resume(result.accessToken.token)
                        }
                        override fun onCancel() {
                            manager.unregisterCallback(callback)
                            if (continuation.isActive) continuation.resumeWithException(AccountFailure("cancelled"))
                        }
                        override fun onError(error: FacebookException) {
                            manager.unregisterCallback(callback)
                            if (continuation.isActive) continuation.resumeWithException(AccountFailure("login_failed"))
                        }
                    })
                    continuation.invokeOnCancellation { manager.unregisterCallback(callback) }
                    manager.logInWithReadPermissions(activity, listOf("public_profile"))
                }
                token
            }
            else -> throw AccountFailure("authentication_not_configured")
        }
        restore(AccountApi.signIn(BuildConfig.API_ORIGIN, provider, credential))
        if (identity == null) throw AccountFailure("invalid_session")
    }
    suspend fun token(): String = savedSession?.getString("token") ?: throw AccountFailure("invalid_session")
    suspend fun signOut() {
        savedSession?.let { AccountApi.signOut(BuildConfig.API_ORIGIN, it.getString("token")) }
        savedSession = null
        if (FacebookSdk.isInitialized()) LoginManager.getInstance().logOut()
        runCatching { CredentialManager.create(context).clearCredentialState(ClearCredentialStateRequest()) }
    }
}
