# GoAFK — карта проекта

| Задача | JS | styles/*.css по номеру | Проверка |
| --- | --- | --- | --- |
| Главная, бой, профиль | game, campaign, engine | 00–09, 24, 28 | ui, chapters |
| Сундук, доход | afk, engine, north | 10, 23 | rewards |
| Спутники, призыв | company, legends, sanctuary | 11, 17 | ui --screen company |
| Карта, охота, поход | campaign, hunt, expedition | 12, 14, 24, 27–28 | chapters, hunt |
| Турнир, лига | tourney, war, stagecraft | 13, 22 | progression |
| Предметы и камни | items, jewels, growth | 15–16, 20–21 | ui --screen bag |
| Таланты, умения | talents, growth | 18, 14 | ui --screen skills |
| Город, календарь | capital | 19, 26 | ui --screen city |
| Питомцы | beasts, menagerie, wilds | 25 | progression |
| Задания, рюкзак | supplies, rewards | 16, 29 | rewards |
| VIP, покупки, сфера | patronage, rewards | 29–30 | patronage, sphere |
| Первый платёж | first-payment, patronage | 31 | firstpay |

Команды из корня проекта

- `node tools/find.cjs idleReward` — файл и диапазон строк. Добавьте `--body` для кода, `--refs` для текстовых совпадений по идентификатору. Индекс строится по скриптам из index.html, без артефактов и зависимостей. Для смысловых ссылок используйте Serena.
- `tools/check.py lint` — ESLint и проверка конфликтов верхнего уровня. `tools/check.py ui --screen treasury,premiumPage:1 --width 320` — изолированный Chromium и один снимок. `tools/check.py hunt` — тест охоты. Доступны также сценарии из таблицы, `smoke` и `progression`. По умолчанию поднимается временный сервер с локальным адресом. Нужны Python, Playwright и Chromium в /usr/bin.
- `python3 release.py` объединяет styles/*.css в порядке имён в game.css и обновляет версии. URL отсчитываются от корня игры. `python3 build.py ../Goafk.html` читает те же исходники. На сайте остаётся один CSS.
- `tools/setup` — полная установка внутри репозитория (Linux x86_64, Node 22.13+ или 24+, npm, uv, Python, curl). Только ESLint и индекс — `npm ci --ignore-scripts`. Установка зависимостей нужна один раз на среду.
- `tools/rtk git status` или `tools/rtk git log -10` сокращает вывод по запросу. Для проверки полного diff используйте обычный Git. Глобальные перехватчики команд не устанавливаются.
- `tools/codex` запускает Codex CLI с лимитом 1800 токенов на результат инструмента в истории и тремя средствами поиска Serena MCP. В доверенном проекте параметры также задаёт .codex/config.toml. Для проверки без запуска новой сессии — `.tools/serena/bin/python tools/probe.py 2>.tools/serena-test.log`. Исполняемые файлы, логи и кеши остаются вне Git.
