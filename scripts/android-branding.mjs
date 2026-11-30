// Reapply the launcher and startup identity when Capacitor regenerates Android.
import { readFileSync, writeFileSync } from 'node:fs'
const res = 'android/app/src/main/res'
const manifest = 'android/app/src/main/AndroidManifest.xml'
writeFileSync(res + '/drawable/skillmap_icon.xml', `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="48dp" android:height="48dp" android:viewportWidth="40" android:viewportHeight="40">
    <path android:fillColor="#F9B94D" android:pathData="M10,0h20q10,0 10,10v20q0,10 -10,10h-20q-10,0 -10,-10v-20q0,-10 10,-10z" />
    <path android:strokeColor="#252015" android:strokeWidth="2.5" android:strokeLineJoin="round"
        android:pathData="M7,15l13,-7 13,7 -13,7z M7,20l13,7 13,-7 M7,25l13,7 13,-7" />
</vector>\n`)
const xml = readFileSync(manifest, 'utf8')
writeFileSync(manifest, xml.replace(/@mipmap\/ic_launcher(?:_round)?"/g, '@drawable/skillmap_icon"'))
const styles = res + '/values/styles.xml'
writeFileSync(styles, readFileSync(styles, 'utf8').replace(
  '<item name="android:background">@drawable/splash</item>',
  '<item name="android:background">#101112</item>\n        <item name="windowSplashScreenBackground">#101112</item>\n        <item name="windowSplashScreenAnimatedIcon">@drawable/skillmap_icon</item>'
))
