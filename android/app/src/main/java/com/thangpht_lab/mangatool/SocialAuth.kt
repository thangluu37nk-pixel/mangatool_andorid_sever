package com.thangpht_lab.mangatool

import android.content.Context
import androidx.credentials.CredentialManager
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.auth.FacebookAuthProvider
import com.facebook.FacebookSdk
import com.facebook.FacebookCallback
import com.facebook.FacebookException
import com.facebook.login.LoginManager
import com.facebook.login.LoginResult
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.tasks.await
import org.json.JSONObject
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

class SocialAuth(private val context: Context) {
    private var auth: FirebaseAuth? = null
    val identity: AccountIdentity? get() = auth?.currentUser?.let { user ->
        AccountIdentity(user.uid, user.displayName.orEmpty(), user.providerData.firstOrNull { it.providerId in listOf("google.com", "facebook.com") }?.providerId.orEmpty())
    }
    fun configure(config: JSONObject) {
        val options = config.getJSONObject("android")
        if (listOf("appId", "apiKey", "projectId").any { options.optString(it).isBlank() }) throw AccountFailure("authentication_not_configured")
        val app = FirebaseApp.getApps(context).firstOrNull { it.name == "mangatool" } ?: FirebaseApp.initializeApp(context, FirebaseOptions.Builder().setApplicationId(options.getString("appId")).setApiKey(options.getString("apiKey")).setProjectId(options.getString("projectId")).build(), "mangatool")
        if (app.options.projectId != options.getString("projectId")) throw AccountFailure("authentication_not_configured")
        auth = FirebaseAuth.getInstance(app)
    }
    suspend fun signIn(provider: String, activity: MainActivity, config: JSONObject) {
        configure(config)
        if (!config.getJSONObject("providers").optBoolean(provider)) throw AccountFailure("authentication_not_configured")
        val credential = when (provider) {
            "google" -> {
                val id = config.optString("googleClientId")
                if (id.isBlank()) throw AccountFailure("authentication_not_configured")
                val option = GetSignInWithGoogleOption.Builder(id).build()
                val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
                val result = CredentialManager.create(activity).getCredential(activity, request).credential
                if (result !is CustomCredential || result.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) throw AccountFailure("invalid_session")
                GoogleAuthProvider.getCredential(GoogleIdTokenCredential.createFrom(result.data).idToken, null)
            }
            "facebook" -> {
                val facebook = config.getJSONObject("facebook")
                if (facebook.optString("appId").isBlank() || facebook.optString("clientToken").isBlank()) throw AccountFailure("authentication_not_configured")
                FacebookSdk.setApplicationId(facebook.getString("appId"))
                FacebookSdk.setClientToken(facebook.getString("clientToken"))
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
                    manager.logInWithReadPermissions(activity, listOf("public_profile", "email"))
                }
                FacebookAuthProvider.getCredential(token)
            }
            else -> throw AccountFailure("authentication_not_configured")
        }
        auth!!.signInWithCredential(credential).await()
    }
    suspend fun token(): String = auth?.currentUser?.getIdToken(false)?.await()?.token ?: throw AccountFailure("invalid_session")
    suspend fun signOut() {
        auth?.signOut()
        if (FacebookSdk.isInitialized()) LoginManager.getInstance().logOut()
        runCatching { CredentialManager.create(context).clearCredentialState(ClearCredentialStateRequest()) }
    }
}
