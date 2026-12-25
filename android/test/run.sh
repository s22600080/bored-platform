#!/usr/bin/env bash
# 켜져 있는 에뮬레이터에서: ① 시험용 앱으로 전체 확인 ② 실제로 올릴 앱(코드 줄인 것)이 켜지는지 확인
set -u
OUT=$1; APKS=$2; mkdir -p "$OUT"
adb install -r "$APKS"/debug.apk || exit 1
node --experimental-strip-types android/test/device.mjs "$OUT"; r=$?
adb logcat -d > "$OUT/logcat.txt"
adb uninstall app.bored.play >/dev/null
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
keytool -genkeypair -keystore /tmp/t.jks -storepass android -alias t -keyalg RSA -validity 10 -dname CN=test 2>/dev/null
"$BT/zipalign" -f 4 "$APKS/release-unsigned.apk" /tmp/r.apk && "$BT/apksigner" sign --ks /tmp/t.jks --ks-pass pass:android /tmp/r.apk
adb logcat -c; adb install /tmp/r.apk || exit 1
adb shell am start -W -n app.bored.play/.MainActivity | tee "$OUT/release-start.txt"
sleep 6; adb exec-out screencap -p > "$OUT/19-release.png"
adb shell uiautomator dump /sdcard/u.xml >/dev/null; adb shell cat /sdcard/u.xml > "$OUT/release-ui.xml"
if grep -q "오늘의 도전" "$OUT/release-ui.xml" && ! adb logcat -d -b crash | grep -q app.bored.play; then echo "통과  올릴 앱이 켜진다" | tee -a "$OUT/report.txt"; else echo "실패  올릴 앱" | tee -a "$OUT/report.txt"; r=1; fi
exit $r
