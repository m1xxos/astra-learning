"""Render the two silent lesson clips with Pillow and FFmpeg."""
import math
import os
from pathlib import Path
import subprocess

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "public" / "media"
FONTS = Path(os.getenv("ASTRA_FONT_DIR", "/System/Library/Fonts/Supplemental"))
SIZE = (960, 540)
FPS = 24
SECONDS_PER_SCENE = 6

INK = "#302722"
MUTED = "#725349"
ROSE = "#943b49"
SAGE = "#3f5b46"

CLIPS = {
    "paths": [
        ("Один файл, два пути", [
            ("Windows", r"C:\Windows\System32\drivers\etc\hosts", ROSE),
            ("Linux", "/etc/hosts", SAGE),
        ], "Посмотрим, с чего начинается каждый путь."),
        ("Windows: буква диска", [
            ("Диск", "C:\\", ROSE),
            ("Путь к файлу", r"Windows\System32\drivers\etc\hosts", ROSE),
        ], "C: указывает на логический том."),
        ("Linux: общее дерево", [
            ("Корень", "/", SAGE),
            ("Файл внутри каталога etc", "/etc/hosts", SAGE),
        ], "Абсолютный путь начинается с корня /.",),
    ],
    "programs": [
        ("Где искать файлы программ?", [
            ("Обычно в Windows", r"C:\Program Files", ROSE),
            ("Системные пакеты Linux", "/usr/bin   /etc   /var", SAGE),
        ], "В Linux файлы группируют по назначению."),
        ("Команды и настройки", [
            ("Исполняемые команды", "/usr/bin", SAGE),
            ("Системные настройки", "/etc", SAGE),
        ], "Например, команда ssh обычно живёт в /usr/bin."),
        ("А что меняется?", [
            ("Журналы", "/var/log", SAGE),
            ("Кэш", "/var/cache", SAGE),
        ], "Журналы и кэш часто хранятся внутри /var.",),
    ],
}

FACES = {
    "title": ImageFont.truetype(str(FONTS / "Georgia.ttf"), 56),
    "label": ImageFont.truetype(str(FONTS / "Arial Bold.ttf"), 25),
    "path": ImageFont.truetype(str(FONTS / "Courier New Bold.ttf"), 28),
    "caption": ImageFont.truetype(str(FONTS / "Arial.ttf"), 32),
}


def frame(scene, tick):
    title, rows, caption = scene
    angle = tick / FPS * math.tau / SECONDS_PER_SCENE
    shift = round(math.sin(angle) * 13)
    image = Image.new("RGB", SIZE, "#f4e5da")
    draw = ImageDraw.Draw(image)
    draw.ellipse((696, -112 + shift, 1060, 211 + shift), fill="#e7c1bb")
    draw.ellipse((-143, 266 - shift, 251, 624 - shift), fill="#e5e9d9")
    draw.ellipse((760, 375 + shift, 1051, 668 + shift), fill="#ecd3b7")
    draw.text((73, 106), title, font=FACES["title"], fill=INK, anchor="ls")

    for index, (label, path, accent) in enumerate(rows):
        y = 146 + index * 125
        drift = round(math.sin(angle + index) * 3)
        top = y + drift
        draw.rounded_rectangle((75, top, 889, top + 103), 22, fill="#e5d2c6")
        draw.rounded_rectangle((71, top - 4, 886, top + 99), 22, fill="#fffaf4")
        draw.ellipse((94, top + 20, 107, top + 33), fill=accent)
        draw.text((121, top + 11), label, font=FACES["label"], fill=accent)
        draw.text((121, top + 49), path, font=FACES["path"], fill=INK)

    draw.rounded_rectangle((72, 431, 888, 505), 18, fill="#f9eee4")
    draw.text((480, 468), caption, font=FACES["caption"], fill=MUTED, anchor="mm")
    return image


def render(name, scenes):
    frame(scenes[0], 0).save(MEDIA / f"{name}.png", optimize=True)
    command = [
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
        "-f", "rawvideo", "-pixel_format", "rgb24",
        "-video_size", f"{SIZE[0]}x{SIZE[1]}", "-framerate", str(FPS), "-i", "-",
        "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "22",
        "-movflags", "+faststart", str(MEDIA / f"{name}.mp4"),
    ]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        with encoder.stdin as pipe:
            for scene in scenes:
                for tick in range(FPS * SECONDS_PER_SCENE):
                    pipe.write(frame(scene, tick).tobytes())
        if encoder.wait():
            raise RuntimeError(f"FFmpeg failed while rendering {name}")


if __name__ == "__main__":
    MEDIA.mkdir(parents=True, exist_ok=True)
    for clip, storyboard in CLIPS.items():
        render(clip, storyboard)
