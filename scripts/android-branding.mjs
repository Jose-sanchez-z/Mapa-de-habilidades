// Reapply the launcher and startup identity when Capacitor regenerates Android.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const res = 'android/app/src/main/res'
const manifest = 'android/app/src/main/AndroidManifest.xml'
// Reuse the web mark so the launcher and splash screen follow the same route.
const svg = readFileSync('public/icon.svg', 'utf8')
const mark = svg.match(/<path fill="(#[0-9a-f]+)" d="([^"]+)"/i)
if (!mark) throw Error('Falta la ruta de SkillMap en public/icon.svg')
const path = `<path android:fillColor="${mark[1]}" android:pathData="${mark[2].replace(/\s+/g, ' ')}" />`
const ns = 'xmlns:android="http://schemas.android.com/apk/res/android"'
function vector(name, size, content) {
  writeFileSync(`${res}/drawable/${name}.xml`, `<vector ${ns}
    android:width="${size}dp" android:height="${size}dp"
    android:viewportWidth="1254" android:viewportHeight="1254">
    ${content}
</vector>\n`)
}

// Android 6–7 uses the rounded tile directly.
vector('skillmap_icon', 48, `<path android:fillColor="#FFB844"
        android:pathData="M300 0 H954 Q1254 0 1254 300 V954 Q1254 1254 954 1254 H300 Q0 1254 0 954 V300 Q0 0 300 0 Z" />
    ${path}`)

// Keep the full mark in the 66dp safe circle of the 108dp adaptive canvas.
vector('skillmap_route', 108, `<group android:pivotX="627" android:pivotY="627"
        android:scaleX="0.68" android:scaleY="0.68">
        ${path}
    </group>`)
const adaptive = res + '/drawable-anydpi-v26'
mkdirSync(adaptive, { recursive: true })
writeFileSync(adaptive + '/skillmap_icon.xml', `<adaptive-icon ${ns}>
    <background android:drawable="@drawable/skillmap_amber" />
    <foreground android:drawable="@drawable/skillmap_route" />
</adaptive-icon>\n`)
writeFileSync(res + '/drawable/skillmap_amber.xml', `<shape ${ns} android:shape="rectangle">
    <gradient android:angle="315" android:startColor="#FFCE60" android:endColor="#F59A22" />
</shape>\n`)

const xml = readFileSync(manifest, 'utf8')
writeFileSync(manifest, xml.replace(/@mipmap\/ic_launcher(?:_round)?"/g, '@drawable/skillmap_icon"'))
const styles = res + '/values/styles.xml'
writeFileSync(styles, readFileSync(styles, 'utf8').replace(
  '<item name="android:background">@drawable/splash</item>',
  '<item name="android:background">#101112</item>\n        <item name="windowSplashScreenBackground">#101112</item>\n        <item name="windowSplashScreenAnimatedIcon">@drawable/skillmap_icon</item>'
))
