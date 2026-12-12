// Snapshot mode on Android (run after `tauri android init`, before the build):
// - declares the microphone permissions. wry asks for them at runtime when the
//   page calls getUserMedia, but Android only grants what the manifest lists;
// - adds a "Capture a Snapshot" home-screen shortcut (long-press the app icon)
//   that opens anchor://snapshot/capture, the PIN-free capture screen.
// The generated project is not committed, so this runs on every CI build.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const appDir = process.argv[2] ?? 'src-tauri/gen/android/app'
const manifestPath = join(appDir, 'src/main/AndroidManifest.xml')
const tauriConfig = JSON.parse(await readFile('src-tauri/tauri.conf.json', 'utf8'))
const packageName = tauriConfig.identifier

let manifest = await readFile(manifestPath, 'utf8')

for (const permission of ['android.permission.RECORD_AUDIO', 'android.permission.MODIFY_AUDIO_SETTINGS']) {
  if (manifest.includes(`"${permission}"`)) continue
  const line = `    <uses-permission android:name="${permission}" />\n`
  const internet = manifest.match(/^[ \t]*<uses-permission android:name="android\.permission\.INTERNET"\s*\/>\r?\n/m)
  if (internet) {
    manifest = manifest.replace(internet[0], `${internet[0]}${line}`)
  } else {
    const application = manifest.indexOf('<application')
    if (application < 0) throw new Error(`Could not find <application> in ${manifestPath}`)
    manifest = `${manifest.slice(0, application)}${line.trimStart()}    ${manifest.slice(application)}`
  }
}

// The shortcut belongs on the launcher activity.
if (!manifest.includes('android.app.shortcuts')) {
  const launcher = manifest.indexOf('android.intent.category.LAUNCHER')
  if (launcher < 0) throw new Error(`Could not find the launcher activity in ${manifestPath}`)
  const activityEnd = manifest.indexOf('</activity>', launcher)
  if (activityEnd < 0) throw new Error(`Could not find the end of the launcher activity in ${manifestPath}`)
  const meta = '            <meta-data android:name="android.app.shortcuts" android:resource="@xml/snapshot_shortcuts" />\n        '
  manifest = `${manifest.slice(0, activityEnd)}${meta}${manifest.slice(activityEnd).replace(/^\s*/, '')}`
}

await writeFile(manifestPath, manifest)

const activityMatch = manifest.match(/<activity[^>]*android:name="([^"]+)"[^>]*>[\s\S]*?android\.intent\.category\.LAUNCHER/)
const activityName = activityMatch?.[1] ?? '.MainActivity'
const targetClass = activityName.startsWith('.') ? `${packageName}${activityName}` : activityName

const shortcutsPath = join(appDir, 'src/main/res/xml/snapshot_shortcuts.xml')
await mkdir(dirname(shortcutsPath), { recursive: true })
await writeFile(shortcutsPath, `<?xml version="1.0" encoding="utf-8"?>
<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">
    <shortcut
        android:shortcutId="capture_snapshot"
        android:enabled="true"
        android:icon="@mipmap/ic_launcher"
        android:shortcutShortLabel="@string/snapshot_capture_short"
        android:shortcutLongLabel="@string/snapshot_capture_long">
        <intent
            android:action="android.intent.action.VIEW"
            android:data="anchor://snapshot/capture"
            android:targetPackage="${packageName}"
            android:targetClass="${targetClass}" />
    </shortcut>
</shortcuts>
`)

const stringsPath = join(appDir, 'src/main/res/values/snapshot_strings.xml')
await mkdir(dirname(stringsPath), { recursive: true })
await writeFile(stringsPath, `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="snapshot_capture_short">Capture</string>
    <string name="snapshot_capture_long">Capture a Snapshot</string>
</resources>
`)

console.log(`Added the microphone permissions and the Snapshot capture shortcut (${targetClass}) to ${manifestPath}`)
