import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const manifestPath = 'android/app/src/main/AndroidManifest.xml';
let manifest = readFileSync(manifestPath, 'utf8');
if (!manifest.includes('android.permission.REQUEST_INSTALL_PACKAGES')) {
  manifest = manifest.replace('<manifest ', '<manifest ');
  manifest = manifest.replace(/(<manifest[^>]*>)/, '$1\n    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />');
}
if (!manifest.includes('androidx.core.content.FileProvider')) {
  throw new Error('Capacitor FileProvider missing; refusing to build an APK updater without a safe content URI provider.');
}
writeFileSync(manifestPath, manifest, 'utf8');

const pathsDir = 'android/app/src/main/res/xml';
const pathsFile = `${pathsDir}/file_paths.xml`;
mkdirSync(pathsDir, { recursive: true });
let pathsXml = existsSync(pathsFile) ? readFileSync(pathsFile, 'utf8') : '<?xml version="1.0" encoding="utf-8"?>\n<paths xmlns:android="http://schemas.android.com/apk/res/android">\n</paths>';
if (!pathsXml.includes('<cache-path')) {
  pathsXml = pathsXml.replace('</paths>', '    <cache-path name="akher_update_cache" path="." />\n</paths>');
}
writeFileSync(pathsFile, pathsXml, 'utf8');

const gradlePath = 'android/app/build.gradle';
let gradle = readFileSync(gradlePath, 'utf8');
const versionCode = Number(process.env.APP_VERSION_CODE || 1);
const versionName = process.env.APP_VERSION_NAME || '1.0.0';
if (!/versionCode\s+\d+/.test(gradle)) throw new Error('Could not locate Android versionCode.');
if (!/versionName\s+['"][^'"]+['"]/.test(gradle)) throw new Error('Could not locate Android versionName.');
gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
gradle = gradle.replace(/versionName\s+['"][^'"]+['"]/, `versionName "${versionName}"`);

if (process.env.ANDROID_KEYSTORE_PATH) {
  if (!gradle.includes('signingConfigs')) {
    gradle = gradle.replace(/android\\s*\\{/, `android {\\n    signingConfigs {\\n        release {\\n            storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))\\n            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")\\n            keyAlias System.getenv("ANDROID_KEY_ALIAS")\\n            keyPassword System.getenv("ANDROID_KEY_PASSWORD")\\n        }\\n    }\\n`);
  }
  if (!/buildTypes\\s*\\{[\\s\\S]*?release\\s*\\{[\\s\\S]*?signingConfig\\s+signingConfigs\\.release/.test(gradle)) {
    gradle = gradle.replace(/(buildTypes\\s*\\{[\\s\\S]*?release\\s*\\{)/, '$1\\n            signingConfig signingConfigs.release');
  }
}
writeFileSync(gradlePath, gradle, 'utf8');
console.log(`Android manifest and Gradle prepared: ${versionName} (${versionCode}).`);
