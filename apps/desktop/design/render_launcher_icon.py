"""Render the Apps mark at Home Screen sizes with Pillow."""
from math import exp
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter


SIZE = 768
DEST = Path(__file__).resolve().parents[1] / "app" / "public" / "icons"


def wallpaper():
    # The same violet, rose and apricot light sources as the desktop wallpaper.
    colors = []
    for y in range(SIZE):
        for x in range(SIZE):
            u, v = x / SIZE, y / SIZE
            color = (42, 31, 92)
            for cx, cy, spread, glow in (
                (0.05, 0.03, 0.73, (93, 93, 253)),
                (1.0, 0.28, 0.44, (219, 98, 186)),
                (0.74, 1.12, 0.53, (255, 161, 93)),
            ):
                light = exp(-((u - cx) ** 2 + (v - cy) ** 2) / spread**2)
                color = tuple(a + (b - a) * light for a, b in zip(color, glow))
            colors.append(tuple(round(value) for value in color))
    image = Image.new("RGB", (SIZE, SIZE))
    image.putdata(colors)
    return image


def render():
    image = wallpaper()
    tiles = Image.new("RGBA", (SIZE, SIZE))
    for x, y, angle, tint in (
        (198, 211, 0, "#ffffff"),
        (410, 185, -11, "#ffe7ed"),
        (198, 414, 0, "#ecebff"),
        (404, 414, 0, "#ffffff"),
    ):
        tile = Image.new("RGBA", (168, 168))
        ImageDraw.Draw(tile).rounded_rectangle((0, 0, 167, 167), radius=41, fill=tint)
        tile = tile.rotate(angle, Image.Resampling.BICUBIC, expand=True)
        tiles.alpha_composite(tile, (x, y))
    shadow = tiles.getchannel("A").filter(ImageFilter.GaussianBlur(14))
    image.paste((49, 24, 89), (0, 9), shadow.point(lambda alpha: alpha // 4))
    image.paste(tiles, mask=tiles.getchannel("A"))
    DEST.mkdir(exist_ok=True)
    for size in (180, 192, 512):
        image.resize((size, size), Image.Resampling.LANCZOS).save(DEST / f"apps-{size}.png", optimize=True)


if __name__ == "__main__":
    render()
