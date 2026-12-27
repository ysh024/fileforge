"""OpenCV document scanner: edge detection, perspective warp, shadow removal & B&W scan filter."""

import io
from pathlib import Path
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import Response

router = APIRouter(prefix="/api/scan", tags=["scan"])


def _order_points(pts):
    import numpy as np

    rect = np.zeros((4, 2), dtype="float32")
    s = pts.sum(axis=1)
    rect[0] = pts[np.argmin(s)]
    rect[2] = pts[np.argmax(s)]
    diff = np.diff(pts, axis=1)
    rect[1] = pts[np.argmin(diff)]
    rect[3] = pts[np.argmax(diff)]
    return rect


def _four_point_transform(image, pts):
    import cv2
    import numpy as np

    rect = _order_points(pts)
    (tl, tr, br, bl) = rect
    width_a = np.linalg.norm(br - bl)
    width_b = np.linalg.norm(tr - tl)
    max_w = max(int(width_a), int(width_b))

    height_a = np.linalg.norm(tr - br)
    height_b = np.linalg.norm(tl - bl)
    max_h = max(int(height_a), int(height_b))

    dst = np.array([[0, 0], [max_w - 1, 0], [max_w - 1, max_h - 1], [0, max_h - 1]], dtype="float32")
    m = cv2.getPerspectiveTransform(rect, dst)
    return cv2.warpPerspective(image, m, (max_w, max_h))


@router.post("/enhance")
async def enhance_scan(
    file: UploadFile = File(...),
    mode: str = Form("bw"),  # bw | gray | color
    auto_crop: bool = Form(True),
    output_format: str = Form("png"),  # png | pdf
):
    try:
        import cv2
        import numpy as np
        from PIL import Image
    except ImportError as exc:
        raise HTTPException(
            503,
            "OpenCV/Pillow not installed. Run: pip install opencv-python-headless pillow numpy",
        ) from exc

    raw = await file.read()
    arr = np.frombuffer(raw, np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(400, "Could not decode image file.")

    result = img
    if auto_crop:
        ratio = img.shape[0] / 800.0
        small = cv2.resize(img, (int(img.shape[1] / ratio), 800))
        gray_s = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray_s, (5, 5), 0)
        edged = cv2.Canny(blurred, 75, 200)
        cnts, _ = cv2.findContours(edged, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
        cnts = sorted(cnts, key=cv2.contourArea, reverse=True)[:5]
        for c in cnts:
            peri = cv2.arcLength(c, True)
            approx = cv2.approxPolyDP(c, 0.02 * peri, True)
            if len(approx) == 4 and cv2.contourArea(approx) > 0.15 * small.shape[0] * small.shape[1]:
                result = _four_point_transform(img, approx.reshape(4, 2) * ratio)
                break

    if mode == "bw":
        gray = cv2.cvtColor(result, cv2.COLOR_BGR2GRAY)
        # Shadow removal via illumination division + adaptive threshold
        bg = cv2.GaussianBlur(gray, (51, 51), 0)
        norm = cv2.divide(gray, bg, scale=255)
        result_out = cv2.adaptiveThreshold(
            norm, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 21, 10
        )
        pil_img = Image.fromarray(result_out)
    elif mode == "gray":
        gray = cv2.cvtColor(result, cv2.COLOR_BGR2GRAY)
        bg = cv2.GaussianBlur(gray, (51, 51), 0)
        norm = cv2.divide(gray, bg, scale=255)
        pil_img = Image.fromarray(norm)
    else:
        # Enhanced color contrast
        lab = cv2.cvtColor(result, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        clahe = cv2.createCLAHE(clipLimit=2.2, tileGridSize=(8, 8))
        merged = cv2.merge((clahe.apply(l), a, b))
        enhanced = cv2.cvtColor(merged, cv2.COLOR_LAB2RGB)
        pil_img = Image.fromarray(enhanced)

    stem = Path(file.filename or "scan").stem
    buf = io.BytesIO()
    if output_format == "pdf":
        pil_img.convert("RGB").save(buf, format="PDF", resolution=200.0)
        return Response(
            content=buf.getvalue(),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="scanned_{stem}.pdf"'},
        )
    pil_img.save(buf, format="PNG")
    return Response(
        content=buf.getvalue(),
        media_type="image/png",
        headers={"Content-Disposition": f'attachment; filename="scanned_{stem}.png"'},
    )
