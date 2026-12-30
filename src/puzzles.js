// Terminal tapmacaları. task: i18n açarı. accepts[0]: oyunçuya göstərilən əmr, qalanları testlər üçün.
export const norm = s => s.trim().replace(/\s+/g, ' ');
const m = (...res) => s => res.some(r => r.test(norm(s)));

export const STAGES = [
  {
    log: ['$ ./deploy.sh', 'bash: ./deploy.sh: Permission denied'],
    task: 'task.run',
    hint: 'chmod +_ deploy.sh',
    ok: m(/^(sudo )?chmod ([ua]|ug|ugo)?\+(x|rx|rwx) (\.\/)?deploy\.sh$/, /^(sudo )?chmod 0?7[0-7][0-7] (\.\/)?deploy\.sh$/),
    accepts: ['chmod +x deploy.sh', 'chmod 755 ./deploy.sh', 'chmod u+x deploy.sh'],
  },
  {
    log: ['$ git status', 'Changes not staged for commit:', '        modified:   main.c'],
    task: 'task.add',
    hint: 'git ___ main.c',
    ok: m(/^git (add|stage) (\.|-A|--all|\*|(\.\/)?main\.c)$/),
    accepts: ['git add main.c', 'git add .', 'git add -A'],
  },
  {
    log: ['$ git branch', '* main', '$ # the checker is watching "main"'],
    task: 'task.branch',
    hint: 'git checkout -_ escape',
    ok: m(/^git checkout -b escape$/, /^git switch (-c|--create) escape$/),
    accepts: ['git checkout -b escape', 'git switch -c escape'],
  },
  {
    log: ['$ ls -l green_check', '---------- 1 root holberton 0 Dec 30 23:55 green_check'],
    task: 'task.read',
    hint: 'chmod +_ green_check',
    ok: m(/^(sudo )?chmod ([ua]|ug|ugo)?\+(r|rw|rx|rwx) (\.\/)?green_check$/, /^(sudo )?chmod 0?[4-7][0-7][0-7] (\.\/)?green_check$/),
    accepts: ['chmod +r green_check', 'chmod 644 green_check'],
  },
];
export const isPush = s => /^git push (-u |--set-upstream )?origin main$/.test(norm(s));
