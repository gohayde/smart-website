#!/usr/bin/env node
// Mechanical frame extraction: given a video clip, get its duration via ffprobe and pull evenly-spaced
// preview frames across the FULL duration (not just one frame at 0:01), per Step 2.5's mandatory rule
// that a clip's content must never be inferred from filename/duration/a single early frame.
//
// This script only extracts frames — it does NOT interpret what they show. The model must still read
// each extracted image with its image-reading tool and genuinely look at it before describing the clip.
//
// Usage: node extract-frames.mjs --clip <path-to-video> --out <preview-folder> [--interval 5] [--max-frames 12]

import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 ? process.argv[i + 1] : fallback;
}

const clip = arg("clip", null);
const outDir = path.resolve(arg("out", "./preview-frames"));
const interval = Number(arg("interval", "5"));
const maxFrames = Number(arg("max-frames", "12"));

if (!clip || !fs.existsSync(clip)) {
  console.error("[extract-frames] --clip must point to an existing video file.");
  process.exit(1);
}

function checkFfmpeg() {
  try {
    execSync("ffmpeg -version", { stdio: "pipe" });
    execSync("ffprobe -version", { stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}

if (!checkFfmpeg()) {
  console.error("[extract-frames] ffmpeg/ffprobe not found on PATH. Install ffmpeg, or ask the user to, before this skill can ground prompts in real footage.");
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });

// 1. Get duration
let duration;
try {
  const out = execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${clip}"`, { encoding: "utf8" });
  duration = parseFloat(out.trim());
} catch (e) {
  console.error("[extract-frames] ffprobe failed to read duration:", e.message);
  process.exit(1);
}

if (!duration || duration <= 0) {
  console.error("[extract-frames] Could not determine a valid clip duration.");
  process.exit(1);
}

// 2. Compute evenly-spaced timestamps across the FULL duration
const clipName = path.basename(clip, path.extname(clip));
const timestamps = [];
for (let t = 0; t < duration; t += interval) {
  timestamps.push(t);
  if (timestamps.length >= maxFrames) break;
}
// always include a frame near the very end if not already close to one
if (duration - timestamps[timestamps.length - 1] > interval / 2 && timestamps.length < maxFrames) {
  timestamps.push(Math.max(0, duration - 0.5));
}

console.log(`[extract-frames] clip duration: ${duration.toFixed(2)}s — extracting ${timestamps.length} frames at ${interval}s intervals`);

const savedFrames = [];
for (const t of timestamps) {
  const frameName = `${clipName}-t${t.toFixed(1).replace(".", "_")}.jpg`;
  const framePath = path.join(outDir, frameName);
  try {
    execSync(`ffmpeg -y -ss ${t} -i "${clip}" -frames:v 1 -q:v 3 "${framePath}"`, { stdio: "pipe" });
    savedFrames.push(framePath);
  } catch (e) {
    console.error(`[extract-frames] failed to extract frame at t=${t}:`, e.message);
  }
}

console.log(JSON.stringify({
  clip,
  durationSeconds: duration,
  intervalSeconds: interval,
  framesExtracted: savedFrames.length,
  framePaths: savedFrames,
  reminder: "These are scratch preview frames for research only — read each one with the image tool before describing the clip in any prompt. Delete or mark as temporary once the real content has been identified, per Step 2.5.",
}, null, 2));
