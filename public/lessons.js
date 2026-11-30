export const sourceUrl = 'https://www.aldpro.ru/professional/Windows_vs_Linux/windows_vs_linux.html'

export const modules = [
  {
    title: 'Диски и пути',
    cards: [
      {
        id: 'hosts',
        title: 'Один файл, два пути',
        description: 'В Windows путь к hosts начинается с буквы диска. В Linux он начинается с / — корня общего дерева каталогов.',
        clip: 'paths',
      },
      {
        id: 'root',
        title: 'Откуда начинается путь?',
        description: 'Путь, который начинается с /, можно открыть из любого каталога. В /etc/hosts папка etc находится прямо в корне, а hosts лежит внутри неё.',
        example: [['Корень', '/'], ['Каталог', '/etc'], ['Файл', '/etc/hosts']],
      },
      {
        id: 'mount',
        title: 'Как диск становится папкой',
        description: 'Отдельный диск можно смонтировать в /home. Для пользователя путь к домашним каталогам останется прежним, хотя данные будут лежать на другом диске.',
        example: [['Файловая система диска', '/dev/sdb1'], ['Точка монтирования', '/home'], ['Путь к файлам', '/home/anna']],
      },
    ],
  },
  {
    title: 'Файлы программ',
    cards: [
      {
        id: 'programs',
        title: 'Где искать файлы программ?',
        description: 'В Windows программы часто лежат в Program Files. В Linux системные пакеты обычно раскладывают файлы по назначению: отдельно команды, настройки и изменяемые данные.',
        clip: 'programs',
      },
      {
        id: 'config',
        title: 'Настройки живут в /etc',
        description: 'В /etc обычно хранятся системные настройки. Например, /etc/ssh/sshd_config содержит настройки службы SSH, а команда ssh обычно находится в /usr/bin.',
        example: [['Настройки службы', '/etc/ssh/sshd_config'], ['Команда клиента', '/usr/bin/ssh']],
      },
      {
        id: 'var',
        title: '/var меняется со временем',
        description: 'Журналы и кэш меняются в процессе работы. Для них часто используют /var/log и /var/cache. Команды, которые ты запускаешь из терминала, часто лежат в /usr/bin.',
        example: [['Журналы', '/var/log'], ['Кэш', '/var/cache'], ['Команды', '/usr/bin']],
      },
    ],
  },
]
