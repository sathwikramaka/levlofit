package com.levlofit.app

import android.graphics.drawable.ColorDrawable
import android.telephony.TelephonyManager
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.embedding.engine.plugins.FlutterPlugin
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        // The Health Connect bridge exists only in builds made with -Plevlofit.healthConnect=true; elsewhere the app's
        // step card reports "not available" and nothing is requested.
        runCatching { Class.forName("com.levlofit.app.HealthConnectPlugin").getDeclaredConstructor().newInstance() as FlutterPlugin }
            .onSuccess { flutterEngine.plugins.add(it) }
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, UpdateInstaller.CHANNEL).setMethodCallHandler { call, result ->
            if (call.method != "install") return@setMethodCallHandler result.notImplemented()
            UpdateInstaller.handle(this, call.argument<String>("url") ?: "", call.argument<String>("sha256") ?: "", result)
        }
        // The country of the mobile network, else of the SIM ("in"), for emergency numbers. Needs no permission.
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "levlofit/country").setMethodCallHandler { call, result ->
            if (call.method != "country") return@setMethodCallHandler result.notImplemented()
            val phone = getSystemService(TelephonyManager::class.java)
            result.success(runCatching { phone.networkCountryIso.ifEmpty { phone.simCountryIso } }.getOrNull())
        }
        // The page colour behind the app: from Android 15 the three-button bar takes its colour from here, not from the app.
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "levlofit/window").setMethodCallHandler { call, result ->
            if (call.method != "background") return@setMethodCallHandler result.notImplemented()
            window.setBackgroundDrawable(ColorDrawable((call.arguments as Number).toInt()))
            result.success(null)
        }
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, TodayWidget.CHANNEL).setMethodCallHandler { call, result ->
            if (call.method != "refresh") return@setMethodCallHandler result.notImplemented()
            TodayWidget.refresh(this)
            result.success(null)
        }
    }
}
