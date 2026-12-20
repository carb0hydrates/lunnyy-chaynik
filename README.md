# Конвейер 3D Shorts (`9:16`)

Конструктор для сборки и рендера вертикальных **3D-роликов (`1080×1920`, `30 fps`, длина по озвучке: `auto` 63–150 сек или 30–240 сек, правила в `SKILL.md` локального скилла, раздел 1)** на **Remotion + Three.js** с озвучкой **Kokoro TTS (`am_adam` — гелиевый ускоренный голос)**, панорамными облачными скайбоксами (день / ночь / закат) и шумовыми PBR-материалами.

---

## Быстрый старт (новый ролик из промпта)

В проекте есть локальный скилл-конвейер (папка `.agents/skills/`, файл `SKILL.md`) и правила [`AGENTS.md`](AGENTS.md). Просто напиши идею ролика, например:
> *"Сделай Short: In this town, каждому при рождении выдают 100 шагов в день — если шаги кончатся, ты замерзаешь до рассвета. Добавь локацию ночной спальни и школьного коридора."*

Агент сам:
1. Напишет сценарий в `stories/<slug>.json` (число фраз и длина по правилам из `SKILL.md`, раздел 1).
2. Озвучит его голосом **`am_adam` (гелиевый + ускоренный)** через `scripts/generate-kokoro-tts.py` → `public/soundtrack.wav` + `public/kokoro-cues.json` (или `--out-json src/data/<slug>-cues.json`).
3. Соберёт персонажей как конструктор через компонент персонажа из `src/components/` (тело + причёска + эмоция + поза).
4. Возьмёт готовую 3D-локацию из `src/locations/` или создаст новую со скайбоксом и `<NoiseMaterial />`.
5. Проверит ключевые кадры (`remotion still`) и отрендерит финальный `.mp4`.

---

## Команды

```powershell
# 1. Озвучка (am_adam, гелиевый pitch_factor=1.35, base_speed=1.02) + SFX + субтитры
python scripts/generate-kokoro-tts.py --script stories/aura-law.json

# 2. Интерактивное превью в Remotion Studio
npm.cmd run dev

# 3. Проверка TypeScript
npm.cmd run typecheck

# 4. Тесты генератора сценариев (жанры, темы, длина)
node --test scripts/generate-daily-story.test.mjs

# 5. Контрольный кадр PNG
npx.cmd remotion still src/index.ts AuraLawShort out/preview.png --frame=90 --gl=angle

# 6. Финальное видео 9:16 @ 30fps
npx.cmd remotion render src/index.ts AuraLawShort out/aura-law.mp4 --gl=angle --concurrency=4
```

Все композиции (ID для `still` / `render`) перечислены в [`src/Root.tsx`](src/Root.tsx): готовые ролики (`AuraLawShort`, `SmileLawShort`, `BasementDemonShort`, `VipDoorTrapShort`, `Floor151Short` и др.), `DynamicStoryShort` (ИИ-сценарий), `SerializedSagaShort` (многосерийная сага), а также демо-сцены и `VisualQualityTest`.

Быстрый режим для CPU/CI: `REMOTION_FAST_RENDER=1` снижает детализацию геометрии ([`src/config/renderMode.ts`](src/config/renderMode.ts)).

---

## Озвучка (Kokoro TTS — `am_adam` Helium)

| Параметр | Значение по умолчанию | Описание |
| :--- | :--- | :--- |
| `voice` | `am_adam` | Локальная модель `models/kokoro-v1.0.onnx` |
| `--base-speed` | `1.02` | Базовая скорость речи до ресемплинга |
| `--pitch-factor` | `1.35` | Подъём тона (`+5.2` полутона, гелиевый «бурундук» без потери чёткости) + ускорение |

```powershell
python scripts/generate-kokoro-tts.py --script stories/aura-law.json --pitch-factor 1.38 --base-speed 1.04
```

---

## Автоматизация (GitHub Actions + Telegram)

[`.github/workflows/daily-reels.yml`](.github/workflows/daily-reels.yml) запускается вручную (`workflow_dispatch`) или из Telegram-бота через n8n (флоу в папке `n8n/`). Расписания (`cron`) нет.

Шаги: генерация сценария (Gemini / OpenRouter) → озвучка Kokoro → один `remotion bundle` → рендер 16 параллельными чанками → склейка → загрузка на YouTube и в Instagram → коммит `stories/history.json` (`[skip ci]`).

**Параметры запуска:** `custom_topic`, `genre`, `start_location`, `story_tone`, `duration_preset`, `voice_style`, `caption_style`, `time_of_day`, `skip_upload` (тест без загрузки), `options_json` (`character_count`, `camera_style`, `ending_style`, `reuse_run_id`).

**Секреты репозитория:**

| Секрет | Для чего |
| :--- | :--- |
| `GEMINI_API_KEY`, `OPENROUTER_API_KEY` | Генерация сценария |
| `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_REFRESH_TOKEN` | Загрузка на YouTube ([`scripts/upload-youtube.mjs`](scripts/upload-youtube.mjs)) |
| `IG_ACCESS_TOKEN`, `IG_USER_ID` | Загрузка в Instagram ([`scripts/upload-instagram.mjs`](scripts/upload-instagram.mjs)) |
| `N8N_WEBHOOK_SECRET` | Ответ в n8n / Telegram после рендера |

**Анти-повтор и жанры:** [`scripts/generate-daily-story.mjs`](scripts/generate-daily-story.mjs) ведёт историю в [`stories/history.json`](stories/history.json) (учитываются только реально загруженные ролики) и чередует 8 жанров: `teen_outsmart`, `workplace_drama`, `mystery_thriller`, `luxury_flex`, `school_drama`, `action_heist`, `comedy_chaos`, `in_this_town` (50 тем, свой хук «In this town, …»). Актуальный список — `GENRE_CATALOG`. Подряд идущие ролики не повторяют жанр, тему, стартовую локацию и актёров.

**Рендер на GPU в Google Colab (по желанию):** [`scripts/colab_remote_render.py`](scripts/colab_remote_render.py) и [`scripts/colab_gpu_bench.py`](scripts/colab_gpu_bench.py) клонируют репозиторий в VM с T4 и рендерят / меряют скорость.

---

## Персонажи, локации и пропы

- Компонент персонажа в `src/components/`: мягкие руки-сквирклы (`RoundedBoxGeometry`), разный рост (`heightScale`), шляпы (`hatPath`), уникальные сиды массовки (`bgSeedBase`).
- [`CustomCharacterRig.tsx`](src/components/CustomCharacterRig.tsx): архетипы `angel`, `demon`, `robot`, `shadow_entity`, `beast`, `superhero`, `scp_anomaly`, `cyborg`; ИИ может задать свой `customAnatomy` (крылья, нимб, рога, когти, глаза, щупальца, плащ, аура, ошейник, пропорции).
- **14 базовых локаций / 126 ID сцен** (`BASE_LOCATION_IDS`, `LOCATION_IDS`) в [`scripts/location-presets.mjs`](scripts/location-presets.mjs) и [`DynamicStoryShort.tsx`](src/scenes/DynamicStoryShort.tsx).
- [`ModularSceneProps.tsx`](src/components/ModularSceneProps.tsx) (порталы, капсулы, монолиты, лазерные сетки, алтари) и [`FloatingHeadNumber.tsx`](src/components/FloatingHeadNumber.tsx) (3D-числа над головой).
- [`shotSystem.ts`](src/camera/shotSystem.ts): типы планов камеры (`establishingWide`, `fullBody`, `medium`, `closeUp` и др.).

---

## Структура проекта

```text
.
├── .agents/skills/                                # Локальный скилл-конвейер (SKILL.md)
├── .github/workflows/daily-reels.yml              # Генерация, рендер и публикация
├── AGENTS.md                                      # Инструкция для ИИ-агентов
├── n8n/                                           # n8n-флоу: Telegram → запуск workflow
├── scripts/
│   ├── generate-daily-story.mjs                   # ИИ-генератор сценариев, жанров и истории
│   ├── generate-daily-story.test.mjs              # Тесты (node --test)
│   ├── location-presets.mjs                       # Пресеты камер: 14 локаций, 126 ID сцен
│   ├── generate-kokoro-tts.py                     # Озвучка, BGM, SFX и тайминги
│   ├── upload-youtube.mjs / upload-instagram.mjs  # Публикация
│   └── colab_remote_render.py / colab_gpu_bench.py# Рендер и бенчмарк в Colab
├── stories/
│   ├── history.json / series-state.json           # История выпусков и состояние саги
│   └── *.json                                     # Сценарии (aura-law, basement-demon, ...)
├── public/
│   ├── soundtrack.wav / kokoro-cues.json          # Сгенерированная дорожка и субтитры
│   └── assets/                                    # catalog-index.json, outfits, hairstyles,
│                                                  # faces/emotions, accessories/hats, skyboxes, characters
└── src/
    ├── Root.tsx                                   # Список всех композиций
    ├── assets/catalog.ts                          # Типизированный каталог + createCharacterFromSeed()
    ├── animation/poses.ts                         # Процедурные позы
    ├── camera/shotSystem.ts                       # Планы камеры
    ├── config/renderMode.ts                       # REMOTION_FAST_RENDER
    ├── data/                                      # *-cues.json и storyboard'ы
    ├── materials/                                 # Шумовые PBR-текстуры (NoiseMaterial)
    ├── components/                                # Персонажи, риги, пропы, скайбокс, ShortsHUD
    ├── scene/                                     # 3D-город
    ├── locations/                                 # Кастомные 3D-локации
    └── scenes/                                    # Готовые ролики, DynamicStoryShort, SerializedSagaShort
```
