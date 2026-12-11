"""Draw the ShelfLife app icon and splash mark. Pure PIL, no external art."""
from PIL import Image, ImageDraw, ImageFilter
import os

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INK = (11, 21, 18, 255)
SHELF = (38, 66, 56, 255)
CORAL = (255, 126, 95, 255)
LIME = (198, 247, 111, 255)
SKY = (127, 209, 247, 255)
CREAM = (242, 246, 241, 255)


def pills(draw, cx, cy, scale=1.0, shelf_col=SHELF):
    """Three capsules standing on a shelf, centred on cx/cy."""
    w = int(66 * scale)
    heights = [int(150 * scale), int(196 * scale), int(118 * scale)]
    gap = int(14 * scale)
    total = w * 3 + gap * 2
    x = cx - total // 2
    base = cy + int(78 * scale)
    # shelf
    draw.rounded_rectangle(
        [x - int(26 * scale), base + int(10 * scale), x + total + int(26 * scale), base + int(26 * scale)],
        radius=int(9 * scale), fill=shelf_col)
    for h, col in zip(heights, (CORAL, LIME, SKY)):
        top = base - h
        draw.rounded_rectangle([x, top, x + w, base], radius=w // 2, fill=col)
        # capsule seam on the tall middle pill
        if h == heights[1]:
            draw.rectangle([x, base - h // 2 - int(3 * scale), x + w, base - h // 2 + int(3 * scale)], fill=(11, 21, 18, 90))
        x += w + gap


def icon(size=512):
    img = Image.new("RGBA", (size, size), INK)
    d = ImageDraw.Draw(img)
    # soft corner glow
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([size * 0.05, size * 0.35, size * 0.95, size * 1.05], fill=(198, 247, 111, 46))
    glow = glow.filter(ImageFilter.GaussianBlur(size // 9))
    img.alpha_composite(glow)
    d = ImageDraw.Draw(img)
    pills(d, size // 2, size // 2 - int(size * 0.02), scale=size / 512)
    return img


def main():
    base_icon = icon(512)
    for folder, px in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)):
        p = os.path.join(BASE, "android/res/mipmap-" + folder, "ic_launcher.png")
        base_icon.resize((px, px), Image.LANCZOS).save(p)
    # A transparent mark for the splash: no black tile behind the logo.
    mark = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    md = ImageDraw.Draw(mark)
    pills(md, 256, 236, scale=1.0)
    mark.save(os.path.join(BASE, "android/res/drawable/splash_logo.png"))
    base_icon.save(os.path.join(BASE, "docs/icon.png"))
    print("icons written")


if __name__ == "__main__":
    main()
