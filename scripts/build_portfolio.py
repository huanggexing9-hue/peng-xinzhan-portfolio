"""Package the static site and its published portfolio video uploads."""

import argparse
from dataclasses import dataclass, field
import hashlib
from html import escape
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
SOURCE_FILES = (
    "index.html", "styles.css", "site.js",
    "manage.html", "manage.js", "manage.css",
)
UPLOAD_TAG = re.compile(r"work-[a-z0-9]{1,16}-[a-f0-9]{8}")
CHANGE_TAG = re.compile(r"change-[a-z0-9]{1,16}-[a-f0-9]{8}")
CHANGE_ACTIONS = {"替换视频": "replace", "从网站删除": "hide", "恢复上线": "restore"}
STATIC_ASSETS = ("assets/images/cat-cutout.webp", "assets/images/portrait.webp")
SUPPORTED_EXTENSIONS = {".mp4", ".mov"}
MAX_UPLOAD_BYTES = 500_000_000
MAX_DURATION_SECONDS = 600
MAX_SITE_BYTES = 950_000_000
MOV_INPUT = ["-f", "mov", "-protocol_whitelist", "file", "-enable_drefs", "0"]


class UploadError(ValueError):
    pass


class Releases:
    def __init__(self, repository, token):
        self.url = f"https://api.github.com/repos/{repository}/releases"
        self.token = token

    def request(self, path, accept="application/vnd.github+json"):
        request = Request(self.url + path, headers={
            "Accept": accept,
            "User-Agent": "PXZ portfolio build",
            "X-GitHub-Api-Version": "2022-11-28",
        })
        if self.token:
            request.add_unredirected_header("Authorization", f"Bearer {self.token}")
        return urlopen(request, timeout=90)

    def published_releases(self):
        page = 1
        while True:
            with self.request(f"?per_page=50&page={page}") as response:
                releases = json.load(response)
            yield from (release for release in releases if (
                not release["draft"] and release["published_at"]
                and (UPLOAD_TAG.fullmatch(release["tag_name"]) or CHANGE_TAG.fullmatch(release["tag_name"]))
            ))
            if len(releases) < 50:
                return
            page += 1

    def download(self, asset, destination):
        asset_id = int(asset["id"])
        with self.request(f"/assets/{asset_id}", "application/octet-stream") as response, destination.open("wb") as target:
            size = 0
            while chunk := response.read(1024 * 1024):
                size += len(chunk)
                if size > MAX_UPLOAD_BYTES:
                    raise UploadError("视频超过 500 MB。请压缩后重新上传。")
                target.write(chunk)
        if size != asset["size"]:
            raise OSError(f"Incomplete download for release asset {asset_id}")


def video_asset(release):
    files = [asset for asset in release["assets"] if (
        asset["state"] == "uploaded"
        and Path(asset["name"]).suffix.lower() in SUPPORTED_EXTENSIONS
    )]
    if len(files) != 1:
        raise UploadError("请在 GitHub 发布页添加一支 MP4 或 MOV 视频，然后保存。")
    asset, = files
    if not 0 < asset["size"] <= MAX_UPLOAD_BYTES:
        raise UploadError("请选择大小在 500 MB 以内的视频，然后保存。")
    return asset


def probe(path):
    result = subprocess.run([
        "ffprobe", "-v", "error", *MOV_INPUT, "-select_streams", "V:0",
        "-show_entries", "format=duration:stream=width,height", "-of", "json", str(path),
    ], check=True, capture_output=True, text=True, timeout=30)
    data = json.loads(result.stdout)
    video, = data["streams"]
    duration = float(data["format"]["duration"])
    if not (duration > 0 and video["width"] > 0 and video["height"] > 0):
        raise ValueError("Missing video metadata")
    return duration, video["width"], video["height"]


def ffmpeg(args, timeout):
    subprocess.run([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin", "-y", *args,
    ], check=True, capture_output=True, timeout=timeout)


def prepare_video(source, video, poster):
    try:
        duration, _, _ = probe(source)
        if duration > MAX_DURATION_SECONDS:
            raise UploadError("视频超过 10 分钟。请缩短后重新上传。")
        ffmpeg([
            *MOV_INPUT, "-i", str(source), "-map", "0:V:0", "-map", "0:a:0?",
            "-vf", "scale=w='min(1280,iw)':h='min(1280,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1",
            "-fpsmax", "30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "veryfast",
            "-crf", "22", "-maxrate", "2000k", "-bufsize", "3000k",
            "-c:a", "aac", "-b:a", "112k", "-ac", "2", "-movflags", "+faststart", str(video),
        ], timeout=900)
        duration, width, height = probe(video)
        ffmpeg([
            "-ss", str(min(3, duration * 0.18)), *MOV_INPUT, "-i", str(video), "-frames:v", "1",
            "-vf", "scale=1120:1120:force_original_aspect_ratio=decrease:force_divisible_by=2",
            "-c:v", "libwebp", "-quality", "84", str(poster),
        ], timeout=35)
        if not poster.is_file():
            raise ValueError("Missing cover frame")
    except (subprocess.SubprocessError, KeyError, ValueError) as error:
        if isinstance(error, UploadError):
            raise
        raise UploadError("视频无法处理。请用剪映导出为 MP4 后重新上传。") from error
    return duration, width < height


def build_media(releases, release, output, remaining_bytes):
    asset = video_asset(release)
    slug = release["tag_name"]
    with TemporaryDirectory(prefix="portfolio-video-") as directory:
        temporary = Path(directory)
        source = temporary / "source.mp4"
        encoded = temporary / "playback.mp4"
        frame = temporary / "poster.webp"
        releases.download(asset, source)
        duration, portrait = prepare_video(source, encoded, frame)
        size = encoded.stat().st_size + frame.stat().st_size
        if size > remaining_bytes:
            raise UploadError("作品集容量已满。请缩小视频，或先从网站删除其他作品。")
        video = f"assets/videos/{slug}-{int(asset['id'])}.mp4"
        poster = f"assets/images/{slug}-{int(asset['id'])}.webp"
        shutil.move(encoded, output / video)
        shutil.move(frame, output / poster)

    minutes, seconds = divmod(round(duration), 60)
    return {
        "duration": f"{minutes}:{seconds:02d}", "cover": poster,
        "poster": poster, "video": video, "portrait": portrait,
    }, size


def uploaded_work(release):
    fallback = next((Path(asset["name"]).stem for asset in release["assets"]), "未命名作品")
    title = (release["name"] or "").strip() or fallback
    description = (release["body"] or "").strip()
    category = "剪辑与动效"
    first_line, _, rest = description.partition("\n")
    if first_line.startswith("作品分类："):
        category = first_line.removeprefix("作品分类：").strip()[:28] or category
        description = rest.strip()
    return {
        "id": release["tag_name"], "type": "video", "title": title[:70],
        "category": category, "description": description[:180],
    }


@dataclass
class WorkPlan:
    work: dict
    upload: dict | None = None
    replacements: list = field(default_factory=list)
    visible: bool = True
    visibility_change: str | None = None


def plan_works(base_works, releases, status):
    original = [WorkPlan(work) for work in base_works]
    uploaded = []
    by_id = {item.work["id"]: item for item in original}
    for release in sorted(releases, key=lambda item: (item["published_at"], item["id"])):
        tag = release["tag_name"]
        if UPLOAD_TAG.fullmatch(tag):
            item = WorkPlan(uploaded_work(release), upload=release)
            by_id[tag] = item
            uploaded.append(item)
            continue

        if not CHANGE_TAG.fullmatch(tag):
            continue
        lines = (release["body"] or "").strip().splitlines()
        if len(lines) >= 2 and lines[0].startswith("作品操作：") and lines[1].startswith("目标作品："):
            action = CHANGE_ACTIONS.get(lines[0].removeprefix("作品操作：").strip())
            target = by_id.get(lines[1].removeprefix("目标作品：").strip())
        else:
            action, target = None, None
        if not action or not target or target.work["type"] != "video":
            status[tag] = {"state": "error", "message": "找不到要更新的视频。请回到管理页重新选择作品。"}
        elif action == "replace":
            target.replacements.append(release)
            status[tag] = {"state": "superseded"}
        else:
            if target.visibility_change:
                status[target.visibility_change] = {"state": "superseded"}
            target.visible = action == "restore"
            target.visibility_change = tag
            status[tag] = {"state": "published"}
    return original, uploaded


def media_paths(work):
    return {urlsplit(work[key]).path for key in ("video", "cover", "poster") if key in work}


def copy_asset(path, output):
    shutil.copy2(ROOT / path, output / path)


def assemble_site(releases, output):
    output.mkdir(parents=True, exist_ok=False)
    for filename in SOURCE_FILES:
        shutil.copy2(ROOT / filename, output / filename)
    (output / "assets/images").mkdir(parents=True)
    (output / "assets/videos").mkdir()
    for path in STATIC_ASSETS:
        copy_asset(path, output)

    base_works = json.loads((ROOT / "works.js").read_text(encoding="utf-8").strip().removeprefix("const works = ").removesuffix(";"))
    status = {}
    original, uploaded = plan_works(base_works, releases.published_releases(), status)
    # Reserve space for original media so a failed replacement can keep its previous version.
    original_sizes = {
        item.work["id"]: sum((ROOT / path).stat().st_size for path in media_paths(item.work))
        for item in original if item.visible
    }
    remaining = MAX_SITE_BYTES - sum(original_sizes.values()) - sum((ROOT / path).stat().st_size for path in STATIC_ASSETS)
    visible_works = {}
    library = {}
    for item in [*uploaded, *original]:
        metadata = item.work
        work_id = metadata["id"]
        working = None
        state = "hidden"
        if item.visible:
            reserve = original_sizes.get(work_id, 0)
            # Try the newest replacement first. Keep the preceding version if conversion fails.
            candidates = list(reversed(item.replacements))
            if item.upload:
                candidates.append(item.upload)
            for release in candidates:
                tag = release["tag_name"]
                try:
                    media, size = build_media(releases, release, output, remaining + reserve)
                except UploadError as error:
                    print(f"{tag}: {error}", flush=True)
                    status[tag] = {"state": "error", "message": str(error)}
                else:
                    working = {**metadata, **media}
                    remaining += reserve - size
                    status[tag] = {"state": "published"}
                    print(f"{tag}: processed", flush=True)
                    break
            if not working and not item.upload:
                working = metadata
                for path in media_paths(working):
                    copy_asset(path, output)
            state = "published" if working else "error"
        if item.upload and state != "error":
            status[work_id] = {"state": state}
        if item.visibility_change and state == "error":
            message = status[work_id]["message"]
            status[item.visibility_change] = {"state": "error", "message": message}
        if working:
            visible_works[work_id] = working
        if metadata["type"] == "video":
            entry = {key: metadata[key] for key in ("id", "title", "category")}
            entry["state"] = state
            library[work_id] = entry

    public_base = [visible_works[item.work["id"]] for item in original if item.work["id"] in visible_works]
    public_uploads = [visible_works[item.work["id"]] for item in reversed(uploaded) if item.work["id"] in visible_works]
    status["library"] = [library[item.work["id"]] for item in [*reversed(uploaded), *original] if item.work["id"] in library]
    homepage = (output / "index.html").read_text(encoding="utf-8")
    for variable, filename, entries in [("works", "works.js", public_base), ("uploadedWorks", "uploads.js", public_uploads)]:
        script = f"const {variable} = {json.dumps(entries, ensure_ascii=True, indent=2)};\n"
        (output / filename).write_text(script, encoding="utf-8")
        version = hashlib.sha256(script.encode()).hexdigest()[:12]
        homepage = homepage.replace(f"{filename}?v=local", f"{filename}?v={version}")
    links = [
        f'<li><a href="{escape(work["video"], quote=True)}">{escape(work["title"])}</a></li>'
        for work in [*public_uploads, *public_base] if work["type"] == "video"
    ]
    fallback = "<ul>" + "".join(links) + "</ul>" if links else ""
    (output / "index.html").write_text(homepage.replace("<!-- video fallback -->", fallback), encoding="utf-8")
    (output / "upload-status.json").write_text(json.dumps(status, ensure_ascii=False), encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True, help="New directory for the site files")
    arguments = parser.parse_args()
    releases = Releases(os.environ["GITHUB_REPOSITORY"], os.environ["GH_TOKEN"])
    assemble_site(releases, arguments.output.resolve())


if __name__ == "__main__":
    main()
