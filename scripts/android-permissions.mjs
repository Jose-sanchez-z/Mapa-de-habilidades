import { readFileSync, writeFileSync } from 'node:fs'
const path = 'android/app/src/main/AndroidManifest.xml'
const xml = readFileSync(path, 'utf8')
if (!xml.includes('</manifest>')) throw Error('AndroidManifest.xml incompleto')
// WebChromeClient requests both permissions when getUserMedia opens the microphone.
const missing = ['RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS']
  .map((name) => 'android.permission.' + name)
  .filter((name) => !xml.includes('android:name="' + name + '"'))
if (missing.length) {
  const tags = missing.map(
    (name) => '    <uses-permission android:name="' + name + '" />',
  )
  writeFileSync(
    path,
    xml.replace('</manifest>', [...tags, '</manifest>'].join('\n')),
  )
}
