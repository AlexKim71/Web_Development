# Лабораторна робота № 4 — Варіант № 4 («Туристична агенція»)

Навчальний проєкт із вебтехнологій / обробки XML та роботи з XML DOM у браузері (`Lab4_Variant_04`).

## Структура даних (Варіант № 4)

- Кореневий елемент: `<travelAgency>` -> `<tours>` -> `<tour>`
- Атрибути `<tour>`:
  - `id` (`xs:ID`, унікальний ідентифікатор туру)
  - `transport` (`bus`, `train`, `plane`)
- Дочірні елементи `<tour>` (у заданому порядку):
  - `title` — назва туру
  - `country` — країна
  - `departureDate` — дата виїзду (`xs:date`)
  - `durationDays` — тривалість у днях (`1..30`)
  - `price` — ціна (`> 0`, до 2 знаків після коми)
  - `note` — примітка (необов'язковий елемент)

## Склад проєкту

- `index.html`, `styles.css`, `loadxmldoc.js`, `main.js` — клієнтський інтерфейс, завантаження XML через `fetch`/`DOMParser`, фільтрація, аналіз вибірки, операції над DOM (додавання, редагування, видалення, групове подорожчання) та експорт `result.xml`.
- `data.xml`, `data-internal-dtd.xml`, `data-external-dtd.xml`, `data.dtd`, `data.xsd`, `data-xsd.xml` — вихідні дані та схеми валідації DTD / XSD.
- `tests/` — приклади помилкових сценаріїв для перевірки валідації та обмежень (`negative-price.xml`, `invalid-duration.xml`, `invalid-date.xml`, `duplicate-id.xml`, `missing-or-order.xml`).

## Запуск і перевірка

### Перевірка XML та схем (`xmllint`)

```bash
xmllint --noout --valid data-internal-dtd.xml data-external-dtd.xml && xmllint --noout --schema data.xsd data-xsd.xml
