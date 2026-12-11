plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "io.github.dbpeterson320.snowoutlook"
    compileSdk = 35

    defaultConfig {
        applicationId = "io.github.dbpeterson320.snowoutlook"
        minSdk = 26
        targetSdk = 35
        versionCode = 2
        versionName = "1.1-widgets"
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
