"""Extracts modular transparent PNG puppet parts from Raka, Leon, and Nadia sheets."""

from collections import deque
from pathlib import Path
import cv2
import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parent.parent
STICKMAN_DIR = ROOT / "public" / "stickman"
PARTS_DIR = STICKMAN_DIR / "parts"


def remove_outer_white_bg(bgr: np.ndarray, threshold: int = 232, keep_largest_only: bool = True) -> np.ndarray:
    """Removes exterior near-white background via border floodfill while preserving interior whites."""
    h, w = bgr.shape[:2]
    b, g, r = bgr[:, :, 0].astype(np.int16), bgr[:, :, 1].astype(np.int16), bgr[:, :, 2].astype(np.int16)
    min_c = np.minimum(np.minimum(r, g), b)
    max_c = np.maximum(np.maximum(r, g), b)
    is_bg_cand = (min_c >= threshold) & ((max_c - min_c) <= 22)

    visited = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()

    for x in range(w):
        for y in (0, h - 1):
            if is_bg_cand[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg_cand[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg_cand[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    alpha = np.where(visited, 0, 255).astype(np.uint8)

    fg = (~visited).astype(np.uint8)
    dilated_bg = cv2.dilate(visited.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1) > 0
    rim = (fg > 0) & dilated_bg & (min_c >= 185) & ((max_c - min_c) <= 28)
    rim_alpha = np.clip((248 - min_c) * (255.0 / 63.0), 0, 255).astype(np.uint8)
    alpha = np.where(rim, np.minimum(alpha, rim_alpha), alpha)

    rgba = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGBA)
    rgba[:, :, 3] = alpha

    num, labels, stats, _ = cv2.connectedComponentsWithStats((alpha > 20).astype(np.uint8))
    if num > 2:
        areas = stats[1:, cv2.CC_STAT_AREA]
        max_area = int(areas.max())
        min_keep = max_area if keep_largest_only else max(40, int(max_area * 0.015))
        for idx in range(1, num):
            if stats[idx, cv2.CC_STAT_AREA] < min_keep:
                rgba[labels == idx, 3] = 0

    return rgba


def trim_and_pad(rgba: np.ndarray, pad: int = 4) -> np.ndarray:
    """Crops tight around non-transparent pixels with uniform transparent padding."""
    ys, xs = np.where(rgba[:, :, 3] > 12)
    if len(xs) == 0 or len(ys) == 0:
        return rgba
    x0, x1 = max(0, int(xs.min()) - pad), min(rgba.shape[1], int(xs.max()) + 1 + pad)
    y0, y1 = max(0, int(ys.min()) - pad), min(rgba.shape[0], int(ys.max()) + 1 + pad)
    return rgba[y0:y1, x0:x1]


def extract_crop(
    sheet_bgr: np.ndarray,
    box: tuple[int, int, int, int],
    threshold: int = 232,
    keep_largest_only: bool = True,
) -> np.ndarray:
    """Crops (x0, y0, x1, y1) from BGR sheet, removes outer white bg, and tight-crops."""
    x0, y0, x1, y1 = box
    crop = sheet_bgr[y0:y1, x0:x1].copy()
    bordered = cv2.copyMakeBorder(crop, 2, 2, 2, 2, cv2.BORDER_CONSTANT, value=(255, 255, 255))
    rgba = remove_outer_white_bg(bordered, threshold=threshold, keep_largest_only=keep_largest_only)
    return trim_and_pad(rgba, pad=4)


def verticalize_limb(rgba: np.ndarray, top_band: tuple[float, float] = (0.08, 0.22), bot_band: tuple[float, float] = (0.72, 0.88)) -> np.ndarray:
    """Rotates a slightly tilted limb sprite so its bone axis runs vertically straight down."""
    alpha = rgba[:, :, 3] > 30
    ys, xs = np.where(alpha)
    if len(xs) < 20:
        return rgba
    y_min, y_max = int(ys.min()), int(ys.max())
    span = max(1, y_max - y_min)
    top_mask = (ys >= y_min + span * top_band[0]) & (ys <= y_min + span * top_band[1])
    bot_mask = (ys >= y_min + span * bot_band[0]) & (ys <= y_min + span * bot_band[1])
    if not np.any(top_mask) or not np.any(bot_mask):
        return rgba
    tx, ty = float(xs[top_mask].mean()), float(ys[top_mask].mean())
    bx, by = float(xs[bot_mask].mean()), float(ys[bot_mask].mean())
    angle_deg = float(np.degrees(np.arctan2(bx - tx, by - ty)))
    pil_img = Image.fromarray(rgba, mode="RGBA")
    # In PIL (+Y down), positive rotation is counter-clockwise, which pushes +Y rightwards;
    # rotating by -angle_deg brings the bottom center cleanly back to x = top_x (straight vertical).
    rotated = pil_img.rotate(-angle_deg, resample=Image.Resampling.BICUBIC, expand=True)
    return trim_and_pad(np.array(rotated), pad=4)


def save_rgba(rgba: np.ndarray, out_path: Path, note: str = "") -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba, mode="RGBA").save(out_path)
    h, w = rgba.shape[:2]
    print(f"  saved {out_path.relative_to(ROOT)} ({w}x{h}) {note}")


def combine_shin_and_shoe(
    shin_rgba: np.ndarray,
    shoe_rgba: np.ndarray,
    ankle_overlap_px: int = 34,
    shoe_shift_x: int = 18,
) -> np.ndarray:
    """Combines verticalized shin and shoe into a single articulated lower-leg+foot sprite."""
    shin_v = verticalize_limb(shin_rgba, top_band=(0.08, 0.25), bot_band=(0.75, 0.92))
    sh_h, sh_w = shin_v.shape[:2]
    fo_h, fo_w = shoe_rgba.shape[:2]

    shin_x = max(0, int((fo_w - sh_w) * 0.5) - shoe_shift_x)
    shoe_x = shin_x + int(sh_w * 0.5) - int(fo_w * 0.34)
    canvas_w = max(shin_x + sh_w, shoe_x + fo_w) + 8
    shoe_y = sh_h - ankle_overlap_px
    canvas_h = shoe_y + fo_h + 4

    canvas = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    canvas.alpha_composite(Image.fromarray(shoe_rgba, mode="RGBA"), (shoe_x, shoe_y))
    canvas.alpha_composite(Image.fromarray(shin_v, mode="RGBA"), (shin_x, 0))
    return trim_and_pad(np.array(canvas), pad=4)


def compose_leon_torso_cape(torso_rgba: np.ndarray, cape_rgba: np.ndarray) -> np.ndarray:
    """Mounts Leon's shoulder capelet trailing -X (left/back) so canonical rig faces +X cleanly."""
    t_h, t_w = torso_rgba.shape[:2]
    # Flip capelet horizontally so shoulder clasp sits right and drape trails -X (back)
    cape_flipped = np.array(Image.fromarray(cape_rgba, mode="RGBA").transpose(Image.Transpose.FLIP_LEFT_RIGHT))
    c_h, c_w = cape_flipped.shape[:2]

    pad_left = int(c_w * 0.58)
    pad_right = 10
    canvas_w = pad_left + t_w + pad_right
    canvas_h = max(t_h, c_h + 20)

    canvas = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    cape_x = pad_left - int(c_w * 0.56)
    canvas.alpha_composite(Image.fromarray(cape_flipped, mode="RGBA"), (cape_x, 14))
    canvas.alpha_composite(Image.fromarray(torso_rgba, mode="RGBA"), (pad_left, 0))
    out_arr = trim_and_pad(np.array(canvas), pad=4)
    torso_center_ratio = (pad_left + t_w * 0.5) / out_arr.shape[1]
    print(f"    Leon torso center X ratio: {torso_center_ratio:.3f}")
    return out_arr


def extract_raka() -> None:
    print("Extracting Raka parts...")
    bgr = cv2.imread(str(STICKMAN_DIR / "Raka_stickman.jpg"))
    out = PARTS_DIR / "raka"

    save_rgba(extract_crop(bgr, (2005, 95, 2345, 412)), out / "head_calm.png")
    save_rgba(extract_crop(bgr, (1075, 114, 1414, 430)), out / "head_angry.png")
    save_rgba(extract_crop(bgr, (1445, 124, 1786, 434)), out / "head_glare.png")

    save_rgba(extract_crop(bgr, (2058, 410, 2306, 854)), out / "torso.png")
    save_rgba(verticalize_limb(extract_crop(bgr, (2321, 478, 2427, 695))), out / "upper_arm.png")
    fw_pil = verticalize_limb(extract_crop(bgr, (2378, 696, 2467, 958)), (0.06, 0.22), (0.65, 0.80))
    # Flip horizontally so wrapped knuckles natively face RIGHT (+X) in canonical rig
    fw_flipped = np.array(Image.fromarray(fw_pil, mode="RGBA").transpose(Image.Transpose.FLIP_LEFT_RIGHT))
    save_rgba(fw_flipped, out / "forearm_wrap.png")
    save_rgba(verticalize_limb(extract_crop(bgr, (2213, 860, 2302, 1114))), out / "thigh.png")

    shin = extract_crop(bgr, (2250, 1118, 2332, 1362))
    shoe = extract_crop(bgr, (2270, 1365, 2401, 1467))
    save_rgba(combine_shin_and_shoe(shin, shoe, ankle_overlap_px=34, shoe_shift_x=18), out / "shin_shoe.png")


def extract_leon() -> None:
    print("Extracting Leon parts...")
    bgr = cv2.imread(str(STICKMAN_DIR / "Leon_stickman.jpg"))
    out = PARTS_DIR / "leon"

    save_rgba(extract_crop(bgr, (714, 112, 1028, 430)), out / "head_smirk.png")
    save_rgba(extract_crop(bgr, (1089, 112, 1404, 430)), out / "head_angry.png")
    save_rgba(extract_crop(bgr, (1480, 110, 1785, 435)), out / "head_shock.png")

    torso = extract_crop(bgr, (2059, 406, 2305, 857))
    cape = extract_crop(bgr, (2411, 421, 2643, 695))
    save_rgba(compose_leon_torso_cape(torso, cape), out / "torso_cape.png")

    save_rgba(verticalize_limb(extract_crop(bgr, (2308, 477, 2429, 699))), out / "upper_arm.png")
    save_rgba(verticalize_limb(extract_crop(bgr, (2370, 695, 2467, 958)), (0.06, 0.22), (0.62, 0.78)), out / "forearm.png")

    # Forearm holding wand: align vertical and flip +X so wand natively points RIGHT (+X)
    fw_raw = extract_crop(bgr, (1768, 695, 2012, 1077), threshold=236)
    fw_pil = Image.fromarray(fw_raw, mode="RGBA").rotate(6.0, resample=Image.Resampling.BICUBIC, expand=True).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    fw_arr = trim_and_pad(np.array(fw_pil), pad=4)
    # Locate bright cyan wand tip pixel (bottom-right crystal) & elbow pivot
    ys, xs = np.where(fw_arr[:, :, 3] > 30)
    top_m = ys < (ys.min() + 45)
    ex, ey = float(xs[top_m].mean()), float(ys[top_m].mean())
    tip_idx = int(np.argmax(ys))
    tx, ty = float(xs[tip_idx]), float(ys[tip_idx])
    save_rgba(
        fw_arr,
        out / "forearm_wand.png",
        f"elbow=({ex/fw_arr.shape[1]:.3f},{ey/fw_arr.shape[0]:.3f}) tip=({tx/fw_arr.shape[1]:.3f},{ty/fw_arr.shape[0]:.3f})",
    )

    save_rgba(verticalize_limb(extract_crop(bgr, (2197, 857, 2315, 1117))), out / "thigh.png")
    shin = extract_crop(bgr, (2239, 1114, 2346, 1365))
    shoe = extract_crop(bgr, (2270, 1365, 2401, 1466))
    save_rgba(combine_shin_and_shoe(shin, shoe, ankle_overlap_px=34, shoe_shift_x=18), out / "shin_shoe.png")


def extract_nadia() -> None:
    print("Extracting Nadia parts...")
    bgr = cv2.imread(str(STICKMAN_DIR / "Nadia_stickman.jpg"))
    out = PARTS_DIR / "nadia"

    save_rgba(extract_crop(bgr, (702, 135, 1052, 466)), out / "head_calm.png")
    save_rgba(extract_crop(bgr, (1450, 138, 1801, 468)), out / "head_panic.png")

    # Tight crop around blazer + skirt only (exclude flanking upper arms & book)
    torso_crop = extract_crop(bgr, (2054, 424, 2310, 968), keep_largest_only=True)
    h_t, w_t = torso_crop.shape[:2]
    r, g, b = torso_crop[:, :, 0], torso_crop[:, :, 1], torso_crop[:, :, 2]
    brown_hair_top = (np.arange(h_t)[:, None] < 38) & (r > g + 10) & (g > b + 5) & (r > 55)
    torso_crop[brown_hair_top, 3] = 0
    save_rgba(trim_and_pad(torso_crop, pad=4), out / "torso.png")

    save_rgba(verticalize_limb(extract_crop(bgr, (2307, 477, 2429, 699))), out / "upper_arm.png")
    save_rgba(verticalize_limb(extract_crop(bgr, (2370, 695, 2478, 996), threshold=236), (0.06, 0.22), (0.55, 0.72)), out / "forearm.png")
    save_rgba(verticalize_limb(extract_crop(bgr, (2213, 960, 2313, 1118))), out / "thigh.png")

    shin = extract_crop(bgr, (2240, 1114, 2338, 1365))
    shoe = extract_crop(bgr, (2270, 1367, 2400, 1467))
    save_rgba(combine_shin_and_shoe(shin, shoe, ankle_overlap_px=34, shoe_shift_x=18), out / "shin_shoe.png")


if __name__ == "__main__":
    extract_raka()
    extract_leon()
    extract_nadia()
    print("All parts extracted successfully.")
