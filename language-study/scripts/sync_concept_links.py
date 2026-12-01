#!/usr/bin/env python3
"""Link passage tokens and vocab-bank entries to verified concept illustrations and SVG diagrams."""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
from pathlib import Path
from typing import Any

LANG_ROOT = Path(__file__).resolve().parent.parent
MANIFEST_PATH = LANG_ROOT / "media" / "concepts" / "manifest.json"

# Grammar/function lemma -> inline SVG key in studio/diagrams.js
DIAGRAM_LEMMAS: dict[str, str] = {
    "は": "wa",
    "いつも": "wa",  # handled per-lemma below for content, only pure particles here
    "が": "ga",
    "も": "mo",
    "も + ない": "mo",
    "を": "wo",
    "に": "ni",
    "へ": "e",
    "で": "de",
    "の": "no",
    "と": "to_list",
    "まで": "made",
    "だけ": "dake",
    "から": "kara",
    "からは": "kara",
    "ので": "node",
    "のに": "noni",
    "けど": "kedo",
    "けれど": "kedo",
    "でも": "demo_conj",
    "だから": "dakara",
    "それから": "sorekara",
    "なら": "nara_cond",
    "のだ": "noda",
    "する": "noda",
    "のでしょうか": "noda",
    "ですか": "desu_pol",
    "ですね": "desu_pol",
    "ですよ": "desu_pol",
    "よ": "sfp_yo",
    "ね": "sfp_yo",
    "みたい": "mitai_you",
    "よう": "mitai_you",
    "この": "kosoado_ko",
    "ここ": "kosoado_ko",
    "こういう": "kosoado_ko",
    "その": "kosoado_so",
    "あの": "kosoado_a",
    "あそこ": "kosoado_a",
}

# Japanese lemma -> concept_slug in language-study/media/concepts/manifest.json
LEMMA_TO_CONCEPT: dict[str, str] = {
    # Original 30 concepts
    "雨": "rain",
    "傘": "umbrella",
    "パン屋": "bakery",
    "パン": "bread",
    "クロワッサン": "bread",
    "猫": "black_cat",
    "コーヒー": "coffee",
    "窓": "window",
    "窓際": "window",
    "時計": "clock",
    "時間": "time",
    "カバン": "bag",
    "カレー": "curry",
    "ご飯": "rice",
    "炊きたて": "steam_rice",
    "スパイス": "spice",
    "電車": "train",
    "駅": "station",
    "星": "star",
    "提灯": "lantern",
    "地図": "map",
    "本": "book",
    "ドア": "door",
    "テーブル": "table",
    "カップ": "cup",
    "お皿": "plate",
    "皿": "plate",
    "スプーン": "spoon",
    "台所": "kitchen",
    "切符": "ticket",
    "空": "sky",
    "夜": "night",
    "今夜": "night",
    "真夜中": "night",
    "灯り": "lamp",
    "ランプ": "lamp",
    "コート": "coat",
    "ベンチ": "bench",
    # Times & weather
    "朝": "morning",
    "今朝": "morning",
    "朝早い": "morning",
    "今日": "today",
    "昼間": "daytime",
    "日": "day",
    "七時半": "clock",
    "十二時": "clock_hand",
    "一時間": "time",
    "夏": "summer",
    "冬": "winter",
    "季節": "season",
    "森": "forest",
    "山": "mountain",
    "川": "river",
    "木": "tree",
    "夜風": "breeze",
    "地上": "ground",
    "天井": "ceiling",
    "光": "light_glow",
    "満天": "star",
    # Places & architecture
    "店": "shop",
    "家": "house",
    "木造": "wooden_house",
    "町": "city",
    "路地": "alley",
    "道": "road",
    "京都": "kyoto",
    "広場": "plaza",
    "近所": "neighborhood",
    "角": "corner",
    "軒下": "eaves",
    "ホーム": "platform",
    "線路": "tracks",
    "トンネル": "tunnel",
    "車両": "train_car",
    "車内": "train_interior",
    "席": "seat",
    "座席": "seat",
    "カウンター": "counter",
    "棚": "shelf",
    "メニュー": "menu",
    # People & animals
    "私": "person",
    "私たち": "we",
    "人": "person",
    "方": "person",
    "友達": "friend",
    "店主": "shopkeeper",
    "学生": "student",
    "乗客": "passenger",
    "お客さん": "passenger",
    "駅員": "station_staff",
    "弟": "brother_younger",
    "一匹": "cat_count",
    # Food & drink
    "ミルク": "milk",
    "バター": "butter",
    "りんご": "apple",
    "玉ねぎ": "onion",
    "野菜": "vegetables",
    "鍋": "pot",
    "料理": "dish",
    "食後": "post_meal",
    "味": "flavor",
    "香り": "aroma",
    "匂い": "aroma",
    "お代わり": "second_helping",
    "一口": "bite",
    "作り方": "recipe",
    "一杯": "cup",
    # Objects & body
    "目": "eye",
    "顔": "face",
    "体": "body",
    "声": "voice",
    "音": "sound",
    "鈴": "bell",
    "ガラス": "glass",
    "ポケット": "pocket",
    "襟": "collar",
    "制服": "uniform",
    "針": "clock_hand",
    "名前": "name_tag",
    "疲れ": "fatigue",
    "眠そう": "sleepy",
    # Colors & qualities
    "白い": "color_white",
    "黒い": "color_black",
    "青い": "color_blue",
    "黄色い": "color_yellow",
    "茶色": "color_brown",
    "金色": "color_gold",
    "銀色": "color_silver",
    "小さい": "small",
    "小さな": "small",
    "大きい": "big",
    "大きな": "big",
    "冷たい": "cold_touch",
    "寒い": "cold_weather",
    "涼しい": "cool",
    "熱い": "hot_touch",
    "暑い": "hot_touch",
    "暖かい": "warm",
    "温かい": "warm",
    "ぬるい": "lukewarm",
    "甘い": "sweet",
    "辛い": "spicy",
    "おいしい": "delicious",
    "明るい": "bright",
    "暗い": "dark",
    "淡い": "faint",
    "古い": "old",
    "厚い": "thick",
    "細い": "narrow",
    "重い": "heavy",
    "軽い": "lightweight",
    "深い": "deep_flavor",
    "濃い": "rich_thick",
    "豊か": "rich_thick",
    "まろやか": "mellow",
    "いい": "good",
    "よい": "good",
    "丸い": "round",
    "短い": "short",
    "静か": "quiet",
    "優しい": "gentle",
    "きれい": "neat",
    "丁寧": "polite",
    "好き": "gratitude",
    "早い": "early",
    "朝早い": "early",
    "普通": "ordinary",
    "ただ": "ordinary",
    "大丈夫": "safe_ok",
    "苦手": "weak_at",
    # Positions & directions
    "上": "top",
    "中": "inside",
    "外": "outside",
    "前": "front",
    "後ろ": "back_behind",
    "奥": "deep_inside",
    "横": "beside",
    "隣": "beside",
    "向こう": "other_side",
    "遠く": "far",
    "すぐそば": "nearby",
    "足元": "underfoot",
    "後から": "after",
    "次": "next",
    "間": "interval",
    "終点": "terminus",
    # Verbs & actions (story + core)
    "歩く": "walk",
    "一歩": "walk",
    "走る": "run",
    "座る": "sit",
    "立つ": "stand",
    "立てる": "stand",
    "着く": "arrive",
    "行く": "go",
    "来る": "come",
    "持ってくる": "bring",
    "乗る": "ride",
    "降りる": "disembark",
    "登る": "climb",
    "通る": "pass_through",
    "食べる": "eat",
    "飲む": "drink_sip",
    "飲み終える": "drink_sip",
    "焼く": "bake",
    "焼きたて": "bake",
    "混ぜる": "stir",
    "炒める": "kitchen",
    "加える": "add_spice",
    "切る": "cut_knife",
    "入れる": "put_in",
    "入る": "inside",
    "出す": "take_out",
    "取り出す": "take_out",
    "出る": "outside",
    "しまう": "put_away",
    "見る": "eye",
    "見える": "eye",
    "見上げる": "look_up",
    "聞く": "hear",
    "聞こえる": "hear",
    "話す": "speak",
    "教える": "teach",
    "読む": "read",
    "書く": "write",
    "書き留める": "write",
    "知る": "know",
    "分かる": "know",
    "ある": "exist",
    "いる": "exist",
    "光る": "shine",
    "ともる": "light_glow",
    "つける": "turn_on",
    "つく": "turn_on",
    "消える": "vanish",
    "広がる": "spread",
    "流れる": "flow",
    "吹く": "breeze",
    "降る": "rain",
    "上がる": "sky",
    "笑う": "smile",
    "細める": "squint",
    "鳴く": "meow",
    "振る": "shake",
    "持つ": "hold_carry",
    "抱える": "hold_carry",
    "さす": "umbrella",
    "雨宿り": "shelter_rain",
    "忘れる": "forget",
    "思う": "think",
    "温まる": "warm_up",
    "頼む": "order_food",
    "変える": "change",
    "変わる": "change",
    "合わせる": "adjust",
    "開く": "open_door",
    "開ける": "open_door",
    "止まる": "stop",
    "吊るす": "hang",
    "眺める": "gaze",
    "指す": "direct",
    "使う": "use",
    "置く": "place",
    "残る": "exist",
    "濡れる": "rain",
    "続く": "road",
    "なる": "change",
    "かかる": "time",
    "動き出す": "arrow_fast",
    "急ぐ": "arrow_fast",
    "安心する": "safe_ok",
    "逃げる": "run_away",
    "くださる": "gratitude",
    "盛る": "dish",
    "運ぶ": "bring",
    # Adverbs, counters, conversational expressions
    "ゆっくり": "arrow_slow",
    "すぐ": "arrow_fast",
    "まっすぐ": "direct",
    "じっと": "gaze",
    "そっと": "quiet",
    "ふと": "surprise",
    "にっこり": "smile",
    "ぽかぽか": "warm_up",
    "すっと": "cool",
    "すっかり": "consent",
    "やがて": "time",
    "いつも": "repeat",
    "毎日": "repeat",
    "もう": "early",
    "もうすぐ": "arrow_fast",
    "まだ": "interval",
    "少し": "small",
    "少しずつ": "small",
    "とても": "big",
    "あまり": "quantity_bar",
    "ずっと": "arrow_fast",
    "そんなに": "quantity_bar",
    "たった": "counter_unit",
    "みんな": "we",
    "きっと": "confirm",
    "代わり": "change",
    "一つ": "counter_unit",
    "一両": "train_car",
    "種類": "concept_number",
    "十種類": "concept_number",
    "どこからか": "discover",
    "おはようございます": "greeting_wave",
    "すみません": "greeting_wave",
    "いらっしゃいませ": "greeting_wave",
    "どうぞ": "greeting_wave",
    "お待たせする": "clock_hand",
    "ええ": "consent",
    "いいえ": "deny",
    "おや": "surprise",
    "へえ": "surprise",
    "なるほど": "know",
    # Struggled & common Kaishi words
    "覚悟": "resolve",
    "我慢": "patience",
    "意外": "surprise",
    "せっかく": "hard_won_effort",
    "どうせ": "anyway",
    "効果": "effect",
    "恐らく": "probably",
    "感謝": "gratitude",
    "満足": "satisfaction",
    "直接": "direct",
    "避ける": "avoid",
    "納得": "consent",
    "無視": "ignore",
    "能力": "ability",
    "要る": "need",
    "必要": "need",
    "襲う": "attack",
    "お互い": "mutual",
    "悩む": "worry",
    "解放": "release",
    "何だか": "somehow",
    "余計": "excess",
    "場": "occasion",
    "低い": "low",
    "必死": "desperate",
    "否定": "deny",
    "途中": "midway",
    "むしろ": "rather",
    "事件": "incident",
    "諦める": "give_up",
    "勢い": "momentum",
    "邪魔": "obstacle",
    "見つかる": "discover",
    "どうしても": "no_matter_what",
    "気配": "sign_aura",
    "興奮": "excitement",
    "回復": "recovery",
    "予想": "forecast",
    "重要": "important",
    "光景": "scenery",
    "景色": "scenery",
    "遠慮": "patience",
    "期待": "forecast",
    "自ら": "person",
    "命令": "order_cmd",
    "済む": "consent",
    "報告": "report",
    "繰り返す": "repeat",
    "かつて": "old",
    "経験": "experience",
    "怒り": "anger",
    "記憶": "memory",
    "思い出す": "memory",
    "旅": "journey_suitcase",
    "よく": "often_calendar",
    "表情": "expression",
    "隠す": "hide",
    "反応": "reaction",
    "結局": "result_end",
    "先に": "front",
    "しばらく": "interval",
    "送る": "letter",
    "全く": "consent",
    "様子": "expression",
    "許す": "forgive",
    "相手": "partner",
    "戻る": "return",
    "受ける": "receive",
    "絶対": "confirm",
    "状況": "condition_state",
    "確認": "confirm",
    "状態": "condition_state",
    "関係": "relationship",
    "失う": "lose",
    # Concrete common Kaishi nouns
    "水": "water",
    "火": "fire",
    "犬": "dog",
    "鳥": "bird",
    "魚": "fish",
    "花": "flower",
    "お金": "money",
    "金": "money",
    "学校": "school",
    "仕事": "work",
    "電話": "phone",
    "音楽": "music",
    "車": "car",
    "手": "hand",
    "頭": "head",
    "薬": "medicine",
    "手紙": "letter",
    "カメラ": "camera",
    "服": "clothes",
    "靴": "shoes",
    "眼鏡": "glasses",
    "部屋": "room",
    "公園": "park",
    "言葉": "language_word",
}

# Fallback English-meaning keyword -> concept_slug for imported Kaishi vocab without exact lemma entry
MEANING_KEYWORD_TO_CONCEPT: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"\brain\b", re.I), "rain"),
    (re.compile(r"\bumbrella\b", re.I), "umbrella"),
    (re.compile(r"\bbread\b", re.I), "bread"),
    (re.compile(r"\bcat\b", re.I), "black_cat"),
    (re.compile(r"\bdog\b", re.I), "dog"),
    (re.compile(r"\bbird\b", re.I), "bird"),
    (re.compile(r"\bfish\b", re.I), "fish"),
    (re.compile(r"\bflower\b", re.I), "flower"),
    (re.compile(r"\bcoffee\b", re.I), "coffee"),
    (re.compile(r"\bcurry\b", re.I), "curry"),
    (re.compile(r"\brice\b", re.I), "rice"),
    (re.compile(r"\bmilk\b", re.I), "milk"),
    (re.compile(r"\bapple\b", re.I), "apple"),
    (re.compile(r"\bwater\b", re.I), "water"),
    (re.compile(r"\bfire\b", re.I), "fire"),
    (re.compile(r"\b(?:money|coin|cash)\b", re.I), "money"),
    (re.compile(r"\bschool\b", re.I), "school"),
    (re.compile(r"\b(?:work|job)\b", re.I), "work"),
    (re.compile(r"\b(?:phone|telephone)\b", re.I), "phone"),
    (re.compile(r"\b(?:music|song)\b", re.I), "music"),
    (re.compile(r"\b(?:car|automobile)\b", re.I), "car"),
    (re.compile(r"\btrain\b", re.I), "train"),
    (re.compile(r"\btrain station\b", re.I), "station"),
    (re.compile(r"\bmap\b", re.I), "map"),
    (re.compile(r"\bbook\b", re.I), "book"),
    (re.compile(r"\bdoor\b", re.I), "door"),
    (re.compile(r"\bwindow\b", re.I), "window"),
    (re.compile(r"\b(?:clock|wristwatch)\b", re.I), "clock"),
    (re.compile(r"\b(?:table|desk)\b", re.I), "table"),
    (re.compile(r"\b(?:cup|mug)\b", re.I), "cup"),
    (re.compile(r"\b(?:plate|saucer)\b", re.I), "plate"),
    (re.compile(r"\bspoon\b", re.I), "spoon"),
    (re.compile(r"\bkitchen\b", re.I), "kitchen"),
    (re.compile(r"\bticket\b", re.I), "ticket"),
    (re.compile(r"\bsky\b", re.I), "sky"),
    (re.compile(r"\bnight\b", re.I), "night"),
    (re.compile(r"\bmorning\b", re.I), "morning"),
    (re.compile(r"\bsummer\b", re.I), "summer"),
    (re.compile(r"\bwinter\b", re.I), "winter"),
    (re.compile(r"\bmountain\b", re.I), "mountain"),
    (re.compile(r"\briver\b", re.I), "river"),
    (re.compile(r"\b(?:forest|woods)\b", re.I), "forest"),
    (re.compile(r"\btree\b", re.I), "tree"),
    (re.compile(r"\bhand\b", re.I), "hand"),
    (re.compile(r"\beye\b", re.I), "eye"),
    (re.compile(r"\bface\b", re.I), "face"),
    (re.compile(r"\bhead\b", re.I), "head"),
    (re.compile(r"\bbody\b", re.I), "body"),
    (re.compile(r"\bvoice\b", re.I), "voice"),
    (re.compile(r"\b(?:sound|noise)\b", re.I), "sound"),
    (re.compile(r"\b(?:medicine|drug)\b", re.I), "medicine"),
    (re.compile(r"\b(?:letter|mail)\b", re.I), "letter"),
    (re.compile(r"\bcamera\b", re.I), "camera"),
    (re.compile(r"\b(?:clothes|clothing)\b", re.I), "clothes"),
    (re.compile(r"\bshoes?\b", re.I), "shoes"),
    (re.compile(r"\bglasses\b", re.I), "glasses"),
    (re.compile(r"\broom\b", re.I), "room"),
    (re.compile(r"\b(?:house|home)\b", re.I), "house"),
    (re.compile(r"\bpark\b", re.I), "park"),
    (re.compile(r"\bfriend\b", re.I), "friend"),
    (re.compile(r"\bstudent\b", re.I), "student"),
    (re.compile(r"\b(?:shop|store)\b", re.I), "shop"),
    (re.compile(r"\b(?:road|street|avenue)\b", re.I), "road"),
    (re.compile(r"\b(?:word|language)\b", re.I), "language_word"),
    (re.compile(r"\b(?:remember|memory)\b", re.I), "memory"),
    (re.compile(r"\bforget\b", re.I), "forget"),
    (re.compile(r"\b(?:laugh|smile)\b", re.I), "smile"),
    (re.compile(r"\bwalk\b", re.I), "walk"),
    (re.compile(r"\brun\b", re.I), "run"),
    (re.compile(r"\bdrink\b", re.I), "drink_sip"),
    (re.compile(r"\b(?:delicious|tasty)\b", re.I), "delicious"),
    (re.compile(r"\b(?:cut|chop|slice)\b", re.I), "cut_knife"),
    (re.compile(r"\b(?:travel|journey|trip)\b", re.I), "journey_suitcase"),
    (re.compile(r"\b(?:smell|scent|aroma)\b", re.I), "aroma"),
    (re.compile(r"\b(?:taste|flavor)\b", re.I), "flavor"),
    (re.compile(r"\bread\b", re.I), "read"),
    (re.compile(r"\bwrite\b", re.I), "write"),
    (re.compile(r"\b(?:speak|talk)\b", re.I), "speak"),
    (re.compile(r"\b(?:listen|hear)\b", re.I), "hear"),
    (re.compile(r"\bsleep\b", re.I), "sleepy"),
    (re.compile(r"\bimportant\b", re.I), "important"),
    (re.compile(r"\bwhite\b", re.I), "color_white"),
    (re.compile(r"\bblack\b", re.I), "color_black"),
    (re.compile(r"\bblue\b", re.I), "color_blue"),
    (re.compile(r"\byellow\b", re.I), "color_yellow"),
    (re.compile(r"\bbrown\b", re.I), "color_brown"),
    (re.compile(r"\bbright\b", re.I), "bright"),
    (re.compile(r"\bdark\b", re.I), "dark"),
    (re.compile(r"\bquiet\b", re.I), "quiet"),
    (re.compile(r"\b(?:small|little)\b", re.I), "small"),
    (re.compile(r"\b(?:big|large)\b", re.I), "big"),
]


def load_manifest() -> dict[str, str]:
    return json.loads(MANIFEST_PATH.read_text(encoding="utf-8")).get("concepts", {})


def sync_passages(lang: str, manifest: dict[str, str], refresh: bool = False) -> dict[str, int]:
    passages_dir = LANG_ROOT / lang / "passages"
    stats = {"files": 0, "tokens_linked": 0, "diagrams_linked": 0}
    for path in sorted(passages_dir.glob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        changed = False
        for sent in data.get("sentences", []):
            for tok in sent.get("tokens", []):
                pos = (tok.get("pos") or "").lower()
                if pos in {"punct", "punctuation"}:
                    continue
                cur_cs = tok.get("concept_slug", "")
                cur_dg = tok.get("diagram", "")
                if (cur_cs and cur_cs in manifest or cur_dg) and not refresh:
                    continue
                lemma = tok.get("lemma") or tok.get("surface") or ""
                if lemma in DIAGRAM_LEMMAS and lemma not in LEMMA_TO_CONCEPT:
                    if cur_dg != DIAGRAM_LEMMAS[lemma] or cur_cs:
                        tok.pop("concept_slug", None)
                        tok["diagram"] = DIAGRAM_LEMMAS[lemma]
                        stats["diagrams_linked"] += 1
                        changed = True
                elif pos in {"particle", "conj", "aux", "copula+q", "copula+sfp", "sfp", "cond"} and lemma in DIAGRAM_LEMMAS:
                    if cur_dg != DIAGRAM_LEMMAS[lemma] or cur_cs:
                        tok.pop("concept_slug", None)
                        tok["diagram"] = DIAGRAM_LEMMAS[lemma]
                        stats["diagrams_linked"] += 1
                        changed = True
                elif lemma in LEMMA_TO_CONCEPT and LEMMA_TO_CONCEPT[lemma] in manifest:
                    new_cs = LEMMA_TO_CONCEPT[lemma]
                    if cur_cs != new_cs:
                        tok["concept_slug"] = new_cs
                        stats["tokens_linked"] += 1
                        changed = True
                elif lemma in DIAGRAM_LEMMAS:
                    if cur_dg != DIAGRAM_LEMMAS[lemma]:
                        tok["diagram"] = DIAGRAM_LEMMAS[lemma]
                        stats["diagrams_linked"] += 1
                        changed = True
        if changed:
            path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            stats["files"] += 1
    return stats


def infer_vocab_concept(word: dict[str, Any], manifest: dict[str, str]) -> str | None:
    lemma = str(word.get("lemma") or "").strip()
    if lemma in LEMMA_TO_CONCEPT and LEMMA_TO_CONCEPT[lemma] in manifest:
        return LEMMA_TO_CONCEPT[lemma]
    meanings = " ; ".join(word.get("meanings", []))
    for pat, slug in MEANING_KEYWORD_TO_CONCEPT:
        if slug in manifest and pat.search(meanings):
            return slug
    return None


def sync_vocab_bank(lang: str, manifest: dict[str, str], refresh: bool = False) -> dict[str, int]:
    vocab_path = LANG_ROOT / lang / "data" / "vocab-bank.json"
    if not vocab_path.is_file():
        return {"total": 0, "updated": 0, "covered": 0}
    vocab = json.loads(vocab_path.read_text(encoding="utf-8"))
    words = vocab.get("words", {})
    updated = 0
    covered = 0
    for w in words.values():
        cur = w.get("concept_slug", "")
        inferred = infer_vocab_concept(w, manifest)
        if refresh:
            if inferred:
                if cur != inferred:
                    w["concept_slug"] = inferred
                    updated += 1
                covered += 1
            elif cur and cur in manifest:
                # Clear stale over-broad keyword matches when refreshing
                w["concept_slug"] = ""
                updated += 1
            continue
        if cur and cur in manifest:
            covered += 1
            continue
        if inferred:
            w["concept_slug"] = inferred
            updated += 1
            covered += 1
    if updated > 0:
        vocab["updated_at"] = dt.date.today().isoformat()
        tmp = vocab_path.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(vocab, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        tmp.replace(vocab_path)
    return {"total": len(words), "updated": updated, "covered": covered}


def main() -> int:
    parser = argparse.ArgumentParser(description="Link passage tokens and vocab-bank words to concept art/diagrams.")
    parser.add_argument("--lang", default="japanese")
    parser.add_argument("--refresh", action="store_true", help="Re-evaluate all existing concept links and clear stale matches.")
    args = parser.parse_args()

    manifest = load_manifest()
    p_stats = sync_passages(args.lang, manifest, refresh=args.refresh)
    v_stats = sync_vocab_bank(args.lang, manifest, refresh=args.refresh)
    print(
        f"Passages updated ({p_stats['files']} files): +{p_stats['tokens_linked']} concept_slugs, "
        f"+{p_stats['diagrams_linked']} diagrams."
    )
    print(
        f"Vocab bank ({v_stats['total']} words): +{v_stats['updated']} newly linked -> "
        f"{v_stats['covered']}/{v_stats['total']} covered with concept art."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
