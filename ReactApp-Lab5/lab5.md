# Контекст кодової бази: Лабораторна робота №5 (ReactApp-Lab5)

**Дата генерації звіту:** 2026-11-30 20:08:53
**Шлях до проєкту:** `/home/alex/dev-projects/Web_Development/ReactApp-Lab5`

## 1. Структура файлів проєкту

```text
README.md
ReactApp.slnx
ReactApp/Controllers/RoomsController.cs
ReactApp/Models/Room.cs
ReactApp/Models/RoomInput.cs
ReactApp/Program.cs
ReactApp/Properties/launchSettings.json
ReactApp/ReactApp.csproj
ReactApp/ReactApp.csproj.user
ReactApp/ReactApp.http
ReactApp/appsettings.Development.json
ReactApp/appsettings.json
audit_lab5_doubts.sh
client/.gitignore
client/README.md
client/eslint.config.js
client/index.html
client/package.json
client/public/favicon.svg
client/public/icons.svg
client/src/App.css
client/src/App.jsx
client/src/api.js
client/src/app.jsx
client/src/assets/hero.png
client/src/assets/react.svg
client/src/assets/vite.svg
client/src/index.css
client/src/main.jsx
client/vite.config.js
fix_and_dump_lab5-v2.sh
fix_and_dump_lab5.sh
```

## 2. Вміст файлів кодової бази

### Файл: `README.md`

```text
# Лабораторна робота №5 (Варіант 4: «Готель — номерний фонд»)

Клієнт-серверний веб-додаток для роботи з номерним фондом готелю: бекенд на ASP.NET Core Web API та клієнт на React + Vite.

## Архітектура та маршрутизація
- **Бекенд (`ReactApp/`)**: REST API за адресою `/api/rooms` (`GET`, `POST`, `DELETE /{id}`), зберігання початкового та поточного стану у пам'яті процесу (in-memory), валідація категорії з фіксованого переліку, діапазонів значень та точності ціни (до двох знаків після коми).
- **Фронтенд (`client/`)**: класові компоненти (`Room`, `RoomForm`, `RoomsList`), пошук за номером, фільтрація за категорією та доступністю, сортування за вартістю ночі та підсумки по видимій вибірці.
- **Проксі розробки**: Vite працює на `http://localhost:5173` і перенаправляє запити `/api` на `http://localhost:5080`.
- **Стан у пам'яті та часові пояси**: дані зберігаються в оперативній пам'яті сервера (після `F5` у браузері зберігаються до перезапуску процесу сервера, після рестарту сервера повертаються початкові 8 записів). Для цього варіанта використовуються цілочисельні/десяткові поля без часових зон; у разі використання `DateTimeOffset` у подібних задачах передається формат ISO 8601 зі зміщенням або `Z`.

## Запуск та перевірка

### Термінал 1 — Бекенд (з кореня проєкту)
```bash
dotnet restore ReactApp/ReactApp.csproj
dotnet run --project ReactApp --no-launch-profile --urls http://localhost:5080
```

### Термінал 2 — Фронтенд (із каталогу `client`)
```bash
cd client
npm ci
npm run dev
```

Відкрийте у браузері `http://localhost:5173`.

### Перевірка збірки та API
```bash
dotnet build ReactApp/ReactApp.csproj
cd client && npm run build
```

Приклади запитів до API (`http://localhost:5080/api/rooms`):
- `GET /api/rooms` -> `200 OK`
- `POST /api/rooms` з некоректною категорією або ціною -> `400 Bad Request`
- `POST /api/rooms` з існуючим номером -> `409 Conflict`
- `DELETE /api/rooms/unknown-id` -> `404 Not Found`

```

### Файл: `ReactApp.slnx`

```text
<Solution>
  <Project Path="ReactApp/ReactApp.csproj" />
</Solution>

```

### Файл: `ReactApp/Controllers/RoomsController.cs`

```text
using Microsoft.AspNetCore.Mvc;
using ReactApp.Models;

namespace ReactApp.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class RoomsController : ControllerBase
{
    private static readonly object Gate = new();
    private static readonly List<Room> Data =
    [
        new() { Id = Guid.NewGuid().ToString(), Number = "101", Category = "Стандарт", Capacity = 2, Floor = 1, PricePerNight = 1200.00m, IsAvailable = true },
        new() { Id = Guid.NewGuid().ToString(), Number = "102", Category = "Стандарт", Capacity = 1, Floor = 1, PricePerNight = 900.00m, IsAvailable = false },
        new() { Id = Guid.NewGuid().ToString(), Number = "201", Category = "Напівлюкс", Capacity = 3, Floor = 2, PricePerNight = 2500.00m, IsAvailable = true },
        new() { Id = Guid.NewGuid().ToString(), Number = "202", Category = "Люкс", Capacity = 4, Floor = 2, PricePerNight = 4500.00m, IsAvailable = true },
        new() { Id = Guid.NewGuid().ToString(), Number = "301", Category = "Стандарт", Capacity = 2, Floor = 3, PricePerNight = 1300.00m, IsAvailable = true },
        new() { Id = Guid.NewGuid().ToString(), Number = "302", Category = "Апартаменти", Capacity = 6, Floor = 3, PricePerNight = 7000.00m, IsAvailable = false },
        new() { Id = Guid.NewGuid().ToString(), Number = "001", Category = "Стандарт", Capacity = 2, Floor = 0, PricePerNight = 1000.00m, IsAvailable = true },
        new() { Id = Guid.NewGuid().ToString(), Number = "401", Category = "Люкс", Capacity = 2, Floor = 4, PricePerNight = 5000.00m, IsAvailable = true }
    ];

    [HttpGet]
    public ActionResult<Room[]> Get()
    {
        lock (Gate)
        {
            return Ok(Data.ToArray());
        }
    }

    [HttpPost]
    public ActionResult<Room> Post([FromBody] RoomInput input)
    {
        string number = input.Number.Trim();
        if (string.IsNullOrEmpty(number) || number.Length > 10)
        {
            return BadRequest(new { detail = "Номер кімнати: від 1 до 10 символів." });
        }

        string category = input.Category.Trim();
        if (!RoomInput.AllowedCategories.Contains(category, StringComparer.Ordinal))
        {
            return BadRequest(new
            {
                detail = $"Неприпустима категорія. Доступні: {string.Join(", ", RoomInput.AllowedCategories)}."
            });
        }

        if (input.PricePerNight < 1m || input.PricePerNight > 100000m || decimal.Round(input.PricePerNight, 2) != input.PricePerNight)
        {
            return BadRequest(new
            {
                detail = "Вартість ночі: від 1 до 100000 грн, не більше двох знаків після коми."
            });
        }

        lock (Gate)
        {
            if (Data.Any(r => string.Equals(r.Number, number, StringComparison.OrdinalIgnoreCase)))
            {
                return Conflict(new { detail = "Кімната з таким номером вже існує." });
            }

            var room = new Room
            {
                Id = Guid.NewGuid().ToString(),
                Number = number,
                Category = category,
                Capacity = input.Capacity,
                Floor = input.Floor,
                PricePerNight = decimal.Round(input.PricePerNight, 2),
                IsAvailable = input.IsAvailable
            };

            Data.Add(room);
            return Ok(room);
        }
    }

    [HttpDelete("{id}")]
    public ActionResult<Room> Delete(string id)
    {
        lock (Gate)
        {
            var room = Data.FirstOrDefault(r => r.Id == id);
            if (room is null)
            {
                return NotFound(new { detail = "Запис не знайдено." });
            }

            Data.Remove(room);
            return Ok(room);
        }
    }
}

```

### Файл: `ReactApp/Models/Room.cs`

```text
namespace ReactApp.Models;

public sealed class Room
{
    public string Id { get; set; } = string.Empty;
    public string Number { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public int Capacity { get; set; }
    public int Floor { get; set; }
    public decimal PricePerNight { get; set; }
    public bool IsAvailable { get; set; }
}

```

### Файл: `ReactApp/Models/RoomInput.cs`

```text
using System.ComponentModel.DataAnnotations;

namespace ReactApp.Models;

public sealed class RoomInput : IValidatableObject
{
    public static readonly string[] AllowedCategories =
    [
        "Стандарт",
        "Напівлюкс",
        "Люкс",
        "Апартаменти"
    ];

    [Required(ErrorMessage = "Вкажіть номер кімнати.")]
    [StringLength(10, MinimumLength = 1, ErrorMessage = "Номер: від 1 до 10 символів.")]
    public string Number { get; set; } = string.Empty;

    [Required(ErrorMessage = "Оберіть категорію.")]
    public string Category { get; set; } = string.Empty;

    [Range(1, 8, ErrorMessage = "Місткість: від 1 до 8 осіб.")]
    public int Capacity { get; set; }

    [Range(0, 50, ErrorMessage = "Поверх: від 0 до 50.")]
    public int Floor { get; set; }

    [Range(1, 100000, ErrorMessage = "Вартість ночі: від 1 до 100000 грн.")]
    public decimal PricePerNight { get; set; }

    public bool IsAvailable { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        var category = Category?.Trim() ?? string.Empty;
        if (!AllowedCategories.Contains(category, StringComparer.Ordinal))
        {
            yield return new ValidationResult(
                $"Категорія має бути однією з: {string.Join(", ", AllowedCategories)}.",
                [nameof(Category)]);
        }

        if (PricePerNight < 1m || PricePerNight > 100000m)
        {
            yield return new ValidationResult(
                "Вартість ночі має бути в межах від 1 до 100000 грн.",
                [nameof(PricePerNight)]);
        }

        if (decimal.Round(PricePerNight, 2) != PricePerNight)
        {
            yield return new ValidationResult(
                "Вартість ночі може містити не більше двох знаків після коми.",
                [nameof(PricePerNight)]);
        }
    }
}

```

### Файл: `ReactApp/Program.cs`

```text
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
var app = builder.Build();
app.MapControllers();
app.Run();

```

### Файл: `ReactApp/Properties/launchSettings.json`

```text
﻿{
  "$schema": "https://json.schemastore.org/launchsettings.json",
  "profiles": {
    "http": {
      "commandName": "Project",
      "dotnetRunMessages": true,
      "launchBrowser": false,
      "applicationUrl": "http://localhost:5037",
      "environmentVariables": {
        "ASPNETCORE_ENVIRONMENT": "Development"
      }
    },
    "https": {
      "commandName": "Project",
      "dotnetRunMessages": true,
      "launchBrowser": false,
      "applicationUrl": "https://localhost:7268;http://localhost:5037",
      "environmentVariables": {
        "ASPNETCORE_ENVIRONMENT": "Development"
      }
    }
  }
}

```

### Файл: `ReactApp/ReactApp.csproj`

```text
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Microsoft.AspNetCore.OpenApi" Version="8.0.11" />
  </ItemGroup>

</Project>

```

### Файл: `ReactApp/ReactApp.csproj.user`

```text
﻿<?xml version="1.0" encoding="utf-8"?>
<Project ToolsVersion="Current" xmlns="http://schemas.microsoft.com/developer/msbuild/2003">
  <PropertyGroup>
    <ActiveDebugProfile>https</ActiveDebugProfile>
  </PropertyGroup>
</Project>
```

### Файл: `ReactApp/ReactApp.http`

```text
@ReactApp_HostAddress = http://localhost:5037

GET {{ReactApp_HostAddress}}/weatherforecast/
Accept: application/json

###

```

### Файл: `ReactApp/appsettings.Development.json`

```text
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  }
}

```

### Файл: `ReactApp/appsettings.json`

```text
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "AllowedHosts": "*"
}

```

### Файл: `audit_lab5_doubts.sh`

```text
#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="/home/alex/dev-projects/Web_Development/ReactApp-Lab5"
REPORT_FILE="/tmp/lab5_audit_report.txt"

cd "$PROJECT_DIR"

{
  echo "============================================================"
  echo "АУДИТ СОМНЕНИЙ И ПРОВЕРКА ПРОЕКТА LAB 5 (ВАРИАНТ 4)"
  echo "Дата: $(date '+%Y-%m-%d %H:%M:%S')"
  echo "Проект: $PROJECT_DIR"
  echo "============================================================"
  echo ""

  echo "[1] ДУБЛИКАТЫ В КОРНЕ ПРОЕКТА vs ВНУТРИ ReactApp/"
  for p in Controllers Models Program.cs ReactApp/Controllers ReactApp/Models ReactApp/Program.cs ReactApp/ReactApp.csproj ReactApp.slnx; do
    if [ -e "$p" ]; then
      echo "  - Найдено: $p"
    else
      echo "  - Отсутствует: $p"
    fi
  done
  echo ""

  echo "[2] ПРОВЕРКА КАТЕГОРИЙ И ЦЕНЫ (decimal) В КОДЕ"
  grep -rnE "AllowedCategories|PricePerNight|hasAtMostTwoDecimals|decimal\.Round|Conflict|NotFound|BadRequest" ReactApp client/src 2>/dev/null || echo "  (совпадений не найдено)"
  echo ""

  echo "[3] ПРОВЕРКА ПОРТОВ И ПРОКСИ (launchSettings.json, vite.config.js, api.js)"
  if [ -f "ReactApp/Properties/launchSettings.json" ]; then
    echo "--- ReactApp/Properties/launchSettings.json ---"
    cat "ReactApp/Properties/launchSettings.json"
  else
    echo "  - launchSettings.json отсутствует"
  fi
  echo ""
  if [ -f "client/vite.config.js" ]; then
    echo "--- client/vite.config.js ---"
    cat "client/vite.config.js"
  fi
  echo ""
  if [ -f "client/src/api.js" ]; then
    echo "--- client/src/api.js ---"
    cat "client/src/api.js"
  else
    echo "  - client/src/api.js отсутствует"
  fi
  echo ""

  echo "[4] ПРОВЕРКА ЗАПУЩЕННЫХ ПРОЦЕССОВ (dotnet / vite / node)"
  ps -ef | grep -E "dotnet|vite|node" | grep -v grep || echo "  - Активных процессов dotnet/vite/node не найдено"
  echo ""

  echo "[5] ПРОВЕРКА НАЛИЧИЯ СКРИНШОТОВ В ПРОЕКТЕ И СИСТЕМЕ"
  find "$PROJECT_DIR" -maxdepth 3 \( -name "*.png" -o -name "*.jpg" -o -name "*.jpeg" -o -name "*.webp" \) 2>/dev/null || echo "  - В каталоге проекта скриншотов нет"
  find /mnt/c/Users -maxdepth 4 \( -name "*.png" -o -name "*.jpg" -o -name "*.jpeg" \) -mtime -3 2>/dev/null | head -n 30 || echo "  - Свежих скриншотов в /mnt/c/Users за последние 3 дня не найдено"
  echo ""

  echo "[6] СТАТУС GIT И СВЕЖИЕ ФАЙЛЫ"
  if [ -d ".git" ]; then
    git status --short || true
  else
    echo "  - Репозиторий .git не инициализирован"
  fi
} > "$REPORT_FILE"

cat "$REPORT_FILE"
echo ""
echo "Отчёт сохранён в: $REPORT_FILE"

```

### Файл: `client/.gitignore`

```text
# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

node_modules
dist
dist-ssr
*.local

# Editor directories and files
.vscode/*
!.vscode/extensions.json
.idea
.DS_Store
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?

```

### Файл: `client/README.md`

```text
# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

```

### Файл: `client/eslint.config.js`

```text
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
])

```

### Файл: `client/index.html`

```text
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>client</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>

```

### Файл: `client/package.json`

```text
{
  "name": "client",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "lint": "eslint .",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^19.3.1",
    "react-dom": "^19.3.1"
  },
  "devDependencies": {
    "@eslint/js": "^10.0.1",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "@vitejs/plugin-react": "^6.1.2",
    "eslint": "^10.14.0",
    "eslint-plugin-react-hooks": "^7.1.1",
    "eslint-plugin-react-refresh": "^0.5.7",
    "globals": "^17.13.0",
    "vite": "^8.3.6"
  }
}

```

### Файл: `client/public/favicon.svg`

```text
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="46" fill="none" viewBox="0 0 48 46"><path fill="#863bff" d="M25.946 44.938c-.664.845-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.287c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.497 0-3.578-1.842-3.578H1.237c-.92 0-1.456-1.04-.92-1.788L10.013.474c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.579 1.842 3.579h11.377c.943 0 1.473 1.088.89 1.83L25.947 44.94z" style="fill:#863bff;fill:color(display-p3 .5252 .23 1);fill-opacity:1"/><mask id="a" width="48" height="46" x="0" y="0" maskUnits="userSpaceOnUse" style="mask-type:alpha"><path fill="#000" d="M25.842 44.938c-.664.844-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.183c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.498 0-3.579-1.842-3.579H1.133c-.92 0-1.456-1.04-.92-1.787L9.91.473c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.578 1.842 3.578h11.377c.943 0 1.473 1.088.89 1.832L25.843 44.94z" style="fill:#000;fill-opacity:1"/></mask><g mask="url(#a)"><g filter="url(#b)"><ellipse cx="5.508" cy="14.704" fill="#ede6ff" rx="5.508" ry="14.704" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -4.47 31.516)"/></g><g filter="url(#c)"><ellipse cx="10.399" cy="29.851" fill="#ede6ff" rx="10.399" ry="29.851" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -39.328 7.883)"/></g><g filter="url(#d)"><ellipse cx="5.508" cy="30.487" fill="#7e14ff" rx="5.508" ry="30.487" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.814 -25.913 -14.639)scale(1 -1)"/></g><g filter="url(#e)"><ellipse cx="5.508" cy="30.599" fill="#7e14ff" rx="5.508" ry="30.599" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.814 -32.644 -3.334)scale(1 -1)"/></g><g filter="url(#f)"><ellipse cx="5.508" cy="30.599" fill="#7e14ff" rx="5.508" ry="30.599" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -34.34 30.47)"/></g><g filter="url(#g)"><ellipse cx="14.072" cy="22.078" fill="#ede6ff" rx="14.072" ry="22.078" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="rotate(93.35 24.506 48.493)scale(-1 1)"/></g><g filter="url(#h)"><ellipse cx="3.47" cy="21.501" fill="#7e14ff" rx="3.47" ry="21.501" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.009 28.708 47.59)scale(-1 1)"/></g><g filter="url(#i)"><ellipse cx="3.47" cy="21.501" fill="#7e14ff" rx="3.47" ry="21.501" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.009 28.708 47.59)scale(-1 1)"/></g><g filter="url(#j)"><ellipse cx=".387" cy="8.972" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(39.51 .387 8.972)"/></g><g filter="url(#k)"><ellipse cx="47.523" cy="-6.092" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 47.523 -6.092)"/></g><g filter="url(#l)"><ellipse cx="41.412" cy="6.333" fill="#47bfff" rx="5.971" ry="9.665" style="fill:#47bfff;fill:color(display-p3 .2799 .748 1);fill-opacity:1" transform="rotate(37.892 41.412 6.333)"/></g><g filter="url(#m)"><ellipse cx="-1.879" cy="38.332" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 -1.88 38.332)"/></g><g filter="url(#n)"><ellipse cx="-1.879" cy="38.332" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 -1.88 38.332)"/></g><g filter="url(#o)"><ellipse cx="35.651" cy="29.907" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 35.651 29.907)"/></g><g filter="url(#p)"><ellipse cx="38.418" cy="32.4" fill="#47bfff" rx="5.971" ry="15.297" style="fill:#47bfff;fill:color(display-p3 .2799 .748 1);fill-opacity:1" transform="rotate(37.892 38.418 32.4)"/></g></g><defs><filter id="b" width="60.045" height="41.654" x="-19.77" y="16.149" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="c" width="90.34" height="51.437" x="-54.613" y="-7.533" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="d" width="79.355" height="29.4" x="-49.64" y="2.03" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="e" width="79.579" height="29.4" x="-45.045" y="20.029" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="f" width="79.579" height="29.4" x="-43.513" y="21.178" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="g" width="74.749" height="58.852" x="15.756" y="-17.901" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="h" width="61.377" height="25.362" x="23.548" y="2.284" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="i" width="61.377" height="25.362" x="23.548" y="2.284" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="j" width="56.045" height="63.649" x="-27.636" y="-22.853" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="k" width="54.814" height="64.646" x="20.116" y="-38.415" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="l" width="33.541" height="35.313" x="24.641" y="-11.323" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="m" width="54.814" height="64.646" x="-29.286" y="6.009" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="n" width="54.814" height="64.646" x="-29.286" y="6.009" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="o" width="54.814" height="64.646" x="8.244" y="-2.416" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="p" width="39.409" height="43.623" x="18.713" y="10.588" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter></defs></svg>
```

### Файл: `client/public/icons.svg`

```text
<svg xmlns="http://www.w3.org/2000/svg">
  <symbol id="bluesky-icon" viewBox="0 0 16 17">
    <g clip-path="url(#bluesky-clip)"><path fill="#08060d" d="M7.75 7.735c-.693-1.348-2.58-3.86-4.334-5.097-1.68-1.187-2.32-.981-2.74-.79C.188 2.065.1 2.812.1 3.251s.241 3.602.398 4.13c.52 1.744 2.367 2.333 4.07 2.145-2.495.37-4.71 1.278-1.805 4.512 3.196 3.309 4.38-.71 4.987-2.746.608 2.036 1.307 5.91 4.93 2.746 2.72-2.746.747-4.143-1.747-4.512 1.702.189 3.55-.4 4.07-2.145.156-.528.397-3.691.397-4.13s-.088-1.186-.575-1.406c-.42-.19-1.06-.395-2.741.79-1.755 1.24-3.64 3.752-4.334 5.099"/></g>
    <defs><clipPath id="bluesky-clip"><path fill="#fff" d="M.1.85h15.3v15.3H.1z"/></clipPath></defs>
  </symbol>
  <symbol id="discord-icon" viewBox="0 0 20 19">
    <path fill="#08060d" d="M16.224 3.768a14.5 14.5 0 0 0-3.67-1.153c-.158.286-.343.67-.47.976a13.5 13.5 0 0 0-4.067 0c-.128-.306-.317-.69-.476-.976A14.4 14.4 0 0 0 3.868 3.77C1.546 7.28.916 10.703 1.231 14.077a14.7 14.7 0 0 0 4.5 2.306q.545-.748.965-1.587a9.5 9.5 0 0 1-1.518-.74q.191-.14.372-.293c2.927 1.369 6.107 1.369 8.999 0q.183.152.372.294-.723.437-1.52.74.418.838.963 1.588a14.6 14.6 0 0 0 4.504-2.308c.37-3.911-.63-7.302-2.644-10.309m-9.13 8.234c-.878 0-1.599-.82-1.599-1.82 0-.998.705-1.82 1.6-1.82.894 0 1.614.82 1.599 1.82.001 1-.705 1.82-1.6 1.82m5.91 0c-.878 0-1.599-.82-1.599-1.82 0-.998.705-1.82 1.6-1.82.893 0 1.614.82 1.599 1.82 0 1-.706 1.82-1.6 1.82"/>
  </symbol>
  <symbol id="documentation-icon" viewBox="0 0 21 20">
    <path fill="none" stroke="#aa3bff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35" d="m15.5 13.333 1.533 1.322c.645.555.967.833.967 1.178s-.322.623-.967 1.179L15.5 18.333m-3.333-5-1.534 1.322c-.644.555-.966.833-.966 1.178s.322.623.966 1.179l1.534 1.321"/>
    <path fill="none" stroke="#aa3bff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35" d="M17.167 10.836v-4.32c0-1.41 0-2.117-.224-2.68-.359-.906-1.118-1.621-2.08-1.96-.599-.21-1.349-.21-2.848-.21-2.623 0-3.935 0-4.983.369-1.684.591-3.013 1.842-3.641 3.428C3 6.449 3 7.684 3 10.154v2.122c0 2.558 0 3.838.706 4.726q.306.383.713.671c.76.536 1.79.64 3.581.66"/>
    <path fill="none" stroke="#aa3bff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35" d="M3 10a2.78 2.78 0 0 1 2.778-2.778c.555 0 1.209.097 1.748-.047.48-.129.854-.503.982-.982.145-.54.048-1.194.048-1.749a2.78 2.78 0 0 1 2.777-2.777"/>
  </symbol>
  <symbol id="github-icon" viewBox="0 0 19 19">
    <path fill="#08060d" fill-rule="evenodd" d="M9.356 1.85C5.05 1.85 1.57 5.356 1.57 9.694a7.84 7.84 0 0 0 5.324 7.44c.387.079.528-.168.528-.376 0-.182-.013-.805-.013-1.454-2.165.467-2.616-.935-2.616-.935-.349-.91-.864-1.143-.864-1.143-.71-.48.051-.48.051-.48.787.051 1.2.805 1.2.805.695 1.194 1.817.857 2.268.649.064-.507.27-.857.49-1.052-1.728-.182-3.545-.857-3.545-3.87 0-.857.31-1.558.8-2.104-.078-.195-.349-1 .077-2.078 0 0 .657-.208 2.14.805a7.5 7.5 0 0 1 1.946-.26c.657 0 1.328.092 1.946.26 1.483-1.013 2.14-.805 2.14-.805.426 1.078.155 1.883.078 2.078.502.546.799 1.247.799 2.104 0 3.013-1.818 3.675-3.558 3.87.284.247.528.714.528 1.454 0 1.052-.012 1.896-.012 2.156 0 .208.142.455.528.377a7.84 7.84 0 0 0 5.324-7.441c.013-4.338-3.48-7.844-7.773-7.844" clip-rule="evenodd"/>
  </symbol>
  <symbol id="social-icon" viewBox="0 0 20 20">
    <path fill="none" stroke="#aa3bff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35" d="M12.5 6.667a4.167 4.167 0 1 0-8.334 0 4.167 4.167 0 0 0 8.334 0"/>
    <path fill="none" stroke="#aa3bff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.35" d="M2.5 16.667a5.833 5.833 0 0 1 8.75-5.053m3.837.474.513 1.035c.07.144.257.282.414.309l.93.155c.596.1.736.536.307.965l-.723.73a.64.64 0 0 0-.152.531l.207.903c.164.715-.213.991-.84.618l-.872-.52a.63.63 0 0 0-.577 0l-.872.52c-.624.373-1.003.094-.84-.618l.207-.903a.64.64 0 0 0-.152-.532l-.723-.729c-.426-.43-.289-.864.306-.964l.93-.156a.64.64 0 0 0 .412-.31l.513-1.034c.28-.562.735-.562 1.012 0"/>
  </symbol>
  <symbol id="x-icon" viewBox="0 0 19 19">
    <path fill="#08060d" fill-rule="evenodd" d="M1.893 1.98c.052.072 1.245 1.769 2.653 3.77l2.892 4.114c.183.261.333.48.333.486s-.068.089-.152.183l-.522.593-.765.867-3.597 4.087c-.375.426-.734.834-.798.905a1 1 0 0 0-.118.148c0 .01.236.017.664.017h.663l.729-.83c.4-.457.796-.906.879-.999a692 692 0 0 0 1.794-2.038c.034-.037.301-.34.594-.675l.551-.624.345-.392a7 7 0 0 1 .34-.374c.006 0 .93 1.306 2.052 2.903l2.084 2.965.045.063h2.275c1.87 0 2.273-.003 2.266-.021-.008-.02-1.098-1.572-3.894-5.547-2.013-2.862-2.28-3.246-2.273-3.266.008-.019.282-.332 2.085-2.38l2-2.274 1.567-1.782c.022-.028-.016-.03-.65-.03h-.674l-.3.342a871 871 0 0 1-1.782 2.025c-.067.075-.405.458-.75.852a100 100 0 0 1-.803.91c-.148.172-.299.344-.99 1.127-.304.343-.32.358-.345.327-.015-.019-.904-1.282-1.976-2.808L6.365 1.85H1.8zm1.782.91 8.078 11.294c.772 1.08 1.413 1.973 1.425 1.984.016.017.241.02 1.05.017l1.03-.004-2.694-3.766L7.796 5.75 5.722 2.852l-1.039-.004-1.039-.004z" clip-rule="evenodd"/>
  </symbol>
</svg>

```

### Файл: `client/src/App.css`

```text
.counter {
  font-size: 16px;
  padding: 5px 10px;
  border-radius: 5px;
  color: var(--accent);
  background: var(--accent-bg);
  border: 2px solid transparent;
  transition: border-color 0.3s;
  margin-bottom: 24px;

  &:hover {
    border-color: var(--accent-border);
  }
  &:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
}

.hero {
  position: relative;

  .base,
  .framework,
  .vite {
    inset-inline: 0;
    margin: 0 auto;
  }

  .base {
    width: 170px;
    position: relative;
    z-index: 0;
  }

  .framework,
  .vite {
    position: absolute;
  }

  .framework {
    z-index: 1;
    top: 34px;
    height: 28px;
    transform: perspective(2000px) rotateZ(300deg) rotateX(44deg) rotateY(39deg)
      scale(1.4);
  }

  .vite {
    z-index: 0;
    top: 107px;
    height: 26px;
    width: auto;
    transform: perspective(2000px) rotateZ(300deg) rotateX(40deg) rotateY(39deg)
      scale(0.8);
  }
}

#center {
  display: flex;
  flex-direction: column;
  gap: 25px;
  place-content: center;
  place-items: center;
  flex-grow: 1;

  @media (max-width: 1024px) {
    padding: 32px 20px 24px;
    gap: 18px;
  }
}

#next-steps {
  display: flex;
  border-top: 1px solid var(--border);
  text-align: left;

  & > div {
    flex: 1 1 0;
    padding: 32px;
    @media (max-width: 1024px) {
      padding: 24px 20px;
    }
  }

  .icon {
    margin-bottom: 16px;
    width: 22px;
    height: 22px;
  }

  @media (max-width: 1024px) {
    flex-direction: column;
    text-align: center;
  }
}

#docs {
  border-right: 1px solid var(--border);

  @media (max-width: 1024px) {
    border-right: none;
    border-bottom: 1px solid var(--border);
  }
}

#next-steps ul {
  list-style: none;
  padding: 0;
  display: flex;
  gap: 8px;
  margin: 32px 0 0;

  .logo {
    height: 18px;
  }

  a {
    color: var(--text-h);
    font-size: 16px;
    border-radius: 6px;
    background: var(--social-bg);
    display: flex;
    padding: 6px 12px;
    align-items: center;
    gap: 8px;
    text-decoration: none;
    transition: box-shadow 0.3s;

    &:hover {
      box-shadow: var(--shadow);
    }
    .button-icon {
      height: 18px;
      width: 18px;
    }
  }

  @media (max-width: 1024px) {
    margin-top: 20px;
    flex-wrap: wrap;
    justify-content: center;

    li {
      flex: 1 1 calc(50% - 8px);
    }

    a {
      width: 100%;
      justify-content: center;
      box-sizing: border-box;
    }
  }
}

#spacer {
  height: 88px;
  border-top: 1px solid var(--border);
  @media (max-width: 1024px) {
    height: 48px;
  }
}

.ticks {
  position: relative;
  width: 100%;

  &::before,
  &::after {
    content: '';
    position: absolute;
    top: -4.5px;
    border: 5px solid transparent;
  }

  &::before {
    left: 0;
    border-left-color: var(--border);
  }
  &::after {
    right: 0;
    border-right-color: var(--border);
  }
}

```

### Файл: `client/src/App.jsx`

```text
import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <section id="center">
        <div className="hero">
          <img src={heroImg} className="base" width="170" height="179" alt="" />
          <img src={reactLogo} className="framework" alt="React logo" />
          <img src={viteLogo} className="vite" alt="Vite logo" />
        </div>
        <div>
          <h1>Get started</h1>
          <p>
            Edit <code>src/App.jsx</code> and save to test <code>HMR</code>
          </p>
        </div>
        <button
          type="button"
          className="counter"
          onClick={() => setCount((count) => count + 1)}
        >
          Count is {count}
        </button>
      </section>

      <div className="ticks"></div>

      <section id="next-steps">
        <div id="docs">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#documentation-icon"></use>
          </svg>
          <h2>Documentation</h2>
          <p>Your questions, answered</p>
          <ul>
            <li>
              <a href="https://vite.dev/" target="_blank">
                <img className="logo" src={viteLogo} alt="" />
                Explore Vite
              </a>
            </li>
            <li>
              <a href="https://react.dev/" target="_blank">
                <img className="button-icon" src={reactLogo} alt="" />
                Learn more
              </a>
            </li>
          </ul>
        </div>
        <div id="social">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#social-icon"></use>
          </svg>
          <h2>Connect with us</h2>
          <p>Join the Vite community</p>
          <ul>
            <li>
              <a href="https://github.com/vitejs/vite" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#github-icon"></use>
                </svg>
                GitHub
              </a>
            </li>
            <li>
              <a href="https://chat.vite.dev/" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#discord-icon"></use>
                </svg>
                Discord
              </a>
            </li>
            <li>
              <a href="https://x.com/vite_js" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#x-icon"></use>
                </svg>
                X.com
              </a>
            </li>
            <li>
              <a href="https://bsky.app/profile/vite.dev" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#bluesky-icon"></use>
                </svg>
                Bluesky
              </a>
            </li>
          </ul>
        </div>
      </section>

      <div className="ticks"></div>
      <section id="spacer"></section>
    </>
  )
}

export default App

```

### Файл: `client/src/api.js`

```text
export function request(method, url, payload) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url, true);
    xhr.responseType = "json";
    xhr.timeout = 10000;
    if (payload !== undefined) {
      xhr.setRequestHeader("Content-Type", "application/json");
    }
    xhr.onload = () => {
      const body = xhr.response;
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(body);
        return;
      }
      const message = body?.errors
        ? Object.values(body.errors).flat().join(" ")
        : body?.detail || body?.title;
      reject(new Error(message || `Помилка HTTP ${xhr.status}`));
    };
    xhr.onerror = () => reject(new Error("Сервер недоступний."));
    xhr.ontimeout = () => reject(new Error("Час очікування минув."));
    xhr.send(payload === undefined ? null : JSON.stringify(payload));
  });
}

```

### Файл: `client/src/app.jsx`

```text
import React from "react";
import { request } from "./api.js";

const ALLOWED_CATEGORIES = ["Стандарт", "Напівлюкс", "Люкс", "Апартаменти"];

function hasAtMostTwoDecimals(value) {
  if (!Number.isFinite(value)) return false;
  return Math.round(value * 100) / 100 === value;
}

class Room extends React.Component {
  render() {
    const { room, onRemove, disabled } = this.props;
    const formattedPrice = Number(room.pricePerNight).toLocaleString("uk-UA", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

    return (
      <li className="room-item" style={{ marginBottom: "10px", padding: "10px", border: "1px solid #ccc" }}>
        <div>
          <strong>№{room.number}</strong> — {room.category} (Поверх: {room.floor}, Місткість: {room.capacity} осіб)
          <div>
            <span>Ціна: {formattedPrice} грн/ніч | </span>
            <span style={{ color: room.isAvailable ? "green" : "red", fontWeight: "bold" }}>
              {room.isAvailable ? "Доступний" : "Зайнятий"}
            </span>
          </div>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onRemove(room)}
          style={{ marginTop: "5px" }}
        >
          Видалити
        </button>
      </li>
    );
  }
}

class RoomForm extends React.Component {
  state = {
    number: "",
    category: "Стандарт",
    capacity: "2",
    floor: "1",
    pricePerNight: "",
    isAvailable: true,
    error: ""
  };

  onSubmit = async (event) => {
    event.preventDefault();
    if (this.props.disabled) return;

    const number = this.state.number.trim();
    const category = this.state.category.trim();
    const capacity = Number(this.state.capacity);
    const floor = Number(this.state.floor);
    const pricePerNight = Number(this.state.pricePerNight);
    const isAvailable = Boolean(this.state.isAvailable);

    if (!number || number.length > 10) {
      this.setState({ error: "Номер кімнати має бути від 1 до 10 символів." });
      return;
    }
    if (!ALLOWED_CATEGORIES.includes(category)) {
      this.setState({ error: "Оберіть коректну категорію зі списку." });
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 8) {
      this.setState({ error: "Місткість: ціле число від 1 до 8 осіб." });
      return;
    }
    if (!Number.isInteger(floor) || floor < 0 || floor > 50) {
      this.setState({ error: "Поверх: ціле число від 0 до 50." });
      return;
    }
    if (!Number.isFinite(pricePerNight) || pricePerNight < 1 || pricePerNight > 100000 || !hasAtMostTwoDecimals(pricePerNight)) {
      this.setState({ error: "Вартість ночі: від 1 до 100000 грн (до 2 знаків після коми)." });
      return;
    }

    this.setState({ error: "" });
    const saved = await this.props.onRoomSubmit({
      number,
      category,
      capacity,
      floor,
      pricePerNight: Math.round(pricePerNight * 100) / 100,
      isAvailable
    });

    if (saved) {
      this.setState({
        number: "",
        category: "Стандарт",
        capacity: "2",
        floor: "1",
        pricePerNight: "",
        isAvailable: true,
        error: ""
      });
    }
  };

  render() {
    return (
      <form onSubmit={this.onSubmit} noValidate style={{ marginBottom: "20px" }}>
        <fieldset disabled={this.props.disabled} style={{ padding: "15px" }}>
          <legend><strong>Додати новий номер готелю</strong></legend>
          <div style={{ marginBottom: "10px" }}>
            <label htmlFor="number">Номер кімнати: </label>
            <input
              id="number"
              type="text"
              maxLength={10}
              value={this.state.number}
              onChange={(e) => this.setState({ number: e.target.value })}
              required
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label htmlFor="category">Категорія: </label>
            <select
              id="category"
              value={this.state.category}
              onChange={(e) => this.setState({ category: e.target.value })}
            >
              {ALLOWED_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label htmlFor="capacity">Місткість (1-8 осіб): </label>
            <input
              id="capacity"
              type="number"
              min="1"
              max="8"
              step="1"
              value={this.state.capacity}
              onChange={(e) => this.setState({ capacity: e.target.value })}
              required
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label htmlFor="floor">Поверх (0-50): </label>
            <input
              id="floor"
              type="number"
              min="0"
              max="50"
              step="1"
              value={this.state.floor}
              onChange={(e) => this.setState({ floor: e.target.value })}
              required
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label htmlFor="price">Вартість ночі (грн): </label>
            <input
              id="price"
              type="number"
              min="1"
              max="100000"
              step="0.01"
              value={this.state.pricePerNight}
              onChange={(e) => this.setState({ pricePerNight: e.target.value })}
              required
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label>
              <input
                type="checkbox"
                checked={this.state.isAvailable}
                onChange={(e) => this.setState({ isAvailable: e.target.checked })}
              />{" "}
              Доступний для бронювання
            </label>
          </div>

          <button type="submit">Зберегти</button>
        </fieldset>
        {this.state.error && <p role="alert" style={{ color: "red" }}>{this.state.error}</p>}
      </form>
    );
  }
}

export class RoomsList extends React.Component {
  state = {
    rooms: [],
    loading: true,
    busy: false,
    error: "",
    searchQuery: "",
    filterCategory: "",
    filterAvailable: "all",
    sortByPrice: "asc"
  };

  pending = false;

  componentDidMount() {
    this.loadData();
  }

  loadData = async () => {
    if (this.pending) return;
    this.pending = true;
    this.setState({ loading: true, error: "" });
    try {
      const rooms = await request("GET", this.props.apiUrl);
      if (!Array.isArray(rooms)) throw new Error("Очікувався список.");
      this.setState({ rooms });
    } catch (error) {
      this.setState({ error: error.message });
    } finally {
      this.pending = false;
      this.setState({ loading: false });
    }
  };

  onAddRoom = async (input) => {
    if (this.pending) return false;
    this.pending = true;
    this.setState({ busy: true, error: "" });
    try {
      const room = await request("POST", this.props.apiUrl, input);
      this.setState((s) => ({ rooms: [...s.rooms, room] }));
      return true;
    } catch (error) {
      this.setState({ error: error.message });
      return false;
    } finally {
      this.pending = false;
      this.setState({ busy: false });
    }
  };

  onRemoveRoom = async (room) => {
    if (this.pending || !window.confirm(`Видалити номер №${room.number}?`)) {
      return;
    }
    this.pending = true;
    this.setState({ busy: true, error: "" });
    try {
      const url = `${this.props.apiUrl}/${encodeURIComponent(room.id)}`;
      await request("DELETE", url);
      this.setState((s) => ({
        rooms: s.rooms.filter((r) => r.id !== room.id)
      }));
    } catch (error) {
      this.setState({ error: error.message });
    } finally {
      this.pending = false;
      this.setState({ busy: false });
    }
  };

  getFilteredRooms = () => {
    const { rooms, searchQuery, filterCategory, filterAvailable, sortByPrice } = this.state;
    const normalizedQuery = searchQuery.toLowerCase().trim();

    return rooms
      .filter((r) => {
        const matchesSearch = normalizedQuery
          ? String(r.number).toLowerCase().includes(normalizedQuery)
          : true;
        const matchesCategory = filterCategory ? r.category === filterCategory : true;
        const matchesAvailable =
          filterAvailable === "all"
            ? true
            : filterAvailable === "available"
              ? Boolean(r.isAvailable)
              : !r.isAvailable;
        return matchesSearch && matchesCategory && matchesAvailable;
      })
      .sort((a, b) =>
        sortByPrice === "asc"
          ? Number(a.pricePerNight) - Number(b.pricePerNight)
          : Number(b.pricePerNight) - Number(a.pricePerNight)
      );
  };

  render() {
    const { loading, busy, error } = this.state;
    const disabled = loading || busy;
    const filteredRooms = this.getFilteredRooms();

    const totalAvailableCapacity = filteredRooms
      .filter((r) => r.isAvailable)
      .reduce((sum, r) => sum + Number(r.capacity || 0), 0);

    return (
      <main style={{ padding: "20px", fontFamily: "Arial, sans-serif", maxWidth: "800px", margin: "0 auto" }}>
        <h1>Каталог готельних номерів (Варіант 4)</h1>
        <RoomForm disabled={disabled} onRoomSubmit={this.onAddRoom} />

        <hr style={{ margin: "20px 0" }} />
        <h2>Пошук та фільтрація</h2>
        <div style={{ display: "flex", gap: "10px", marginBottom: "15px", flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="Пошук за номером..."
            value={this.state.searchQuery}
            onChange={(e) => this.setState({ searchQuery: e.target.value })}
          />
          <select
            value={this.state.filterCategory}
            onChange={(e) => this.setState({ filterCategory: e.target.value })}
          >
            <option value="">Усі категорії</option>
            {ALLOWED_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select
            value={this.state.filterAvailable}
            onChange={(e) => this.setState({ filterAvailable: e.target.value })}
          >
            <option value="all">Усі номери</option>
            <option value="available">Тільки доступні</option>
            <option value="unavailable">Тільки зайняті</option>
          </select>
          <select
            value={this.state.sortByPrice}
            onChange={(e) => this.setState({ sortByPrice: e.target.value })}
          >
            <option value="asc">Ціна: за зростанням</option>
            <option value="desc">Ціна: за спаданням</option>
          </select>
        </div>

        <button onClick={this.loadData} disabled={disabled} style={{ marginBottom: "15px" }}>
          Оновити список
        </button>

        <div style={{ padding: "10px", background: "#f9f9f9", border: "1px solid #ddd", marginBottom: "15px" }}>
          <strong>Підсумки вибірки:</strong>
          <p>Кількість показаних кімнат: {filteredRooms.length}</p>
          <p>Сумарна місткість доступних серед них: {totalAvailableCapacity} осіб</p>
        </div>

        {loading && <p role="status">Завантаження...</p>}
        {busy && <p role="status">Виконується запит...</p>}
        {error && <p role="alert" style={{ color: "red" }}>{error}</p>}
        {!loading && !error && filteredRooms.length === 0 && <p>Список порожній.</p>}

        <ul style={{ listStyle: "none", padding: 0 }}>
          {filteredRooms.map((room) => (
            <Room
              key={room.id}
              room={room}
              disabled={disabled}
              onRemove={this.onRemoveRoom}
            />
          ))}
        </ul>
      </main>
    );
  }
}

```

### Файл: `client/src/assets/react.svg`

```text
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" aria-hidden="true" role="img" class="iconify iconify--logos" width="35.93" height="32" preserveAspectRatio="xMidYMid meet" viewBox="0 0 256 228"><path fill="#00D8FF" d="M210.483 73.824a171.49 171.49 0 0 0-8.24-2.597c.465-1.9.893-3.777 1.273-5.621c6.238-30.281 2.16-54.676-11.769-62.708c-13.355-7.7-35.196.329-57.254 19.526a171.23 171.23 0 0 0-6.375 5.848a155.866 155.866 0 0 0-4.241-3.917C100.759 3.829 77.587-4.822 63.673 3.233C50.33 10.957 46.379 33.89 51.995 62.588a170.974 170.974 0 0 0 1.892 8.48c-3.28.932-6.445 1.924-9.474 2.98C17.309 83.498 0 98.307 0 113.668c0 15.865 18.582 31.778 46.812 41.427a145.52 145.52 0 0 0 6.921 2.165a167.467 167.467 0 0 0-2.01 9.138c-5.354 28.2-1.173 50.591 12.134 58.266c13.744 7.926 36.812-.22 59.273-19.855a145.567 145.567 0 0 0 5.342-4.923a168.064 168.064 0 0 0 6.92 6.314c21.758 18.722 43.246 26.282 56.54 18.586c13.731-7.949 18.194-32.003 12.4-61.268a145.016 145.016 0 0 0-1.535-6.842c1.62-.48 3.21-.974 4.76-1.488c29.348-9.723 48.443-25.443 48.443-41.52c0-15.417-17.868-30.326-45.517-39.844Zm-6.365 70.984c-1.4.463-2.836.91-4.3 1.345c-3.24-10.257-7.612-21.163-12.963-32.432c5.106-11 9.31-21.767 12.459-31.957c2.619.758 5.16 1.557 7.61 2.4c23.69 8.156 38.14 20.213 38.14 29.504c0 9.896-15.606 22.743-40.946 31.14Zm-10.514 20.834c2.562 12.94 2.927 24.64 1.23 33.787c-1.524 8.219-4.59 13.698-8.382 15.893c-8.067 4.67-25.32-1.4-43.927-17.412a156.726 156.726 0 0 1-6.437-5.87c7.214-7.889 14.423-17.06 21.459-27.246c12.376-1.098 24.068-2.894 34.671-5.345a134.17 134.17 0 0 1 1.386 6.193ZM87.276 214.515c-7.882 2.783-14.16 2.863-17.955.675c-8.075-4.657-11.432-22.636-6.853-46.752a156.923 156.923 0 0 1 1.869-8.499c10.486 2.32 22.093 3.988 34.498 4.994c7.084 9.967 14.501 19.128 21.976 27.15a134.668 134.668 0 0 1-4.877 4.492c-9.933 8.682-19.886 14.842-28.658 17.94ZM50.35 144.747c-12.483-4.267-22.792-9.812-29.858-15.863c-6.35-5.437-9.555-10.836-9.555-15.216c0-9.322 13.897-21.212 37.076-29.293c2.813-.98 5.757-1.905 8.812-2.773c3.204 10.42 7.406 21.315 12.477 32.332c-5.137 11.18-9.399 22.249-12.634 32.792a134.718 134.718 0 0 1-6.318-1.979Zm12.378-84.26c-4.811-24.587-1.616-43.134 6.425-47.789c8.564-4.958 27.502 2.111 47.463 19.835a144.318 144.318 0 0 1 3.841 3.545c-7.438 7.987-14.787 17.08-21.808 26.988c-12.04 1.116-23.565 2.908-34.161 5.309a160.342 160.342 0 0 1-1.76-7.887Zm110.427 27.268a347.8 347.8 0 0 0-7.785-12.803c8.168 1.033 15.994 2.404 23.343 4.08c-2.206 7.072-4.956 14.465-8.193 22.045a381.151 381.151 0 0 0-7.365-13.322Zm-45.032-43.861c5.044 5.465 10.096 11.566 15.065 18.186a322.04 322.04 0 0 0-30.257-.006c4.974-6.559 10.069-12.652 15.192-18.18ZM82.802 87.83a323.167 323.167 0 0 0-7.227 13.238c-3.184-7.553-5.909-14.98-8.134-22.152c7.304-1.634 15.093-2.97 23.209-3.984a321.524 321.524 0 0 0-7.848 12.897Zm8.081 65.352c-8.385-.936-16.291-2.203-23.593-3.793c2.26-7.3 5.045-14.885 8.298-22.6a321.187 321.187 0 0 0 7.257 13.246c2.594 4.48 5.28 8.868 8.038 13.147Zm37.542 31.03c-5.184-5.592-10.354-11.779-15.403-18.433c4.902.192 9.899.29 14.978.29c5.218 0 10.376-.117 15.453-.343c-4.985 6.774-10.018 12.97-15.028 18.486Zm52.198-57.817c3.422 7.8 6.306 15.345 8.596 22.52c-7.422 1.694-15.436 3.058-23.88 4.071a382.417 382.417 0 0 0 7.859-13.026a347.403 347.403 0 0 0 7.425-13.565Zm-16.898 8.101a358.557 358.557 0 0 1-12.281 19.815a329.4 329.4 0 0 1-23.444.823c-7.967 0-15.716-.248-23.178-.732a310.202 310.202 0 0 1-12.513-19.846h.001a307.41 307.41 0 0 1-10.923-20.627a310.278 310.278 0 0 1 10.89-20.637l-.001.001a307.318 307.318 0 0 1 12.413-19.761c7.613-.576 15.42-.876 23.31-.876H128c7.926 0 15.743.303 23.354.883a329.357 329.357 0 0 1 12.335 19.695a358.489 358.489 0 0 1 11.036 20.54a329.472 329.472 0 0 1-11 20.722Zm22.56-122.124c8.572 4.944 11.906 24.881 6.52 51.026c-.344 1.668-.73 3.367-1.15 5.09c-10.622-2.452-22.155-4.275-34.23-5.408c-7.034-10.017-14.323-19.124-21.64-27.008a160.789 160.789 0 0 1 5.888-5.4c18.9-16.447 36.564-22.941 44.612-18.3ZM128 90.808c12.625 0 22.86 10.235 22.86 22.86s-10.235 22.86-22.86 22.86s-22.86-10.235-22.86-22.86s10.235-22.86 22.86-22.86Z"></path></svg>
```

### Файл: `client/src/assets/vite.svg`

```text
<svg xmlns="http://www.w3.org/2000/svg" width="77" height="47" fill="none" aria-labelledby="vite-logo-title" viewBox="0 0 77 47"><title id="vite-logo-title">Vite</title><style>.parenthesis{fill:#000}@media (prefers-color-scheme:dark){.parenthesis{fill:#fff}}</style><path fill="#9135ff" d="M40.151 45.71c-.663.844-2.02.374-2.02-.699V34.708a2.26 2.26 0 0 0-2.262-2.262H24.493c-.92 0-1.457-1.04-.92-1.788l7.479-10.471c1.07-1.498 0-3.578-1.842-3.578H15.443c-.92 0-1.456-1.04-.92-1.788l9.696-13.576c.213-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.472c-1.07 1.497 0 3.578 1.842 3.578h11.376c.944 0 1.474 1.087.89 1.83L40.153 45.712z"/><mask id="a" width="48" height="47" x="14" y="0" maskUnits="userSpaceOnUse" style="mask-type:alpha"><path fill="#000" d="M40.047 45.71c-.663.843-2.02.374-2.02-.699V34.708a2.26 2.26 0 0 0-2.262-2.262H24.389c-.92 0-1.457-1.04-.92-1.788l7.479-10.472c1.07-1.497 0-3.578-1.842-3.578H15.34c-.92 0-1.456-1.04-.92-1.788l9.696-13.575c.213-.297.556-.474.92-.474H53.93c.92 0 1.456 1.04.92 1.788L47.37 13.03c-1.07 1.498 0 3.578 1.842 3.578h11.376c.944 0 1.474 1.088.89 1.831L40.049 45.712z"/></mask><g mask="url(#a)"><g filter="url(#b)"><ellipse cx="5.508" cy="14.704" fill="#eee6ff" rx="5.508" ry="14.704" transform="rotate(269.814 20.96 11.29)scale(-1 1)"/></g><g filter="url(#c)"><ellipse cx="10.399" cy="29.851" fill="#eee6ff" rx="10.399" ry="29.851" transform="rotate(89.814 -16.902 -8.275)scale(1 -1)"/></g><g filter="url(#d)"><ellipse cx="5.508" cy="30.487" fill="#8900ff" rx="5.508" ry="30.487" transform="rotate(89.814 -19.197 -7.127)scale(1 -1)"/></g><g filter="url(#e)"><ellipse cx="5.508" cy="30.599" fill="#8900ff" rx="5.508" ry="30.599" transform="rotate(89.814 -25.928 4.177)scale(1 -1)"/></g><g filter="url(#f)"><ellipse cx="5.508" cy="30.599" fill="#8900ff" rx="5.508" ry="30.599" transform="rotate(89.814 -25.738 5.52)scale(1 -1)"/></g><g filter="url(#g)"><ellipse cx="14.072" cy="22.078" fill="#eee6ff" rx="14.072" ry="22.078" transform="rotate(93.35 31.245 55.578)scale(-1 1)"/></g><g filter="url(#h)"><ellipse cx="3.47" cy="21.501" fill="#8900ff" rx="3.47" ry="21.501" transform="rotate(89.009 35.419 55.202)scale(-1 1)"/></g><g filter="url(#i)"><ellipse cx="3.47" cy="21.501" fill="#8900ff" rx="3.47" ry="21.501" transform="rotate(89.009 35.419 55.202)scale(-1 1)"/></g><g filter="url(#j)"><ellipse cx="14.592" cy="9.743" fill="#8900ff" rx="4.407" ry="29.108" transform="rotate(39.51 14.592 9.743)"/></g><g filter="url(#k)"><ellipse cx="61.728" cy="-5.321" fill="#8900ff" rx="4.407" ry="29.108" transform="rotate(37.892 61.728 -5.32)"/></g><g filter="url(#l)"><ellipse cx="55.618" cy="7.104" fill="#00c2ff" rx="5.971" ry="9.665" transform="rotate(37.892 55.618 7.104)"/></g><g filter="url(#m)"><ellipse cx="12.326" cy="39.103" fill="#8900ff" rx="4.407" ry="29.108" transform="rotate(37.892 12.326 39.103)"/></g><g filter="url(#n)"><ellipse cx="12.326" cy="39.103" fill="#8900ff" rx="4.407" ry="29.108" transform="rotate(37.892 12.326 39.103)"/></g><g filter="url(#o)"><ellipse cx="49.857" cy="30.678" fill="#8900ff" rx="4.407" ry="29.108" transform="rotate(37.892 49.857 30.678)"/></g><g filter="url(#p)"><ellipse cx="52.623" cy="33.171" fill="#00c2ff" rx="5.971" ry="15.297" transform="rotate(37.892 52.623 33.17)"/></g></g><path d="M6.919 0c-9.198 13.166-9.252 33.575 0 46.789h6.215c-9.25-13.214-9.196-33.623 0-46.789zm62.424 0h-6.215c9.198 13.166 9.252 33.575 0 46.789h6.215c9.25-13.214 9.196-33.623 0-46.789" class="parenthesis"/><defs><filter id="b" width="60.045" height="41.654" x="-5.564" y="16.92" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="7.659"/></filter><filter id="c" width="90.34" height="51.437" x="-40.407" y="-6.762" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="7.659"/></filter><filter id="d" width="79.355" height="29.4" x="-35.435" y="2.801" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="e" width="79.579" height="29.4" x="-30.84" y="20.8" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="f" width="79.579" height="29.4" x="-29.307" y="21.949" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="g" width="74.749" height="58.852" x="29.961" y="-17.13" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="7.659"/></filter><filter id="h" width="61.377" height="25.362" x="37.754" y="3.055" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="i" width="61.377" height="25.362" x="37.754" y="3.055" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="j" width="56.045" height="63.649" x="-13.43" y="-22.082" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="k" width="54.814" height="64.646" x="34.321" y="-37.644" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="l" width="33.541" height="35.313" x="38.847" y="-10.552" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="m" width="54.814" height="64.646" x="-15.081" y="6.78" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="n" width="54.814" height="64.646" x="-15.081" y="6.78" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="o" width="54.814" height="64.646" x="22.45" y="-1.645" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter><filter id="p" width="39.409" height="43.623" x="32.919" y="11.36" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17286" stdDeviation="4.596"/></filter></defs></svg>

```

### Файл: `client/src/index.css`

```text
:root {
  --text: #6b6375;
  --text-h: #08060d;
  --bg: #fff;
  --border: #e5e4e7;
  --code-bg: #f4f3ec;
  --accent: #aa3bff;
  --accent-bg: rgba(170, 59, 255, 0.1);
  --accent-border: rgba(170, 59, 255, 0.5);
  --social-bg: rgba(244, 243, 236, 0.5);
  --shadow:
    rgba(0, 0, 0, 0.1) 0 10px 15px -3px, rgba(0, 0, 0, 0.05) 0 4px 6px -2px;

  --sans: system-ui, 'Segoe UI', Roboto, sans-serif;
  --heading: system-ui, 'Segoe UI', Roboto, sans-serif;
  --mono: ui-monospace, Consolas, monospace;

  font: 18px/145% var(--sans);
  letter-spacing: 0.18px;
  color-scheme: light dark;
  color: var(--text);
  background: var(--bg);
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;

  @media (max-width: 1024px) {
    font-size: 16px;
  }
}

@media (prefers-color-scheme: dark) {
  :root {
    --text: #9ca3af;
    --text-h: #f3f4f6;
    --bg: #16171d;
    --border: #2e303a;
    --code-bg: #1f2028;
    --accent: #c084fc;
    --accent-bg: rgba(192, 132, 252, 0.15);
    --accent-border: rgba(192, 132, 252, 0.5);
    --social-bg: rgba(47, 48, 58, 0.5);
    --shadow:
      rgba(0, 0, 0, 0.4) 0 10px 15px -3px, rgba(0, 0, 0, 0.25) 0 4px 6px -2px;
  }

  #social .button-icon {
    filter: invert(1) brightness(2);
  }
}

body {
  margin: 0;
}

#root {
  width: 1126px;
  max-width: 100%;
  margin: 0 auto;
  text-align: center;
  border-inline: 1px solid var(--border);
  min-height: 100svh;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

h1,
h2 {
  font-family: var(--heading);
  font-weight: 500;
  color: var(--text-h);
}

h1 {
  font-size: 56px;
  letter-spacing: -1.68px;
  margin: 32px 0;
  @media (max-width: 1024px) {
    font-size: 36px;
    margin: 20px 0;
  }
}
h2 {
  font-size: 24px;
  line-height: 118%;
  letter-spacing: -0.24px;
  margin: 0 0 8px;
  @media (max-width: 1024px) {
    font-size: 20px;
  }
}
p {
  margin: 0;
}

code,
.counter {
  font-family: var(--mono);
  display: inline-flex;
  border-radius: 4px;
  color: var(--text-h);
}

code {
  font-size: 15px;
  line-height: 135%;
  padding: 4px 8px;
  background: var(--code-bg);
}

```

### Файл: `client/src/main.jsx`

```text
import React from "react";
import { createRoot } from "react-dom/client";
import { RoomsList } from "./app.jsx";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <RoomsList apiUrl="/api/rooms" />
  </React.StrictMode>
);

```

### Файл: `client/vite.config.js`

```text
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "localhost",
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": "http://localhost:5080"
    }
  }
});

```

### Файл: `fix_and_dump_lab5-v2.sh`

```text
#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="/home/alex/dev-projects/Web_Development/ReactApp-Lab5"
OUT_FILE="$PROJECT_DIR/lab5.md"

if [ ! -d "$PROJECT_DIR" ]; then
  echo "Ошибка: не найдена директория $PROJECT_DIR" >&2
  exit 1
fi

cd "$PROJECT_DIR"
mkdir -p ReactApp/Models ReactApp/Controllers client/src

# 1. Модель ввода с серверной проверкой категории из списка, диапазона и точности decimal (до 2 знаков)
cat << 'EOF_ROOM_INPUT' > ReactApp/Models/RoomInput.cs
using System.ComponentModel.DataAnnotations;

namespace ReactApp.Models;

public sealed class RoomInput : IValidatableObject
{
    public static readonly string[] AllowedCategories =
    [
        "Стандарт",
        "Напівлюкс",
        "Люкс",
        "Апартаменти"
    ];

    [Required(ErrorMessage = "Вкажіть номер кімнати.")]
    [StringLength(10, MinimumLength = 1, ErrorMessage = "Номер: від 1 до 10 символів.")]
    public string Number { get; set; } = string.Empty;

    [Required(ErrorMessage = "Оберіть категорію.")]
    public string Category { get; set; } = string.Empty;

    [Range(1, 8, ErrorMessage = "Місткість: від 1 до 8 осіб.")]
    public int Capacity { get; set; }

    [Range(0, 50, ErrorMessage = "Поверх: від 0 до 50.")]
    public int Floor { get; set; }

    [Range(1, 100000, ErrorMessage = "Вартість ночі: від 1 до 100000 грн.")]
    public decimal PricePerNight { get; set; }

    public bool IsAvailable { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        var category = Category?.Trim() ?? string.Empty;
        if (!AllowedCategories.Contains(category, StringComparer.Ordinal))
        {
            yield return new ValidationResult(
                $"Категорія має бути однією з: {string.Join(", ", AllowedCategories)}.",
                [nameof(Category)]);
        }

        if (PricePerNight < 1m || PricePerNight > 100000m)
        {
            yield return new ValidationResult(
                "Вартість ночі має бути в межах від 1 до 100000 грн.",
                [nameof(PricePerNight)]);
        }

        if (decimal.Round(PricePerNight, 2) != PricePerNight)
        {
            yield return new ValidationResult(
                "Вартість ночі може містити не більше двох знаків після коми.",
                [nameof(PricePerNight)]);
        }
    }
}
EOF_ROOM_INPUT

# 2. Контролер REST API /api/rooms с проверками 400 / 404 / 409 и 8 начальными записями
cat << 'EOF_ROOMS_CONTROLLER' > ReactApp/Controllers/RoomsController.cs
using Microsoft.AspNetCore.Mvc;
using ReactApp.Models;

namespace ReactApp.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class RoomsController : ControllerBase
{
    private static readonly object Gate = new();
    private static readonly List<Room> Data =
    [
        new() { Id = Guid.NewGuid().ToString(), Number = "101", Category = "Стандарт", Capacity = 2, Floor = 1, PricePerNight = 1200.00m, IsAvailable = true },
        new() { Id = Guid.NewGuid().ToString(), Number = "102", Category = "Стандарт", Capacity = 1, Floor = 1, PricePerNight = 900.00m, IsAvailable = false },
        new() { Id = Guid.NewGuid().ToString(), Number = "201", Category = "Напівлюкс", Capacity = 3, Floor = 2, PricePerNight = 2500.00m, IsAvailable = true },
        new() { Id = Guid.NewGuid().ToString(), Number = "202", Category = "Люкс", Capacity = 4, Floor = 2, PricePerNight = 4500.00m, IsAvailable = true },
        new() { Id = Guid.NewGuid().ToString(), Number = "301", Category = "Стандарт", Capacity = 2, Floor = 3, PricePerNight = 1300.00m, IsAvailable = true },
        new() { Id = Guid.NewGuid().ToString(), Number = "302", Category = "Апартаменти", Capacity = 6, Floor = 3, PricePerNight = 7000.00m, IsAvailable = false },
        new() { Id = Guid.NewGuid().ToString(), Number = "001", Category = "Стандарт", Capacity = 2, Floor = 0, PricePerNight = 1000.00m, IsAvailable = true },
        new() { Id = Guid.NewGuid().ToString(), Number = "401", Category = "Люкс", Capacity = 2, Floor = 4, PricePerNight = 5000.00m, IsAvailable = true }
    ];

    [HttpGet]
    public ActionResult<Room[]> Get()
    {
        lock (Gate)
        {
            return Ok(Data.ToArray());
        }
    }

    [HttpPost]
    public ActionResult<Room> Post([FromBody] RoomInput input)
    {
        string number = input.Number.Trim();
        if (string.IsNullOrEmpty(number) || number.Length > 10)
        {
            return BadRequest(new { detail = "Номер кімнати: від 1 до 10 символів." });
        }

        string category = input.Category.Trim();
        if (!RoomInput.AllowedCategories.Contains(category, StringComparer.Ordinal))
        {
            return BadRequest(new
            {
                detail = $"Неприпустима категорія. Доступні: {string.Join(", ", RoomInput.AllowedCategories)}."
            });
        }

        if (input.PricePerNight < 1m || input.PricePerNight > 100000m || decimal.Round(input.PricePerNight, 2) != input.PricePerNight)
        {
            return BadRequest(new
            {
                detail = "Вартість ночі: від 1 до 100000 грн, не більше двох знаків після коми."
            });
        }

        lock (Gate)
        {
            if (Data.Any(r => string.Equals(r.Number, number, StringComparison.OrdinalIgnoreCase)))
            {
                return Conflict(new { detail = "Кімната з таким номером вже існує." });
            }

            var room = new Room
            {
                Id = Guid.NewGuid().ToString(),
                Number = number,
                Category = category,
                Capacity = input.Capacity,
                Floor = input.Floor,
                PricePerNight = decimal.Round(input.PricePerNight, 2),
                IsAvailable = input.IsAvailable
            };

            Data.Add(room);
            return Ok(room);
        }
    }

    [HttpDelete("{id}")]
    public ActionResult<Room> Delete(string id)
    {
        lock (Gate)
        {
            var room = Data.FirstOrDefault(r => r.Id == id);
            if (room is null)
            {
                return NotFound(new { detail = "Запис не знайдено." });
            }

            Data.Remove(room);
            return Ok(room);
        }
    }
}
EOF_ROOMS_CONTROLLER

# 3. Согласование версии Microsoft.AspNetCore.OpenApi с net8.0 в ReactApp.csproj
cat << 'EOF_CSPROJ' > ReactApp/ReactApp.csproj
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Microsoft.AspNetCore.OpenApi" Version="8.0.11" />
  </ItemGroup>

</Project>
EOF_CSPROJ

# 4. Проверка категории и цены (до 2 знаков) в React-форме client/src/app.jsx
cat << 'EOF_APP_JSX' > client/src/app.jsx
import React from "react";
import { request } from "./api.js";

const ALLOWED_CATEGORIES = ["Стандарт", "Напівлюкс", "Люкс", "Апартаменти"];

function hasAtMostTwoDecimals(value) {
  if (!Number.isFinite(value)) return false;
  return Math.round(value * 100) / 100 === value;
}

class Room extends React.Component {
  render() {
    const { room, onRemove, disabled } = this.props;
    const formattedPrice = Number(room.pricePerNight).toLocaleString("uk-UA", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

    return (
      <li className="room-item" style={{ marginBottom: "10px", padding: "10px", border: "1px solid #ccc" }}>
        <div>
          <strong>№{room.number}</strong> — {room.category} (Поверх: {room.floor}, Місткість: {room.capacity} осіб)
          <div>
            <span>Ціна: {formattedPrice} грн/ніч | </span>
            <span style={{ color: room.isAvailable ? "green" : "red", fontWeight: "bold" }}>
              {room.isAvailable ? "Доступний" : "Зайнятий"}
            </span>
          </div>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onRemove(room)}
          style={{ marginTop: "5px" }}
        >
          Видалити
        </button>
      </li>
    );
  }
}

class RoomForm extends React.Component {
  state = {
    number: "",
    category: "Стандарт",
    capacity: "2",
    floor: "1",
    pricePerNight: "",
    isAvailable: true,
    error: ""
  };

  onSubmit = async (event) => {
    event.preventDefault();
    if (this.props.disabled) return;

    const number = this.state.number.trim();
    const category = this.state.category.trim();
    const capacity = Number(this.state.capacity);
    const floor = Number(this.state.floor);
    const pricePerNight = Number(this.state.pricePerNight);
    const isAvailable = Boolean(this.state.isAvailable);

    if (!number || number.length > 10) {
      this.setState({ error: "Номер кімнати має бути від 1 до 10 символів." });
      return;
    }
    if (!ALLOWED_CATEGORIES.includes(category)) {
      this.setState({ error: "Оберіть коректну категорію зі списку." });
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 8) {
      this.setState({ error: "Місткість: ціле число від 1 до 8 осіб." });
      return;
    }
    if (!Number.isInteger(floor) || floor < 0 || floor > 50) {
      this.setState({ error: "Поверх: ціле число від 0 до 50." });
      return;
    }
    if (!Number.isFinite(pricePerNight) || pricePerNight < 1 || pricePerNight > 100000 || !hasAtMostTwoDecimals(pricePerNight)) {
      this.setState({ error: "Вартість ночі: від 1 до 100000 грн (до 2 знаків після коми)." });
      return;
    }

    this.setState({ error: "" });
    const saved = await this.props.onRoomSubmit({
      number,
      category,
      capacity,
      floor,
      pricePerNight: Math.round(pricePerNight * 100) / 100,
      isAvailable
    });

    if (saved) {
      this.setState({
        number: "",
        category: "Стандарт",
        capacity: "2",
        floor: "1",
        pricePerNight: "",
        isAvailable: true,
        error: ""
      });
    }
  };

  render() {
    return (
      <form onSubmit={this.onSubmit} noValidate style={{ marginBottom: "20px" }}>
        <fieldset disabled={this.props.disabled} style={{ padding: "15px" }}>
          <legend><strong>Додати новий номер готелю</strong></legend>
          <div style={{ marginBottom: "10px" }}>
            <label htmlFor="number">Номер кімнати: </label>
            <input
              id="number"
              type="text"
              maxLength={10}
              value={this.state.number}
              onChange={(e) => this.setState({ number: e.target.value })}
              required
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label htmlFor="category">Категорія: </label>
            <select
              id="category"
              value={this.state.category}
              onChange={(e) => this.setState({ category: e.target.value })}
            >
              {ALLOWED_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label htmlFor="capacity">Місткість (1-8 осіб): </label>
            <input
              id="capacity"
              type="number"
              min="1"
              max="8"
              step="1"
              value={this.state.capacity}
              onChange={(e) => this.setState({ capacity: e.target.value })}
              required
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label htmlFor="floor">Поверх (0-50): </label>
            <input
              id="floor"
              type="number"
              min="0"
              max="50"
              step="1"
              value={this.state.floor}
              onChange={(e) => this.setState({ floor: e.target.value })}
              required
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label htmlFor="price">Вартість ночі (грн): </label>
            <input
              id="price"
              type="number"
              min="1"
              max="100000"
              step="0.01"
              value={this.state.pricePerNight}
              onChange={(e) => this.setState({ pricePerNight: e.target.value })}
              required
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label>
              <input
                type="checkbox"
                checked={this.state.isAvailable}
                onChange={(e) => this.setState({ isAvailable: e.target.checked })}
              />{" "}
              Доступний для бронювання
            </label>
          </div>

          <button type="submit">Зберегти</button>
        </fieldset>
        {this.state.error && <p role="alert" style={{ color: "red" }}>{this.state.error}</p>}
      </form>
    );
  }
}

export class RoomsList extends React.Component {
  state = {
    rooms: [],
    loading: true,
    busy: false,
    error: "",
    searchQuery: "",
    filterCategory: "",
    filterAvailable: "all",
    sortByPrice: "asc"
  };

  pending = false;

  componentDidMount() {
    this.loadData();
  }

  loadData = async () => {
    if (this.pending) return;
    this.pending = true;
    this.setState({ loading: true, error: "" });
    try {
      const rooms = await request("GET", this.props.apiUrl);
      if (!Array.isArray(rooms)) throw new Error("Очікувався список.");
      this.setState({ rooms });
    } catch (error) {
      this.setState({ error: error.message });
    } finally {
      this.pending = false;
      this.setState({ loading: false });
    }
  };

  onAddRoom = async (input) => {
    if (this.pending) return false;
    this.pending = true;
    this.setState({ busy: true, error: "" });
    try {
      const room = await request("POST", this.props.apiUrl, input);
      this.setState((s) => ({ rooms: [...s.rooms, room] }));
      return true;
    } catch (error) {
      this.setState({ error: error.message });
      return false;
    } finally {
      this.pending = false;
      this.setState({ busy: false });
    }
  };

  onRemoveRoom = async (room) => {
    if (this.pending || !window.confirm(`Видалити номер №${room.number}?`)) {
      return;
    }
    this.pending = true;
    this.setState({ busy: true, error: "" });
    try {
      const url = `${this.props.apiUrl}/${encodeURIComponent(room.id)}`;
      await request("DELETE", url);
      this.setState((s) => ({
        rooms: s.rooms.filter((r) => r.id !== room.id)
      }));
    } catch (error) {
      this.setState({ error: error.message });
    } finally {
      this.pending = false;
      this.setState({ busy: false });
    }
  };

  getFilteredRooms = () => {
    const { rooms, searchQuery, filterCategory, filterAvailable, sortByPrice } = this.state;
    const normalizedQuery = searchQuery.toLowerCase().trim();

    return rooms
      .filter((r) => {
        const matchesSearch = normalizedQuery
          ? String(r.number).toLowerCase().includes(normalizedQuery)
          : true;
        const matchesCategory = filterCategory ? r.category === filterCategory : true;
        const matchesAvailable =
          filterAvailable === "all"
            ? true
            : filterAvailable === "available"
              ? Boolean(r.isAvailable)
              : !r.isAvailable;
        return matchesSearch && matchesCategory && matchesAvailable;
      })
      .sort((a, b) =>
        sortByPrice === "asc"
          ? Number(a.pricePerNight) - Number(b.pricePerNight)
          : Number(b.pricePerNight) - Number(a.pricePerNight)
      );
  };

  render() {
    const { loading, busy, error } = this.state;
    const disabled = loading || busy;
    const filteredRooms = this.getFilteredRooms();

    const totalAvailableCapacity = filteredRooms
      .filter((r) => r.isAvailable)
      .reduce((sum, r) => sum + Number(r.capacity || 0), 0);

    return (
      <main style={{ padding: "20px", fontFamily: "Arial, sans-serif", maxWidth: "800px", margin: "0 auto" }}>
        <h1>Каталог готельних номерів (Варіант 4)</h1>
        <RoomForm disabled={disabled} onRoomSubmit={this.onAddRoom} />

        <hr style={{ margin: "20px 0" }} />
        <h2>Пошук та фільтрація</h2>
        <div style={{ display: "flex", gap: "10px", marginBottom: "15px", flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="Пошук за номером..."
            value={this.state.searchQuery}
            onChange={(e) => this.setState({ searchQuery: e.target.value })}
          />
          <select
            value={this.state.filterCategory}
            onChange={(e) => this.setState({ filterCategory: e.target.value })}
          >
            <option value="">Усі категорії</option>
            {ALLOWED_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select
            value={this.state.filterAvailable}
            onChange={(e) => this.setState({ filterAvailable: e.target.value })}
          >
            <option value="all">Усі номери</option>
            <option value="available">Тільки доступні</option>
            <option value="unavailable">Тільки зайняті</option>
          </select>
          <select
            value={this.state.sortByPrice}
            onChange={(e) => this.setState({ sortByPrice: e.target.value })}
          >
            <option value="asc">Ціна: за зростанням</option>
            <option value="desc">Ціна: за спаданням</option>
          </select>
        </div>

        <button onClick={this.loadData} disabled={disabled} style={{ marginBottom: "15px" }}>
          Оновити список
        </button>

        <div style={{ padding: "10px", background: "#f9f9f9", border: "1px solid #ddd", marginBottom: "15px" }}>
          <strong>Підсумки вибірки:</strong>
          <p>Кількість показаних кімнат: {filteredRooms.length}</p>
          <p>Сумарна місткість доступних серед них: {totalAvailableCapacity} осіб</p>
        </div>

        {loading && <p role="status">Завантаження...</p>}
        {busy && <p role="status">Виконується запит...</p>}
        {error && <p role="alert" style={{ color: "red" }}>{error}</p>}
        {!loading && !error && filteredRooms.length === 0 && <p>Список порожній.</p>}

        <ul style={{ listStyle: "none", padding: 0 }}>
          {filteredRooms.map((room) => (
            <Room
              key={room.id}
              room={room}
              disabled={disabled}
              onRemove={this.onRemoveRoom}
            />
          ))}
        </ul>
      </main>
    );
  }
}
EOF_APP_JSX

# 5. Согласование прокси Vite с портом API http://localhost:5080
cat << 'EOF_VITE_CONFIG' > client/vite.config.js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "localhost",
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": "http://localhost:5080"
    }
  }
});
EOF_VITE_CONFIG

# 6. Обновление README.md
cat << 'EOF_README' > README.md
# Лабораторна робота №5 (Варіант 4: «Готель — номерний фонд»)

Клієнт-серверний веб-додаток для роботи з номерним фондом готелю: бекенд на ASP.NET Core Web API та клієнт на React + Vite.

## Архітектура та маршрутизація
- **Бекенд (`ReactApp/`)**: REST API за адресою `/api/rooms` (`GET`, `POST`, `DELETE /{id}`), зберігання початкового та поточного стану у пам'яті процесу (in-memory), валідація категорії з фіксованого переліку, діапазонів значень та точності ціни (до двох знаків після коми).
- **Фронтенд (`client/`)**: класові компоненти (`Room`, `RoomForm`, `RoomsList`), пошук за номером, фільтрація за категорією та доступністю, сортування за вартістю ночі та підсумки по видимій вибірці.
- **Проксі розробки**: Vite працює на `http://localhost:5173` і перенаправляє запити `/api` на `http://localhost:5080`.
- **Стан у пам'яті та часові пояси**: дані зберігаються в оперативній пам'яті сервера (після `F5` у браузері зберігаються до перезапуску процесу сервера, після рестарту сервера повертаються початкові 8 записів). Для цього варіанта використовуються цілочисельні/десяткові поля без часових зон; у разі використання `DateTimeOffset` у подібних задачах передається формат ISO 8601 зі зміщенням або `Z`.

## Запуск та перевірка

### Термінал 1 — Бекенд (з кореня проєкту)
```bash
dotnet restore ReactApp/ReactApp.csproj
dotnet run --project ReactApp --no-launch-profile --urls http://localhost:5080
```

### Термінал 2 — Фронтенд (із каталогу `client`)
```bash
cd client
npm ci
npm run dev
```

Відкрийте у браузері `http://localhost:5173`.

### Перевірка збірки та API
```bash
dotnet build ReactApp/ReactApp.csproj
cd client && npm run build
```

Приклади запитів до API (`http://localhost:5080/api/rooms`):
- `GET /api/rooms` -> `200 OK`
- `POST /api/rooms` з некоректною категорією або ціною -> `400 Bad Request`
- `POST /api/rooms` з існуючим номером -> `409 Conflict`
- `DELETE /api/rooms/unknown-id` -> `404 Not Found`
EOF_README

# 7. Проверка сборки бекенда и фронтенда
dotnet restore ReactApp/ReactApp.csproj
dotnet build ReactApp/ReactApp.csproj --no-restore
(cd client && npm run build)

# 8. Пересборка актуального файла lab5.md
mapfile -t FILES < <(
  find . \
    \( -path './.git' -o -path '*/node_modules' -o -path '*/bin' -o -path '*/obj' -o -path '*/dist' -o -path '*/.vs' -o -path '*/.idea' \) -prune \
    -o -type f ! -name 'lab5.md' ! -name 'package-lock.json' ! -name 'yarn.lock' ! -name 'pnpm-lock.yaml' -print \
  | sed 's|^\./||' | sort -u
)

{
  echo "# Контекст кодової бази: Лабораторна робота №5 (ReactApp-Lab5)"
  echo ""
  echo "**Дата генерації звіту:** $(date '+%Y-%m-%d %H:%M:%S')"
  echo "**Шлях до проєкту:** \`$PROJECT_DIR\`"
  echo ""
  echo "## 1. Структура файлів проєкту"
  echo ""
  echo '```text'
  printf '%s\n' "${FILES[@]}"
  echo '```'
  echo ""
  echo "## 2. Вміст файлів кодової бази"
  echo ""
  for f in "${FILES[@]}"; do
    [ -f "$f" ] || continue
    if grep -Iq . "$f" 2>/dev/null; then
      echo "### Файл: \`$f\`"
      echo ""
      echo '```text'
      cat "$f"
      echo ""
      echo '```'
      echo ""
    fi
  done
} > "$OUT_FILE"

echo "Готово! Обновлены исходники, проверена сборка и создан $OUT_FILE"
ls -lh "$OUT_FILE"

```

### Файл: `fix_and_dump_lab5.sh`

```text
#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="/home/alex/dev-projects/Web_Development/ReactApp-Lab5"
OUT_FILE="$PROJECT_DIR/lab5.md"

if [ ! -d "$PROJECT_DIR" ]; then
  echo "Ошибка: не найдена директория $PROJECT_DIR" >&2
  exit 1
fi

cd "$PROJECT_DIR"
mkdir -p ReactApp/Models ReactApp/Controllers client/src

# 1. Модель ввода с серверной проверкой категории из списка, диапазона и точности decimal (до 2 знаков)
cat << 'EOF' > ReactApp/Models/RoomInput.cs
using System.ComponentModel.DataAnnotations;

namespace ReactApp.Models;

public sealed class RoomInput : IValidatableObject
{
    public static readonly string[] AllowedCategories =
    [
        "Стандарт",
        "Напівлюкс",
        "Люкс",
        "Апартаменти"
    ];

    [Required(ErrorMessage = "Вкажіть номер кімнати.")]
    [StringLength(10, MinimumLength = 1, ErrorMessage = "Номер: від 1 до 10 символів.")]
    public string Number { get; set; } = string.Empty;

    [Required(ErrorMessage = "Оберіть категорію.")]
    public string Category { get; set; } = string.Empty;

    [Range(1, 8, ErrorMessage = "Місткість: від 1 до 8 осіб.")]
    public int Capacity { get; set; }

    [Range(0, 50, ErrorMessage = "Поверх: від 0 до 50.")]
    public int Floor { get; set; }

    [Range(1, 100000, ErrorMessage = "Вартість ночі: від 1 до 100000 грн.")]
    public decimal PricePerNight { get; set; }

    public bool IsAvailable { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        var category = Category?.Trim() ?? string.Empty;
        if (!AllowedCategories.Contains(category, StringComparer.Ordinal))
        {
            yield return new ValidationResult(
                $"Категорія має бути однією з: {string.Join(", ", AllowedCategories)}.",
                [nameof(Category)]);
        }

        if (PricePerNight < 1m || PricePerNight > 100000m)
        {
            yield return new ValidationResult(
                "Вартість ночі має бути в межах від 1 до 100000 грн.",
                [nameof(PricePerNight)]);
        }

        if (decimal.Round(PricePerNight, 2) != PricePerNight)
        {
            yield return new ValidationResult(
                "Вартість ночі може містити не більше двох знаків після коми.",
                [nameof(PricePerNight)]);
        }
    }
}
EOF

# 2. Контролер REST API /api/rooms с проверками 400 / 404 / 409 и 8 начальными записями
cat << 'EOF' > ReactApp/Controllers/RoomsController.cs
using Microsoft.AspNetCore.Mvc;
using ReactApp.Models;

namespace ReactApp.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class RoomsController : ControllerBase
{
    private static readonly object Gate = new();
    private static readonly List<Room> Data =
    [
        new() { Id = Guid.NewGuid().ToString(), Number = "101", Category = "Стандарт", Capacity = 2, Floor = 1, PricePerNight = 1200.00m, IsAvailable = true },
        new() { Id = Guid.NewGuid().ToString(), Number = "102", Category = "Стандарт", Capacity = 1, Floor = 1, PricePerNight = 900.00m, IsAvailable = false },
        new() { Id = Guid.NewGuid().ToString(), Number = "201", Category = "Напівлюкс", Capacity = 3, Floor = 2, PricePerNight = 2500.00m, IsAvailable = true },
        new() { Id = Guid.NewGuid().ToString(), Number = "202", Category = "Люкс", Capacity = 4, Floor = 2, PricePerNight = 4500.00m, IsAvailable = true },
        new() { Id = Guid.NewGuid().ToString(), Number = "301", Category = "Стандарт", Capacity = 2, Floor = 3, PricePerNight = 1300.00m, IsAvailable = true },
        new() { Id = Guid.NewGuid().ToString(), Number = "302", Category = "Апартаменти", Capacity = 6, Floor = 3, PricePerNight = 7000.00m, IsAvailable = false },
        new() { Id = Guid.NewGuid().ToString(), Number = "001", Category = "Стандарт", Capacity = 2, Floor = 0, PricePerNight = 1000.00m, IsAvailable = true },
        new() { Id = Guid.NewGuid().ToString(), Number = "401", Category = "Люкс", Capacity = 2, Floor = 4, PricePerNight = 5000.00m, IsAvailable = true }
    ];

    [HttpGet]
    public ActionResult<Room[]> Get()
    {
        lock (Gate)
        {
            return Ok(Data.ToArray());
        }
    }

    [HttpPost]
    public ActionResult<Room> Post([FromBody] RoomInput input)
    {
        string number = input.Number.Trim();
        if (string.IsNullOrEmpty(number) || number.Length > 10)
        {
            return BadRequest(new { detail = "Номер кімнати: від 1 до 10 символів." });
        }

        string category = input.Category.Trim();
        if (!RoomInput.AllowedCategories.Contains(category, StringComparer.Ordinal))
        {
            return BadRequest(new
            {
                detail = $"Неприпустима категорія. Доступні: {string.Join(", ", RoomInput.AllowedCategories)}."
            });
        }

        if (input.PricePerNight < 1m || input.PricePerNight > 100000m || decimal.Round(input.PricePerNight, 2) != input.PricePerNight)
        {
            return BadRequest(new
            {
                detail = "Вартість ночі: від 1 до 100000 грн, не більше двох знаків після коми."
            });
        }

        lock (Gate)
        {
            if (Data.Any(r => string.Equals(r.Number, number, StringComparison.OrdinalIgnoreCase)))
            {
                return Conflict(new { detail = "Кімната з таким номером вже існує." });
            }

            var room = new Room
            {
                Id = Guid.NewGuid().ToString(),
                Number = number,
                Category = category,
                Capacity = input.Capacity,
                Floor = input.Floor,
                PricePerNight = decimal.Round(input.PricePerNight, 2),
                IsAvailable = input.IsAvailable
            };

            Data.Add(room);
            return Ok(room);
        }
    }

    [HttpDelete("{id}")]
    public ActionResult<Room> Delete(string id)
    {
        lock (Gate)
        {
            var room = Data.FirstOrDefault(r => r.Id == id);
            if (room is null)
            {
                return NotFound(new { detail = "Запис не знайдено." });
            }

            Data.Remove(room);
            return Ok(room);
        }
    }
}
EOF

# 3. Согласование версии Microsoft.AspNetCore.OpenApi с net8.0 в ReactApp.csproj
cat << 'EOF' > ReactApp/ReactApp.csproj
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Microsoft.AspNetCore.OpenApi" Version="8.0.11" />
  </ItemGroup>

</Project>
EOF

# 4. Проверка категории и цены (до 2 знаков) в React-форме client/src/app.jsx
cat << 'EOF' > client/src/app.jsx
import React from "react";
import { request } from "./api.js";

const ALLOWED_CATEGORIES = ["Стандарт", "Напівлюкс", "Люкс", "Апартаменти"];

function hasAtMostTwoDecimals(value) {
  if (!Number.isFinite(value)) return false;
  return Math.round(value * 100) / 100 === value;
}

class Room extends React.Component {
  render() {
    const { room, onRemove, disabled } = this.props;
    const formattedPrice = Number(room.pricePerNight).toLocaleString("uk-UA", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

    return (
      <li className="room-item" style={{ marginBottom: "10px", padding: "10px", border: "1px solid #ccc" }}>
        <div>
          <strong>№{room.number}</strong> — {room.category} (Поверх: {room.floor}, Місткість: {room.capacity} осіб)
          <div>
            <span>Ціна: {formattedPrice} грн/ніч | </span>
            <span style={{ color: room.isAvailable ? "green" : "red", fontWeight: "bold" }}>
              {room.isAvailable ? "Доступний" : "Зайнятий"}
            </span>
          </div>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onRemove(room)}
          style={{ marginTop: "5px" }}
        >
          Видалити
        </button>
      </li>
    );
  }
}

class RoomForm extends React.Component {
  state = {
    number: "",
    category: "Стандарт",
    capacity: "2",
    floor: "1",
    pricePerNight: "",
    isAvailable: true,
    error: ""
  };

  onSubmit = async (event) => {
    event.preventDefault();
    if (this.props.disabled) return;

    const number = this.state.number.trim();
    const category = this.state.category.trim();
    const capacity = Number(this.state.capacity);
    const floor = Number(this.state.floor);
    const pricePerNight = Number(this.state.pricePerNight);
    const isAvailable = Boolean(this.state.isAvailable);

    if (!number || number.length > 10) {
      this.setState({ error: "Номер кімнати має бути від 1 до 10 символів." });
      return;
    }
    if (!ALLOWED_CATEGORIES.includes(category)) {
      this.setState({ error: "Оберіть коректну категорію зі списку." });
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 8) {
      this.setState({ error: "Місткість: ціле число від 1 до 8 осіб." });
      return;
    }
    if (!Number.isInteger(floor) || floor < 0 || floor > 50) {
      this.setState({ error: "Поверх: ціле число від 0 до 50." });
      return;
    }
    if (!Number.isFinite(pricePerNight) || pricePerNight < 1 || pricePerNight > 100000 || !hasAtMostTwoDecimals(pricePerNight)) {
      this.setState({ error: "Вартість ночі: від 1 до 100000 грн (до 2 знаків після коми)." });
      return;
    }

    this.setState({ error: "" });
    const saved = await this.props.onRoomSubmit({
      number,
      category,
      capacity,
      floor,
      pricePerNight: Math.round(pricePerNight * 100) / 100,
      isAvailable
    });

    if (saved) {
      this.setState({
        number: "",
        category: "Стандарт",
        capacity: "2",
        floor: "1",
        pricePerNight: "",
        isAvailable: true,
        error: ""
      });
    }
  };

  render() {
    return (
      <form onSubmit={this.onSubmit} noValidate style={{ marginBottom: "20px" }}>
        <fieldset disabled={this.props.disabled} style={{ padding: "15px" }}>
          <legend><strong>Додати новий номер готелю</strong></legend>
          <div style={{ marginBottom: "10px" }}>
            <label htmlFor="number">Номер кімнати: </label>
            <input
              id="number"
              type="text"
              maxLength={10}
              value={this.state.number}
              onChange={(e) => this.setState({ number: e.target.value })}
              required
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label htmlFor="category">Категорія: </label>
            <select
              id="category"
              value={this.state.category}
              onChange={(e) => this.setState({ category: e.target.value })}
            >
              {ALLOWED_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label htmlFor="capacity">Місткість (1-8 осіб): </label>
            <input
              id="capacity"
              type="number"
              min="1"
              max="8"
              step="1"
              value={this.state.capacity}
              onChange={(e) => this.setState({ capacity: e.target.value })}
              required
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label htmlFor="floor">Поверх (0-50): </label>
            <input
              id="floor"
              type="number"
              min="0"
              max="50"
              step="1"
              value={this.state.floor}
              onChange={(e) => this.setState({ floor: e.target.value })}
              required
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label htmlFor="price">Вартість ночі (грн): </label>
            <input
              id="price"
              type="number"
              min="1"
              max="100000"
              step="0.01"
              value={this.state.pricePerNight}
              onChange={(e) => this.setState({ pricePerNight: e.target.value })}
              required
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label>
              <input
                type="checkbox"
                checked={this.state.isAvailable}
                onChange={(e) => this.setState({ isAvailable: e.target.checked })}
              />{" "}
              Доступний для бронювання
            </label>
          </div>

          <button type="submit">Зберегти</button>
        </fieldset>
        {this.state.error && <p role="alert" style={{ color: "red" }}>{this.state.error}</p>}
      </form>
    );
  }
}

export class RoomsList extends React.Component {
  state = {
    rooms: [],
    loading: true,
    busy: false,
    error: "",
    searchQuery: "",
    filterCategory: "",
    filterAvailable: "all",
    sortByPrice: "asc"
  };

  pending = false;

  componentDidMount() {
    this.loadData();
  }

  loadData = async () => {
    if (this.pending) return;
    this.pending = true;
    this.setState({ loading: true, error: "" });
    try {
      const rooms = await request("GET", this.props.apiUrl);
      if (!Array.isArray(rooms)) throw new Error("Очікувався список.");
      this.setState({ rooms });
    } catch (error) {
      this.setState({ error: error.message });
    } finally {
      this.pending = false;
      this.setState({ loading: false });
    }
  };

  onAddRoom = async (input) => {
    if (this.pending) return false;
    this.pending = true;
    this.setState({ busy: true, error: "" });
    try {
      const room = await request("POST", this.props.apiUrl, input);
      this.setState((s) => ({ rooms: [...s.rooms, room] }));
      return true;
    } catch (error) {
      this.setState({ error: error.message });
      return false;
    } finally {
      this.pending = false;
      this.setState({ busy: false });
    }
  };

  onRemoveRoom = async (room) => {
    if (this.pending || !window.confirm(`Видалити номер №${room.number}?`)) {
      return;
    }
    this.pending = true;
    this.setState({ busy: true, error: "" });
    try {
      const url = `${this.props.apiUrl}/${encodeURIComponent(room.id)}`;
      await request("DELETE", url);
      this.setState((s) => ({
        rooms: s.rooms.filter((r) => r.id !== room.id)
      }));
    } catch (error) {
      this.setState({ error: error.message });
    } finally {
      this.pending = false;
      this.setState({ busy: false });
    }
  };

  getFilteredRooms = () => {
    const { rooms, searchQuery, filterCategory, filterAvailable, sortByPrice } = this.state;
    const normalizedQuery = searchQuery.toLowerCase().trim();

    return rooms
      .filter((r) => {
        const matchesSearch = normalizedQuery
          ? String(r.number).toLowerCase().includes(normalizedQuery)
          : true;
        const matchesCategory = filterCategory ? r.category === filterCategory : true;
        const matchesAvailable =
          filterAvailable === "all"
            ? true
            : filterAvailable === "available"
              ? Boolean(r.isAvailable)
              : !r.isAvailable;
        return matchesSearch && matchesCategory && matchesAvailable;
      })
      .sort((a, b) =>
        sortByPrice === "asc"
          ? Number(a.pricePerNight) - Number(b.pricePerNight)
          : Number(b.pricePerNight) - Number(a.pricePerNight)
      );
  };

  render() {
    const { loading, busy, error } = this.state;
    const disabled = loading || busy;
    const filteredRooms = this.getFilteredRooms();

    const totalAvailableCapacity = filteredRooms
      .filter((r) => r.isAvailable)
      .reduce((sum, r) => sum + Number(r.capacity || 0), 0);

    return (
      <main style={{ padding: "20px", fontFamily: "Arial, sans-serif", maxWidth: "800px", margin: "0 auto" }}>
        <h1>Каталог готельних номерів (Варіант 4)</h1>
        <RoomForm disabled={disabled} onRoomSubmit={this.onAddRoom} />

        <hr style={{ margin: "20px 0" }} />
        <h2>Пошук та фільтрація</h2>
        <div style={{ display: "flex", gap: "10px", marginBottom: "15px", flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="Пошук за номером..."
            value={this.state.searchQuery}
            onChange={(e) => this.setState({ searchQuery: e.target.value })}
          />
          <select
            value={this.state.filterCategory}
            onChange={(e) => this.setState({ filterCategory: e.target.value })}
          >
            <option value="">Усі категорії</option>
            {ALLOWED_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select
            value={this.state.filterAvailable}
            onChange={(e) => this.setState({ filterAvailable: e.target.value })}
          >
            <option value="all">Усі номери</option>
            <option value="available">Тільки доступні</option>
            <option value="unavailable">Тільки зайняті</option>
          </select>
          <select
            value={this.state.sortByPrice}
            onChange={(e) => this.setState({ sortByPrice: e.target.value })}
          >
            <option value="asc">Ціна: за зростанням</option>
            <option value="desc">Ціна: за спаданням</option>
          </select>
        </div>

        <button onClick={this.loadData} disabled={disabled} style={{ marginBottom: "15px" }}>
          Оновити список
        </button>

        <div style={{ padding: "10px", background: "#f9f9f9", border: "1px solid #ddd", marginBottom: "15px" }}>
          <strong>Підсумки вибірки:</strong>
          <p>Кількість показаних кімнат: {filteredRooms.length}</p>
          <p>Сумарна місткість доступних серед них: {totalAvailableCapacity} осіб</p>
        </div>

        {loading && <p role="status">Завантаження...</p>}
        {busy && <p role="status">Виконується запит...</p>}
        {error && <p role="alert" style={{ color: "red" }}>{error}</p>}
        {!loading && !error && filteredRooms.length === 0 && <p>Список порожній.</p>}

        <ul style={{ listStyle: "none", padding: 0 }}>
          {filteredRooms.map((room) => (
            <Room
              key={room.id}
              room={room}
              disabled={disabled}
              onRemove={this.onRemoveRoom}
            />
          ))}
        </ul>
      </main>
    );
  }
}
EOF

# 5. Согласование прокси Vite с портом API http://localhost:5080
cat << 'EOF' > client/vite.config.js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "localhost",
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": "http://localhost:5080"
    }
  }
});
EOF

# 6. Обновление README.md
cat << 'EOF' > README.md
# Лабораторна робота №5 (Варіант 4: «Готель — номерний фонд»)

Клієнт-серверний веб-додаток для роботи з номерним фондом готелю: бекенд на ASP.NET Core Web API та клієнт на React + Vite.

## Архітектура та маршрутизація
- **Бекенд (`ReactApp/`)**: REST API за адресою `/api/rooms` (`GET`, `POST`, `DELETE /{id}`), зберігання початкового та поточного стану у пам'яті процесу (in-memory), валідація категорії з фіксованого переліку, діапазонів значень та точності ціни (до двох знаків після коми).
- **Фронтенд (`client/`)**: класові компоненти (`Room`, `RoomForm`, `RoomsList`), пошук за номером, фільтрація за категорією та доступністю, сортування за вартістю ночі та підсумки по видимій вибірці.
- **Проксі розробки**: Vite працює на `http://localhost:5173` і перенаправляє запити `/api` на `http://localhost:5080`.
- **Стан у пам'яті та часові пояси**: дані зберігаються в оперативній пам'яті сервера (після `F5` у браузері зберігаються до перезапуску процесу сервера, після рестарту сервера повертаються початкові 8 записів). Для цього варіанта використовуються цілочисельні/десяткові поля без часових зон; у разі використання `DateTimeOffset` у подібних задачах передається формат ISO 8601 зі зміщенням або `Z`.

## Запуск та перевірка

### Термінал 1 — Бекенд (з кореня проєкту)
```bash
dotnet restore ReactApp/ReactApp.csproj
dotnet run --project ReactApp --no-launch-profile --urls http://localhost:5080
```

### Термінал 2 — Фронтенд (із каталогу `client`)
```bash
cd client
npm ci
npm run dev
```

Відкрийте у браузері `http://localhost:5173`.

### Перевірка збірки та API
```bash
dotnet build ReactApp/ReactApp.csproj
cd client && npm run build
```

Приклади запитів до API (`http://localhost:5080/api/rooms`):
- `GET /api/rooms` -> `200 OK`
- `POST /api/rooms` з некоректною категорією або ціною -> `400 Bad Request`
- `POST /api/rooms` з існуючим номером -> `409 Conflict`
- `DELETE /api/rooms/unknown-id` -> `404 Not Found`
EOF

# 7. Проверка сборки бекенда и фронтенда
dotnet restore ReactApp/ReactApp.csproj
dotnet build ReactApp/ReactApp.csproj --no-restore
(cd client && npm run build)

# 8. Пересборка актуального файла lab5.md
mapfile -t FILES < <(
  find . \
    \( -path './.git' -o -path '*/node_modules' -o -path '*/bin' -o -path '*/obj' -o -path '*/dist' -o -path '*/.vs' -o -path '*/.idea' \) -prune \
    -o -type f ! -name 'lab5.md' ! -name 'package-lock.json' ! -name 'yarn.lock' ! -name 'pnpm-lock.yaml' -print \
  | sed 's|^\./||' | sort -u
)

{
  echo "# Контекст кодової бази: Лабораторна робота №5 (ReactApp-Lab5)"
  echo ""
  echo "**Дата генерації звіту:** $(date '+%Y-%m-%d %H:%M:%S')"
  echo "**Шлях до проєкту:** \`$PROJECT_DIR\`"
  echo ""
  echo "## 1. Структура файлів проєкту"
  echo ""
  echo '```text'
  printf '%s\n' "${FILES[@]}"
  echo '```'
  echo ""
  echo "## 2. Вміст файлів кодової бази"
  echo ""
  for f in "${FILES[@]}"; do
    [ -f "$f" ] || continue
    if grep -Iq . "$f" 2>/dev/null; then
      echo "### Файл: \`$f\`"
      echo ""
      echo '```text'
      cat "$f"
      echo ""
      echo '```'
      echo ""
    fi
  done
} > "$OUT_FILE"

echo "Готово! Обновлены исходники, проверена сборка и создан $OUT_FILE"
ls -lh "$OUT_FILE"

```

