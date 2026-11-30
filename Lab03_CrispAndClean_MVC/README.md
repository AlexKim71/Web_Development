# Лабораторна робота №3: Робота з моделями даних та БД в ASP.NET Core MVC

**Проєкт:** Хімчистка «Crisp & Clean» (`Lab03_CrispAndClean_MVC`)

**Варіант:** 4 («Хімчистка»)

**Студент:** Гаврилов Олександр (Група АІ-243)

**Середовище розробки:** WSL Ubuntu 24.04 LTS / .NET 10.0 / Entity Framework Core (SQLite)

## 📌 Опис проєкту

Веб-додаток призначений для обліку послуг хімчистки та фіксації замовлень від клієнтів. Проєкт реалізовано на паттерні **ASP.NET Core MVC** із застосуванням підходу **Code First** ORM Entity Framework Core.

### Основні можливості:

1. **Каталог послуг:** Відображення наявного асортименту послуг хімчистки (категорія, технологія чищення, вартість).

2. **Додавання послуг:** Форма швидкого внесення нових послуг та збереження їх у базу даних.

3. **Оформлення замовлення:** Форма прийому замовлення від клієнта (ПІБ, телефон, адреса доставки, вибір послуги, кількість).

4. **Журнал замовлень:** Табличний вивід усіх замовлень із можливістю динамічної зміни статусу (*Прийнято*, *У роботі*, *Готово до видачі*, *Видано*).

## 🛠 Структура проєкту

```text
Lab03_CrispAndClean_MVC/
├── Controllers/
│   └── HomeController.cs          # Контролер з обробкою GET/POST запитів через DryCleaningContext
├── Models/
│   ├── CleaningServiceItem.cs     # Модель послуги/виробу хімчистки
│   ├── CleaningOrder.cs           # Модель замовлення клієнта ([Key] OrderId, FK CleaningServiceItemId)
│   └── DryCleaningContext.cs      # Контекст даних EF Core (DbContext, EnsureCreated, HasData)
├── Properties/
│   └── launchSettings.json        # Профілі запуску та порти веб-сервера
├── Views/
│   └── Home/
│       ├── Index.cshtml           # Головна сторінка (таблиці послуг, замовлень та форма додавання)
│       └── Order.cshtml           # Окрема сторінка оформлення замовлення
├── wwwroot/                       # Статичні файли (CSS, JS, бібліотеки)
├── Lab03_CrispAndClean_MVC.csproj # Конфігурація проєкту (.NET 10.0 та пакети EF Core)
├── Lab03_CrispAndClean_MVC.slnx   # Файл рішення (.slnx)
├── appsettings.json               # Рядки підключення до БД (SQLite / SQL Server)
├── appsettings.Development.json   # Налаштування середовища розробки
├── Program.cs                     # Реєстрація DbContext та маршрутизація
└── drycleaning.db                 # Файл бази даних SQLite (генерується автоматично)
```

## 🗄 Моделі даних

### 1. `CleaningServiceItem` (Послуга хімчистки)

* `Id` (int) — Первинний ключ

* `Name` (string) — Назва послуги чи виробу (наприклад, *"Зимовий пуховик"*)

* `Category` (string) — Категорія (*"Верхній одяг"*, *"Домашній текстиль"*)

* `TreatmentType` (string) — Технологія чищення (*"Аквачистка"*, *"Делікатна хімчистка"*)

* `Price` (int) — Вартість послуги в грн

### 2. `CleaningOrder` (Замовлення)

* `OrderId` (int) — Первинний ключ `[Key]`

* `CustomerName` (string) — ПІБ замовника

* `Address` (string) — Адреса доставки / виклику

* `ContactPhone` (string) — Контактний номер телефону

* `Quantity` (int) — Кількість одиниць

* `Status` (string) — Поточний стан замовлення

* `CreatedAt` (DateTime) — Дата та час прийому

* `CleaningServiceItemId` (int) — Зовнішній ключ на послугу

* `CleaningServiceItem` (CleaningServiceItem) — Навігаційна властивість

## 🚀 Запуск та перевірка

1. **Перейти у директорію проєкту:**

   ```bash
   cd ~/dev-projects/Web_Development/Lab03_CrispAndClean_MVC
   ```

2. **Збірка проєкту:**

   ```bash
   dotnet build
   ```

3. **Запуск веб-сервера:**

   ```bash
   dotnet run
   ```

4. **Перегляд у браузері:**
   Відкрийте адресу `http://localhost:5237` (або порт, вказаний у консолі). База даних `drycleaning.db` створиться та наповниться початковими даними автоматично при першому виклику.
