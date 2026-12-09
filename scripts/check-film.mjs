// Checks the delivered film and soundtrack before upload. Run from the repo
// root: node scripts/check-film.mjs
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = resolve(".");
const FILM = join(ROOT, "demo", "assets", "tesserae-72s.mp4");
const STEM = join(ROOT, "demo", "assets", "audio", "tesserae-sound-72s.wav");
const MANIFEST = join(ROOT, "demo", "raw", "manifest.json");

function findFfmpeg() {
  if (process.env.FFMPEG && existsSync(process.env.FFMPEG)) return process.env.FFMPEG;
  const link = "C:\\Users\\user\\AppData\\Local\\Microsoft\\WinGet\\Links\\ffmpeg.exe";
  if (existsSync(link) && statSync(link).size > 0) return link;
  const base = "C:\\Users\\user\\AppData\\Local\\Microsoft\\WinGet\\Packages";
  if (existsSync(base)) {
    for (const dir of readdirSync(base)) {
      if (!dir.toLowerCase().includes("ffmpeg")) continue;
      for (const rel of [
        ["ffmpeg-9.1-full_build", "bin", "ffmpeg.exe"],
        ["bin", "ffmpeg.exe"],
      ]) {
        const bin = join(base, dir, ...rel);
        if (existsSync(bin)) return bin;
      }
    }
  }
  return "ffmpeg";
}

const ffmpeg = findFfmpeg();
const ffprobe = join(dirname(ffmpeg), "ffprobe.exe");

function run(bin, args) {
  return spawnSync(bin, args, { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
}

const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
}

check("film exists", existsSync(FILM), FILM);
check("stem exists", existsSync(STEM), STEM);
if (!existsSync(FILM) || !existsSync(STEM)) {
  for (const r of results) console.log(`${r.ok ? "ok  " : "FAIL"} ${r.name} ${r.detail}`);
  process.exit(1);
}

const probe = run(ffprobe, [
  "-v", "error",
  "-show_entries",
  "format=duration,size:stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,sample_rate,channels",
  "-of", "json",
  FILM,
]);
const info = JSON.parse(probe.stdout || "{}");
const v = (info.streams || []).find((s) => s.codec_name === "h264") || {};
const a = (info.streams || []).find((s) => s.codec_name === "aac") || {};
const duration = Number(info.format?.duration || 0);

check("duration 72.000", Math.abs(duration - 72) < 0.05, `${duration.toFixed(3)}s`);
check("1920x1080", v.width === 1920 && v.height === 1080, `${v.width}x${v.height}`);
check("30 fps", v.r_frame_rate === "30/1", v.r_frame_rate || "missing");
check("H.264 High", v.codec_name === "h264" && v.profile === "High", `${v.codec_name} ${v.profile}`);
check("yuv420p", v.pix_fmt === "yuv420p", v.pix_fmt || "missing");
check("AAC 48k stereo", a.codec_name === "aac" && a.sample_rate === "48000" && a.channels === 2, `${a.codec_name} ${a.sample_rate} ${a.channels}`);

const frames = run(ffprobe, [
  "-v", "error",
  "-select_streams", "v:0",
  "-count_frames",
  "-show_entries", "stream=nb_read_frames",
  "-of", "default=nw=1:nk=1",
  FILM,
]);
const count = Number((frames.stdout || "").trim());
check("2160 frames", count === 2160, String(count));

const black = run(ffmpeg, [
  "-i", FILM,
  "-vf", "blackdetect=d=0.04:pic_th=0.98:pix_th=0.10",
  "-an",
  "-f", "null",
  "-",
]);
check("no black frames", !/black_start/.test(black.stderr || ""), "");

const loud = run(ffmpeg, ["-hide_banner", "-i", FILM, "-af", "ebur128=peak=true", "-f", "null", "-"]);
const loudText = loud.stderr || "";
const integrated = Number((loudText.match(/I:\s*(-?[0-9.]+) LUFS/g) || []).pop()?.match(/-?[0-9.]+/)?.[0]);
const truePeak = Number((loudText.match(/Peak:\s*(-?[0-9.]+) dBFS/g) || []).pop()?.match(/-?[0-9.]+/)?.[0]);
check("-30 to -20 LUFS", integrated >= -30 && integrated <= -20, `${integrated} LUFS`);
check("true peak under -1 dBFS", truePeak < -1, `${truePeak} dBFS`);

const wav = readFileSync(STEM);
const wavOk = wav.toString("ascii", 0, 4) === "RIFF" && wav.readUInt32LE(24) === 48000 && wav.readUInt16LE(22) === 2;
const wavSamples = wav.readUInt32LE(40) / 4;
check("stem 72.000s 48k stereo", wavOk && Math.abs(wavSamples / 48000 - 72) < 0.001, `${(wavSamples / 48000).toFixed(3)}s`);

if (existsSync(MANIFEST)) {
  const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
  const cues = manifest.reduce((n, s) => n + (s.cues?.length || 0), 0);
  const total = manifest.reduce((n, s) => n + s.duration, 0);
  check("manifest 72s, 50 cues", Math.abs(total - 72) < 0.001 && cues === 50, `${total}s, ${cues} cues`);
} else {
  console.log("skip manifest: raw/ is not committed, so cue counts are not checked");
}

let failed = 0;
for (const r of results) {
  console.log(`${r.ok ? "ok  " : "FAIL"} ${r.name}${r.detail ? `: ${r.detail}` : ""}`);
  if (!r.ok) failed++;
}
console.log(`\n${results.length - failed}/${results.length} film checks passed`);
process.exit(failed ? 1 : 0);
