"""Crop licensed photos to 800x450 for the learn page and write site/assets/lesson-photos.js.
Usage: lesson-photos.py PICKS.json INFO.json THUMBS_DIR   (first downloaded candidate of each scene is used)"""
import hashlib, json, sys
from pathlib import Path
from PIL import Image, ImageOps
LABELS = {"vijayanagar-1": "तुंगभद्रा नदी, हम्पी", "vijayanagar-2": "विरुपाक्ष मंदिर, हम्पी", "vijayanagar-3": "लोटस महल, हम्पी", "vijayanagar-4": "कृष्णदेवराय की मूर्ति, अनेगुंडी", "vijayanagar-5": "पत्थर का रथ, हम्पी", "vijayanagar-6": "तालीकोटा की लड़ाई का चित्र", "delhi-sultanate-1": "कुव्वत-उल-इस्लाम मस्जिद, दिल्ली", "delhi-sultanate-2": "कुतुब मीनार, दिल्ली", "delhi-sultanate-3": "रज़िया सुल्तान", "delhi-sultanate-4": "अलाई दरवाज़ा, दिल्ली", "delhi-sultanate-5": "दौलताबाद का किला", "delhi-sultanate-6": "पानीपत की लड़ाई का चित्र", "plant-food-1": "हरी पत्ती", "plant-food-2": "पत्ती के छोटे छेद (रंध्र)", "plant-food-3": "हरे दाने: क्लोरोप्लास्ट", "plant-food-4": "पानी के पौधे से ऑक्सीजन के बुलबुले", "plant-food-5": "अमरबेल", "plant-food-6": "जड़ की गांठें", "inventions-1": "ग्राहम बेल और टेलीफोन", "inventions-2": "एडिसन का बल्ब", "inventions-3": "भाप का इंजन, दार्जिलिंग", "inventions-4": "राइट भाइयों की पहली उड़ान, 1903", "inventions-5": "अलेक्जेंडर फ्लेमिंग", "inventions-6": "मार्कोनी"}
TOP = {"inventions-5": 0.0}  # how far down the crop starts, where the middle would cut a face
picks, info, thumbs = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), Path(sys.argv[3])
assets = Path(__file__).resolve().parents[1] / "site" / "assets"; (assets / "lessons").mkdir(exist_ok=True)
photos = {}
for scene in sorted(picks):
    for title in picks[scene]:
        file = thumbs / hashlib.md5(title.encode()).hexdigest()
        if title in info and file.exists():
            ImageOps.fit(Image.open(file).convert("RGB"), (800, 450), Image.LANCZOS, centering=(0.5, TOP.get(scene, 0.5))).save(assets / "lessons" / f"{scene}.jpg", quality=80, optimize=True, progressive=True)
            photos[scene] = {"label": LABELS[scene], **{k: info[title][k] for k in ("by", "page", "lic", "licurl")}}; photos[scene]["by"] = photos[scene]["by"] or "Wikimedia Commons"; break
(assets / "lesson-photos.js").write_text("/* Licensed photos of the lessons, made by scripts/lesson-photos.py. Keep author, page and licence with every photo. */\nglobalThis.SmartLessonPhotos=" + json.dumps(photos, ensure_ascii=False, indent=0) + ";\n", encoding="utf8")
print(len(photos), "photos")
