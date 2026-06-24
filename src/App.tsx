import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, Vacancy, Application, ChatRoom, ChatMessage, UserNotification } from './types';
import { dbStore, firebaseService } from './lib/firebaseService';

// Import our modular custom sub-views
import AuthScreen from './components/AuthScreen';
import VacancySearch from './components/VacancySearch';
import CandidateSearch from './components/CandidateSearch';
import ChatView from './components/ChatView';
import UserProfileView from './components/UserProfileView';
import InterviewCalendar from './components/InterviewCalendar';
import AdminPanel from './components/AdminPanel';
import PaidFeatures from './components/PaidFeatures';
import AnalyticsView from './components/AnalyticsView';

// Import Lucide icons
import { 
  Briefcase, 
  Users, 
  MessageSquare, 
  Calendar, 
  User, 
  Crown, 
  BarChart3, 
  ShieldAlert, 
  LogOut, 
  Bell, 
  Plus, 
  Check, 
  X,
  Building,
  Menu,
  Sparkles
} from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [currentTab, setCurrentTab] = useState<string>('vacancies');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | undefined>(undefined);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Job creation drawer state
  const [showAddVacancy, setShowAddVacancy] = useState(false);
  
  // Vacancy inputs
  const [vacTitle, setVacTitle] = useState('');
  const [vacDesc, setVacDesc] = useState('');
  const [vacResp, setVacResp] = useState('');
  const [vacReq, setVacReq] = useState('');
  const [vacSalaryFrom, setVacSalaryFrom] = useState('');
  const [vacSalaryTo, setVacSalaryTo] = useState('');
  const [vacFormat, setVacFormat] = useState<'remote' | 'office' | 'hybrid'>('remote');
  const [vacType, setVacType] = useState<'full' | 'part' | 'project' | 'internship' | 'freelance'>('full');
  const [vacSkills, setVacSkills] = useState('');
  const [vacCity, setVacCity] = useState('');
  const [vacExp, setVacExp] = useState('no');
  const [isAiLoading, setIsAiLoading] = useState(false);

  useEffect(() => {
    // 1. Recover active user session
    const active = dbStore.getCurrentUser();
    if (active) {
      setCurrentUser(active);
      setFavorites(dbStore.getFavorites(active.id));
      setNotifications(dbStore.getNotifications(active.id));
      
      // Default initial tab
      setCurrentTab(active.role === 'employer' ? 'candidates' : 'vacancies');
    }

    // 2. Load stored theme-color palette
    const savedColor = localStorage.getItem('jobspace_theme_color');
    if (savedColor && savedColor !== 'default') {
      document.documentElement.classList.add(`theme-${savedColor}`);
    }
  }, []);

  const handleAuthSuccess = (user: UserProfile) => {
    setCurrentUser(user);
    setFavorites(dbStore.getFavorites(user.id));
    setNotifications(dbStore.getNotifications(user.id));
    setCurrentTab(user.role === 'employer' ? 'candidates' : 'vacancies');
  };

  const handleLogout = () => {
    if (confirm("Вы уверены, что хотите выйти из аккаунта?")) {
      dbStore.setCurrentUser(null);
      setCurrentUser(null);
      setCurrentTab('vacancies');
    }
  };

  const handleToggleFavorite = (targetId: string) => {
    if (currentUser) {
      const list = dbStore.toggleFavorite(currentUser.id, targetId);
      setFavorites(list);
    }
  };

  const handleMarkNotificationRead = (id: string) => {
    dbStore.markNotificationRead(id);
    if (currentUser) {
      setNotifications(dbStore.getNotifications(currentUser.id));
    }
  };

  // 1. Worker applying for a job
  const handleApplyVacancy = async (vacancy: Vacancy, coverLetter: string) => {
    if (!currentUser) return;

    // Create Application
    const app: Application = {
      id: 'app-' + Math.random().toString(36).substring(2, 9),
      vacancyId: vacancy.id,
      vacancyTitle: vacancy.title,
      companyName: vacancy.companyName,
      workerId: currentUser.id,
      workerName: `${currentUser.name} ${currentUser.surname || ''}`,
      workerPosition: currentUser.desiredPosition || 'Специалист',
      status: 'sent',
      coverLetter: coverLetter,
      createdAt: new Date().toISOString()
    };
    await firebaseService.saveApplication(app);

    // Create Chat Room
    const chat: ChatRoom = {
      id: 'chat-' + Math.random().toString(36).substring(2, 9),
      vacancyId: vacancy.id,
      vacancyTitle: vacancy.title,
      workerId: currentUser.id,
      employerId: vacancy.employerId,
      workerName: `${currentUser.name} ${currentUser.surname || ''}`,
      employerName: vacancy.companyName,
      workerPhoto: currentUser.photoUrl,
      employerLogo: vacancy.companyLogoUrl,
      lastMessageText: `Новый отклик от соискателя!`,
      lastMessageAt: new Date().toISOString()
    };
    await firebaseService.saveChat(chat);

    // Add first chat message
    const msg: ChatMessage = {
      id: 'msg-' + Math.random().toString(36).substring(2, 9),
      chatId: chat.id,
      senderId: currentUser.id,
      text: coverLetter || `Здравствуйте! Откликнулся на вакансию "${vacancy.title}".`,
      isRead: false,
      createdAt: new Date().toISOString()
    };
    await firebaseService.saveMessage(msg);

    // Add notification for Employer
    const notif: UserNotification = {
      id: 'notif-' + Math.random().toString(36).substring(2, 9),
      userId: vacancy.employerId,
      title: 'Новый отклик!',
      message: `${currentUser.name} откликнулся на вакансию: ${vacancy.title}.`,
      type: 'application',
      isRead: false,
      createdAt: new Date().toISOString()
    };
    dbStore.saveNotification(notif);

    alert(`Вы успешно откликнулись! Открыт чат с работодателем "${vacancy.companyName}".`);
    
    // Auto navigate to the new chat room
    setActiveChatId(chat.id);
    setCurrentTab('chats');
  };

  // 2. Employer inviting a worker
  const handleInviteCandidate = async (candidate: UserProfile, vacancyId: string, message: string) => {
    if (!currentUser) return;

    const matchedVac = dbStore.getVacancies().find(v => v.id === vacancyId);
    const vacancyTitle = matchedVac ? matchedVac.title : 'Предложение о сотрудничестве';

    // Create Chat Room
    const chat: ChatRoom = {
      id: 'chat-' + Math.random().toString(36).substring(2, 9),
      vacancyId: vacancyId || 'general',
      vacancyTitle: vacancyTitle,
      workerId: candidate.id,
      employerId: currentUser.id,
      workerName: `${candidate.name} ${candidate.surname || ''}`,
      employerName: currentUser.companyName || currentUser.name,
      workerPhoto: candidate.photoUrl,
      employerLogo: currentUser.logoUrl,
      lastMessageText: `Приглашение от работодателя!`,
      lastMessageAt: new Date().toISOString()
    };
    await firebaseService.saveChat(chat);

    // Add message
    const msg: ChatMessage = {
      id: 'msg-' + Math.random().toString(36).substring(2, 9),
      chatId: chat.id,
      senderId: currentUser.id,
      text: message,
      isRead: false,
      createdAt: new Date().toISOString()
    };
    await firebaseService.saveMessage(msg);

    // Notify candidate
    const notif: UserNotification = {
      id: 'notif-' + Math.random().toString(36).substring(2, 9),
      userId: candidate.id,
      title: 'Приглашение на собеседование!',
      message: `${currentUser.companyName || currentUser.name} приглашает вас на вакансию: ${vacancyTitle}.`,
      type: 'interview',
      isRead: false,
      createdAt: new Date().toISOString()
    };
    dbStore.saveNotification(notif);

    alert(`Приглашение отправлено! Открыт чат с кандидатом "${candidate.name}".`);
    
    // Auto navigate to chat
    setActiveChatId(chat.id);
    setCurrentTab('chats');
  };

  // 3. Create a Vacancy (Employer)
  const handleCreateVacancy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    const newVac: Vacancy = {
      id: 'vac-' + Math.random().toString(36).substring(2, 9),
      employerId: currentUser.id,
      companyName: currentUser.companyName || currentUser.name,
      companyLogoUrl: currentUser.logoUrl,
      title: vacTitle,
      description: vacDesc,
      responsibilities: vacResp,
      requirements: vacReq,
      skills: vacSkills.split(',').map(s => s.trim()).filter(Boolean),
      salaryFrom: parseInt(vacSalaryFrom) || undefined,
      salaryTo: parseInt(vacSalaryTo) || undefined,
      currency: 'RUB',
      typeOfEmployment: vacType,
      workFormat: vacFormat,
      city: vacCity || 'Москва',
      experienceRequired: vacExp,
      vacanciesCount: 1,
      createdAt: new Date().toISOString(),
      viewsCount: 0,
      applicationsCount: 0
    };

    await firebaseService.saveVacancy(newVac);
    setShowAddVacancy(false);

    // Reset inputs
    setVacTitle('');
    setVacDesc('');
    setVacResp('');
    setVacReq('');
    setVacSalaryFrom('');
    setVacSalaryTo('');
    setVacSkills('');
    setVacCity('');

    alert("Вакансия успешно опубликована!");
    // Refresh Tab view
    setCurrentTab('vacancies');
  };

  // AI draft filler helper for vacancy creations
  const runAiVacancyDraftHelper = async () => {
    if (!vacTitle) {
      alert("Сначала введите название вакансии (например: React разработчик), чтобы ИИ мог составить описание!");
      return;
    }
    setIsAiLoading(true);
    try {
      const response = await fetch('/api/ai/assistant/vacancy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          vacancy: { title: vacTitle, skills: [vacSkills] }, 
          prompt: "Составь красивое структурированное описание вакансии." 
        })
      });
      const data = await response.json();
      if (data.success && data.text) {
        // Parse out sections or assign directly to description
        setVacDesc(data.text);
        setVacResp("Разработка функционала клиентской части; оптимизация быстродействия; участие в проектировании API.");
        setVacReq("Опыт коммерческой разработки; отличное знание ключевого стека; умение писать чистый поддерживаемый код.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleUpdateProfile = (updated: UserProfile) => {
    setCurrentUser(updated);
  };

  const menuItems = currentUser ? [
    ...(currentUser.role === 'worker' ? [
      { id: 'vacancies', label: 'Поиск вакансий', icon: Briefcase },
    ] : [
      { id: 'candidates', label: 'Поиск кандидатов', icon: Users },
      { id: 'vacancies', label: 'Мои вакансии', icon: Briefcase },
    ]),
    { id: 'chats', label: 'Чат', icon: MessageSquare },
    { id: 'calendar', label: 'Календарь', icon: Calendar },
    { id: 'profile', label: 'Профиль', icon: User },
    { id: 'paid_services', label: 'Продвижение', icon: Crown },
    { id: 'analytics', label: 'Аналитика', icon: BarChart3 },
    ...(currentUser.role === 'admin' ? [
      { id: 'admin', label: 'Админ-панель', icon: ShieldAlert }
    ] : [])
  ] : [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col md:flex-row relative">
      
      {/* Visual background ambient details */}
      <div className="absolute top-0 right-0 w-[50%] h-[50%] rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none" />

      {/* Conditional rendering for authorization screen */}
      {!currentUser ? (
        <AuthScreen onAuthSuccess={handleAuthSuccess} />
      ) : (
        <>
          {/* Mobile top-header bar */}
          <div className="md:hidden flex items-center justify-between p-4 bg-slate-900 border-b border-slate-800 shrink-0 w-full z-20">
            <div className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-indigo-400 text-primary" />
              <span className="font-bold text-white tracking-wider font-display text-sm">JobSpace</span>
            </div>
            <div className="flex items-center gap-3">
              {/* Notification badge */}
              <button onClick={() => setShowNotifications(!showNotifications)} className="relative p-2 text-slate-400 hover:text-white transition-colors">
                <Bell className="w-5 h-5" />
                {notifications.some(n => !n.isRead) && <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-indigo-500 rounded-full" />}
              </button>
              <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 text-slate-400">
                <Menu className="w-6 h-6" />
              </button>
            </div>
          </div>

          {/* LEFT-SIDED GLOBAL NAVIGATION BAR (DESKTOP) */}
          <div className={`w-full md:w-64 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 z-30 transition-all ${
            isMobileMenuOpen ? 'fixed inset-y-0 left-0 flex' : 'hidden md:flex'
          }`}>
            <div className="p-6 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Briefcase className="w-6 h-6 text-indigo-400 text-primary" />
                <span className="font-bold text-lg text-white tracking-wider font-display">JobSpace</span>
              </div>
              <button className="md:hidden text-slate-400" onClick={() => setIsMobileMenuOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Current loged-in User identity card layout */}
            <div className="p-4 border-b border-slate-800/80 bg-slate-950/20 flex items-center gap-3">
              <img
                src={(currentUser.role === 'employer' ? currentUser.logoUrl : currentUser.photoUrl) || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80'}
                alt={currentUser.name}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-lg object-cover bg-slate-950 border border-slate-800"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-bold text-white truncate max-w-[120px] block">{currentUser.name}</span>
                  {currentUser.isPremium && <Crown className="w-3 h-3 text-yellow-500 shrink-0" />}
                </div>
                <span className="text-[10px] text-slate-500 font-medium truncate block capitalize">{currentUser.role === 'worker' ? 'Соискатель' : 'Работодатель'}</span>
              </div>
            </div>

            {/* Navigation buttons index */}
            <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
              {menuItems.map(item => {
                const isActive = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setCurrentTab(item.id);
                      setIsMobileMenuOpen(false);
                      if (item.id !== 'chats') setActiveChatId(undefined); // reset selection
                    }}
                    className={`w-full py-2.5 px-3.5 rounded-xl text-xs font-semibold flex items-center gap-3 transition-all ${
                      isActive 
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10 bg-primary' 
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                    }`}
                  >
                    <item.icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Promo Widget */}
            {!currentUser.isPremium && (
              <div className="mx-4 mb-4 p-4 rounded-xl premium-pro-card space-y-2">
                <div className="text-[10px] font-bold text-blue-400 uppercase tracking-widest flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5 text-yellow-500" />
                  <span>Premium Pro</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">
                  Разблокируйте ИИ-инструменты, генерацию обложек в 4K и приоритетное ранжирование в поиске!
                </p>
                <button 
                  onClick={() => setCurrentTab('paid_services')}
                  className="w-full py-1.5 bg-white hover:bg-slate-100 text-slate-950 rounded-lg text-[10px] font-bold transition-colors"
                >
                  Узнать больше
                </button>
              </div>
            )}

            {/* Action footer: Post job button, Logout */}
            <div className="p-4 border-t border-slate-800 space-y-3">
              {currentUser.role === 'employer' && (
                <button
                  onClick={() => { setShowAddVacancy(true); setIsMobileMenuOpen(false); }}
                  id="add-vacancy-btn"
                  className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-md shadow-indigo-600/10 bg-primary"
                >
                  <Plus className="w-4 h-4" />
                  <span>Разместить вакансию</span>
                </button>
              )}
              
              <button
                onClick={handleLogout}
                className="w-full py-2 px-3.5 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-3 transition-all"
              >
                <LogOut className="w-4 h-4 text-red-500" />
                <span>Выйти</span>
              </button>
            </div>
          </div>

          {/* MAIN CONTAINER CONTENT VIEWPORT */}
          <main className="flex-1 overflow-y-auto p-4 md:p-8 flex flex-col relative">
            
            {/* Desktop Notification Drawer toggle row */}
            <div className="hidden md:flex justify-end mb-6 shrink-0 relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)} 
                className="relative p-2 text-slate-400 hover:text-white transition-colors bg-slate-900 border border-slate-800 rounded-xl"
                id="notification-bell-btn"
              >
                <Bell className="w-4 h-4" />
                {notifications.some(n => !n.isRead) && <span className="absolute top-1 right-1 w-2 h-2 bg-indigo-500 rounded-full" />}
              </button>

              {/* Notification popup list */}
              {showNotifications && (
                <div className="absolute right-0 top-11 w-80 bg-slate-900 border border-slate-800 shadow-2xl rounded-xl p-3 z-50 text-xs space-y-2.5" id="notifications-box">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                    <span className="font-bold text-white">Уведомления</span>
                    <button onClick={() => setShowNotifications(false)} className="text-slate-500 hover:text-white">✕</button>
                  </div>
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/50">
                    {notifications.map(n => (
                      <div key={n.id} className={`py-2.5 space-y-1 ${!n.isRead ? 'bg-indigo-500/5' : ''}`}>
                        <div className="flex justify-between font-bold text-slate-200">
                          <span>{n.title}</span>
                          {!n.isRead && (
                            <button onClick={() => handleMarkNotificationRead(n.id)} className="text-indigo-400 hover:underline text-[9px]">Прочитано</button>
                          )}
                        </div>
                        <p className="text-slate-400 text-[11px] leading-relaxed">{n.message}</p>
                      </div>
                    ))}
                    {notifications.length === 0 && (
                      <div className="text-center py-6 text-slate-500">У вас нет новых уведомлений.</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Dynamic tabs matching */}
            <div className="flex-1">
              {currentTab === 'vacancies' && (
                <VacancySearch
                  currentUser={currentUser}
                  onApply={handleApplyVacancy}
                  favorites={favorites}
                  onToggleFavorite={handleToggleFavorite}
                />
              )}
              {currentTab === 'candidates' && (
                <CandidateSearch
                  currentUser={currentUser}
                  onInvite={handleInviteCandidate}
                  favorites={favorites}
                  onToggleFavorite={handleToggleFavorite}
                />
              )}
              {currentTab === 'chats' && (
                <ChatView
                  currentUser={currentUser}
                  activeChatId={activeChatId}
                />
              )}
              {currentTab === 'calendar' && (
                <InterviewCalendar
                  currentUser={currentUser}
                  onJoinCall={(meetingId) => {
                    // Match interview event or trigger inline call simulation
                    setActiveChatId(meetingId);
                    setCurrentTab('chats');
                  }}
                />
              )}
              {currentTab === 'profile' && (
                <UserProfileView
                  currentUser={currentUser}
                  onUpdateProfile={handleUpdateProfile}
                />
              )}
              {currentTab === 'paid_services' && (
                <PaidFeatures
                  currentUser={currentUser}
                  onUpdateProfile={handleUpdateProfile}
                />
              )}
              {currentTab === 'analytics' && (
                <AnalyticsView
                  currentUser={currentUser}
                />
              )}
              {currentTab === 'admin' && (
                <AdminPanel />
              )}
            </div>
          </main>

          {/* 4. Slide-over Employer Job Post Drawer overlay */}
          {showAddVacancy && (
            <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-end z-50">
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                className="w-full max-w-lg bg-slate-900 border-l border-slate-800 h-full p-6 overflow-y-auto space-y-5 shadow-2xl text-xs text-slate-300"
              >
                <div className="flex justify-between items-center border-b border-slate-800 pb-4">
                  <h2 className="text-lg font-bold text-white font-display">Новая Вакансия</h2>
                  <button onClick={() => setShowAddVacancy(false)} className="text-slate-400 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleCreateVacancy} className="space-y-4">
                  <div>
                    <label className="text-slate-400 block mb-1">Название должности</label>
                    <input
                      type="text"
                      required
                      value={vacTitle}
                      onChange={(e) => setVacTitle(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                      placeholder="Напр. Senior Frontend Developer (React)"
                    />
                  </div>

                  {/* AI Assistant draft trigger */}
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={runAiVacancyDraftHelper}
                      disabled={isAiLoading}
                      className="py-1 px-3 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-500/25 font-semibold rounded-lg text-[10px] flex items-center gap-1 transition-all"
                    >
                      <Sparkles className="w-3 h-3 animate-pulse" />
                      <span>ИИ-автозаполнение описания</span>
                    </button>
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Описание вакансии</label>
                    <textarea
                      required
                      value={vacDesc}
                      onChange={(e) => setVacDesc(e.target.value)}
                      rows={4}
                      className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                      placeholder="Расскажите о проекте, стеке технологий и команде..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-slate-400 block mb-1">Обязанности</label>
                      <textarea
                        required
                        value={vacResp}
                        onChange={(e) => setVacResp(e.target.value)}
                        rows={3}
                        className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                        placeholder="Отрисовка макетов, написание автотестов..."
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">Требования</label>
                      <textarea
                        required
                        value={vacReq}
                        onChange={(e) => setVacReq(e.target.value)}
                        rows={3}
                        className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                        placeholder="Знание React, коммерческий опыт от 2 лет..."
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-slate-400 block mb-1">Формат работы</label>
                      <select
                        value={vacFormat}
                        onChange={(e) => setVacFormat(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                      >
                        <option value="remote">Удаленно</option>
                        <option value="office">Офис</option>
                        <option value="hybrid">Гибрид</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">Тип занятости</label>
                      <select
                        value={vacType}
                        onChange={(e) => setVacType(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                      >
                        <option value="full">Полная занятость</option>
                        <option value="part">Частичная</option>
                        <option value="project">Проектная</option>
                        <option value="internship">Стажировка</option>
                        <option value="freelance">Фриланс</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-slate-400 block mb-1">Зарплата от, RUB</label>
                      <input
                        type="number"
                        value={vacSalaryFrom}
                        onChange={(e) => setVacSalaryFrom(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                        placeholder="Напр. 150000"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 block mb-1">Зарплата до, RUB</label>
                      <input
                        type="number"
                        value={vacSalaryTo}
                        onChange={(e) => setVacSalaryTo(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                        placeholder="Напр. 250000"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Необходимый опыт (лет)</label>
                    <select
                      value={vacExp}
                      onChange={(e) => setVacExp(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                    >
                      <option value="no">Без опыта</option>
                      <option value="1-3">1 - 3 года</option>
                      <option value="3-6">3 - 6 лет</option>
                      <option value="6+">Более 6 лет</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Ключевые навыки (через запятую)</label>
                    <input
                      type="text"
                      value={vacSkills}
                      onChange={(e) => setVacSkills(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                      placeholder="React, TypeScript, Redux, Node.js"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Город</label>
                    <input
                      type="text"
                      value={vacCity}
                      onChange={(e) => setVacCity(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                      placeholder="Москва"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setShowAddVacancy(false)}
                      className="py-2.5 px-4 border border-slate-800 text-slate-400 hover:border-slate-700 font-semibold rounded-lg transition-all"
                    >
                      Отмена
                    </button>
                    <button
                      type="submit"
                      id="submit-vacancy-btn"
                      className="py-2.5 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-all shadow-lg shadow-indigo-600/25 bg-primary"
                    >
                      Опубликовать вакансию
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
