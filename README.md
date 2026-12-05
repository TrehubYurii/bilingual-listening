# Bilingual Listening

*English below · [Українська нижче](#українська)*

Bilingual Listening is a Chrome extension that plays two audio tracks of the same YouTube video at once: one in the left ear, the other in the right. For example, the original English track on the left and the Ukrainian dub on the right.

## Features

- A separate audio track and volume for the left and right channels, with a channel swap.
- Bilingual subtitles: two lines under the video, one per language.
- Stereo MP3 recording right in the browser, saved together with an SRT file whose entries pair each sentence with its translation.
- Language profiles with priority lists ("Ed" mode picks the first available language from your list).
- Interface in about 300 languages; each open tab keeps its own settings.
- No servers and nothing else to install: all audio processing happens locally in the browser.

Requires desktop Google Chrome 116 or newer (Windows, macOS, Linux).

## Installation

1. Download `Bilingual-Listening-X.Y.Z.zip` from the [Releases](../../releases) page (or clone this repository).
2. Unpack it to a permanent place. The folder must contain `manifest.json`.
3. Open `chrome://extensions` and turn on **Developer mode** (top right).
4. Click **Load unpacked** and select that folder (the folder itself, not the zip and not its parent).
5. Reload open YouTube tabs.

**Updating:** replace the folder contents with the new version, click **Reload** (↻) on the extension card, then reload YouTube tabs. Settings are kept because the extension ID stays the same.

Do not delete the folder while the extension is installed: Chrome loads it from there. The message "Manifest file is missing" means the wrong folder was selected.

## User guide

The full guide (English and Ukrainian) is built into the extension: open the extension settings and click **User guide**. It is also in [`help.html`](help.html).

## Third-party components

- [lamejs](https://github.com/zhuker/lamejs) MP3 encoder (`lame.js`), LGPL — see [`LICENSE-lamejs.txt`](LICENSE-lamejs.txt).
- Interface translations and language names from Unicode CLDR, Wikidata, PanLex, Wiktionary, MediaWiki and OOUI — see [`ui-locales/notices/`](ui-locales/notices/).

## License

Apache License 2.0 — see [`LICENSE`](LICENSE). This covers the extension's own code; `lame.js` stays under its LGPL license, and the translation data under `ui-locales/` keeps the licenses listed in its notices.

---

## Українська

Bilingual Listening — розширення для Chrome, яке грає дві аудіодоріжки одного відео YouTube одночасно: одну в лівому навушнику, другу в правому. Наприклад, оригінальну англійську ліворуч і український дубляж праворуч.

### Можливості

- Окрема аудіодоріжка й гучність для лівого та правого каналів, перестановка каналів.
- Двомовні субтитри: два рядки під відео, по одному на мову.
- Запис стерео-MP3 прямо в браузері разом із файлом SRT, де кожне речення стоїть поруч зі своїм перекладом.
- Мовні профілі зі списками пріоритетів (режим «Ed» бере першу доступну мову зі списку).
- Інтерфейс приблизно 300 мовами; кожна відкрита вкладка має власні налаштування.
- Жодних серверів і додаткових програм: увесь звук обробляється локально в браузері.

Потрібен настільний Google Chrome 116 або новіший (Windows, macOS, Linux).

### Встановлення

1. Завантажте `Bilingual-Listening-X.Y.Z.zip` зі сторінки [Releases](../../releases) (або клонуйте цей репозиторій).
2. Розпакуйте в постійне місце. У папці має лежати `manifest.json`.
3. Відкрийте `chrome://extensions` і ввімкніть **Режим розробника** (праворуч угорі).
4. Натисніть **Завантажити розпаковане розширення** й виберіть цю папку (саму папку, а не zip і не папку рівнем вище).
5. Перезавантажте відкриті вкладки YouTube.

**Оновлення:** замініть вміст папки новою версією, натисніть **↻ Оновити** на картці розширення й перезавантажте вкладки YouTube. Налаштування зберігаються, бо ID розширення не змінюється.

Не видаляйте папку, поки розширення встановлено: Chrome бере файли саме з неї. Повідомлення «файл маніфесту відсутній» означає, що вибрано не ту папку.

### Інструкція

Повна інструкція (англійською та українською) вбудована в розширення: відкрийте налаштування розширення й натисніть **Інструкція**. Вона також лежить у файлі [`help.html`](help.html).

### Сторонні компоненти

- MP3-кодер [lamejs](https://github.com/zhuker/lamejs) (`lame.js`), LGPL — див. [`LICENSE-lamejs.txt`](LICENSE-lamejs.txt).
- Переклади інтерфейсу й назви мов з Unicode CLDR, Wikidata, PanLex, Wiktionary, MediaWiki та OOUI — див. [`ui-locales/notices/`](ui-locales/notices/).

### Ліцензія

Apache License 2.0 — див. [`LICENSE`](LICENSE). Це стосується власного коду розширення; `lame.js` лишається під своєю ліцензією LGPL, а дані перекладів у `ui-locales/` під ліцензіями, вказаними в їхніх notices.
