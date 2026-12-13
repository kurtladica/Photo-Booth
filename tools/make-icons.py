"""Build the K-BOOTH app icons from the generated art plus exact logo text."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter

BASE = "/tmp/icon-base.jpg"
FONT = "/tmp/Fredoka.ttf"
OUT = "assets/icons"
S = 1024

PLUM = (58, 32, 48, 255)
PINK = (240, 40, 122, 255)
WHITE = (255, 255, 255, 255)


def rounded(img, radius_ratio=0.22, blur=60):
    """Fill the white rounded corners with a soft blur of the art itself."""
    bg = img.filter(ImageFilter.GaussianBlur(blur))
    mask = Image.new("L", img.size, 0)
    r = int(img.width * radius_ratio)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, img.width - 1, img.height - 1), r, fill=255)
    out = bg.copy()
    out.paste(img, (0, 0), mask)
    return out


def draw_logo(base):
    img = base.copy()
    d = ImageDraw.Draw(img)
    size = 232
    font = ImageFont.truetype(FONT, size)
    font.set_variation_by_axes([700])  # weight axis
    text = "K\u00b7BOOTH"
    bbox = d.textbbox((0, 0), text, font=font)
    # scale to 86% of the width
    target = int(S * 0.86)
    while bbox[2] - bbox[0] > target:
        size -= 4
        font = ImageFont.truetype(FONT, size)
        font.set_variation_by_axes([700])
        bbox = d.textbbox((0, 0), text, font=font)
    x = (S - (bbox[2] - bbox[0])) // 2 - bbox[0]
    y = 812 - (bbox[3] - bbox[1]) // 2 - bbox[1]

    # 1: dark outer edge
    d.text((x, y), text, font=font, fill=PLUM, stroke_width=34, stroke_fill=PLUM)
    # 2: white sticker ring
    d.text((x, y), text, font=font, fill=WHITE, stroke_width=22, stroke_fill=WHITE)
    # 3: letters, colours per part
    xk = x
    for ch in "K":
        d.text((xk, y), ch, font=font, fill=PINK)
        xk += font.getlength(ch)
    d.text((xk, y), "\u00b7", font=font, fill=PLUM)
    xk += font.getlength("\u00b7")
    d.text((xk, y), "BOOTH", font=font, fill=PLUM)
    return img


def save(img, path, size):
    img.resize((size, size), Image.LANCZOS).save(path, "PNG", optimize=True)


def main():
    src = Image.open(BASE).convert("RGBA")
    art = rounded(src)

    icon = draw_logo(art)
    icon.save("assets/icons/icon-1024.png", "PNG", optimize=True)
    save(icon, f"{OUT}/icon-512.png", 512)
    save(icon, f"{OUT}/icon-192.png", 192)
    save(icon, f"{OUT}/apple-touch-icon.png", 180)

    # maskable: art at 80% on a soft pink backdrop, safe inside the crop circle
    bg = icon.resize((512, 512), Image.LANCZOS).filter(ImageFilter.GaussianBlur(24))
    small = icon.resize((410, 410), Image.LANCZOS)
    mask = Image.new("L", (410, 410), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, 409, 409), 90, fill=255)
    bg.paste(small, ((512 - 410) // 2, (512 - 410) // 2), mask)
    bg.save(f"{OUT}/icon-maskable-512.png", "PNG", optimize=True)

    # small sizes: camera only, so the tab icon still reads at 16-32 px
    crop = art.crop((205, 245, 825, 865)).resize((512, 512), Image.LANCZOS)
    for px in (16, 32, 48):
        m = Image.new("L", (px, px), 0)
        ImageDraw.Draw(m).rounded_rectangle((0, 0, px - 1, px - 1), max(3, px // 5), fill=255)
        tile = crop.resize((px, px), Image.LANCZOS)
        tile.putalpha(m)
        tile.save(f"{OUT}/favicon-{px}.png", "PNG", optimize=True)
    crop.resize((256, 256), Image.LANCZOS).save(f"{OUT}/favicon-camera-256.png", "PNG")

    ico = crop.resize((64, 64), Image.LANCZOS)
    ico.save(f"{OUT}/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    print("icons written")


main()
