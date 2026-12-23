"""Подготвя кадрите за hero от видео, в което кухнята се изгражда.

    npm run hero -- "път до видео.mp4" [--posoka bottom-to-top]

Какво прави:
  1. намира крайната снимка (src/assets/hero/kuhnya-final.jpg) в последния кадър на видеото и
     подравнява всеки кадър по нея. Така изрязването става само: каквото е извън снимката
     (кашони, таван), отпада;
  2. изчислява за всяка точка кога се появява и кога е готова (карта на изграждането).
     Маската на сайта ползва тази карта, затова посоката няма значение за кода;
  3. записва кадрите за компютър и телефон, картата и hero.generated.json.
Спира с обяснение, ако видеото не съвпада със снимката.
"""
import argparse
import hashlib
import json
import shutil
import sys
import tempfile
from pathlib import Path

try:
    import cv2
    import imageio_ffmpeg
    import numpy as np
except ImportError as e:
    sys.exit(f"Липсва Python пакет: {e.name}. Инсталирайте с: pip install opencv-python numpy imageio-ffmpeg")

ROOT = Path(__file__).resolve().parents[2]
FINAL = ROOT / "src/assets/hero/kuhnya-final.jpg"
OUT = ROOT / "public/hero"
MANIFEST = ROOT / "src/components/hero/hero.generated.json"

FRAME_W = 656          # ширина на кадрите за компютър
MOBILE_W = 440         # ширина на кадрите за телефон
MAP_W = 164            # картата на изграждането е малка и гладка
MIN_FRAMES, MAX_FRAMES = 8, 72
MAX_READ_W = 1920      # по-широко видео се смалява още при четенето
MIN_INLIERS = 40       # под толкова съвпадащи точки подравняването не е надеждно
MAX_FINAL_DIFF = 30.0  # средна разлика (0–255) между последния кадър и снимката
DIRECTIONS = ["left-to-right", "right-to-left", "bottom-to-top", "top-to-bottom"]


def fail(msg):
    sys.exit(f"\n✗ Кадрите НЕ са сменени.\n  {msg}\n")


def imread(path):
    return cv2.imdecode(np.fromfile(str(path), np.uint8), cv2.IMREAD_COLOR)


def imwrite(path, img, quality):
    ok, buf = cv2.imencode(path.suffix, img, [cv2.IMWRITE_WEBP_QUALITY, quality] if path.suffix == ".webp" else [])
    if not ok:
        fail(f"Не мога да запиша {path.name}.")
    buf.tofile(str(path))


def read_frames(video, count):
    """Чете видеото през ffmpeg (пътища на кирилица работят) и взема count равномерни кадъра.

    Първо брои кадрите, после пази само избраните, за да не напълни паметта дълго или 4K видео.
    """
    frames = []
    try:
        # Брои се същото четене: при видео от телефон ffmpeg повтаря или пропуска кадри и общият брой е друг
        counting = imageio_ffmpeg.read_frames(str(video), pix_fmt="bgr24")
        next(counting)
        total = sum(1 for _ in counting)
        wanted = min(count or MAX_FRAMES, total)
        chosen = {round(i * (total - 1) / max(1, wanted - 1)) for i in range(wanted)}
        gen = imageio_ffmpeg.read_frames(str(video), pix_fmt="bgr24")
        meta = next(gen)
        w, h = meta["size"]
        scale = min(1.0, MAX_READ_W / w)
        for i, raw in enumerate(gen):
            if i not in chosen:
                continue
            img = np.frombuffer(raw, np.uint8).reshape(h, w, 3)
            frames.append(cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA) if scale < 1 else img.copy())
    except Exception as e:  # ffmpeg връща различни грешки при повреден файл
        fail(f"Видеото не може да се прочете: {e}")
    if len(frames) < MIN_FRAMES:
        fail(f"Видеото има само {len(frames)} кадъра, трябват поне {MIN_FRAMES}.")
    return frames, (w, h)


def match(img, ref_kp, ref_des, sift, ratio=0.75):
    """Подобие (мащаб, въртене, отместване) от кадъра към снимката и броя съвпадащи точки."""
    kp, des = sift.detectAndCompute(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), None)
    if des is None or len(kp) < 8:
        return None, 0
    pairs = cv2.BFMatcher().knnMatch(des, ref_des, k=2)
    good = [m for m, n in (p for p in pairs if len(p) == 2) if m.distance < ratio * n.distance]
    if len(good) < 8:
        return None, len(good)
    src = np.float32([kp[m.queryIdx].pt for m in good])
    dst = np.float32([ref_kp[m.trainIdx].pt for m in good])
    M, inl = cv2.estimateAffinePartial2D(src, dst, method=cv2.RANSAC, ransacReprojThreshold=2.5, maxIters=5000)
    return M, int(inl.sum()) if inl is not None else 0


def align(frames, final_small):
    sift = cv2.SIFT_create(4000, contrastThreshold=0.01)
    h, w = final_small.shape[:2]
    ref_kp, ref_des = sift.detectAndCompute(cv2.cvtColor(final_small, cv2.COLOR_BGR2GRAY), None)
    M_last, inliers = match(frames[-1], ref_kp, ref_des, sift)
    if M_last is None or inliers < MIN_INLIERS:
        fail(f"Последният кадър не съвпада с готовата кухня (намерени общи точки: {inliers}, трябват {MIN_INLIERS}).\n"
             "  Видеото трябва да завършва със същата кухня от същия ъгъл като kuhnya-final.jpg.")
    # целият правоъгълник на снимката трябва да се вижда във видеото
    inv = cv2.invertAffineTransform(M_last)
    corners = (inv[:, :2] @ np.float32([[0, 0], [w, 0], [w, h], [0, h]]).T + inv[:, 2:]).T
    vh, vw = frames[-1].shape[:2]
    slack = 0.02 * vw
    if corners.min() < -slack or corners[:, 0].max() > vw + slack or corners[:, 1].max() > vh + slack:
        fail(f"Част от кухнята излиза извън видеото (ъгли на снимката във видеото: {corners.round().tolist()}).")
    x0, y0 = corners.min(0)
    x1, y1 = corners.max(0)
    print(f"  Снимката е намерена във видеото: x {x0:.0f}–{x1:.0f}, y {y0:.0f}–{y1:.0f} ({inliers} общи точки)")

    # Отзад напред: всеки кадър по снимката, а ако кухнята още я няма, по-близкият следващ кадър.
    mats, M = [None] * len(frames), M_last
    for i in range(len(frames) - 1, -1, -1):
        Mi, n = match(frames[i], ref_kp, ref_des, sift)
        if Mi is not None and n >= MIN_INLIERS and np.abs(Mi - M)[:, 2].max() < 0.04 * w:
            M = Mi
        mats[i] = M
    arr = np.array(mats)
    smooth = arr.copy()
    for i in range(1, len(arr) - 1):  # маха трептенето между съседни кадри
        smooth[i] = arr[max(0, i - 1): i + 2].mean(0)
    return [cv2.warpAffine(f, m, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE) for f, m in zip(frames, smooth)]


def match_colour(frames, final_small):
    """Изравнява цвета на кадрите към снимката, за да няма видим шев."""
    a, b = frames[-1].astype(np.float32), final_small.astype(np.float32)
    lut = []
    for c in range(3):
        qs = np.linspace(1, 99, 25)
        lut.append(np.interp(np.arange(256), np.percentile(a[..., c], qs), np.percentile(b[..., c], qs)))
    return [np.dstack([lut[c][f[..., c]] for c in range(3)]).clip(0, 255).astype(np.uint8) for f in frames]


def build_maps(frames, direction):
    """Кога всяка точка започва да се строи (start) и кога вече е като на снимката (end), от 0 до 1."""
    n = len(frames)
    h = round(MAP_W * frames[0].shape[0] / frames[0].shape[1])
    small = np.stack([cv2.GaussianBlur(cv2.resize(f, (MAP_W, h), interpolation=cv2.INTER_AREA), (0, 0), 1.2).astype(np.float32) for f in frames])
    to_last = np.abs(small - small[-1]).mean(-1)
    to_first = np.abs(small - small[0]).mean(-1)
    changed = to_last[0] > 16
    if changed.mean() < 0.2:
        fail("Във видеото почти нищо не се променя. То трябва да започва от празна стая.")
    idx = np.arange(n)[:, None, None]
    end = np.where(to_last > 13, idx, 0).max(0) + 1.0
    started = to_first > 12
    start = np.where(started.any(0), started.argmax(0), n).astype(np.float32)
    start = np.minimum(start, end - 1)

    ys, xs = np.mgrid[0:h, 0:MAP_W]
    ramp = {"left-to-right": xs / MAP_W, "right-to-left": 1 - xs / MAP_W,
            "top-to-bottom": ys / h, "bottom-to-top": 1 - ys / h}
    if direction == "auto":  # посоката, която най-добре обяснява наблюдаваното време
        score = {k: np.corrcoef(r[changed], end[changed])[0, 1] for k, r in ramp.items()}
        direction = max(score, key=score.get)
    # Стени, под и таван не се променят: времето им идва от близките мебели.
    w = changed.astype(np.float32)
    def fill(m):
        num, den = cv2.GaussianBlur(m * w, (0, 0), 14), cv2.GaussianBlur(w, (0, 0), 14)
        prior = ramp[direction] * (m[changed].max() - m[changed].min()) + m[changed].min()
        near = num / np.maximum(den, 1e-3)
        k = np.clip(den / 0.15, 0, 1)
        return np.where(changed, m, near * k + prior * (1 - k)).astype(np.float32)
    start, end = fill(start), fill(end)
    end = cv2.GaussianBlur(cv2.medianBlur(end, 5), (0, 0), 2.2)
    # Без дупки и откъснати петна пред фронта: малките острови взимат времето на околните
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))
    start = cv2.morphologyEx(cv2.morphologyEx(start, cv2.MORPH_OPEN, kernel), cv2.MORPH_CLOSE, kernel)
    start = cv2.GaussianBlur(start, (0, 0), 3.2)
    start = np.minimum(start, end - 1.2)
    last = n - 1
    return np.clip(start / last, 0, 1), np.clip(end / last, 0, 1), direction


def fill(source):
    """Оставя в public/hero точно файловете от source. Самата папка не се пипа: работната версия на сайта я държи отворена."""
    OUT.mkdir(parents=True, exist_ok=True)
    wanted = {f.relative_to(source) for f in source.rglob("*") if f.is_file()}
    for f in [f for f in OUT.rglob("*") if f.is_file() and f.relative_to(OUT) not in wanted]:
        f.unlink()
    shutil.copytree(source, OUT, dirs_exist_ok=True)


def replace_frames(new, manifest):
    """Сменя кадрите. Ако нещо не може да се запише, връща старите."""
    with tempfile.TemporaryDirectory(prefix="hero-staro-") as backup:
        old = Path(backup)
        old_manifest = MANIFEST.read_bytes() if MANIFEST.exists() else None
        if OUT.exists():
            shutil.copytree(OUT, old, dirs_exist_ok=True)
        try:
            fill(new)
            MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        except BaseException:  # и при прекъсване с Ctrl+C
            fill(old)
            if old_manifest is not None:
                MANIFEST.write_bytes(old_manifest)
            raise


class Parser(argparse.ArgumentParser):
    def error(self, message):
        fail(f'Командата не е написана както трябва ({message}).\n  Пример: npm run hero -- "видео.mp4" --posoka bottom-to-top')


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    p = Parser(description="Сменя видеото в hero.", add_help=False)
    p.add_argument("-h", "--help", action="help", help="показва това обяснение")
    p.add_argument("video", type=Path)
    p.add_argument("--posoka", choices=["auto", *DIRECTIONS], default="auto", help="посока на изграждане")
    p.add_argument("--kadri", type=int, help=f"брой кадри от {MIN_FRAMES} до {MAX_FRAMES} (по подразбиране {MAX_FRAMES})")
    a = p.parse_args()
    if a.kadri is not None and not MIN_FRAMES <= a.kadri <= MAX_FRAMES:
        fail(f"--kadri трябва да е число от {MIN_FRAMES} до {MAX_FRAMES}.")
    if not a.video.is_file():
        fail(f"Няма такъв файл: {a.video}")
    if not FINAL.is_file():
        fail(f"Липсва снимката на готовата кухня: {FINAL.relative_to(ROOT)}")

    final = imread(FINAL)
    fh = round(FRAME_W * final.shape[0] / final.shape[1])
    final_small = cv2.resize(final, (FRAME_W, fh), interpolation=cv2.INTER_AREA)

    print(f"Чета {a.video.name} …")
    frames, size = read_frames(a.video, a.kadri)
    print(f"  {len(frames)} кадъра, {size[0]}×{size[1]}")
    frames = match_colour(align(frames, final_small), final_small)
    diff = float(np.abs(frames[-1].astype(np.float32) - final_small).mean())
    if diff > MAX_FINAL_DIFF:
        fail(f"Последният кадър е твърде различен от снимката (разлика {diff:.0f}, допустимо {MAX_FINAL_DIFF:.0f}).")
    start, end, direction = build_maps(frames, a.posoka)
    print(f"  Посока: {direction}. Разлика на последния кадър от снимката: {diff:.1f}")

    # Първо се пише във временна папка: при грешка старите кадри остават цели.
    tmp = Path(tempfile.mkdtemp(prefix="hero-"))
    try:
        for name, w, q in (("d", FRAME_W, 72), ("m", MOBILE_W, 60)):
            (tmp / name).mkdir()
            for i, f in enumerate(frames):
                img = f if w == FRAME_W else cv2.resize(f, (w, round(w * fh / FRAME_W)), interpolation=cv2.INTER_AREA)
                imwrite(tmp / name / f"{i:03d}.webp", img, q)
        # червено = край, зелено = начало (cv2 пише BGR)
        maps = np.dstack([np.zeros_like(start), start, end])
        imwrite(tmp / "karta.png", (maps * 255).round().astype(np.uint8), 100)
        digest = hashlib.sha1(b"".join(f.read_bytes() for f in sorted(tmp.rglob("*.*")))).hexdigest()[:8]
        replace_frames(tmp, {"frames": len(frames), "version": digest})
    except OSError as e:
        fail(f"Файловете не могат да се запишат: {e}\n  Затворете програмите, в които е отворена някоя от картинките, и опитайте пак.")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    kb = {d: sum(f.stat().st_size for f in (OUT / d).iterdir()) // 1024 for d in ("d", "m")}
    print(f"✓ Готово: {len(frames)} кадъра, {kb['d']} KB за компютър и {kb['m']} KB за телефон.")


if __name__ == "__main__":
    main()
