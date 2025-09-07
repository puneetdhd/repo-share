const https = require("https");
const fs = require("fs");
const path = require("path");

const models = [
  "tiny_face_detector_model-weights_manifest.json",
  "tiny_face_detector_model-shard1",
  "face_landmark_68_model-weights_manifest.json",
  "face_landmark_68_model-shard1",
  "face_recognition_model-weights_manifest.json",
  "face_recognition_model-shard1",
  "face_recognition_model-shard2",
  "face_expression_model-weights_manifest.json",
  "face_expression_model-shard1",
];

const baseUrl =
  "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/";
const modelsDir = path.join(__dirname, "../public/models");

// Create models directory if it doesn't exist
if (!fs.existsSync(modelsDir)) {
  fs.mkdirSync(modelsDir, { recursive: true });
}

function downloadFile(url, filepath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filepath);

    https
      .get(url, (response) => {
        if (response.statusCode !== 200) {
          reject(
            new Error(`Failed to download ${url}: ${response.statusCode}`)
          );
          return;
        }

        response.pipe(file);

        file.on("finish", () => {
          file.close();
          console.log(`Downloaded: ${path.basename(filepath)}`);
          resolve();
        });

        file.on("error", (err) => {
          fs.unlink(filepath, () => {}); // Delete the file on error
          reject(err);
        });
      })
      .on("error", (err) => {
        reject(err);
      });
  });
}

async function downloadModels() {
  console.log("Downloading face-api.js models...");

  try {
    for (const model of models) {
      const url = baseUrl + model;
      const filepath = path.join(modelsDir, model);

      // Skip if file already exists
      if (fs.existsSync(filepath)) {
        console.log(`Skipped (already exists): ${model}`);
        continue;
      }

      await downloadFile(url, filepath);
    }

    console.log("All models downloaded successfully!");
  } catch (error) {
    console.error("Error downloading models:", error);
    process.exit(1);
  }
}

downloadModels();
