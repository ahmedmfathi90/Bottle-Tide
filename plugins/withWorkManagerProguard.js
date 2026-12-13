const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('@expo/config-plugins');

const PROGUARD_MARKER = '# [withWorkManagerProguard]';
const PROGUARD_RULES = `
${PROGUARD_MARKER}
# Keep WorkManager and Room database reflective constructors from being stripped by R8 full mode
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class androidx.work.impl.WorkDatabase { *; }
-keep class androidx.work.impl.WorkDatabase_Impl { *; }
-keep class * extends androidx.work.InputMerger { <init>(); }
-keep class * extends androidx.work.Worker { <init>(android.content.Context, androidx.work.WorkerParameters); }
-keep class * extends androidx.work.ListenableWorker { <init>(android.content.Context, androidx.work.WorkerParameters); }
`;

module.exports = function withWorkManagerProguard(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const proguardPath = path.join(
        modConfig.modRequest.platformProjectRoot,
        'app',
        'proguard-rules.pro'
      );

      let contents = '';
      if (fs.existsSync(proguardPath)) {
        contents = fs.readFileSync(proguardPath, 'utf8');
      }

      if (!contents.includes(PROGUARD_MARKER)) {
        fs.writeFileSync(proguardPath, `${contents.trimEnd()}\n${PROGUARD_RULES}`, 'utf8');
      }

      return modConfig;
    },
  ]);
};
