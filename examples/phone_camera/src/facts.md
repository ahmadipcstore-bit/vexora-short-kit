# Facts used in the video (the ONLY facts the narration may state)

Topic: «وقتی با گوشی عکس می‌گیری، داخلش چه اتفاقی می‌افته؟» — sources fetched 2026-12-23 (Wikipedia, English), snapshots in src/*.txt.
Rules: `sent` = narration sentence index (0-based). F-rows quote the source verbatim (parts joined with " … "). R-rows = no factual claim.

| id | sent | claim (as narrated) | quote from source (verbatim) | source |
|---|---|---|---|---|
| R1 | 0 | قلاب: «مسابقهٔ نور و برق» — استعاره، ادعای عددی ندارد؛ نور به سیگنال برقی تبدیل می‌شود (F5) | — | — |
| F1 | 1 | نور از چند عدسی پلاستیکی ریز رد می‌شود | lens design has evolved from a simple double Gauss or Cooke triplet to many molded plastic aspheric lens elements | Camera phone |
| F2 | 1 | عدسی تصویر را روی تراشه (حسگر) می‌اندازد | an image sensor requires a lens to project images onto the image sensor | Image sensor |
| F3 | 2 | فوکوس خودکار با یک موتور عدسی را جابه‌جا می‌کند | An autofocus (AF) optical system uses a sensor, a control system and a motor to focus | Autofocus |
| F4 | 2 | تا کنتراست به بیشترین حد برسد | The intensity difference between adjacent pixels of the sensor naturally increases with correct image focus. The optical system can thereby be adjusted until the maximal contrast is detected. | Autofocus |
| F5 | 3 | آن تراشه حسگر تصویر است و نور را به سیگنال برقی تبدیل می‌کند | An image sensor or imager is a sensor used for imaging. It converts light into electrical signals | Image sensor |
| F6 | 3 | شبکه‌ای از میلیون‌ها پیکسل (میلیون) | 12-megapixel camera phones have been produced … 200 million pixel image sensor | Camera phone; Image sensor |
| F7 | 3 | پیکسل‌ها در ردیف‌ها و ستون‌ها (شبکه) | A typical two-dimensional array of pixels is organized into rows and columns. | Active-pixel sensor |
| F8 | 4 | در هر پیکسل یک فوتودیود هست | with each pixel consisting of a photodiode and a MOSFET switch | Image sensor |
| F9 | 4 | فوتودیود نور را به بار الکتریکی تبدیل می‌کند | When light strikes the chip it is held as a small electrical charge in each photodiode. | Image sensor |
| F10 | 4 | نور بیشتر، بار بیشتر (متناسب با شدت نور) | small bursts of current in proportion to the light intensity | Image sensor |
| F11 | 5 | فوتودیود کوررنگ است و فقط روشنایی را ثبت می‌کند | The photodiodes employed in an image sensor are color-blind by nature: they can only record shades of grey. | Image processor |
| F12 | 6 | روی آن موزاییک رنگی فیلتر بایر؛ نصفش سبز، یه‌چهارمش قرمز، یه‌چهارمش آبی (نصف، چهارم) | A Bayer filter mosaic is a color filter array (CFA) for arranging RGB color filters on a square grid of photosensors. … The filter pattern is half green, one quarter red and one quarter blue | Bayer filter |
| F13 | 6 | فیلترها روی حسگر قرار می‌گیرند | Integral color sensors … use a color filter array fabricated on top of a single monochrome CCD or CMOS image sensor. | Image sensor |
| F14 | 7 | سبز بیشتر چون چشم به نور سبز حساس‌تر است | He used twice as many green elements as red or blue to mimic the physiology of the human eye. The luminance perception of the human retina uses M and L cone cells combined, during daylight vision, which are most sensitive to green light. | Bayer filter |
| F15 | 8 | بار پیکسل‌ها ستون‌به‌ستون خوانده می‌شود | The outputs of each pixel in any given column are tied together. Since only one row is selected at a given time, no competition for the output line occurs. | Active-pixel sensor |
| F16 | 8 | مبدل آنالوگ به دیجیتال آن را به عدد تبدیل می‌کند | Sony in 2007 commercialized CMOS sensors with an original column A/D conversion circuit, for fast, low-noise performance | Active-pixel sensor |
| F17 | 9 | پردازندهٔ سیگنال تصویر (ISP) | An image processor, also known as an image processing engine, image processing unit (IPU), or image signal processor (ISP), is a type of media processor or specialized digital signal processor (DSP) used for image processing, in digital cameras or other devices. | Image processor |
| F18 | 10 | رنگ‌های جاافتاده از همسایه‌ها حدس زده می‌شود: دموزاییک | Since each pixel provides only a single color (such as green), the "missing" color values (such as red and blue) for the pixel are interpolated using neighboring pixels. … This processing is also referred to as demosaicing or de-bayering. | Image sensor |
| F19 | 10 | این کار را پردازندهٔ تصویر انجام می‌دهد | the image processor evaluates the color and brightness data of a given pixel, compares them with the data from neighboring pixels, and then uses a demosaicing algorithm | Image processor |
| F20 | 11 | نویز را کم می‌کند | The image processor attempts to separate the noise from the image information and to remove it. | Image processor |
| F21 | 11 | لبه‌ها را تیز می‌کند | the image processor must sharpen edges and contours | Image processor |
| F22 | 12 | خیلی از گوشی‌ها چند عکس با نوردهی‌های مختلف را ترکیب می‌کنند: HDR | Many smartphones have an automated HDR feature that relies on computational imaging techniques to capture and combine multiple exposures. | Multi-exposure HDR capture |
| F23 | 12 | HDR = ترکیب چند عکس با نوردهی متفاوت | High dynamic range imaging merges multiple images with different exposure values for a balanced brightness across the image | Camera phone |
| F24 | 13 | عکس معمولاً با فرمت JPEG ذخیره می‌شود | Images are usually saved in the JPEG file format. | Camera phone |
| F25 | 13 | قبل از ذخیره فشرده می‌شود | before it is compressed into a JPEG format | Camera phone |
| F26 | 14 | همه در همان لحظه — پردازش آن‌قدر سریع است که عکاس متوجه نمی‌شود | photographers don't want to wait for the camera's image processor to complete its job before they can carry on shooting - they don't even want to notice some processing is going on inside the camera | Image processor |

## Visual-only facts (shown, not spoken)
| id | what is shown | quote | source |
|---|---|---|---|
| V1 | microlens dome on each pixel | using microlenses in front of each photodiode, which focus light into the photodiode | Image sensor |
| V2 | colour filter sits under the microlens | Behind each microlens sits a color filter made of special colored photoresist. | Image sensor |
| V3 | RGGB 2×2 tile | uses a checkerboard arrangement of two green pixels for each red and blue pixel | Image sensor |
| V4 | ISP inside a system-on-chip on the phone board | often it is a system on a chip with multi-core processor architecture | Image processor |
