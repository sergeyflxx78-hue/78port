# Безопасность 78port

Сайт статический: HTML, CSS и vanilla JS без сервера, базы данных и SQL. Поэтому часть мер применяется уже сейчас, а часть — на этапе деплоя или будущего бэкенда.

## Что уже сделано в коде

- **CSP** в `<meta>` на всех страницах: запрещены сторонние скрипты, `object`, `base` и фреймы; разрешены только свои файлы, Google Fonts и inline-стили.
- **Referrer-Policy** `strict-origin-when-cross-origin`.
- В JS нет `eval`, `new Function`, `innerHTML` с внешними данными и inline-обработчиков событий.
- Service worker кэширует только запросы своего origin.
- Внешние ссылки без `target="_blank"`; где нужно, стоит `rel="noopener"`.

## Заголовки на сервере

`<meta>` не умеет выставлять часть заголовков. Готовые настройки:

- `_headers` — для Netlify / Cloudflare Pages.
- `deploy/nginx.conf.example` — для своего сервера.

Обязательный минимум: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `frame-ancestors 'none'`, `Referrer-Policy`, `Permissions-Policy`.

## XSS

Уже закрыто на уровне статики. Если появится бэкенд или формы:

- экранировать пользовательский ввод на выходе, не доверять ему;
- не вставлять HTML через `innerHTML`, использовать `textContent` и DOM API;
- валидировать и ограничивать входные данные по allowlist;
- CSP без `unsafe-inline` для скриптов;
- регулярно обновлять зависимости и смотреть `npm audit` / Dependabot.

## SQL-инъекции

Сейчас SQL в проекте нет, поэтому защищать нечего. Когда появится API и база:

- только параметризованные запросы / prepared statements или ORM;
- никогда не склеивать SQL из строк с вводом;
- отдельный пользователь БД с минимальными правами;
- валидация и ограничение типов на границе API;
- не отдавать в ошибках текст SQL-запросов;
- WAF и rate limit как дополнительный слой, а не замена первым пунктам.

## Порты

Это настройка сервера, а не репозитория: отсюда я не могу менять firewall хостинга. На сервере:

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# ВАЖНО: для удалённого сервера оставь SSH, иначе потеряешь доступ.
# Разреши 22 только со своего IP:
sudo ufw allow from YOUR_IP to any port 22 proto tcp

sudo ufw enable
sudo ufw status verbose
```

Порт 80 оставить только для редиректа на HTTPS (см. nginx-пример) и ACME-проверки сертификата. Всё остальное закрыть. Проверить, что слушает машина: `sudo ss -tulpn`.

## Сообщить об уязвимости

Пишите на **78port.info@gmail.com** с шагами воспроизведения. Отвечаем в течение двух рабочих дней.
