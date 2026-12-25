# Brief — «وقتی با گوشی عکس می‌گیری، داخلش چه اتفاقی می‌افته؟»

## 0 · Decisions
- Input: topic + the user's outline (lens → AF → sensor/photodiodes/Bayer → ADC → ISP: demosaic, noise, HDR → save). No open
  fundamental question → no questions asked (hard rule 4).
- Angle: follow ONE photo's light from the shutter press to the saved JPEG. Hook: “a crazy race between light and electricity”.
- Length: 16 sentences, 219 words → voice 73.4 s after tempo 1.18 → video 74.6 s (target ~45–75 s).
- Palette over black: electric cyan #33d6ff (optics/electrons), violet #8f5bff (sensor sheen), sun amber #ffb547 (photons), deep blue #1f5bff.

## 1 · Reference study (before modelling)
| object | real colours | materials (PBR) | proportions / details | source |
|---|---|---|---|---|
| phone body | silver aluminium frame; back glass in deep blue-grey (#22324a) | frame metal 1 / rough .26; back = matte (frosted) glass rough .38 + clearcoat | ≈ 7.3 × 15 × 0.8 cm; rounded corners r≈1 cm; side keys | Wikipedia «Camera phone» (rear module top-left / top-centre); common flagship designs |
| camera bump | frosted glass plateau on an aluminium surround | glass clearcoat; aluminium rings rough .18 | ≈3.5 cm square, 2–3 lens rings + LED flash + mic hole; module in the upper-left corner | «Camera phone»: “rear camera module … located in the upper left corner”, “multiple lenses” |
| lens elements | clear with purple-green anti-reflection sheen | transmission 1, ior ≈1.53, iridescence (coating) | stack of several molded aspheric elements, growing towards the sensor; black spacers, black barrel | «Camera phone»: “many molded plastic aspheric lens elements” |
| AF actuator | copper coil, nickel-plated magnets, steel housing | copper metal; tin/steel metal | coil around the barrel (voice-coil motor) | «Autofocus»: “a sensor, a control system and a motor” (VCM = common phone AF motor; shown, not narrated) |
| image sensor package | off-white / beige ceramic; gold lands and pads | ceramic rough .55; gold metal 1 rough .2 | die ≈ 4.9 × 3.9 (scene mm), bond-wire ring | ceramic packages + gold wire bonding are standard for CMOS sensors (visual only) |
| sensor die | dark violet with purple/green iridescent sheen | silicon: metal .55 rough .2–.26, iridescence 1 | pixel array area in the middle | «Image sensor»: photodiodes, microlenses, colour filter of “special colored photoresist” |
| pixel | metal (aluminium) walls, dark photodiode well, clear microlens dome, R/G/B dye filter | dye: transmission .55; microlens = clear polymer (glass preset) | RGGB 2×2 tile; microlens above filter above photodiode | «Image sensor»: “microlenses in front of each photodiode … Behind each microlens sits a color filter”; «Bayer filter» |
| ADC | black mould compound + grey laser marking | epoxy rough .62 | at the array's column end, copper column buses | «Active-pixel sensor»: “column A/D conversion circuit” |
| phone board | green solder mask, gold pads, white silkscreen | pcb clearcoat .6; gold | SoC (ISP) centre, memory, tan MLCC capacitors with tin ends, tin-plated shield frame, amber polyimide flex to the camera module | «Image processor»: “often it is a system on a chip” |
| eye | white sclera with faint vessels, green-hazel iris, black pupil, clear cornea | clearcoat sclera; cornea glass | — | for «چشم ما به نور سبز حساس‌تره» (Bayer filter article) |
| photo | real sunrise over a lake (CC0) | — | 4:3 crop | Poly Haven «lakeside_sunrise» (CC0) |

## 2 · World + camera journey (4 stations, light-dives between them)
A phone (cm) → dive into the main lens (amber flash) → B optics + sensor package (mm) → dive into the die (blue flash) → C pixel array (µm)
→ ride the bit stream (blue flash) → D phone board + ISP (mm) → light-dive back out (white flash) → A phone screen showing the HDR photo → outro.

## 3 · Beat sheet (times after align; every sentence starts an event — `check` BEAT GATE OK, max gap 2.04 s)
| # | sentence | events (sentence start · word sub-beats) | label | SFX |
|---|---|---|---|---|
| 0 | دکمهٔ عکس رو که می‌زنی… | 0.0 rim-light sweep · shutter ripple + LED flash · «مسابقه» photon streaks race in · «نور» electric pulses on the rings · push into the lens | — | shutter, pop, swish, zap |
| 1 | اول، نور از چند تا عدسی… | amber dive into B · rays enter the stack · «تصویر» image lands upside-down on the die · «تراشه» | عدسی‌های پلاستیکی | riser, whoosh, shimmer, chime |
| 2 | هم‌زمان فوکوس خودکار… | lens group hunts · «موتور» coil glows · «جابه‌جا» · «کنتراست» image sharpens · «بیشترین» lock | فوکوس خودکار · کنتراست ↑ | tick, swish, blip |
| 3 | اون تراشه حسگر تصویره… | swoop to the package · «حسگر» · «شبکه» RGB pixel shimmer on the die · «میلیون‌ها» blue dive into C, far field of pixels lights up | حسگر تصویر · میلیون‌ها پیکسل | whoosh, shimmer |
| 4 | توی هر پیکسل یه فوتودیود… | swoop to one pixel · photons fall · «بار» charge fills · «نور بیشتر» neighbour gets more photons → more charge | فوتودیود · بار الکتریکی | swish, blip ×2 |
| 5 | ولی فوتودیود کوررنگه… | photons turn R/G/B but charges grey · «روشنایی» far field shows the photo's luminance | فقط روشنایی | swish, tick |
| 6 | برای همین روش یه موزاییک… | camera rises · «موزاییک» tiles hover · «بِیِر» microlenses pop · «سبز» green lands · «قرمز» red · «آبی» blue; far field turns Bayer-coloured | فیلتر بِیِر | whoosh, shimmer, pop ×3 |
| 7 | چرا سبز بیشتر؟… | green tiles pulse, red/blue dim · «چشم» eye rises, green beam · «حساس» iris glows | سبز ×۲ · چشم ← سبز | blip, chime |
| 8 | بعد بار پیکسل‌ها ستون‌به‌ستون… | readout · «ستون» column buses light in sequence, charges drain into packets · «مبدل» ADC lights · «عدد» bits burst | مبدل آنالوگ به دیجیتال (ADC) | tick, blip, zap |
| 9 | این عددها می‌رن سراغ مغز… | blue dive onto the board, pulses run from the flex to the SoC · «مغز» SoC glows · «پردازنده» | ISP | shimmer, blip |
| 10 | آی‌اس‌پی رنگ‌های جاافتاده… | Bayer image rises · «جاافتاده» frame blinks · «همسایه» sweep demosaics · «دموزاییک» | دموزاییک | whoosh, swish, chime |
| 11 | بعد نویز رو کم می‌کنه… | noisy image · «نویز» denoise sweep · «لبه‌ها» sharpening pulse | کاهش نویز · تیز کردن لبه‌ها | swish, tick |
| 12 | خیلی از گوشی‌ها… | «چند» dark/normal/bright exposures fan out · «ترکیب» they merge · «اچ‌دی‌آر» HDR result glows | HDR | whoosh, riser, chime |
| 13 | در آخر، عکس معمولاً… | image pixelates into blocks · «جی‌پگ» JPG tile · «فشرده» · «ذخیره» tile dives into the memory chip, chip glows | JPEG · ذخیره | pop, boom, blip |
| 14 | و همهٔ این‌ها… | white dive back out: the phone screen shows the HDR photo · «لحظه» shutter flash · «فکر» · «ساده» phone turns | — | riser, whoosh, shutter |
| 15 | CTA | emblem flies to centre, ring burst + particles, VEXORA, tagline, @vexora_ir_, chips pop on لایک / کامنت / فالو | — | whoosh, boom, shimmer |

## 4 · Assets + licences
HDRI studio_small_09 (Poly Haven, CC0) · photo lakeside_sunrise tonemapped crop (Poly Haven, CC0) + 8 derived textures
(`prep_textures.py`: real Bayer mosaic, grey, bilinear demosaic, noise, denoise+sharpen, −1.6/+1.4 EV, exposure fusion) ·
music “Calm Ambient 2 (Synthwave 15k)” by cynicmusic (OpenGameArt, CC0, verified on the page) · all 3D objects procedural.
