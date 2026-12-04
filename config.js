window.CONFIG = {

  // Картинка роли в профиле: поле img у роли.
  // Если img не указан — берётся ROLE_IMG_DIR + id роли + ".png" (например assets/roles/r1.png).
  // Если файла нет — показывается голова Стива.
  ROLE_IMG_DIR: "assets/roles/",

  // Если проверка ника не смогла его подтвердить (не найден или сервисы не ответили), показывается кнопка
  // «Мой ник верный — продолжить». В админке такие роли помечаются «ник не проверен». false — убрать кнопку.
  ALLOW_UNVERIFIED: false,

  // Поиск ников, которые не заходили на серверы с Geyser.
  // Без ключа сайт ищет через бесплатные сервисы, но у них неполные базы и лимиты Xbox, поэтому часть настоящих ников они не находят.
  // Надёжный способ — свой бесплатный ключ OpenXBL (150 проверок в час): xbl.io → Get Started Free → войти через Microsoft →
  // скопировать API Key и вставить между кавычками. Ключ увидит любой, кто откроет сайт, поэтому бери его от отдельного
  // (не основного) аккаунта Microsoft.
  XBL_KEY: "f2206283-d177-4227-81d3-d8f179d71671",

  CITIES: [
    {
      id: "city1",
      name: "Бравл Таун",
      roles: [
        { id: "r1", name: "Классическая Шелли", img: "assets/roles/r1.png" },
        { id: "r2", name: "Эль Примо", img: "assets/roles/r2.png" },
        { id: "r3", name: "Алый рикошет", img: "assets/roles/r3.png" },
        { id: "r4", name: "Спайк", img: "assets/roles/r4.png" },
        { id: "r5", name: "Булл", img: "assets/roles/r5.png" },
        { id: "r6", name: "Ураганный Эдгар", img: "assets/roles/r6.png" },
        { id: "r7", name: "Поко", img: "assets/roles/r7.png" },
        { id: "r8", name: "Сэм", img: "assets/roles/r8.png" },
        { id: "r9", name: "Бэлль", img: "assets/roles/r9.png" },
        { id: "r10", name: "Джесси", img: "assets/roles/r10.png" },
        { id: "r11", name: "Роза", img: "assets/roles/r11.png" },
        { id: "r12", name: "Мортис", img: "assets/roles/r12.png" }
      ]
    },
    {
      id: "city2",
      name: "???",
      roles: []
    }
  ],

  ADMIN_IDS: [7965067916],

  DB_URL: "https://roles-7a904-default-rtdb.firebaseio.com"
};
