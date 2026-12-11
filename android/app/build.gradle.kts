import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// The upload key never lives in this repository. Point SNOW_OUTLOOK_KEYSTORE_PROPERTIES
// at a keystore.properties file (storeFile, storePassword, keyAlias, keyPassword)
// kept somewhere private, then run ./gradlew bundleRelease.
val keyProps = System.getenv("SNOW_OUTLOOK_KEYSTORE_PROPERTIES")
    ?.let { file(it) }?.takeIf { it.exists() }
    ?.let { f -> Properties().apply { f.inputStream().use { load(it) } } }

android {
    namespace = "io.github.dbpeterson320.snowoutlook"
    compileSdk = 36

    defaultConfig {
        applicationId = "io.github.dbpeterson320.snowoutlook"
        minSdk = 26
        targetSdk = 36
        versionCode = 3
        versionName = "2.2.0"
    }

    signingConfigs {
        if (keyProps != null) create("upload") {
            storeFile = file(keyProps.getProperty("storeFile"))
            storePassword = keyProps.getProperty("storePassword")
            keyAlias = keyProps.getProperty("keyAlias")
            keyPassword = keyProps.getProperty("keyPassword")
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            if (keyProps != null) signingConfig = signingConfigs.getByName("upload")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    // Opens the Snow Outlook website full-screen in Chrome (a Trusted Web Activity)
    implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.5.0")
    implementation(project(":widgets"))
}
