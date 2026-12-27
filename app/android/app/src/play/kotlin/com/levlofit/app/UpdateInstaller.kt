package com.levlofit.app

import android.app.Activity
import io.flutter.plugin.common.MethodChannel

// The Google Play build updates through Play only, so the in-app updater (src/updater) is not in it.
object UpdateInstaller {
    const val CHANNEL = "levlofit/update"

    fun handle(activity: Activity, url: String, sha256: String, result: MethodChannel.Result) = result.notImplemented()
}
