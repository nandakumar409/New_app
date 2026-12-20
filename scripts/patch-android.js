// Adds camera/notification permissions and turns off Android cloud backup (privacy).
const fs = require('fs');
const file = 'android/app/src/main/AndroidManifest.xml';
let xml = fs.readFileSync(file, 'utf8');

xml = xml.replace(/android:allowBackup="true"/, 'android:allowBackup="false"');

const extra = `
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-feature android:name="android.hardware.camera" android:required="false" />
`;
if (!xml.includes('android.permission.CAMERA')) {
  xml = xml.replace('</manifest>', extra + '</manifest>');
}
fs.writeFileSync(file, xml);
console.log('Manifest patched');
