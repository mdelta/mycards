package de.orisian.apps.mycards.language

import android.app.LocaleManager
import android.os.LocaleList
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * Android's per-app language (ADR-0027), so the lock-screen tile and Android's app settings use the
 * language chosen in MyCards. Languages are comma-separated BCP 47 tags; an empty `app` means
 * "System default".
 */
@CapacitorPlugin(name = "AppLanguage")
class AppLanguagePlugin : Plugin() {
    private val localeManager: LocaleManager
        get() = context.getSystemService(LocaleManager::class.java)

    @PluginMethod
    fun get(call: PluginCall) {
        val result = JSObject()
        result.put("app", localeManager.applicationLocales.toLanguageTags())
        result.put("system", localeManager.systemLocales.toLanguageTags())
        call.resolve(result)
    }

    @PluginMethod
    fun set(call: PluginCall) {
        val app = call.getString("app", "")!!
        localeManager.applicationLocales = LocaleList.forLanguageTags(app)
        call.resolve()
    }
}
