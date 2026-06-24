import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { UserProfile, Vacancy, UserReview, SupportTicket } from '../types';
import { dbStore, firebaseService } from '../lib/firebaseService';
import { 
  ShieldAlert, 
  Users, 
  Trash2, 
  UserMinus, 
  UserCheck, 
  FileCheck, 
  MessageSquareOff, 
  BarChart3, 
  Settings, 
  Lock, 
  Unlock,
  AlertTriangle,
  Flame
} from 'lucide-react';

export default function AdminPanel() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [vacancies, setVacancies] = useState<Vacancy[]>([]);
  const [reviews, setReviews] = useState<UserReview[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'users' | 'vacancies' | 'reviews' | 'tickets' | 'stats'>('users');

  useEffect(() => {
    // Read all elements
    setUsers(dbStore.getUsers());
    const loadVacancies = async () => {
      const vList = await firebaseService.getVacancies();
      setVacancies(vList);
    };
    loadVacancies();
    setReviews(dbStore.getReviews());
    setTickets(dbStore.getTickets());
  }, []);

  const handleToggleBlockUser = (userId: string) => {
    if (blockedUserIds.includes(userId)) {
      setBlockedUserIds(prev => prev.filter(id => id !== userId));
      alert("Пользователь успешно разблокирован!");
    } else {
      setBlockedUserIds(prev => [...prev, userId]);
      alert("Пользователь успешно заблокирован и ограничен в доступе!");
    }
  };

  const handleDeleteVacancy = async (id: string) => {
    if (confirm("Вы уверены, что хотите удалить эту вакансию как мошенническую или нарушающую правила?")) {
      await firebaseService.deleteVacancy(id);
      setVacancies(prev => prev.filter(v => v.id !== id));
      alert("Вакансия успешно удалена!");
    }
  };

  const handleDeleteReview = (id: string) => {
    if (confirm("Вы уверены, что хотите удалить этот отзыв?")) {
      const all = dbStore.getReviews().filter(r => r.id !== id);
      localStorage.setItem('jobspace_reviews', JSON.stringify(all));
      setReviews(all);
      alert("Отзыв удален из системы!");
    }
  };

  const handleResolveTicket = (id: string) => {
    const list = tickets.map(t => {
      if (t.id === id) return { ...t, status: 'resolved' as const };
      return t;
    });
    localStorage.setItem('jobspace_tickets', JSON.stringify(list));
    setTickets(list);
    alert("Жалоба/запрос отмечена как решенная!");
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-xs text-slate-300" id="admin-workspace">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-5 mb-6">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="w-5 h-5 text-indigo-400" />
          <h2 className="text-base font-bold text-white font-display">Панель администратора / Модератора</h2>
        </div>
        
        {/* Navigation buttons */}
        <div className="flex flex-wrap gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
          {[
            { id: 'users', label: 'Пользователи', icon: Users },
            { id: 'vacancies', label: 'Вакансии', icon: Flame },
            { id: 'reviews', label: 'Отзывы', icon: MessageSquareOff },
            { id: 'tickets', label: 'Жалобы', icon: AlertTriangle },
            { id: 'stats', label: 'Статистика', icon: BarChart3 }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-1.5 px-3 rounded-md font-semibold flex items-center gap-1.5 transition-all ${
                activeTab === tab.id 
                  ? 'bg-indigo-600 text-white' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Users Moderation tab */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-white">Список зарегистрированных аккаунтов</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse border border-slate-800/80 rounded-xl overflow-hidden">
              <thead>
                <tr className="bg-slate-950 text-slate-400">
                  <th className="p-3 border-b border-slate-800">Пользователь</th>
                  <th className="p-3 border-b border-slate-800">Email</th>
                  <th className="p-3 border-b border-slate-800">Роль</th>
                  <th className="p-3 border-b border-slate-800">Город</th>
                  <th className="p-3 border-b border-slate-800">Статус аккаунта</th>
                  <th className="p-3 border-b border-slate-800 text-right">Действие</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 bg-slate-900/40">
                {users.map(u => {
                  const isBlocked = blockedUserIds.includes(u.id);
                  return (
                    <tr key={u.id} className="hover:bg-slate-800/20">
                      <td className="p-3 font-semibold text-white">{u.name} {u.surname || ''}</td>
                      <td className="p-3 text-slate-400">{u.email}</td>
                      <td className="p-3 uppercase font-bold text-[10px] text-indigo-400">{u.role === 'worker' ? 'Соискатель' : 'Работодатель'}</td>
                      <td className="p-3 text-slate-400">{u.city || 'Москва'}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${isBlocked ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-400'}`}>
                          {isBlocked ? 'Заблокирован' : 'Активен'}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => handleToggleBlockUser(u.id)}
                          className={`p-1.5 rounded-lg border transition-all ${
                            isBlocked 
                              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20' 
                              : 'bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20'
                          }`}
                        >
                          {isBlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Vacancies moderations tab */}
      {activeTab === 'vacancies' && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-white">Размещенные вакансии компании</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {vacancies.map(v => (
              <div key={v.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex justify-between items-start gap-4">
                <div>
                  <h4 className="font-bold text-white">{v.title}</h4>
                  <span className="text-slate-500 block text-[10px] mt-0.5">{v.companyName} • {v.city}</span>
                  <p className="text-slate-400 mt-2 line-clamp-2">{v.description}</p>
                </div>
                <button
                  onClick={() => handleDeleteVacancy(v.id)}
                  className="p-2 bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 rounded-lg shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reviews tab */}
      {activeTab === 'reviews' && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-white">Модерация отзывов соискателей и компаний</h3>
          <div className="space-y-3">
            {reviews.map(r => (
              <div key={r.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex justify-between items-start gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{r.authorName}</span>
                    <span className="px-1.5 py-0.5 bg-slate-900 rounded text-[9px] font-semibold text-indigo-400 uppercase">{r.authorRole}</span>
                    <span className="text-amber-400 font-bold">★ {r.rating}</span>
                  </div>
                  <p className="text-slate-300 mt-1">{r.comment}</p>
                  <span className="text-[10px] text-slate-500 block">Дата: {new Date(r.createdAt).toLocaleDateString('ru-RU')}</span>
                </div>
                <button
                  onClick={() => handleDeleteReview(r.id)}
                  className="p-2 bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 rounded-lg shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Flagged Support tickets tab */}
      {activeTab === 'tickets' && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-white">Жалобы, обращения и тикеты</h3>
          <div className="space-y-3">
            {tickets.map(t => (
              <div key={t.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-bold text-white text-sm">{t.subject}</span>
                    <span className="text-slate-500 block text-[10px] mt-0.5">Отправитель: {t.userName} ({t.userRole})</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${t.status === 'open' ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-400'}`}>
                    {t.status === 'open' ? 'Открыт' : 'Решен'}
                  </span>
                </div>
                <p className="text-slate-300 leading-relaxed bg-slate-900/50 p-2.5 rounded-lg border border-slate-800/40">
                  {t.message}
                </p>
                {t.status === 'open' && (
                  <div className="flex justify-end pt-1">
                    <button
                      onClick={() => handleResolveTicket(t.id)}
                      className="py-1 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-[10px] transition-all bg-primary"
                    >
                      Решить проблему
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Global statistics tab */}
      {activeTab === 'stats' && (
        <div className="space-y-6">
          <h3 className="text-sm font-bold text-white">Глобальные показатели платформы</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-center space-y-1">
              <span className="text-slate-500 text-[10px] uppercase tracking-wider block font-semibold">Всего соискателей</span>
              <span className="text-2xl font-bold text-indigo-400">1,480</span>
            </div>
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-center space-y-1">
              <span className="text-slate-500 text-[10px] uppercase tracking-wider block font-semibold">Активных компаний</span>
              <span className="text-2xl font-bold text-emerald-400">324</span>
            </div>
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-center space-y-1">
              <span className="text-slate-500 text-[10px] uppercase tracking-wider block font-semibold">Опубликовано вакансий</span>
              <span className="text-2xl font-bold text-amber-400">542</span>
            </div>
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-center space-y-1">
              <span className="text-slate-500 text-[10px] uppercase tracking-wider block font-semibold">Проведено интервью</span>
              <span className="text-2xl font-bold text-rose-400">128</span>
            </div>
          </div>

          <div className="p-5 bg-slate-950 border border-slate-800 rounded-xl">
            <h4 className="font-bold text-white mb-3">Конверсия найма соискателей</h4>
            <div className="h-6 bg-slate-900 border border-slate-850 rounded-full overflow-hidden flex">
              <div className="bg-indigo-600 h-full flex items-center justify-center text-[10px] text-white font-bold" style={{ width: '45%' }}>
                Отклики (45%)
              </div>
              <div className="bg-amber-500 h-full flex items-center justify-center text-[10px] text-white font-bold" style={{ width: '35%' }}>
                Собеседования (35%)
              </div>
              <div className="bg-emerald-500 h-full flex items-center justify-center text-[10px] text-white font-bold" style={{ width: '20%' }}>
                Офферы (20%)
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
