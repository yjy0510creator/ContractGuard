from pathlib import Path

ROOT = Path(__file__).resolve().parent
text = (ROOT / "narration-90s.txt").read_text(encoding="utf-8")

chunks: list[str] = []
for raw in text.splitlines():
    line = raw.strip()
    if not line:
        continue
    # 按标点切成适合一行字幕的短句
    buf = ""
    for ch in line:
        buf += ch
        if ch in "，。；！？" and len(buf) >= 12:
            chunks.append(buf.strip())
            buf = ""
    if buf.strip():
        chunks.append(buf.strip())

# 合并过短的片段，避免字幕闪得太快
merged: list[str] = []
for chunk in chunks:
    if merged and len(merged[-1]) + len(chunk) <= 26:
        merged[-1] += chunk
    else:
        merged.append(chunk)

start = 0.75
end = 101.30
total = sum(len(c) for c in merged)
seconds_per_char = (end - start) / total

def ts(value: float) -> str:
    h = int(value // 3600)
    m = int(value % 3600 // 60)
    s = value % 60
    return f"{h}:{m:02d}:{s:05.2f}"

events = []
cursor = start
for chunk in merged:
    duration = max(1.6, len(chunk) * seconds_per_char)
    events.append((cursor, min(end, cursor + duration), chunk))
    cursor += duration

header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1010
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Caption,Microsoft YaHei,30,&H00FFFFFF,&H000000FF,&H00111315,&H99000000,-1,0,0,0,100,100,0,0,3,0,0,2,70,70,30,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
lines = [header]
for a, b, text in events:
    lines.append(f"Dialogue: 0,{ts(a)},{ts(b)},Caption,,0,0,0,,{{\\fad(120,120)}}{text}")
(ROOT / "subtitles.ass").write_text("\n".join(lines) + "\n", encoding="utf-8-sig")
print(f"wrote {len(events)} captions, {total} chars")
