# -*- coding: utf-8 -*-
"""Build the ContractGuard finals deck with python-pptx."""

from pathlib import Path

from PIL import Image, ImageDraw
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
SHOTS = ASSETS / "screenshots"
BUILD = ASSETS / "pptx"
BUILD.mkdir(parents=True, exist_ok=True)
OUT = ROOT / "契约盾-华为ICT大赛-路演.pptx"

INK = RGBColor(0x0E, 0x1B, 0x2A)
INK_SOFT = RGBColor(0x1B, 0x2C, 0x3F)
PAPER = RGBColor(0xF6, 0xF3, 0xEC)
PAPER_DEEP = RGBColor(0xEE, 0xE9, 0xDE)
GOLD = RGBColor(0xC6, 0xA1, 0x5B)
GOLD_LIGHT = RGBColor(0xE8, 0xD6, 0xB0)
GOLD_PALE = RGBColor(0xF3, 0xE9, 0xD4)
RUST = RGBColor(0xB6, 0x47, 0x2F)
AMBER = RGBColor(0xC7, 0x7D, 0x24)
MOSS = RGBColor(0x2F, 0x7D, 0x5D)
SLATE = RGBColor(0x68, 0x72, 0x7E)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
LINE = RGBColor(0xD9, 0xD2, 0xC5)

SANS = "Microsoft YaHei"
SERIF = "SimSun"

W, H = 13.333, 7.5
TOTAL = 14

prs = Presentation()
prs.slide_width = Inches(W)
prs.slide_height = Inches(H)
BLANK = prs.slide_layouts[6]


def bg(slide, color):
    rect = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, prs.slide_height)
    rect.fill.solid()
    rect.fill.fore_color.rgb = color
    rect.line.fill.background()
    return rect


def rect(slide, x, y, w, h, fill=None, line=None, radius=0.04, line_w=0.8, shape=MSO_SHAPE.ROUNDED_RECTANGLE):
    item = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    if shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        try:
            item.adjustments[0] = radius
        except Exception:
            pass
    if fill is None:
        item.fill.background()
    else:
        item.fill.solid()
        item.fill.fore_color.rgb = fill
    if line is None:
        item.line.fill.background()
    else:
        item.line.color.rgb = line
        item.line.width = Pt(line_w)
    item.shadow.inherit = False
    return item


def line(slide, x1, y1, x2, y2, color=LINE, width=0.8, dash=None):
    conn = slide.shapes.add_connector(
        MSO_CONNECTOR.STRAIGHT, Inches(x1), Inches(y1), Inches(x2), Inches(y2)
    )
    conn.line.color.rgb = color
    conn.line.width = Pt(width)
    if dash is not None:
        conn.line.dash_style = dash
    return conn


def tb(
    slide,
    x,
    y,
    w,
    h,
    text,
    size=14,
    color=INK,
    font=SANS,
    bold=False,
    align=PP_ALIGN.LEFT,
    valign=MSO_ANCHOR.TOP,
    line_spacing=1.18,
    space_after=0,
    margin=0,
    italic=False,
):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(margin)
    tf.vertical_anchor = valign
    p = tf.paragraphs[0]
    p.alignment = align
    p.line_spacing = line_spacing
    p.space_after = Pt(space_after)
    run = p.add_run()
    run.text = text
    run.font.size = Pt(size)
    run.font.color.rgb = color
    run.font.name = font
    run.font.bold = bold
    run.font.italic = italic
    return box


def rich(
    slide,
    x,
    y,
    w,
    h,
    runs,
    size=14,
    color=INK,
    font=SANS,
    bold=False,
    align=PP_ALIGN.LEFT,
    valign=MSO_ANCHOR.TOP,
    line_spacing=1.18,
    margin=0,
):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(margin)
    tf.vertical_anchor = valign
    p = tf.paragraphs[0]
    p.alignment = align
    p.line_spacing = line_spacing
    for text, style in runs:
        run = p.add_run()
        run.text = text
        run.font.size = Pt(style.get("size", size))
        run.font.color.rgb = style.get("color", color)
        run.font.name = style.get("font", font)
        run.font.bold = style.get("bold", bold)
        run.font.italic = style.get("italic", False)
    return box


def pill(slide, x, y, w, h, text, fill=GOLD_PALE, color=GOLD, size=9, bold=True):
    item = rect(slide, x, y, w, h, fill=fill, line=None, radius=0.5, shape=MSO_SHAPE.ROUNDED_RECTANGLE)
    tf = item.text_frame
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = text
    r.font.size = Pt(size)
    r.font.name = SANS
    r.font.bold = bold
    r.font.color.rgb = color
    return item


def page(slide, number, dark=False):
    color = RGBColor(0x8A, 0x93, 0x9D) if not dark else RGBColor(0x9A, 0xA3, 0xAC)
    tb(slide, 0.7, 7.05, 4.5, 0.22, "契约盾 ContractGuard", 8, color, SANS)
    tb(slide, 11.6, 7.05, 1.0, 0.22, f"{number:02d} / {TOTAL:02d}", 8, color, SANS, align=PP_ALIGN.RIGHT)


def section(slide, label, dark=False):
    color = GOLD if dark else GOLD
    tb(slide, 0.7, 0.55, 7.0, 0.24, label.upper(), 8.5, color, SANS, bold=True)
    line(slide, 0.7, 0.85, 1.55, 0.85, GOLD, 1.6)


def crop(src, dst, ratio, bias=0.5):
    im = Image.open(src).convert("RGB")
    w, h = im.size
    if w / h > ratio:
        new_w = int(h * ratio)
        left = int((w - new_w) * bias)
        im = im.crop((left, 0, left + new_w, h))
    else:
        new_h = int(w / ratio)
        top = (h - new_h) // 2
        im = im.crop((0, top, w, top + new_h))
    im.save(dst, quality=93)
    return dst


def gauge_png(score=35, size=600, color=RUST, track=RGBColor(0xE5, 0xDE, 0xD1)):
    path = BUILD / f"gauge-{score}.png"
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(im)
    pad, width = 44, 34
    box = (pad, pad, size - pad, size - pad)
    draw.arc(box, start=-90, end=270, fill=track, width=width)
    end_angle = -90 + 360 * score / 100
    draw.arc(box, start=-90, end=end_angle, fill=color, width=width)
    # rounded caps
    import math
    cx = cy = size / 2
    r = (size - 2 * pad) / 2
    for angle, fill in [(-90, color), (end_angle, color)]:
        x = cx + r * math.cos(math.radians(angle))
        y = cy + r * math.sin(math.radians(angle))
        draw.ellipse((x - width / 2, y - width / 2, x + width / 2, y + width / 2), fill=fill)
    im.save(path)
    return path


def shot(slide, src, x, y, w, h, border=True, shadow=False, bias=0.5):
    ratio = w / h
    dst = BUILD / (Path(src).stem + f"-{int(w*100)}x{int(h*100)}.jpg")
    crop(src, dst, ratio, bias=bias)
    if shadow:
        rect(slide, x + 0.06, y + 0.08, w, h, fill=RGBColor(0xE3, 0xDD, 0xD1), line=None, radius=0.015)
    pic = slide.shapes.add_picture(str(dst), Inches(x), Inches(y), Inches(w), Inches(h))
    if border:
        pic.line.color.rgb = RGBColor(0xD8, 0xD1, 0xC4)
        pic.line.width = Pt(0.8)
    return pic


def bullet(slide, x, y, w, num, title, desc, color=GOLD, dark=False):
    circle = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x), Inches(y), Inches(0.34), Inches(0.34))
    circle.fill.solid()
    circle.fill.fore_color.rgb = color
    circle.line.fill.background()
    tf = circle.text_frame
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = str(num)
    r.font.size = Pt(9)
    r.font.bold = True
    r.font.name = SANS
    r.font.color.rgb = INK
    tb(slide, x + 0.5, y - 0.03, w - 0.5, 0.26, title, 12, PAPER if dark else INK, SANS, bold=True)
    tb(slide, x + 0.5, y + 0.25, w - 0.5, 0.48, desc, 9, RGBColor(0xB9, 0xC1, 0xC8) if dark else SLATE, SANS, line_spacing=1.28)


# ----------------------------------------------------------------------------
# 01 Cover
# ----------------------------------------------------------------------------
s = prs.slides.add_slide(BLANK)
bg(s, INK)
# abstract rings
ring = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(8.6), Inches(-1.5), Inches(6.4), Inches(6.4))
ring.fill.background()
ring.line.color.rgb = RGBColor(0x2A, 0x3A, 0x4A)
ring.line.width = Pt(1)
ring2 = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(9.5), Inches(-0.6), Inches(4.6), Inches(4.6))
ring2.fill.background()
ring2.line.color.rgb = RGBColor(0x3A, 0x48, 0x55)
ring2.line.width = Pt(0.8)
# logo
mark = rect(s, 0.8, 0.75, 0.52, 0.52, fill=RGBColor(0x18, 0x2A, 0x3C), line=GOLD, radius=0.18)
tb(s, 0.8, 0.86, 0.52, 0.3, "盾", 13, GOLD, SERIF, bold=True, align=PP_ALIGN.CENTER)
tb(s, 1.46, 0.8, 2.4, 0.28, "契约盾", 16, PAPER, SERIF, bold=True)
tb(s, 1.46, 1.07, 2.4, 0.2, "CONTRACTGUARD", 7.5, RGBColor(0x9A, 0xA3, 0xAC), SANS)
pill(s, 0.8, 1.95, 3.1, 0.32, "HUAWEI ICT COMPETITION · AI INNOVATION", fill=RGBColor(0x1E, 0x30, 0x42), color=GOLD, size=7.5)
tb(s, 0.8, 2.5, 7.2, 1.7, "让每一份合同，\n都有人替你较真。", 38, PAPER, SERIF, bold=True, line_spacing=1.16)
line(s, 0.8, 4.42, 2.6, 4.42, GOLD, 2.2)
tb(s, 0.8, 4.65, 6.2, 0.9, "面向中小企业的 AI 合同风险管家\n规则 + 大模型双引擎 · 条款级定位 · 可执行谈判建议", 12.5, RGBColor(0xC8, 0xCE, 0xD4), SANS, line_spacing=1.45)
tb(s, 0.8, 6.25, 6.0, 0.3, "第十一届华为 ICT 大赛 · 基于华为云产品打造 AI 创新应用", 9.5, RGBColor(0x8E, 0x99, 0xA3), SANS)
tb(s, 0.8, 6.6, 6.0, 0.3, "参赛团队：契约盾团队  ·  2026.12", 9, RGBColor(0x6F, 0x7A, 0x84), SANS)

# right report card
card = rect(s, 8.15, 1.55, 4.25, 5.15, fill=RGBColor(0xFB, 0xF8, 0xF1), line=None, radius=0.035)
# header inside card
tb(s, 8.55, 1.95, 3.4, 0.24, "CONTRACT REVIEW", 7.5, SLATE, SANS, bold=True)
tb(s, 8.55, 2.2, 3.45, 0.35, "恒泰 SaaS 服务采购合同", 11.5, INK, SANS, bold=True)
tb(s, 8.55, 2.52, 3.4, 0.22, "V1 · 对方版本 · 20 条", 8, SLATE, SANS)
line(s, 8.55, 2.82, 11.95, 2.82, LINE, 0.8)
# score
tb(s, 8.55, 3.0, 1.0, 0.55, "35", 28, RUST, SERIF, bold=True)
tb(s, 9.2, 3.15, 0.8, 0.2, "/ 100", 8, SLATE, SANS)
pill(s, 9.65, 3.12, 1.55, 0.26, "极高风险", fill=RGBColor(0xF3, 0xDD, 0xD5), color=RUST, size=8)
tb(s, 8.55, 3.6, 3.45, 0.6, "20 项风险 · 3 项极高 · 8 项高\n核心风险：责任上限、单方解除、知识产权、120 天账期", 7.5, SLATE, SANS, line_spacing=1.35)
# finding rows
rows = [
    ("极", "责任范围无上限 / 无限连带责任", "第 11 条", RUST),
    ("极", "全文缺少赔偿责任上限", "第 11 条", RUST),
    ("极", "甲方单方随时解除权", "第 6 条", RUST),
    ("高", "付款周期过长（120 天）", "第 4 条", AMBER),
]
y = 4.38
for tag, text, ref, color in rows:
    rect(s, 8.55, y, 3.45, 0.4, fill=RGBColor(0xF3, 0xEE, 0xE3), line=None, radius=0.12)
    pill(s, 8.65, y + 0.08, 0.32, 0.24, tag, fill=RGBColor(0xF3, 0xDD, 0xD5) if color == RUST else RGBColor(0xF5, 0xE6, 0xD1), color=color, size=7)
    tb(s, 9.05, y + 0.1, 2.4, 0.2, text, 6.8, INK, SANS, bold=False)
    tb(s, 11.55, y + 0.1, 0.45, 0.2, ref, 6.3, SLATE, SANS, align=PP_ALIGN.RIGHT)
    y += 0.48
line(s, 8.55, 6.32, 11.95, 6.32, LINE, 0.8)
tb(s, 8.55, 6.42, 1.8, 0.2, "规则引擎 22 条", 6.5, SLATE, SANS)
tb(s, 10.75, 6.42, 1.25, 0.2, "审查完成 · 21ms", 6.5, MOSS, SANS, bold=True, align=PP_ALIGN.RIGHT)

# ----------------------------------------------------------------------------
# 02 Problem
# ----------------------------------------------------------------------------
s = prs.slides.add_slide(BLANK)
bg(s, PAPER)
section(s, "01 / 问题")
tb(s, 0.7, 1.15, 7.4, 1.55, "合同里的风险，\n往往在签字后才开始计费。", 33, INK, SERIF, bold=True, line_spacing=1.22)
tb(s, 0.7, 2.9, 5.9, 0.86, "中小企业不是不知道合同重要，\n而是没有专职法务、请律师又贵又慢。", 13, SLATE, SANS, line_spacing=1.45)
# three clause cards
cards = [
    ("“甲方有权随时解除，\n无需承担任何责任。”", "单方解除", "投入的人力与库存无法回收", RUST),
    ("“乙方就本合同项下义务\n承担无限连带责任。”", "无限责任", "一次事故可能击穿全年利润", AMBER),
    ("“一切成果的知识产权\n归甲方所有。”", "知识产权", "背景技术与通用组件被一并转让", GOLD),
]
x = 0.7
for quote, label, desc, color in cards:
    rect(s, x, 4.05, 3.85, 1.9, fill=WHITE, line=RGBColor(0xE3, 0xDC, 0xCF), radius=0.05)
    line(s, x + 0.28, 4.35, x + 0.28, 5.55, color, 2.2)
    tb(s, x + 0.48, 4.28, 3.05, 0.78, quote, 11.5, INK, SERIF, bold=False, line_spacing=1.45)
    tb(s, x + 0.48, 5.13, 1.3, 0.22, label, 8, color, SANS, bold=True)
    tb(s, x + 0.48, 5.38, 3.0, 0.32, desc, 8, SLATE, SANS)
    x += 4.05
# stats
stats = [("3–8k", "元 / 份", "外部律师单份审查费用量级"), ("3–7", "天", "传统人工审查平均周转"), ("大多数", "中小企业", "没有专职法务，合同靠业务把关")]
x = 0.7
for i, (num, unit, desc) in enumerate(stats):
    if i > 0:
        line(s, x - 0.2, 6.15, x - 0.2, 6.75, LINE, 0.8)
    tb(s, x, 6.12, 1.6, 0.42, num, 20, INK, SERIF, bold=True)
    tb(s, x + 1.18, 6.24, 0.7, 0.22, unit, 8, SLATE, SANS)
    tb(s, x, 6.55, 3.3, 0.22, desc, 8, SLATE, SANS)
    x += 4.05
tb(s, 0.7, 6.93, 10.5, 0.18, "* 费用与周期为团队访谈及公开资料整理的量级参考，不同合同差异较大。", 6.5, RGBColor(0x9A, 0x93, 0x86), SANS)
page(s, 2)

# ----------------------------------------------------------------------------
# 03 Positioning
# ----------------------------------------------------------------------------
s = prs.slides.add_slide(BLANK)
bg(s, PAPER)
section(s, "02 / 定位")
tb(s, 0.7, 1.1, 6.0, 1.5, "不是“合同聊天机器人”，\n是能交付审查结果的工具。", 30, INK, SERIF, bold=True, line_spacing=1.24)
tb(s, 0.7, 2.72, 5.7, 1.0, "通用大模型能聊合同，但给不了条款坐标、规则依据、\n修订文本和谈判底线。契约盾把“审查”做成一条\n可解释、可执行、可验证的流水线。", 11.5, SLATE, SANS, line_spacing=1.55)
# four steps
steps = [
    ("上传合同", "PDF / DOCX / TXT，自动识别条款结构、签约主体与合同类型", "01"),
    ("双引擎审查", "22 条规则负责确定性风险，法律大模型负责语义与例外", "02"),
    ("拿到可执行建议", "原文依据 + 修订文本 + 谈判话术 + 让步底线", "03"),
    ("改完再比一次", "V1 / V2 自动对比：已解决、仍存在、新引入", "04"),
]
y = 4.02
for i, (title, desc, num) in enumerate(steps):
    circle = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(0.7), Inches(y), Inches(0.38), Inches(0.38))
    circle.fill.solid()
    circle.fill.fore_color.rgb = INK
    circle.line.fill.background()
    tf = circle.text_frame
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = num; r.font.size = Pt(8); r.font.bold = True; r.font.name = SANS; r.font.color.rgb = GOLD
    tb(s, 1.25, y - 0.04, 2.0, 0.25, title, 11.5, INK, SANS, bold=True)
    tb(s, 3.15, y - 0.02, 3.1, 0.42, desc, 8.5, SLATE, SANS, line_spacing=1.3)
    if i < 3:
        line(s, 0.89, y + 0.4, 0.89, y + 0.66, RGBColor(0xD5, 0xCD, 0xBE), 1)
    y += 0.7
# right quote panel
rect(s, 6.95, 1.55, 5.65, 4.7, fill=INK, line=None, radius=0.04)
tb(s, 7.35, 1.9, 1.6, 0.22, "PRODUCT PRINCIPLE", 7.5, GOLD, SANS, bold=True)
tb(s, 7.35, 2.28, 4.85, 1.9, "“我们不是替用户聊合同，\n是帮用户把合同改到能签。”", 22, PAPER, SERIF, bold=True, line_spacing=1.4)
line(s, 7.35, 4.35, 8.5, 4.35, GOLD, 1.6)
tb(s, 7.35, 4.6, 4.8, 1.1, "规则保证说得清，模型保证听得懂。\n每项风险都能指回原文、给出改法、留下版本。", 10.5, RGBColor(0xB9, 0xC1, 0xC8), SANS, line_spacing=1.55)
page(s, 3)

# ----------------------------------------------------------------------------
# 04 Product screenshot
# ----------------------------------------------------------------------------
s = prs.slides.add_slide(BLANK)
bg(s, PAPER)
section(s, "03 / 产品")
tb(s, 0.7, 1.05, 5.3, 1.1, "一份35分的合同，\n打开是什么样？", 26, INK, SERIF, bold=True, line_spacing=1.25)
tb(s, 0.7, 2.38, 5.4, 0.75, "风险按严重度排好序，点开任意一项，\n原文、说明、修订、话术、底线在同一屏。", 10.5, SLATE, SANS, line_spacing=1.5)
# checklist
items = [
    ("条款级定位", "第 11 条 · 违约责任"),
    ("可解释", "规则编号 R-001 · 置信度 88%"),
    ("可执行", "修订文本可直接替换"),
    ("可追溯", "引擎 / 模型 / 耗时 / 报告编号"),
]
y = 3.45
for title, desc in items:
    rect(s, 0.7, y, 0.08, 0.42, fill=GOLD, line=None, radius=0.2)
    tb(s, 0.95, y - 0.02, 1.5, 0.22, title, 10, INK, SANS, bold=True)
    tb(s, 2.25, y - 0.02, 3.6, 0.24, desc, 9, SLATE, SANS)
    y += 0.55
pill(s, 0.7, 5.75, 1.55, 0.3, "20 项风险 / 35 分", fill=RGBColor(0xF3, 0xDD, 0xD5), color=RUST, size=8)
pill(s, 2.4, 5.75, 1.35, 0.3, "3 极高 · 8 高", fill=RGBColor(0xF5, 0xE6, 0xD1), color=AMBER, size=8)
tb(s, 0.7, 6.3, 5.2, 0.5, "现场可以点开任意一项，直接看到原文与修订建议。", 8.5, SLATE, SANS)
shot(s, SHOTS / "05-detail-risks.png", 6.15, 1.08, 6.55, 5.35, border=True, shadow=True, bias=1.0)
page(s, 4)

# ----------------------------------------------------------------------------
# 05 Engine architecture
# ----------------------------------------------------------------------------
s = prs.slides.add_slide(BLANK)
bg(s, INK)
section(s, "04 / 引擎", dark=True)
tb(s, 0.7, 1.05, 7.4, 0.9, "规则负责“查得全、说得清”，\n模型负责“看得懂、谈得动”。", 27, PAPER, SERIF, bold=True, line_spacing=1.3)
# flow boxes
boxes = [
    ("01", "解析 / 切分", "PDF · DOCX · TXT\n第X条 / 一、/ 编号", 0.7),
    ("02", "规则引擎", "22 条规则 · 17 类\n存在型 + 缺失型", 3.55),
    ("03", "大模型复核", "MaaS · 结构化 JSON\n失败自动回退", 6.4),
    ("04", "交付", "风险清单 · 谈判卡\n版本对比 · 报告", 9.25),
]
for num, title, desc, x in boxes:
    rect(s, x, 2.55, 2.55, 1.35, fill=RGBColor(0x16, 0x28, 0x3A), line=RGBColor(0x32, 0x43, 0x53), radius=0.05)
    tb(s, x + 0.2, 2.7, 0.4, 0.2, num, 7, GOLD, SANS, bold=True)
    tb(s, x + 0.2, 2.95, 2.1, 0.25, title, 11.5, PAPER, SANS, bold=True)
    tb(s, x + 0.2, 3.28, 2.15, 0.48, desc, 7.8, RGBColor(0xA9, 0xB3, 0xBD), SANS, line_spacing=1.35)
    if x < 9:
        line(s, x + 2.58, 3.22, x + 2.92, 3.22, GOLD, 1.2)
        # arrow head
        tri = s.shapes.add_shape(MSO_SHAPE.ISOSCELES_TRIANGLE, Inches(x + 2.86), Inches(3.14), Inches(0.12), Inches(0.16))
        tri.rotation = 90
        tri.fill.solid(); tri.fill.fore_color.rgb = GOLD; tri.line.fill.background()

# principles
principles = [
    ("可解释", "每项风险有规则编号、原文证据、置信度"),
    ("可回退", "MaaS 超时 / JSON 失败 → Mock，演示不中断"),
    ("可配置", "风险偏好、责任上限、账期、禁用规则"),
    ("可扩展", "规则 JSON 化，中英文双规则包"),
]
x = 0.7
for i, (title, desc) in enumerate(principles):
    tb(s, x, 4.55, 2.8, 0.25, title, 10.5, GOLD, SANS, bold=True)
    tb(s, x, 4.85, 2.85, 0.55, desc, 8.3, RGBColor(0xA9, 0xB3, 0xBD), SANS, line_spacing=1.35)
    x += 3.05
# bottom formula
rect(s, 0.7, 5.85, 11.95, 0.72, fill=RGBColor(0x16, 0x28, 0x3A), line=RGBColor(0x32, 0x43, 0x53), radius=0.04)
tb(s, 0.95, 6.03, 11.4, 0.3, "评分：严重度加权 + 饱和曲线 + 最高严重度校正   ·   95 分不是“没问题”，35 分也不是“不能谈”", 8.8, RGBColor(0xC8, 0xCE, 0xD4), SANS)
page(s, 5, dark=True)

# ----------------------------------------------------------------------------
# 06 Risk list
# ----------------------------------------------------------------------------
s = prs.slides.add_slide(BLANK)
bg(s, PAPER)
section(s, "05 / 风险清单")
tb(s, 0.7, 1.05, 5.8, 0.85, "不只告诉你“有风险”，\n还告诉你“改哪一句”。", 28, INK, SERIF, bold=True, line_spacing=1.25)
# gauge
gx, gy, gd = 0.9, 2.2, 2.15
s.shapes.add_picture(str(gauge_png(35)), Inches(gx), Inches(gy), Inches(gd), Inches(gd))
tb(s, gx, gy + 0.7, gd, 0.5, "35", 34, RUST, SERIF, bold=True, align=PP_ALIGN.CENTER)
tb(s, gx, gy + 1.27, gd, 0.2, "/ 100", 8, SLATE, SANS, align=PP_ALIGN.CENTER)
pill(s, gx + 0.45, gy + 1.52, 1.25, 0.26, "极高风险", fill=RGBColor(0xF3, 0xDD, 0xD5), color=RUST, size=8)
tb(s, 0.9, 4.65, 2.6, 0.25, "20 项风险", 15, INK, SERIF, bold=True)
tb(s, 0.9, 4.95, 2.4, 0.55, "3 极高 · 8 高 · 9 中低\n建议不要按当前版本签署", 8.5, SLATE, SANS, line_spacing=1.45)
# finding list
findings = [
    ("极高", "责任范围无上限 / 无限连带责任", "第 11 条", "R-001", "赔偿可能覆盖间接损失、可得利益、第三方索赔"),
    ("极高", "全文缺少赔偿责任上限", "第 11 条", "R-002", "无法预估最大敞口，不利于报价、投保和立项"),
    ("极高", "甲方单方随时解除权", "第 6 条", "R-003", "已投入的人力、采购成本和排期无法回收"),
    ("高", "付款周期过长（120 天）", "第 4 条", "R-004", "事实上的长期垫资，挤压现金流"),
]
y = 2.1
for tag, title, ref, rule, desc in findings:
    color = RUST if tag == "极高" else AMBER
    rect(s, 3.85, y, 8.75, 0.82, fill=WHITE, line=RGBColor(0xE5, 0xDE, 0xD1), radius=0.04)
    pill(s, 4.05, y + 0.15, 0.5, 0.25, tag, fill=RGBColor(0xF3, 0xDD, 0xD5) if tag == "极高" else RGBColor(0xF5, 0xE6, 0xD1), color=color, size=7.5)
    tb(s, 4.7, y + 0.13, 5.9, 0.25, title, 10.5, INK, SANS, bold=True)
    tb(s, 10.75, y + 0.14, 0.8, 0.2, ref, 7.5, SLATE, SANS, align=PP_ALIGN.RIGHT)
    tb(s, 11.55, y + 0.14, 0.8, 0.2, rule, 7, RGBColor(0xA0, 0x98, 0x89), SANS, align=PP_ALIGN.RIGHT)
    tb(s, 4.7, y + 0.43, 7.6, 0.25, desc, 7.5, SLATE, SANS)
    y += 0.95
# bottom four blocks
labels = [("原文依据", "直接引用，不抽象"), ("风险说明", "为什么危险"), ("建议修订", "可直接替换"), ("谈判底线", "不让步时怎么办")]
x = 3.85
for title, desc in labels:
    rect(s, x, 6.12, 2.05, 0.62, fill=RGBColor(0xF1, 0xEC, 0xE0), line=None, radius=0.04)
    tb(s, x + 0.15, 6.2, 1.8, 0.2, title, 8.5, INK, SANS, bold=True)
    tb(s, x + 0.15, 6.41, 1.8, 0.2, desc, 7, SLATE, SANS)
    x += 2.18
page(s, 6)

# ----------------------------------------------------------------------------
# 07 Negotiation
# ----------------------------------------------------------------------------
s = prs.slides.add_slide(BLANK)
bg(s, PAPER)
section(s, "06 / 谈判")
tb(s, 0.7, 1.05, 7.0, 0.85, "从“发现问题”到“谈成合同”，\n中间差的是可执行的话术。", 27, INK, SERIF, bold=True, line_spacing=1.25)
# three columns
cols = [
    ("建议修订", "REVISION", MOSS, "“除因乙方故意或重大过失外，乙方就本合同承担的累计赔偿责任不超过甲方已支付合同价款的 100%；任何一方均不承担间接损失、可得利益损失及第三方索赔。”"),
    ("谈判话术", "SCRIPT", GOLD, "“我们先认可贵方对交付质量和数据安全的关切。责任上限可以与合同金额挂钩，故意和重大过失除外，双方互不承担间接损失。这样报价也可预期。”"),
    ("让步底线", "FALLBACK", RUST, "“若对方坚持无限责任，至少争取：①排除间接损失；②设置合同价款 2 倍以内上限；③第三方索赔按过错比例承担。”"),
]
x = 0.7
for idx, (title, en, color, body) in enumerate(cols):
    rect(s, x, 2.25, 3.85, 3.55, fill=WHITE, line=RGBColor(0xE5, 0xDE, 0xD1), radius=0.04)
    rect(s, x, 2.25, 3.85, 0.1, fill=color, line=None, radius=0.4)
    tb(s, x + 0.3, 2.55, 2.2, 0.22, en, 7, color, SANS, bold=True)
    tb(s, x + 0.3, 2.82, 3.2, 0.3, title, 15, INK, SERIF, bold=True)
    tb(s, x + 0.3, 3.3, 3.25, 1.75, body, 9, SLATE, SANS, line_spacing=1.65)
    tag_text = ["适用第 11.1 / 11.3 条", "先认可，再对等", "2 倍上限 + 排除间接损失"][idx]
    pill(s, x + 0.3, 5.22, 2.2, 0.28, tag_text, fill=RGBColor(0xF1, 0xEC, 0xE0), color=color, size=7)
    x += 4.05
# example quote
rect(s, 0.7, 6.05, 11.95, 0.62, fill=INK, line=None, radius=0.04)
rich(
    s, 0.95, 6.17, 11.4, 0.3,
    [("示例：", {"color": GOLD, "bold": True, "size": 8.5}), ("“如果对方坚持无限责任，我的底线是什么？”", {"color": PAPER, "size": 8.5}), ("  →  系统给出 3 条 fallback，并引用第 11 条。", {"color": RGBColor(0xA9, 0xB3, 0xBD), "size": 8.5})],
)
page(s, 7)

# ----------------------------------------------------------------------------
# 08 Version compare
# ----------------------------------------------------------------------------
s = prs.slides.add_slide(BLANK)
bg(s, PAPER)
section(s, "07 / 版本对比")
tb(s, 0.7, 1.05, 5.7, 0.85, "改完再比一次，\n才知道风险有没有真的解决。", 27, INK, SERIF, bold=True, line_spacing=1.25)
# numbers
tb(s, 0.7, 2.35, 1.9, 0.6, "35", 40, RUST, SERIF, bold=True)
tb(s, 2.15, 2.55, 0.7, 0.2, "→", 18, SLATE, SANS)
tb(s, 2.65, 2.35, 1.9, 0.6, "96", 40, MOSS, SERIF, bold=True)
tb(s, 0.7, 3.0, 3.2, 0.25, "极高风险  →  低风险", 10, SLATE, SANS)
pill(s, 0.7, 3.35, 1.55, 0.28, "评分 +61", fill=RGBColor(0xDC, 0xEB, 0xE3), color=MOSS, size=8)
# comparison stats
stats = [("19", "项已解决", MOSS), ("1", "项仍存在", AMBER), ("0", "项新引入", SLATE)]
x = 0.7
for num, label, color in stats:
    tb(s, x, 4.05, 1.2, 0.5, num, 26, color, SERIF, bold=True)
    tb(s, x, 4.55, 1.5, 0.22, label, 8.5, SLATE, SANS)
    x += 1.75
tb(s, 0.7, 5.05, 5.0, 0.9, "已解决：责任上限、单方解除、120 天账期、\n自动续约、知识产权、永久保密……", 8.5, SLATE, SANS, line_spacing=1.5)
rect(s, 0.7, 6.0, 4.95, 0.55, fill=RGBColor(0xF5, 0xE6, 0xD1), line=None, radius=0.04)
tb(s, 0.9, 6.12, 4.6, 0.3, "仍存在：默示验收 / 验收标准模糊  →  不刷分", 8.5, AMBER, SANS, bold=True)
shot(s, SHOTS / "08-detail-compare.png", 6.05, 1.08, 6.65, 5.55, border=True, shadow=True, bias=1.0)
page(s, 8)

# ----------------------------------------------------------------------------
# 09 Huawei Cloud
# ----------------------------------------------------------------------------
s = prs.slides.add_slide(BLANK)
bg(s, INK)
section(s, "08 / 华为云（实际部署）", dark=True)
tb(s, 0.7, 1.0, 7.0, 1.1, "本次交付：\nECS + RDS + Redis + CodeArts。", 27, PAPER, SERIF, bold=True, line_spacing=1.25)
tb(s, 0.7, 2.48, 5.6, 0.8, "赛题要求 CodeArts 必选、用 Skills 开通 RDS/Redis、作品云上部署。\n本次实际：ECS + RDS PostgreSQL(pgvector) + DCS Redis + CodeArts；CCE/OBS 未使用。", 9.2, RGBColor(0xB9, 0xC1, 0xC8), SANS, line_spacing=1.5)
# layers
layers = [
    ("接入层", "React SPA · Nginx · ELB Ingress / HTTPS", "ECS/CCE"),
    ("应用层", "FastAPI · 规则引擎 · 审查编排 · 报告", "ECS/CCE"),
    ("智能层", "MaaS · 结构化输出 · 失败回退", "MaaS 可选"),
    ("数据层", "RDS PostgreSQL · DCS Redis", "已部署"),
]
y = 3.35
for name, desc, tag in layers:
    rect(s, 0.7, y, 5.7, 0.66, fill=RGBColor(0x16, 0x28, 0x3A), line=RGBColor(0x32, 0x43, 0x53), radius=0.04)
    tb(s, 0.9, y + 0.1, 1.0, 0.2, name, 9.5, GOLD, SANS, bold=True)
    tb(s, 1.95, y + 0.1, 3.1, 0.2, desc, 8.2, PAPER, SANS)
    tb(s, 4.95, y + 0.1, 1.3, 0.2, tag, 6.5, RGBColor(0x9A, 0xA3, 0xAC), SANS, align=PP_ALIGN.RIGHT)
    y += 0.78
# right product chips
products = [
    ("MaaS", "合同语义复核（可选，未真调）"),
    ("RDS PostgreSQL", "本次使用 · pgvector 0.8.2"),
    ("DCS Redis", "本次使用 · 1GB 主备"),
    ("OBS", "合同原文件（可选，未使用）"),
    ("ECS", "本次部署 · 1.92.157.177"),
    ("CodeArts", "Agent + 28 tests（实际使用）"),
]
x, y = 6.95, 3.2
for i, (name, desc) in enumerate(products):
    col = i % 2
    row = i // 2
    bx = x + col * 2.95
    by = y + row * 0.9
    rect(s, bx, by, 2.75, 0.72, fill=RGBColor(0x1A, 0x2D, 0x40), line=RGBColor(0x32, 0x43, 0x53), radius=0.05)
    tb(s, bx + 0.15, by + 0.1, 2.45, 0.22, name, 9, GOLD, SANS, bold=True)
    tb(s, bx + 0.15, by + 0.36, 2.45, 0.22, desc, 7, RGBColor(0xA9, 0xB3, 0xBD), SANS)
# bottom
rect(s, 0.7, 6.55, 11.95, 0.38, fill=RGBColor(0x16, 0x28, 0x3A), line=None, radius=0.04)
tb(s, 0.95, 6.64, 11.4, 0.2, "已完成：CodeArts Agent + 28 tests + ECS + RDS PostgreSQL + DCS Redis + 云上录屏；CCE/OBS 未使用", 7.2, RGBColor(0xC8, 0xCE, 0xD4), SANS)
page(s, 9, dark=True)

# ----------------------------------------------------------------------------
# 10 CodeArts
# ----------------------------------------------------------------------------
s = prs.slides.add_slide(BLANK)
bg(s, PAPER)
section(s, "09 / CODEARTS")
tb(s, 0.7, 1.02, 8.2, 1.1, "不止“用了 AI 写代码”，\n而是把验证过程变成可复核的证据。", 24, INK, SERIF, bold=True, line_spacing=1.28)
# workflow
steps = [
    ("Agent 指令", "项目上下文 / 约束 / 完成定义", "01"),
    ("项目测试", "pytest：28 passed", "02"),
    ("构建验证", "tsc + vite build 通过", "03"),
    ("证据留存", "截图 / 录屏 / 日志", "04"),
]
x = 0.7
for i, (title, desc, num) in enumerate(steps):
    rect(s, x, 2.4, 2.75, 1.05, fill=WHITE, line=RGBColor(0xE5, 0xDE, 0xD1), radius=0.04)
    tb(s, x + 0.18, 2.52, 0.4, 0.2, num, 7, GOLD, SANS, bold=True)
    tb(s, x + 0.18, 2.73, 2.35, 0.24, title, 10.5, INK, SANS, bold=True)
    tb(s, x + 0.18, 3.02, 2.35, 0.34, desc, 7.2, SLATE, SANS, line_spacing=1.3)
    if i < 3:
        line(s, x + 2.78, 2.92, x + 3.0, 2.92, GOLD, 1.2)
    x += 3.05
# skills cards
skills = [
    ("AGENTS.md", "项目规则 / 测试命令 / 完成定义", "本次"),
    ("codearts-evidence.ps1", "一键跑 pytest + 前端构建 + 留日志", "本次"),
    ("cloud / k8s / ARQ", "可选生产部署资产，不作为已部署事实", "可选"),
]
x = 0.7
for name, desc, tag in skills:
    rect(s, x, 3.95, 3.85, 1.25, fill=RGBColor(0xF1, 0xEC, 0xE0), line=None, radius=0.04)
    pill(s, x + 0.2, 4.1, 0.55, 0.24, tag, fill=WHITE, color=GOLD, size=7)
    tb(s, x + 0.2, 4.42, 3.4, 0.22, name, 8.5, INK, SANS, bold=True)
    tb(s, x + 0.2, 4.7, 3.4, 0.32, desc, 7.3, SLATE, SANS)
    x += 4.05
# evidence
tb(s, 0.7, 5.55, 5.8, 0.24, "提交前留下的证据", 10, INK, SANS, bold=True)
evidence = ["CodeArts IDE", "Agent 对话", "28 passed", "构建通过", "截图 / 录屏"]
x = 0.7
for item in evidence:
    pill(s, x, 5.88, 1.45, 0.3, item, fill=WHITE, color=SLATE, size=7.5)
    x += 1.55
tb(s, 0.7, 6.45, 11.9, 0.4, "诚实说明：本次已在 CodeArts Agent 中跑通 28 passed 与前端构建；RDS / DCS / CCE / OBS 为可选生产架构，未在本账号部署。", 7.6, SLATE, SANS)
page(s, 10)

# ----------------------------------------------------------------------------
# 11 Business
# ----------------------------------------------------------------------------
s = prs.slides.add_slide(BLANK)
bg(s, PAPER)
section(s, "10 / 商业")
tb(s, 0.7, 1.02, 6.0, 1.0, "先让100家企业用起来，\n再谈规模化。", 28, INK, SERIF, bold=True, line_spacing=1.25)
tb(s, 0.7, 2.28, 5.3, 0.35, "SaaS 订阅 + 行业规则包 + 企业私有化", 9.8, SLATE, SANS)
# pricing cards
plans = [
    ("Free", "0", "3 份 / 月", "试用 · 个体创业者", False),
    ("Pro", "299", "50 份 / 月", "30–100 人企业", True),
    ("Team", "899", "200 份 / 月", "100–500 人企业", False),
]
x = 0.7
for name, price, quota, target, hot in plans:
    fill = INK if hot else WHITE
    fg = PAPER if hot else INK
    sub = RGBColor(0xB9, 0xC1, 0xC8) if hot else SLATE
    rect(s, x, 2.72, 3.55, 2.4, fill=fill, line=None if hot else RGBColor(0xE5, 0xDE, 0xD1), radius=0.04)
    tb(s, x + 0.25, 2.9, 2.0, 0.25, name, 10, GOLD if hot else SLATE, SANS, bold=True)
    rich(s, x + 0.25, 3.18, 2.9, 0.55, [("¥", {"size": 12, "color": fg}), (price, {"size": 30, "color": fg, "font": SERIF, "bold": True}), (" / 月", {"size": 8, "color": sub})])
    tb(s, x + 0.25, 3.88, 2.8, 0.22, quota, 9.5, fg, SANS, bold=True)
    tb(s, x + 0.25, 4.18, 2.9, 0.22, target, 8, sub, SANS)
    tb(s, x + 0.25, 4.55, 2.9, 0.3, "年付 10 个月" if hot else "按需升级", 7.5, sub, SANS)
    x += 3.8
# unit economics
rect(s, 0.7, 5.4, 5.85, 1.35, fill=RGBColor(0xF1, 0xEC, 0xE0), line=None, radius=0.04)
tb(s, 0.9, 5.55, 2.0, 0.22, "单位经济（假设）", 9, INK, SANS, bold=True)
metrics = [("ARPU", "¥3,000 / 年"), ("毛利率", "75–85%"), ("CAC", "¥800–1,500"), ("LTV/CAC", "6–10×")]
x = 0.9
for label, value in metrics:
    tb(s, x, 5.88, 1.35, 0.2, label, 6.8, SLATE, SANS)
    tb(s, x, 6.1, 1.4, 0.24, value, 9.5, INK, SANS, bold=True)
    x += 1.4
# GTM
rect(s, 6.85, 5.4, 5.8, 1.35, fill=WHITE, line=RGBColor(0xE5, 0xDE, 0xD1), radius=0.04)
tb(s, 7.05, 5.55, 3.0, 0.22, "冷启动路径", 9, INK, SANS, bold=True)
tb(s, 7.05, 5.85, 5.35, 0.7, "内容获客（合同避坑）→ 财税 / 律所 / 园区渠道 → 华为云云市场 → 行业规则包", 8.2, SLATE, SANS, line_spacing=1.5)
page(s, 11)

# ----------------------------------------------------------------------------
# 12 Competition
# ----------------------------------------------------------------------------
s = prs.slides.add_slide(BLANK)
bg(s, PAPER)
section(s, "11 / 竞争")
tb(s, 0.7, 1.02, 6.3, 0.8, "模型会商品化，\n规则、数据和渠道不会。", 28, INK, SERIF, bold=True, line_spacing=1.25)
# comparison table
headers = ["能力", "通用大模型", "企业 CLM", "契约盾"]
rows = [
    ("条款级定位", "—", "部分", "✓"),
    ("规则 + 语义双引擎", "—", "部分", "✓"),
    ("修订 / 话术 / 底线", "—", "—", "✓"),
    ("企业专属 Playbook", "—", "✓", "✓"),
    ("版本对比 / 留痕", "—", "✓", "✓"),
    ("轻量 / 按份付费", "✓", "—", "✓"),
]
col_x = [0.7, 4.5, 7.1, 9.7]
for i, head in enumerate(headers):
    tb(s, col_x[i], 2.2, 2.4, 0.25, head, 9, SLATE, SANS, bold=True)
line(s, 0.7, 2.5, 12.0, 2.5, LINE, 0.8)
y = 2.65
for row in rows:
    for i, cell in enumerate(row):
        color = MOSS if cell == "✓" else (SLATE if cell in {"—", "部分"} else INK)
        bold = i == 3
        tb(s, col_x[i], y, 2.3, 0.25, cell, 9, color, SANS, bold=bold)
    line(s, 0.7, y + 0.34, 12.0, y + 0.34, RGBColor(0xEE, 0xE9, 0xDE), 0.6)
    y += 0.43
# moat
moats = [
    ("规则资产", "22 条规则只是起点；行业 × 合同类型 × 风险偏好的规则库与回归样本。"),
    ("Playbook 飞轮", "接受 / 忽略 / 修订行为反哺规则权重与话术，越用越像公司的法务。"),
    ("华为云生态", "MaaS + RDS + Redis + OBS + CCE + CodeArts，部署与合规优势。"),
    ("开源信任", "Apache-2.0，规则可审计，适合对黑盒 AI 有顾虑的客户。"),
]
x = 0.7
for title, desc in moats:
    tb(s, x, 5.75, 2.8, 0.22, title, 9.5, GOLD, SANS, bold=True)
    tb(s, x, 6.02, 2.85, 0.7, desc, 7.2, SLATE, SANS, line_spacing=1.35)
    x += 3.05
page(s, 12)

# ----------------------------------------------------------------------------
# 13 Roadmap
# ----------------------------------------------------------------------------
s = prs.slides.add_slide(BLANK)
bg(s, PAPER)
section(s, "12 / 路线")
tb(s, 0.7, 1.02, 7.5, 0.8, "从参赛作品，\n到可持续的产品。", 30, INK, SERIF, bold=True, line_spacing=1.25)
# timeline
line(s, 0.9, 3.15, 12.4, 3.15, RGBColor(0xD9, 0xD2, 0xC5), 2)
phases = [
    ("2026 Q4", "参赛 Demo", "双引擎 · 20 项风险 · 版本对比 · 华为云部署", True),
    ("2027 Q1", "种子验证", "100 份真实合同 · 30 家访谈 · 3 个行业规则包", False),
    ("2027 Q2", "商业化", "50 家付费 · Pro 上线 · 2 个渠道合作", False),
    ("2028", "规模化", "2,000–5,000 家付费 · 企业版 · 区域扩张", False),
]
x = 1.0
for i, (time, title, desc, active) in enumerate(phases):
    dot = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x - 0.1), Inches(3.05), Inches(0.2), Inches(0.2))
    dot.fill.solid(); dot.fill.fore_color.rgb = GOLD if active else RGBColor(0xD9, 0xD2, 0xC5); dot.line.fill.background()
    tb(s, x - 0.5, 2.62, 1.5, 0.22, time, 8, GOLD if active else SLATE, SANS, bold=True)
    tb(s, x - 0.5, 3.45, 2.4, 0.25, title, 11, INK, SANS, bold=True)
    tb(s, x - 0.5, 3.75, 2.55, 0.7, desc, 7.8, SLATE, SANS, line_spacing=1.35)
    x += 3.0
# bottom three bets
bets = [
    ("产品", "OCR / Word 插件 / 团队协作 / 英文界面"),
    ("规则", "行业规则包 + 回标评估 + 规则管理后台"),
    ("商业", "云市场 + 渠道 + 企业私有化"),
]
x = 0.7
for title, desc in bets:
    rect(s, x, 5.2, 3.85, 0.85, fill=RGBColor(0xF1, 0xEC, 0xE0), line=None, radius=0.04)
    tb(s, x + 0.2, 5.33, 0.8, 0.2, title, 8, GOLD, SANS, bold=True)
    tb(s, x + 0.9, 5.33, 2.8, 0.45, desc, 8, INK, SANS)
    x += 4.05
tb(s, 0.7, 6.35, 11.9, 0.3, "North Star：每月完成审查并进入谈判的合同数。", 8.5, SLATE, SANS)
page(s, 13)

# ----------------------------------------------------------------------------
# 14 Closing
# ----------------------------------------------------------------------------
s = prs.slides.add_slide(BLANK)
bg(s, INK)
ring = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(7.8), Inches(1.2), Inches(6.2), Inches(6.2))
ring.fill.background(); ring.line.color.rgb = RGBColor(0x2A, 0x3A, 0x4A); ring.line.width = Pt(1)
tb(s, 0.8, 1.0, 2.0, 0.3, "契约盾", 16, PAPER, SERIF, bold=True)
tb(s, 0.8, 1.32, 2.4, 0.2, "CONTRACTGUARD", 7.5, RGBColor(0x9A, 0xA3, 0xAC), SANS)
tb(s, 0.8, 2.15, 8.6, 1.9, "让每一份合同，\n都有人替你较真。", 40, PAPER, SERIF, bold=True, line_spacing=1.2)
line(s, 0.8, 4.15, 2.8, 4.15, GOLD, 2.2)
rich(
    s, 0.8, 4.45, 7.2, 0.9,
    [("契约盾 ", {"size": 12, "color": RGBColor(0xC8, 0xCE, 0xD4)}), ("ContractGuard", {"size": 12, "color": GOLD, "bold": True}), ("\n面向中小企业的 AI 合同风险管家", {"size": 12, "color": RGBColor(0xC8, 0xCE, 0xD4)})],
    line_spacing=1.5,
)
# contact block
tb(s, 0.8, 5.65, 7.2, 0.25, "第十一届华为 ICT 大赛 · 基于华为云产品打造 AI 创新应用", 8.5, RGBColor(0x8E, 0x99, 0xA3), SANS)
tb(s, 0.8, 5.95, 7.2, 0.25, "演示环境与开源仓库：见 README", 8.5, GOLD, SANS, bold=True)
# right quote
tb(s, 8.45, 2.6, 4.0, 2.6, "“我们不是要替代律师，\n而是让中小企业在找律师之前，\n先有人替每一份合同较真。”", 15, PAPER, SERIF, line_spacing=1.6)
line(s, 8.45, 5.4, 9.6, 5.4, GOLD, 1.6)
tb(s, 8.45, 5.62, 4.0, 0.3, "THANK YOU", 8, GOLD, SANS, bold=True)
page(s, 14, dark=True)

notes = [
    "开场先讲一个具体场景：120 天账期、无限责任、IP 全归甲方。不要先讲技术。",
    "强调三无：没有专职法务、没有预算、没有时间。三个条款卡片是真实高频条款。",
    "一句话定位：不是聊天机器人，是能交付审查结果的工具。四步流程对应产品主路径。",
    "现场打开恒泰 V1，指出 35 分、20 项风险；每项风险都有原文、说明、修订、话术、底线。",
    "规则负责查得全、说得清；模型负责看得懂、谈得动。重点讲失败回退，保证现场稳定。",
    "风险清单按严重度排序；原文依据、风险说明、建议修订、谈判底线四件事在同一屏。",
    "从发现问题到谈成合同：修订文本、谈判话术、fallback 底线。可现场复制一段。",
    "版本对比：35→96，19 项已解决、1 项仍存在、0 项新引入。强调不刷分。",
    "华为云不是凑数：MaaS、RDS、Redis、OBS、CCE、CodeArts 各有明确职责。",
    "CodeArts：Agent 指令 + 3 个 Skills + Pipeline；提交前要留下真实使用证据。",
    "商业：Free/Pro/Team 三档，先 100 家种子客户，再谈规模化；单位经济为假设。",
    "竞争：通用大模型缺交付，企业 CLM 太重；壁垒是规则、Playbook 数据、渠道、开源。",
    "路线：从参赛 Demo 到种子验证、商业化、规模化；North Star 是进入谈判的合同数。",
    "收尾：让每一份合同，都有人替你较真。感谢评委。",
]
for slide, note in zip(prs.slides, notes):
    slide.notes_slide.notes_text_frame.text = note

prs.save(OUT)
print(f"saved {OUT} ({len(prs.slides)} slides)")
