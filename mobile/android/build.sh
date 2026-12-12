#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
: "${TOOLS:?Android build-tools 35}" "${ANDROID_JAR:?platforms/android-35/android.jar}" "${ECJ:?Eclipse compiler 3.39}"
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
mkdir "$dir"/{assets,classes,java,dex}
cp ../../evidence/Milad-Command.html "$dir/assets/"
"$TOOLS/aapt2" compile --dir res -o "$dir/res.zip"
"$TOOLS/aapt2" link -I "$ANDROID_JAR" --manifest AndroidManifest.xml --java "$dir/java" -A "$dir/assets" -o "$dir/base.apk" "$dir/res.zip"
java -jar "$ECJ" -1.8 -encoding UTF-8 -bootclasspath "$ANDROID_JAR:$TOOLS/core-lambda-stubs.jar" -d "$dir/classes" src/*.java "$dir/java/com/miladsaadat/command/R.java"
(cd "$dir/classes" && zip -qr ../classes.jar .)
"$TOOLS/d8" --min-api 26 --lib "$ANDROID_JAR" --output "$dir/dex" "$dir/classes.jar"
(cd "$dir/dex" && zip -q ../base.apk classes.dex)
"$TOOLS/zipalign" -f 4 "$dir/base.apk" "$dir/aligned.apk"
signing="${MC_KEYSTORE:-$dir/dev.jks}"
if [[ -z "${MC_KEYSTORE:-}" ]];then
 export MC_PASS="$(openssl rand -hex 24)"
 keytool -genkeypair -keystore "$signing" -storepass:env MC_PASS -alias preview -keyalg RSA -keysize 2048 -validity 365 -dname "CN=Milad Command Local Test"
fi
apk=../../evidence/Milad-Command-test.apk
"$TOOLS/apksigner" sign --ks "$signing" --ks-pass env:MC_PASS --out "$apk" "$dir/aligned.apk"
"$TOOLS/apksigner" verify --verbose "$apk"
