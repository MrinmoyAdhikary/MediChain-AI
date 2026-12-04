import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const ANALYZE_SCRIPT = path.join(REPO_ROOT, 'scripts', 'analyze_api.py');

const JSON_START_MARKER = '__MEDICHAIN_JSON_START__';
const JSON_END_MARKER = '__MEDICHAIN_JSON_END__';

async function resolvePythonExecutable() {
  if (process.env.PYTHON_EXECUTABLE) {
    return process.env.PYTHON_EXECUTABLE;
  }

  const candidates = [
    path.join(REPO_ROOT, 'myenv', 'Scripts', 'python.exe'),
    path.join(REPO_ROOT, '.venv', 'Scripts', 'python.exe'),
    path.join(REPO_ROOT, 'myenv', 'bin', 'python'),
    path.join(REPO_ROOT, '.venv', 'bin', 'python'),
  ];

  for (const candidate of candidates) {
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      // Try next candidate
    }
  }

  return 'python';
}

function parseDataUrl(imageBase64, fileName) {
  const dataUrlMatch = /^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/.exec(imageBase64);
  if (dataUrlMatch) {
    const mimeSubtype = dataUrlMatch[1].toLowerCase();
    const ext = mimeSubtype === 'jpeg' ? 'jpg' : mimeSubtype.replace(/[^a-z0-9]/g, '') || 'png';
    return {
      ext,
      buffer: Buffer.from(dataUrlMatch[2], 'base64'),
    };
  }

  const extFromName = path.extname(fileName || '').replace('.', '').toLowerCase();
  return {
    ext: extFromName || 'png',
    buffer: Buffer.from(imageBase64, 'base64'),
  };
}

function extractMarkedJson(stdout) {
  const startIdx = stdout.indexOf(JSON_START_MARKER);
  const endIdx = stdout.indexOf(JSON_END_MARKER);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    throw new Error('Model runner did not return structured JSON output.');
  }
  const rawJson = stdout.slice(startIdx + JSON_START_MARKER.length, endIdx).trim();
  return JSON.parse(rawJson);
}

/**
 * Persist the uploaded image temporarily and run the TensorFlow brain tumor model.
 */
export async function runBrainTumorAnalysis({ fileName, imageBase64 }) {
  const safeName = path.basename(fileName || 'uploaded_scan.png');
  const { ext, buffer } = parseDataUrl(imageBase64, safeName);

  if (!buffer.length) {
    throw new Error('Uploaded image buffer is empty.');
  }

  const tempFilePath = path.join(os.tmpdir(), `medichain-${randomUUID()}.${ext}`);
  const pythonExecutable = await resolvePythonExecutable();

  await fs.writeFile(tempFilePath, buffer);

  try {
    const { stdout } = await execFileAsync(
      pythonExecutable,
      [ANALYZE_SCRIPT, tempFilePath, safeName],
      {
        cwd: REPO_ROOT,
        maxBuffer: 25 * 1024 * 1024,
        timeout: 120000,
      }
    );

    return extractMarkedJson(stdout);
  } catch (error) {
    const stderrText = error?.stderr ? String(error.stderr).trim() : '';
    throw new Error(stderrText || error.message || 'Brain tumor inference failed.');
  } finally {
    await fs.unlink(tempFilePath).catch(() => {});
  }
}
