const express = require('express');
const AWS = require('aws-sdk');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

const app = express();
const PORT = 5000;

// AWS S3 Config
const s3 = new AWS.S3({
  region: 'us-east-1', // Change to your region
});

// Bucket Name
const BUCKET = 'multi-blogs-1414';

// Homepage: List files
app.get('/', async (req, res) => {
  try {
    const data = await s3.listObjectsV2({ Bucket: BUCKET }).promise();
    let files = data.Contents ? data.Contents.map(item => item.Key) : [];
    res.send(`
      <h2>Uploaded Files</h2>
      <a href="/upload">Upload New</a>
      <ul>
        ${files.map(f => `<li>${f} 
          <a href="/download/${f}">Download</a> |
          <a href="/delete/${f}">Delete</a>
        </li>`).join('')}
      </ul>
    `);
  } catch (err) {
    res.status(500).send('Error listing files: ' + err);
  }
});

// Upload form
app.get('/upload', (req, res) => {
  res.send(`
    <h2>Upload File</h2>
    <form action="/upload" method="post" enctype="multipart/form-data">
      <input type="file" name="file" />
      <button type="submit">Upload</button>
    </form>
  `);
});

// Handle file upload
app.post('/upload', upload.single('file'), async (req, res) => {
  try {
    await s3.putObject({
      Bucket: BUCKET,
      Key: req.file.originalname,
      Body: req.file.buffer
    }).promise();
    res.redirect('/');
  } catch (err) {
    res.status(500).send('Upload failed: ' + err);
  }
});

// Download file
app.get('/download/:filename', (req, res) => {
  const filename = req.params.filename;
  const url = s3.getSignedUrl('getObject', {
    Bucket: BUCKET,
    Key: filename,
    Expires: 60 // Link valid for 60s
  });
  res.redirect(url);
});

// Delete file
app.get('/delete/:filename', async (req, res) => {
  try {
    await s3.deleteObject({
      Bucket: BUCKET,
      Key: req.params.filename
    }).promise();
    res.redirect('/');
  } catch (err) {
    res.status(500).send('Delete failed: ' + err);
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
