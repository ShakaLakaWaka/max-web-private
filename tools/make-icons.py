"""Generate placeholder Max Web Private icons (192x192 and 512x512).

Requires Pillow. Run from the project root:
    python tools/make-icons.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "icons"
SIZE = 1024


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    image = Image.new("RGB", (SIZE, SIZE), "#111827")
    draw = ImageDraw.Draw(image)

    # Subtle vertical gradient.
    for y in range(SIZE):
        t = y / (SIZE - 1)
        red = int(11 + (31 - 11) * t)
        green = int(19 + (41 - 19) * t)
        blue = int(34 + (59 - 34) * t)
        draw.line([(0, y), (SIZE, y)], fill=(red, green, blue))

    # Minimal "M" with rounded strokes, inside the maskable safe zone.
    points = [(300, 700), (300, 340), (512, 565), (724, 340), (724, 700)]
    stroke = 84
    draw.line(points, fill="#ffffff", width=stroke, joint="curve")
    for x, y in points:
        radius = stroke // 2
        draw.ellipse(
            (x - radius, y - radius, x + radius, y + radius),
            fill="#ffffff",
        )

    # Thin inset frame.
    draw.rounded_rectangle(
        (72, 72, SIZE - 72, SIZE - 72),
        radius=170,
        outline=(52, 66, 86),
        width=10,
    )

    for target in (512, 192):
        resized = image.resize((target, target), Image.Resampling.LANCZOS)
        path = OUT / f"icon-{target}.png"
        resized.save(path, format="PNG", optimize=True)
        print(f"{path}: {resized.size}, {path.stat().st_size} bytes")


if __name__ == "__main__":
    main()
