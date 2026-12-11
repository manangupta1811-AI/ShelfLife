#!/usr/bin/env bash
# Build the ShelfLife APK without Gradle: aapt2 -> javac -> d8 -> zipalign -> apksigner.
set -euo pipefail

SDK="${ANDROID_SDK:-$HOME/sdk}"
export JAVA_HOME="${JAVA_HOME:-$HOME/jdk/jdk-17.0.21.1+2}"
export PATH="$JAVA_HOME/bin:$PATH"
BT="$SDK/android-14"                 # build-tools 34.0.0
PLATFORM="$SDK/android-34/android.jar"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/build"
KEYSTORE="${SHELFLIFE_KEYSTORE:-$HOME/work/keys/shelflife.keystore}"
PASSFILE="${SHELFLIFE_PASSFILE:-$HOME/work/keys/pass.txt}"
VERSION_NAME="$(grep -o 'android:versionName="[^"]*"' "$ROOT/android/AndroidManifest.xml" | head -1 | cut -d'"' -f2)"
VERSION_CODE="$(grep -o 'android:versionCode="[^"]*"' "$ROOT/android/AndroidManifest.xml" | head -1 | cut -d'"' -f2)"

rm -rf "$OUT"
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex"

echo "==> bundling the web app into assets"
rm -rf "$ROOT/android/assets"
mkdir -p "$ROOT/android/assets"
cp -r "$ROOT/app" "$ROOT/android/assets/app"

echo "==> compiling resources"
"$BT/aapt2" compile --dir "$ROOT/android/res" -o "$OUT/res.zip"

echo "==> linking"
"$BT/aapt2" link \
  -o "$OUT/base.apk" \
  -I "$PLATFORM" \
  --manifest "$ROOT/android/AndroidManifest.xml" \
  -A "$ROOT/android/assets" \
  --java "$OUT/gen" \
  --min-sdk-version 23 \
  --target-sdk-version 34 \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION_NAME" \
  --auto-add-overlay \
  "$OUT/res.zip"

echo "==> compiling java"
find "$ROOT/android/java" "$OUT/gen" -name '*.java' > "$OUT/sources.txt"
javac -source 8 -target 8 -nowarn -bootclasspath "$PLATFORM" -classpath "$PLATFORM" \
  -d "$OUT/classes" @"$OUT/sources.txt"

echo "==> dexing"
find "$OUT/classes" -name '*.class' > "$OUT/classes.txt"
"$BT/d8" --min-api 23 --lib "$PLATFORM" --output "$OUT/dex" @"$OUT/classes.txt"

echo "==> packaging"
cd "$OUT"
cp base.apk unsigned.apk
zip -q -j unsigned.apk dex/classes.dex
"$BT/zipalign" -f -p 4 unsigned.apk aligned.apk

echo "==> signing"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass "file:$PASSFILE" \
  --ks-key-alias shelflife --out "$OUT/ShelfLife-$VERSION_NAME.apk" aligned.apk
"$BT/apksigner" verify --print-certs "$OUT/ShelfLife-$VERSION_NAME.apk" | head -4

echo "==> done"
ls -la "$OUT/ShelfLife-$VERSION_NAME.apk"
