import java.net.URI
import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.compose)
}

val deployedApi = providers.gradleProperty("mangatoolApiUrl").orElse("").get().trim().trimEnd('/')
val origin = deployedApi.takeIf { it.isNotEmpty() }?.let(URI::create)
require(origin == null || (
    origin.scheme == "https" && origin.host != null && origin.userInfo == null &&
        origin.path.isEmpty() && origin.query == null && origin.fragment == null
)) {
    "Use an HTTPS origin for mangatoolApiUrl."
}
val quotedApi = "\"$deployedApi\""
val uploadKeyFile = rootProject.file("keystore.properties")
val uploadKey = Properties().apply {
    if (uploadKeyFile.isFile) uploadKeyFile.inputStream().use { load(it) }
}
val signingFields = listOf("storeFile", "storePassword", "keyAlias", "keyPassword")
val hasUploadKey = signingFields.all { !uploadKey.getProperty(it).isNullOrBlank() }

android {
    namespace = "com.thangpht_lab.mangatool"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.thangpht_lab.mangatool"
        minSdk = 26
        targetSdk = 36
        versionCode = 6
        versionName = "0.6.0"
        buildConfigField("String", "API_ORIGIN", quotedApi)
        buildConfigField("String", "GITHUB_API", "\"https://api.github.com\"")
    }

    signingConfigs {
        if (hasUploadKey) create("production") {
            storeFile = rootProject.file(uploadKey.getProperty("storeFile"))
            storePassword = uploadKey.getProperty("storePassword")
            keyAlias = uploadKey.getProperty("keyAlias")
            keyPassword = uploadKey.getProperty("keyPassword")
        }
    }

    buildTypes {
        release {
            if (hasUploadKey) signingConfig = signingConfigs.getByName("production")
        }
        debug {
            if (providers.gradleProperty("syncTest").orNull == "true") applicationIdSuffix = ".synctest"
            val githubApi = providers.gradleProperty("githubApiUrl").orElse("https://api.github.com").get()
            require(githubApi == "https://api.github.com" || githubApi.matches(Regex("http://127\\.0\\.0\\.1:[0-9]+")))
            buildConfigField("String", "GITHUB_API", "\"$githubApi\"")
            buildConfigField("String", "API_ORIGIN", if (deployedApi.isEmpty()) "\"http://127.0.0.1:3000\"" else quotedApi)
        }
    }

    buildFeatures {
        buildConfig = true
        compose = true
    }
}

val validateProductionRelease by tasks.registering {
    doLast {
        require(deployedApi.isNotBlank() && origin?.host?.lowercase() !in setOf("localhost", "127.0.0.1", "0.0.0.0", "::1", "[::1]")) {
            "Release requires your public HTTPS API URL. Use -PmangatoolApiUrl=https://your-api-domain."
        }
        require(hasUploadKey) {
            "Release requires android/keystore.properties. Copy keystore.properties.example and configure your upload key locally."
        }
        require(rootProject.file(uploadKey.getProperty("storeFile")).isFile) {
            "The configured upload keystore file does not exist."
        }
    }
}
tasks.matching { it.name == "preReleaseBuild" }.configureEach { dependsOn(validateProductionRelease) }

dependencies {
    implementation(libs.activity.compose)
    implementation(platform("com.google.firebase:firebase-bom:34.13.0"))
    implementation("com.google.firebase:firebase-auth")
    implementation("androidx.credentials:credentials:1.6.0")
    implementation("androidx.credentials:credentials-play-services-auth:1.6.0")
    implementation("com.google.android.libraries.identity.googleid:googleid:1.1.1")
    implementation("com.facebook.android:facebook-login:19.1.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-play-services:1.10.2")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.6.1")
    implementation(platform(libs.compose.bom))
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
    implementation(libs.compose.material3)
    implementation("androidx.compose.material:material-icons-extended")
}
