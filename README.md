# 78port — сайт IT-студии

Светлый одностраничный сайт небольшой IT-компании: продукты, подход, процесс, FAQ и контактный блок. Собран «по всем правилам» без сборки и зависимостей.

## Запуск

Просто откройте `index.html` в браузере. Для корректной работы шрифтов и будущего деплоя удобнее локальный сервер:

```bash
python3 -m http.server 8080
```

Затем откройте `http://localhost:8080`.

## Структура

```
index.html        — главная страница
404.html          — страница ошибки
styles.css        — дизайн-система, адаптив, анимации
script.js         — меню, reveal-анимации, FAQ, планета, PWA
sw.js             — офлайн-кэш (service worker)
site.webmanifest  — манифест приложения
assets/           — иконки приложения, OG-обложка и стоковые фото (photos/)
robots.txt        — правила для краулеров
sitemap.xml       — карта сайта
```

## Что внутри

- Светлая тема с тёмными индиго-секциями (герой, подход, процесс), оранжевый акцент, крупная типографика, bento-сетка и большая цифровая планета на canvas в герое — с контурами Земли.
- Полностью адаптивная вёрстка (проверено на 390 / 900 / 1280 px).
- Доступность: семантические секции, skip-link, focus-visible, ARIA-аккордеон, `inert` для фона при открытом меню, `prefers-reduced-motion`.
- SEO: title/description, Open Graph и Twitter-карточки с обложкой, canonical, JSON-LD (Organization + FAQPage), robots.txt, sitemap.xml.
- PWA: манифест, иконки, service worker для офлайн-доступа.
- 404-страница в общем стиле.
- Микроинтеракции: прогресс скролла, spotlight-карточки, счётчики-числа в полосе метрик, плавающие чипы технологий, орбиты в CTA, hover-состояния.

## Кастомизация

- Палитра и шрифты — CSS-переменные в `:root` (`styles.css`).
- Тексты, продукты и контакты — `index.html`. Домен `78port.ru` уже куплен; Telegram: связь с командой — `@port78`, новости студии — `@studio78port` (ссылки в `index.html` и `sameAs` в JSON-LD).
- Фотографии в блоках — Pexels (free license): «Person Using Computer» (Tima Miroshnichenko) в карточке кибербезопасности, «A Person Writing on Sticky Note» (Pavel Danilyuk) в мокапе «Подхода» и «Futuristic Abstract Technology Background» (Pachon in Motion) — едва видимый фон секции «Направления» под белой вуалью. Атрибуция по лицензии не требуется, указана добровольно.
- Для продакшена при желании переведите шрифты на self-hosted вместо Google Fonts.

## Деплой на хост

На хост (статика без сборки) попадают только файлы сайта: `index.html`, `404.html`, `styles.css`, `script.js`, `sw.js`, `site.webmanifest`, `assets/`, `.well-known/`, `robots.txt`, `sitemap.xml`, `SECURITY.md`. Конфиги под разные хостинги: `_headers` (Netlify/Cloudflare Pages) и `deploy/nginx.conf.example` (nginx + HTTPS).

Содержимое соседних каталогов и личные инструменты (`proxyshield/`, `repo_78port/`, `recon.py`, `prerecon.py`, памятки по pentest) в деплой не входят — они закрыты в `.gitignore`, при ручной упаковке папки в архив их нужно исключать.
