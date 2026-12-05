# Android builds

The two APKs load the configured Rapid AID website. Build with JDK 17, Android SDK Platform 35 and Build Tools 35.0.0. Set JAVA_HOME and ANDROID_HOME, then run either:

    python3 android/build.py https://rapid.example.com
    python3 android/build.py http://192.168.100.21:3000

The HTTPS hostname must point to the deployed app. The LAN address must be reachable by the phone. APKs are written to frontend/public/downloads. Rebuild whenever the origin changes and increase versionCode in AndroidManifest.template.xml for each release.

The build uses android/.signing/test.jks. Preserve this keystore privately and back it up securely. The same signing key is required to update already installed apps. If it is lost, a newly generated key requires uninstalling the old app before installing the new build.

Sign in to an approved facility and allow Android notifications. The shift service needs a connection to the server, and Android may stop background work. Reopen the inbox to reconnect or use Shift alerts to resume a stopped shift. Tap an assignment notification to open the inbox.
