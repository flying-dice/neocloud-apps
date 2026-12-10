"""Render the Apps mark at Home Screen sizes with Pillow."""
from pathlib import Path

from PIL import Image, ImageDraw


SIZE = 768
DEST = Path(__file__).resolve().parents[1] / "app" / "public" / "icons"


def render():
    image = Image.new("RGB", (SIZE, SIZE), "#191c24")
    tiles = Image.new("RGBA", (SIZE, SIZE))
    for x, y, angle, tint in (
        (198, 211, 0, "#edf0f7"),
        (410, 185, -11, "#acafff"),
        (198, 414, 0, "#edf0f7"),
        (404, 414, 0, "#edf0f7"),
    ):
        tile = Image.new("RGBA", (168, 168))
        ImageDraw.Draw(tile).rounded_rectangle((0, 0, 167, 167), radius=19, fill=tint)
        tile = tile.rotate(angle, Image.Resampling.BICUBIC, expand=True)
        tiles.alpha_composite(tile, (x, y))
    image.paste(tiles, mask=tiles.getchannel("A"))
    DEST.mkdir(exist_ok=True)
    for size in (180, 192, 512):
        image.resize((size, size), Image.Resampling.LANCZOS).save(DEST / f"apps-{size}.png", optimize=True)


if __name__ == "__main__":
    render()
