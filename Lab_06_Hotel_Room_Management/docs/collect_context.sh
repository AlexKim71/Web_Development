#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_FILE="$PROJECT_ROOT/docs/project_context.md"
mkdir -p "$(dirname "$OUT_FILE")"

IGNORE_DIRS=(
  "node_modules"
  ".angular"
  "bin"
  "obj"
  "dist"
  ".git"
  ".vs"
  ".idea"
)

IGNORE_EXTS=(
  "png" "jpg" "jpeg" "gif" "webp" "ico" "pdf" "docx" "doc"
  "zip" "7z" "tar" "gz" "exe" "dll" "pdb" "woff" "woff2" "ttf"
)

should_ignore_path() {
  local rel="$1"
  IFS='/' read -ra parts <<< "$rel"
  for part in "${parts[@]}"; do
    for dir in "${IGNORE_DIRS[@]}"; do
      if [[ "$part" == "$dir" ]]; then
        return 0
      fi
    done
  done
  return 1
}

has_ignored_ext() {
  local file="$1"
  local lower="${file,,}"
  for ext in "${IGNORE_EXTS[@]}"; do
    if [[ "$lower" == *."$ext" ]]; then
      return 0
    fi
  done
  return 1
}

get_lang() {
  local file="$1"
  local lower="${file,,}"
  case "$lower" in
    *.cs) echo "csharp" ;;
    *.csproj|*.sln|*.slnx|*.xml|*.http) echo "xml" ;;
    *.json) echo "json" ;;
    *.ts) echo "ts" ;;
    *.html) echo "html" ;;
    *.css) echo "css" ;;
    *.js) echo "js" ;;
    *.ps1) echo "powershell" ;;
    *.sh) echo "bash" ;;
    *.md) echo "markdown" ;;
    *.gitignore) echo "gitignore" ;;
    *) echo "" ;;
  esac
}

{
  echo "# Контекст проекта: Lab_06_Hotel_Room_Management"
  echo ""
  echo "- **Дата генерации:** $(date '+%Y-%m-%d %H:%M:%S %Z')"
  echo "- **Корневой каталог:** \`$PROJECT_ROOT\`"
  echo ""
  echo "## 1. Архитектура и дерево файлов"
  echo ""
  echo '```text'
  find "$PROJECT_ROOT" -mindepth 1 | sort | while IFS= read -r abs_path; do
    rel_path="${abs_path#"$PROJECT_ROOT"/}"
    if should_ignore_path "$rel_path"; then
      continue
    fi
    if [[ -d "$abs_path" ]]; then
      echo "$rel_path/"
    else
      echo "$rel_path"
    fi
  done
  echo '```'
  echo ""
  echo "## 2. Содержимое файлов"
  echo ""

  find "$PROJECT_ROOT" -type f | sort | while IFS= read -r abs_path; do
    rel_path="${abs_path#"$PROJECT_ROOT"/}"
    if [[ "$abs_path" == "$OUT_FILE" ]]; then
      continue
    fi
    if should_ignore_path "$rel_path"; then
      continue
    fi
    if has_ignored_ext "$rel_path"; then
      echo "### \`$rel_path\`"
      echo ""
      echo "_Бинарный или исключённый по расширению файл пропущен._"
      echo ""
      continue
    fi
    if ! grep -Iq . "$abs_path" 2>/dev/null; then
      echo "### \`$rel_path\`"
      echo ""
      echo "_Бинарный файл пропущен._"
      echo ""
      continue
    fi

    lang="$(get_lang "$rel_path")"
    line_count="$(wc -l < "$abs_path" | tr -d ' ')"

    echo "### \`$rel_path\`"
    echo ""
    echo "- **Строк:** $line_count"
    echo ""
    echo "\`\`\`${lang}"
    cat "$abs_path"
    echo ""
    echo "\`\`\`"
    echo ""
  done
} > "$OUT_FILE"

echo "Контекст сохранён в: $OUT_FILE"
