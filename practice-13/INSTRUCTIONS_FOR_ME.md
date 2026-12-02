# Инструкция для Ануара (Твоя папка `practice-13/`)

Эта папка остаётся у тебя в проекте (`practice-13/`), а изменения кода для **Issue #1** уже внесены в `src/lib/booking.ts`, `src/App.tsx` и `src/lib/booking.test.ts` и проверены всеми автотестами (`86/86` Vitest + `15/15` Edge).

## Что уже готово у тебя:
- `src/lib/booking.ts` — улучшено сообщение при `duration > 120`: `"Booking cannot exceed 120 minutes (requested <N> minutes)."`
- `src/App.tsx` — улучшена подсказка длительности: `"— exceeds the 120-minute limit by <N - 120> min."`
- `src/lib/booking.test.ts` — обновлен `T07` и добавлены тесты `T38–T39` (`0`, `120`, `121`, `135` минут + overlap, blocked, adjacent, deepFreeze).
- `practice-13/ISSUES_AND_TRIAGE.md` — готовые тексты для **Issue #1** и **Issue #2** на GitHub.
- `practice-13/PR_DESCRIPTION.md` — готовое описание для твоего **Pull Request #1**.
- `practice-13/REPORT_AND_EVIDENCE_MATRIX.md` — итоговый отчёт, таблица тестов, матрица доказательств и рефлексия.
- `practice-13/SUBMISSION_EMAIL.txt` — готовый шаблон письма преподавателю (`b.azimkhanov@kbtu.kz`).
- `practice-13/evidence/` — реальные логи всех тестов (`baseline-test.txt`, `final-test.txt`, `final-typecheck.txt`, `final-lint.txt`, `final-edge.txt`, `final-build.txt`) и скриншоты **До** (`before-validation-message.png`) и **После** (`after-validation-message.png`).

---

## Пошаговые команды для тебя (5 минут):

### Шаг 1. Добавь напарника в Collaborators на GitHub
Открой `https://github.com/ibrashov/software_engineering/settings/access` → **Add people** → введи GitHub-ник напарника, чтобы он мог пушить ветку и делать Approve PR.

### Шаг 2. Создай Issue #1 и Issue #2 на GitHub
Открой `https://github.com/ibrashov/software_engineering/issues`:
1. Скопируй текст **Issue #1** из `practice-13/ISSUES_AND_TRIAGE.md` → назначь (Assignee) **себя**, поставь лейблы `enhancement` / `bug`.
2. Скопируй текст **Issue #2** из `practice-13/ISSUES_AND_TRIAGE.md` → назначь (Assignee) **напарника**, поставь лейбл `testing`.
3. Сделай скриншот списка Issues (для сдачи!).

### Шаг 3. Создай ветку `fix/duration-feedback`, закоммить и запушь (НЕ в `main`!)
```powershell
git checkout -b fix/duration-feedback
git add src/lib/booking.ts src/App.tsx src/lib/booking.test.ts practice-13/
git commit -m "fix(validation): clarify >120-min duration feedback and add tests (#1)"
git push -u origin fix/duration-feedback
```

### Шаг 4. Открой Pull Request #1 на GitHub
1. Перейди на GitHub → нажми **Compare & pull request** для ветки `fix/duration-feedback` → `main`.
2. Вставь описание из `practice-13/PR_DESCRIPTION.md` и прикрепи скриншоты `practice-13/evidence/before-validation-message.png` и `practice-13/evidence/after-validation-message.png`.
3. Справа в **Reviewers** выбери напарника (сам не аппрувь!).

### Шаг 5. Передай папку `practice-13-partner` напарнику
Отправь напарнику папку `practice-13-partner` (например в Telegram). Внутри неё лежит файл `INSTRUCTIONS_FOR_PARTNER.md` — напарник склонирует репозиторий, скопирует свои файлы, сделает свой коммит + пуш, оставит 2 комментария и **Approve** в твоём PR.

### Шаг 6. Ответь на комментарии и сделай Merge (Task #09)
1. В PR на GitHub ответь на 2 комментария напарника (готовые ответы уже написаны в `REVIEW_AND_AGENT_PLAN.md`).
2. После его **Approve** нажми **Merge pull request** (и смержи ветку/PR напарника).
3. Сделай скриншоты:
   - Переписка и **Approved** в Pull Request
   - Закрытые Issues #1 и #2
   - История коммитов (`git log --oneline -n 5`)
4. Впиши финальный хеш коммита и имя/ID напарника в `practice-13/REPORT_AND_EVIDENCE_MATRIX.md` и отправь письмо по шаблону `practice-13/SUBMISSION_EMAIL.txt`!
