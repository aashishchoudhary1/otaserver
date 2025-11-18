const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3000;
const UPDATES_DIR = path.join(__dirname, 'updates');

const APK_DIR = "/mnt/ota/platforms/android/app/build/outputs/apk/debug";
// Ensure updates directory exists
if (!fs.existsSync(UPDATES_DIR)) {
  fs.mkdirSync(UPDATES_DIR);
}

// Version manifest
const versionManifest = {
  currentVersion: '1.0.1',
  minVersion: '1.0.0',
  //updateUrl: `http://YOUR_SERVER_IP:${PORT}/download/update.zip`,
  updateUrl: `http://52.139.217.62:${PORT}/download/update.zip`,
  apkurl: `http://52.139.217.62:${PORT}/download/app-debug.apk`,
 mandatory: false,
  description: 'Bug fixes and improvements',
  releaseDate: new Date().toISOString()
};

// Check for updates endpoint
app.get('/api/check-update', (req, res) => {
  const clientVersion = req.query.version;
  console.log(`Update check from version: ${clientVersion}`);

  if (clientVersion !== versionManifest.currentVersion) {
    res.json({
      updateAvailable: true,
      ...versionManifest
    });
  } else {
    res.json({
      updateAvailable: false,
      currentVersion: versionManifest.currentVersion
    });
  }
});

// Download update endpoint
app.get('/download/update.zip', (req, res) => {
  const updateFile = path.join(UPDATES_DIR, 'update.zip');
  
  if (fs.existsSync(updateFile)) {
    console.log('Serving update file');
    res.download(updateFile);
  } else {
    res.status(404).json({ error: 'Update file not found' });
  }
});

app.get('/download/app-debug.apk', (req, res) => {
  const updateFile = path.join(APK_DIR, 'app-debug.apk');
  
  if (fs.existsSync(updateFile)) {
    console.log('Serving update file');
    res.download(updateFile);
  } else {
    res.status(404).json({ error: 'Update file not found' });
  }
});

app.get('/api/buildscript', (req, res) => {
 exec('sh /mnt/ota/deploy-update.sh', (error, stdout, stderr) => {
  if (error) {
    console.error(`Error: ${error.message}`);
        res.status(404).json({ error: 'error in executing script' });

    return;
  }
  if (stderr) {
    console.error(`stderr: ${stderr}`);
      res.status(404).json({ error: 'error in executing script' });

    return;
  }
  res.json({ success: true, message: 'Script executed successfully' });
  console.log(`stdout: ${stdout}`);
});
});
// Upload new update (for development)
app.post('/api/upload-update', (req, res) => {
  const { version, description } = req.body;
  versionManifest.currentVersion = version;
  versionManifest.description = description;
  versionManifest.releaseDate = new Date().toISOString();
  
  res.json({ success: true, manifest: versionManifest });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`OTA Update Server running on port ${PORT}`);
  console.log(`Update check: http://192.168.29.104:${PORT}/api/check-update`);
});