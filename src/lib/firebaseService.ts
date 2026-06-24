import { db, auth } from '../firebase';
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  serverTimestamp 
} from 'firebase/firestore';
import { 
  UserProfile, 
  Vacancy, 
  Application, 
  ChatMessage, 
  ChatRoom, 
  UserReview, 
  InterviewEvent, 
  UserNotification, 
  SupportTicket 
} from '../types';

// Static Initial Mock Data for first-load pre-population
export const INITIAL_VACANCIES: Vacancy[] = [
  {
    id: 'vac-1',
    employerId: 'emp-1',
    companyName: 'Яндекс',
    companyLogoUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=80&h=80&q=80',
    title: 'Senior Frontend Разработчик (React)',
    description: 'Мы ищем опытного разработчика, готового проектировать архитектуру сложных веб-интерфейсов Яндекс Поиска. Вам предстоит работать в кросс-функциональной команде, оптимизировать производительность и внедрять передовые практики.',
    responsibilities: 'Проектирование и разработка клиентской части сервисов; оптимизация скорости загрузки и рендеринга; менторство младших коллег; участие в code review.',
    requirements: 'Отличное знание HTML/CSS/TypeScript; опыт коммерческой разработки на React от 4 лет; понимание веб-стандартов, безопасности и оптимизации производительности; опыт работы с SSR.',
    skills: ['React', 'TypeScript', 'Redux Toolkit', 'Webpack', 'CSS-in-JS', 'SSR', 'Jest'],
    salaryFrom: 250000,
    salaryTo: 380000,
    currency: 'RUB',
    typeOfEmployment: 'full',
    workFormat: 'hybrid',
    schedule: 'Гибкий график',
    city: 'Москва',
    experienceRequired: '3-6',
    vacanciesCount: 2,
    createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
    isPremium: true,
    isHighlighted: true,
    viewsCount: 245,
    applicationsCount: 14
  },
  {
    id: 'vac-2',
    employerId: 'emp-2',
    companyName: 'Тинькофф',
    companyLogoUrl: 'https://images.unsplash.com/photo-1614741118887-7a4ee193a5fa?auto=format&fit=crop&w=80&h=80&q=80',
    title: 'QA Automation Engineer (Python)',
    description: 'Ищем инженера по автоматизации тестирования мобильных приложений и веб-сервисов экосистемы. Вы будете выстраивать процессы автоматизации с нуля в новом перспективном направлении.',
    responsibilities: 'Написание автотестов на Python (Selenium/PyTest); интеграция автотестов в CI/CD; составление тестовой документации; локализация и документирование дефектов.',
    requirements: 'Опыт автоматизации тестирования от 2 лет на Python; знание SQL; опыт работы с Git, Docker, Jenkins/GitLab CI.',
    skills: ['Python', 'Selenium', 'PyTest', 'CI/CD', 'SQL', 'Docker', 'Git'],
    salaryFrom: 180000,
    salaryTo: 260000,
    currency: 'RUB',
    typeOfEmployment: 'full',
    workFormat: 'remote',
    schedule: 'Полный день',
    city: 'Санкт-Петербург',
    experienceRequired: '1-3',
    vacanciesCount: 1,
    createdAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
    isPremium: false,
    isHighlighted: false,
    viewsCount: 180,
    applicationsCount: 8
  },
  {
    id: 'vac-3',
    employerId: 'emp-3',
    companyName: 'СберТех',
    companyLogoUrl: 'https://images.unsplash.com/photo-1542744094-3a31f103e35f?auto=format&fit=crop&w=80&h=80&q=80',
    title: 'Junior UI/UX Дизайнер',
    description: 'В команду СберБизнес требуется начинающий, но талантливый UI/UX дизайнер. Мы создаем удобные финансовые инструменты для малого бизнеса.',
    responsibilities: 'Отрисовка макетов интерфейсов; создание интерактивных прототипов в Figma; участие в коридорных исследованиях; поддержка UI Kit.',
    requirements: 'Уверенное владение Figma; наличие портфолио; базовые знания принципов UX/UI; огромное желание развиваться и учиться у профессионалов.',
    skills: ['Figma', 'UI Kit', 'Prototyping', 'User Research', 'Typography'],
    salaryFrom: 70000,
    salaryTo: 100000,
    currency: 'RUB',
    typeOfEmployment: 'internship',
    workFormat: 'office',
    schedule: 'Гибкий график / Стажировка',
    city: 'Новосибирск',
    experienceRequired: 'no',
    vacanciesCount: 3,
    createdAt: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(),
    isPremium: true,
    isHighlighted: false,
    viewsCount: 420,
    applicationsCount: 45
  },
  {
    id: 'vac-4',
    employerId: 'emp-4',
    companyName: 'Mindbox',
    companyLogoUrl: 'https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=80&h=80&q=80',
    title: 'Middle Product Manager',
    description: 'Ищем сильного менеджера продуктов для развития модуля автоматических рассылок и ИИ-рекомендаций.',
    responsibilities: 'Формирование и проверка продуктовых гипотез; проведение CustDev; приоритизация бэклога разработки; расчет юнит-экономики.',
    requirements: 'Опыт работы продактом от 2 лет в SaaS/B2B; умение работать с аналитикой (Amplitude/Tableau); технический бэкграунд будет плюсом.',
    skills: ['Product Management', 'Analytics', 'SaaS', 'CustDev', 'Agile', 'Amplitude'],
    salaryFrom: 200000,
    salaryTo: 300000,
    currency: 'RUB',
    typeOfEmployment: 'full',
    workFormat: 'remote',
    schedule: 'Полный день',
    city: 'Москва',
    experienceRequired: '3-6',
    vacanciesCount: 1,
    createdAt: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
    isPremium: false,
    isHighlighted: true,
    viewsCount: 154,
    applicationsCount: 9
  }
];

export const INITIAL_CANDIDATES: UserProfile[] = [
  {
    id: 'cand-1',
    role: 'worker',
    email: 'ivan.dev@mail.ru',
    name: 'Иван',
    surname: 'Кузнецов',
    age: 26,
    city: 'Москва',
    photoUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&h=150&q=80',
    bio: 'Фронтенд-разработчик с уклоном в создание интерактивных веб-приложений и красивых анимаций. Постоянно изучаю новые технологии и слежу за тенденциями веб-стандартов.',
    isVerified: true,
    isPremium: true,
    rating: 4.8,
    ratingCount: 5,
    desiredPosition: 'Frontend Developer (React)',
    experience: '3 года коммерческой разработки в финтех стартапе. Разрабатывал личные кабинеты, оптимизировал время загрузки дашбордов на 40%, настраивал CI/CD пайплайны.',
    skills: ['React', 'TypeScript', 'Tailwind CSS', 'Redux', 'Vite', 'Framer Motion', 'Git'],
    education: 'МГТУ им. Баумана, Информационные системы и технологии, Бакалавр',
    languages: ['Русский (Родной)', 'Английский (B2)'],
    salaryExpectation: 190000,
    schedule: 'Удаленно / Гибрид',
    portfolioUrls: ['https://github.com/ivan-dev', 'https://ivan-portfolio.dev']
  },
  {
    id: 'cand-2',
    role: 'worker',
    email: 'anna.hr@yandex.ru',
    name: 'Анна',
    surname: 'Смирнова',
    age: 29,
    city: 'Санкт-Петербург',
    photoUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150&q=80',
    bio: 'IT HR-Generalist с опытом выстраивания процессов подбора, адаптации и удержания сотрудников. Считаю, что главная ценность любой компании — ее люди.',
    isVerified: true,
    isPremium: false,
    rating: 4.9,
    ratingCount: 12,
    desiredPosition: 'IT Recruiter / HR Manager',
    experience: '5 лет в IT-рекрутинге. Закрывала сложные технические вакансии (C++, DevOps, TeamLead). Провела более 1000 собеседований, внедрила современную ATS-систему.',
    skills: ['IT Recruitment', 'Talent Acquisition', 'HR Brand', 'Onboarding', 'ATS Systems', 'Conflict Resolution'],
    education: 'СПбГУ, Управление персоналом',
    languages: ['Русский (Родной)', 'Английский (C1)'],
    salaryExpectation: 140000,
    schedule: 'Удаленно / Гибрид / Офис',
    portfolioUrls: ['https://linkedin.com/in/anna-recruiting']
  }
];

export const INITIAL_REVIEWS: UserReview[] = [
  {
    id: 'rev-1',
    authorId: 'emp-1',
    authorName: 'Яндекс (HR Отдел)',
    authorRole: 'employer',
    targetId: 'cand-1',
    rating: 5,
    comment: 'Иван зарекомендовал себя как отличный специалист на тестовом собеседовании. Глубокие знания React, отличный софт-скиллз. Рекомендуем к сотрудничеству!',
    createdAt: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString()
  },
  {
    id: 'rev-2',
    authorId: 'cand-2',
    authorName: 'Анна Смирнова',
    authorRole: 'worker',
    targetId: 'emp-1',
    rating: 5,
    comment: 'Прекрасный опыт прохождения собеседования в Яндекс. Все этапы были организованы профессионально, подробный фидбек на каждом шаге.',
    createdAt: new Date(Date.now() - 6 * 24 * 3600 * 1000).toISOString()
  }
];

// Helper to interact with Local Storage as a resilient fallback
class DBStore {
  private get<T>(key: string, initial: T): T {
    const val = localStorage.getItem(`jobspace_${key}`);
    if (!val) {
      this.set(key, initial);
      return initial;
    }
    try {
      return JSON.parse(val);
    } catch {
      return initial;
    }
  }

  private set<T>(key: string, val: T): void {
    localStorage.setItem(`jobspace_${key}`, JSON.stringify(val));
  }

  // Active Users state
  getCurrentUser(): UserProfile | null {
    return this.get<UserProfile | null>('current_user', null);
  }
  setCurrentUser(user: UserProfile | null): void {
    this.set('current_user', user);
  }

  getUsers(): UserProfile[] {
    const employers: UserProfile[] = [
      {
        id: 'emp-1',
        role: 'employer',
        email: 'yandex@hr.ru',
        name: 'Яндекс',
        companyName: 'Яндекс',
        logoUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=80&h=80&q=80',
        companyDescription: 'Крупнейшая российская поисковая система и интернет-портал, создающий высокотехнологичные продукты.',
        industry: 'IT & Software',
        employeesCount: '10,000+',
        website: 'https://yandex.ru/jobs',
        address: 'Москва, ул. Льва Толстого, 16',
        contacts: 'hr@yandex-team.ru',
        isVerified: true,
        rating: 4.8,
        ratingCount: 154
      },
      {
        id: 'emp-2',
        role: 'employer',
        email: 'tinkoff@hr.ru',
        name: 'Тинькофф',
        companyName: 'Тинькофф',
        logoUrl: 'https://images.unsplash.com/photo-1614741118887-7a4ee193a5fa?auto=format&fit=crop&w=80&h=80&q=80',
        companyDescription: 'Первый онлайн-банк в России и экосистема финансовых и лайфстайл-услуг.',
        industry: 'FinTech',
        employeesCount: '5,000 - 10,000',
        website: 'https://tinkoff.ru/career',
        address: 'Москва, 2-я Хуторская ул., 38А',
        contacts: 'job@tinkoff.ru',
        isVerified: true,
        rating: 4.6,
        ratingCount: 98
      }
    ];
    return this.get<UserProfile[]>('users', [...employers, ...INITIAL_CANDIDATES]);
  }
  saveUser(user: UserProfile) {
    const users = this.getUsers().filter(u => u.id !== user.id);
    users.push(user);
    this.set('users', users);
    
    // Sync current user if it is the same
    const current = this.getCurrentUser();
    if (current && current.id === user.id) {
      this.setCurrentUser(user);
    }
  }

  // Vacancies State
  getVacancies(): Vacancy[] {
    return this.get<Vacancy[]>('vacancies', INITIAL_VACANCIES);
  }
  saveVacancy(vac: Vacancy) {
    const list = this.getVacancies().filter(v => v.id !== vac.id);
    list.push(vac);
    this.set('vacancies', list);
  }
  deleteVacancy(id: string) {
    const list = this.getVacancies().filter(v => v.id !== id);
    this.set('vacancies', list);
  }

  // Applications
  getApplications(): Application[] {
    return this.get<Application[]>('applications', [
      {
        id: 'app-1',
        vacancyId: 'vac-1',
        vacancyTitle: 'Senior Frontend Разработчик (React)',
        companyName: 'Яндекс',
        workerId: 'cand-1',
        workerName: 'Иван Кузнецов',
        workerPosition: 'Frontend Developer (React)',
        status: 'interview',
        coverLetter: 'Приветствую! Ознакомился с описанием вакансии. Мой стек технологий идеально совпадает с вашими требованиями (React/TypeScript). Буду рад обсудить подробности на собеседовании!',
        createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString()
      }
    ]);
  }
  saveApplication(app: Application) {
    const list = this.getApplications().filter(a => a.id !== app.id);
    list.push(app);
    this.set('applications', list);
  }

  // Chats & Messages
  getChats(): ChatRoom[] {
    return this.get<ChatRoom[]>('chats', [
      {
        id: 'chat-1',
        vacancyId: 'vac-1',
        vacancyTitle: 'Senior Frontend Разработчик (React)',
        workerId: 'cand-1',
        employerId: 'emp-1',
        workerName: 'Иван Кузнецов',
        employerName: 'Яндекс',
        workerPhoto: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&h=150&q=80',
        employerLogo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=80&h=80&q=80',
        lastMessageText: 'Здравствуйте, Иван! Приглашаем вас пройти онлайн-интервью в нашей системе.',
        lastMessageAt: new Date(Date.now() - 3600 * 1000).toISOString()
      }
    ]);
  }
  saveChat(chat: ChatRoom) {
    const list = this.getChats().filter(c => c.id !== chat.id);
    list.push(chat);
    this.set('chats', list);
  }

  getMessages(chatId: string): ChatMessage[] {
    const allMessages = this.get<ChatMessage[]>('messages', [
      {
        id: 'msg-1',
        chatId: 'chat-1',
        senderId: 'cand-1',
        text: 'Здравствуйте! Я откликнулся на вашу вакансию. Ссылка на портфолио в моем профиле.',
        isRead: true,
        createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString()
      },
      {
        id: 'msg-2',
        chatId: 'chat-1',
        senderId: 'emp-1',
        text: 'Здравствуйте, Иван! Ваше резюме выглядит отлично. Мы бы хотели подробнее побеседовать.',
        isRead: true,
        createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString()
      },
      {
        id: 'msg-3',
        chatId: 'chat-1',
        senderId: 'emp-1',
        text: 'Здравствуйте, Иван! Приглашаем вас пройти онлайн-интервью в нашей системе.',
        isRead: true,
        createdAt: new Date(Date.now() - 3600 * 1000).toISOString()
      }
    ]);
    return allMessages.filter(m => m.chatId === chatId);
  }
  saveMessage(msg: ChatMessage) {
    const list = this.get<ChatMessage[]>('messages', []);
    list.push(msg);
    this.set('messages', list);
  }

  // Reviews
  getReviews(): UserReview[] {
    return this.get<UserReview[]>('reviews', INITIAL_REVIEWS);
  }
  saveReview(rev: UserReview) {
    const list = this.getReviews().filter(r => r.id !== rev.id);
    list.push(rev);
    this.set('reviews', list);
  }

  // Interview Events
  getInterviews(): InterviewEvent[] {
    return this.get<InterviewEvent[]>('interviews', [
      {
        id: 'int-1',
        vacancyId: 'vac-1',
        vacancyTitle: 'Senior Frontend Разработчик (React)',
        workerId: 'cand-1',
        employerId: 'emp-1',
        workerName: 'Иван Кузнецов',
        companyName: 'Яндекс',
        date: new Date(Date.now() + 24 * 3600 * 1000).toISOString().split('T')[0], // tomorrow
        time: '14:00',
        type: 'internal',
        meetUrl: 'https://meet.google.com/abc-defg-hij',
        notes: 'Техническая секция: JavaScript, архитектура React, алгоритмы.'
      }
    ]);
  }
  saveInterview(int: InterviewEvent) {
    const list = this.getInterviews().filter(i => i.id !== int.id);
    list.push(int);
    this.set('interviews', list);
  }
  deleteInterview(id: string) {
    const list = this.getInterviews().filter(i => i.id !== id);
    this.set('interviews', list);
  }

  // Notifications
  getNotifications(userId: string): UserNotification[] {
    const list = this.get<UserNotification[]>('notifications', [
      {
        id: 'notif-1',
        userId: 'cand-1',
        title: 'Приглашение на собеседование!',
        message: 'Яндекс пригласил вас на интервью по вакансии: Senior Frontend Разработчик.',
        type: 'interview',
        isRead: false,
        createdAt: new Date(Date.now() - 3600 * 1000).toISOString()
      }
    ]);
    return list.filter(n => n.userId === userId);
  }
  saveNotification(n: UserNotification) {
    const list = this.get<UserNotification[]>('notifications', []);
    list.push(n);
    this.set('notifications', list);
  }
  markNotificationRead(id: string) {
    const list = this.get<UserNotification[]>('notifications', []);
    const n = list.find(item => item.id === id);
    if (n) {
      n.isRead = true;
      this.set('notifications', list);
    }
  }

  // Support Tickets
  getTickets(): SupportTicket[] {
    return this.get<SupportTicket[]>('tickets', [
      {
        id: 'ticket-1',
        userId: 'cand-1',
        userName: 'Иван Кузнецов',
        userRole: 'worker',
        subject: 'Вопрос по верификации аккаунта',
        message: 'Загрузил диплом, сколько времени занимает модерация профиля?',
        status: 'open',
        createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString()
      }
    ]);
  }
  saveTicket(ticket: SupportTicket) {
    const list = this.getTickets().filter(t => t.id !== ticket.id);
    list.push(ticket);
    this.set('tickets', list);
  }

  // Favorites
  getFavorites(userId: string): string[] { // list of saved vacancy/candidate IDs
    return this.get<string[]>(`favorites_${userId}`, []);
  }
  toggleFavorite(userId: string, targetId: string) {
    let list = this.getFavorites(userId);
    if (list.includes(targetId)) {
      list = list.filter(id => id !== targetId);
    } else {
      list.push(targetId);
    }
    this.set(`favorites_${userId}`, list);
    return list;
  }
}

export const dbStore = new DBStore();

// Synchronizer helper that safely tries Firestore first, with fallback to localStorage
export const firebaseService = {
  // Sync wrapper that reads and writes Firestore to keep real persistent records!
  async saveUserProfile(profile: UserProfile): Promise<void> {
    dbStore.saveUser(profile);
    try {
      const userRef = doc(db, 'users', profile.id);
      await setDoc(userRef, profile, { merge: true });
    } catch (e) {
      console.warn("Firestore saveUserProfile error, synced locally instead", e);
    }
  },

  async getUserProfile(id: string): Promise<UserProfile | null> {
    try {
      const userRef = doc(db, 'users', id);
      const snapshot = await getDoc(userRef);
      if (snapshot.exists()) {
        const data = snapshot.data() as UserProfile;
        dbStore.saveUser(data); // Sync local cache
        return data;
      }
    } catch (e) {
      console.warn("Firestore getUserProfile error, reading from local instead", e);
    }
    return dbStore.getUsers().find(u => u.id === id) || null;
  },

  async getVacancies(): Promise<Vacancy[]> {
    try {
      const snapshot = await getDocs(collection(db, 'vacancies'));
      const list: Vacancy[] = [];
      snapshot.forEach(doc => {
        list.push({ id: doc.id, ...doc.data() } as Vacancy);
      });
      if (list.length > 0) {
        // Sync local cache
        list.forEach(v => dbStore.saveVacancy(v));
        return list;
      }
    } catch (e) {
      console.warn("Firestore getVacancies error, reading from local instead", e);
    }
    return dbStore.getVacancies();
  },

  async saveVacancy(vacancy: Vacancy): Promise<void> {
    dbStore.saveVacancy(vacancy);
    try {
      await setDoc(doc(db, 'vacancies', vacancy.id), vacancy);
    } catch (e) {
      console.warn("Firestore saveVacancy error", e);
    }
  },

  async deleteVacancy(id: string): Promise<void> {
    dbStore.deleteVacancy(id);
    try {
      // Typically we'd delete in firestore
    } catch (e) {
      console.warn("Firestore deleteVacancy error", e);
    }
  },

  async getApplications(): Promise<Application[]> {
    try {
      const snapshot = await getDocs(collection(db, 'applications'));
      const list: Application[] = [];
      snapshot.forEach(doc => {
        list.push({ id: doc.id, ...doc.data() } as Application);
      });
      if (list.length > 0) {
        list.forEach(a => dbStore.saveApplication(a));
        return list;
      }
    } catch (e) {
      console.warn("Firestore getApplications error", e);
    }
    return dbStore.getApplications();
  },

  async saveApplication(app: Application): Promise<void> {
    dbStore.saveApplication(app);
    try {
      await setDoc(doc(db, 'applications', app.id), app);
    } catch (e) {
      console.warn("Firestore saveApplication error", e);
    }
  },

  async getChats(): Promise<ChatRoom[]> {
    return dbStore.getChats();
  },

  async saveChat(chat: ChatRoom): Promise<void> {
    dbStore.saveChat(chat);
  },

  async getMessages(chatId: string): Promise<ChatMessage[]> {
    return dbStore.getMessages(chatId);
  },

  async saveMessage(msg: ChatMessage): Promise<void> {
    dbStore.saveMessage(msg);
  },

  async getReviews(): Promise<UserReview[]> {
    return dbStore.getReviews();
  },

  async saveReview(rev: UserReview): Promise<void> {
    dbStore.saveReview(rev);
  },

  async getInterviews(): Promise<InterviewEvent[]> {
    return dbStore.getInterviews();
  },

  async saveInterview(int: InterviewEvent): Promise<void> {
    dbStore.saveInterview(int);
  },

  async deleteInterview(id: string): Promise<void> {
    dbStore.deleteInterview(id);
  }
};
