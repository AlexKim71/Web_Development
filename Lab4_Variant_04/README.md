# Лабораторна робота № 4 — Варіант № 4 («Туристична агенція»)

Навчальний проєкт із вебтехнологій та обробки XML / XML DOM у клієнтському вебзастосунку (`Lab4_Variant_04`, «Travel&Enjoy»).

## Структура даних (Варіант № 4)

- Кореневий елемент: `<travelAgency>` -> `<tours>` -> `<tour>`
- Атрибути `<tour>`:
  - `id` (`xs:ID` / `ID` — унікальний ідентифікатор туру)
  - `transport` (`bus`, `train`, `plane`)
- Дочірні елементи `<tour>` (у заданій послідовності):
  - `title` — назва туру
  - `country` — країна
  - `departureDate` — дата виїзду (`xs:date`)
  - `durationDays` — тривалість у днях (`1..30`)
  - `price` — ціна (`> 0`, форматування до 2 знаків після коми)
  - `note` — примітка (необов'язковий елемент)

## Склад проєкту

- `index.html`, `styles.css`, `loadxmldoc.js`, `main.js` — клієнтський інтерфейс, завантаження XML через `fetch` / `DOMParser`, фільтрація та статистичний аналіз вибірки, операції над XML DOM (додавання, редагування, видалення, групове подорожчання) та експорт `result.xml`.
- `data.xml`, `data-internal-dtd.xml`, `data-external-dtd.xml`, `data.dtd`, `data.xsd`, `data-xsd.xml` — вихідні дані та схеми валідації DTD / XSD.
- `tests/` — приклади помилкових сценаріїв для перевірки обмежень і валідації:
  - `negative-price.xml` — від'ємна ціна
  - `invalid-duration.xml` — тривалість поза межами `1..30` (`durationDays = 31`)
  - `invalid-date.xml` — некоректна календарна дата
  - `duplicate-id.xml` — повторний ідентифікатор `id`
  - `missing-or-order.xml` — відсутність обов'язкового поля або порушення порядку елементів

## Запуск і перевірка

### Перевірка валідних XML-документів і схем (`xmllint`)

```bash
xmllint --noout --valid data-internal-dtd.xml data-external-dtd.xml && xmllint --noout --schema data.xsd data-xsd.xml
```

### Перевірка помилкових сценаріїв із каталогу `tests/`

```bash
for f in tests/*.xml; do
  echo "=== $f ==="
  xmllint --noout "$f"
  xmllint --noout --schema data.xsd "$f"
done
```

### Запуск вебзастосунку

```bash
python3 -m http.server 8000
```

Після запуску відкрийте `http://127.0.0.1:8000/` у браузері.

### Повторна перевірка експортованого файлу `result.xml`

```bash
xmllint --noout result.xml
```
