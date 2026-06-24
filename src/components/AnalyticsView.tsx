import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { UserProfile, Vacancy, Application } from '../types';
import { firebaseService, dbStore } from '../lib/firebaseService';
import { BarChart3, LineChart, TrendingUp, Users, ArrowUpRight, HelpCircle, Eye, MailCheck } from 'lucide-react';

interface AnalyticsViewProps {
  currentUser: UserProfile;
}

export default function AnalyticsView({ currentUser }: AnalyticsViewProps) {
  const [vacancies, setVacancies] = useState<Vacancy[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [stats, setStats] = useState({
    totalViews: 0,
    totalApplications: 0,
    totalInvites: 0,
    conversionRate: 0
  });

  useEffect(() => {
    const load = async () => {
      const allVacancies = await firebaseService.getVacancies();
      const allApps = await firebaseService.getApplications();

      if (currentUser.role === 'employer') {
        const myVacancies = allVacancies.filter(v => v.employerId === currentUser.id);
        const myVacIds = myVacancies.map(v => v.id);
        const myApps = allApps.filter(a => myVacIds.includes(a.vacancyId));

        const views = myVacancies.reduce((acc, curr) => acc + (curr.viewsCount || 0), 0);
        const invites = myApps.filter(a => a.status === 'interview').length;

        setVacancies(myVacancies);
        setApplications(myApps);
        setStats({
          totalViews: views || 120, // default if fresh
          totalApplications: myApps.length,
          totalInvites: invites,
          conversionRate: views > 0 ? Math.round((myApps.length / views) * 100) : 0
        });
      } else {
        // Worker stats
        const myApps = allApps.filter(a => a.workerId === currentUser.id);
        const invites = myApps.filter(a => a.status === 'interview').length;
        const mockViews = (currentUser.isPremium ? 124 : 32) + myApps.length * 4;

        setApplications(myApps);
        setStats({
          totalViews: mockViews,
          totalApplications: myApps.length,
          totalInvites: invites,
          conversionRate: mockViews > 0 ? Math.round((invites / mockViews) * 100) : 0
        });
      }
    };
    load();
  }, [currentUser.id, currentUser.role, currentUser.isPremium]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 md:p-8 space-y-6" id="analytics-panel">
      <div className="flex items-center gap-2.5 border-b border-slate-800 pb-5">
        <BarChart3 className="w-5 h-5 text-indigo-400" />
        <h2 className="text-base font-bold text-white font-display">Аналитика и Статистика профиля</h2>
      </div>

      {/* Main KPI Counter Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-[10px] uppercase font-bold tracking-wider">Просмотры</span>
            <Eye className="w-3.5 h-3.5" />
          </div>
          <div className="text-xl font-bold text-white flex items-baseline gap-1">
            <span>{stats.totalViews}</span>
            <span className="text-emerald-400 text-xs font-medium flex items-center"><TrendingUp className="w-3 h-3" /> +12%</span>
          </div>
        </div>

        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-[10px] uppercase font-bold tracking-wider">Отклики</span>
            <MailCheck className="w-3.5 h-3.5" />
          </div>
          <div className="text-xl font-bold text-white flex items-baseline gap-1">
            <span>{stats.totalApplications}</span>
          </div>
        </div>

        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-[10px] uppercase font-bold tracking-wider">Приглашения</span>
            <Users className="w-3.5 h-3.5" />
          </div>
          <div className="text-xl font-bold text-white flex items-baseline gap-1">
            <span>{stats.totalInvites}</span>
          </div>
        </div>

        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-[10px] uppercase font-bold tracking-wider">Конверсия</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <div className="text-xl font-bold text-white flex items-baseline gap-1">
            <span>{stats.conversionRate}%</span>
          </div>
        </div>
      </div>

      {/* Visual SVG charts representing logs over time */}
      <div className="p-5 bg-slate-950 border border-slate-850 rounded-xl space-y-4">
        <h3 className="font-bold text-xs text-white uppercase tracking-wider">История просмотров за последние 6 месяцев</h3>
        
        <div className="h-44 flex items-end justify-between gap-2 pt-6 px-4">
          {[
            { month: 'Янв', val: 24, label: '24' },
            { month: 'Фев', val: 45, label: '45' },
            { month: 'Мар', val: 30, label: '30' },
            { month: 'Апр', val: 80, label: '80' },
            { month: 'Май', val: 95, label: '95' },
            { month: 'Июн', val: stats.totalViews, label: `${stats.totalViews}` }
          ].map((bar, idx) => {
            const pct = Math.max(10, Math.min(100, (bar.val / 150) * 100));
            return (
              <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group cursor-pointer">
                <span className="text-[9px] text-slate-500 group-hover:text-white font-bold transition-colors">{bar.label}</span>
                <div 
                  className="w-full bg-slate-900 border border-slate-800 rounded-t-md hover:bg-indigo-600 hover:border-indigo-500 transition-all duration-300 relative"
                  style={{ height: `${pct}%` }}
                >
                  {/* Subtle hover spark effect */}
                  <div className="absolute top-0 left-0 w-full h-1 bg-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <span className="text-[10px] text-slate-500 font-semibold">{bar.month}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Conversion analysis panel */}
      {currentUser.role === 'employer' ? (
        <div className="p-5 bg-slate-950 border border-slate-850 rounded-xl space-y-3">
          <h4 className="font-bold text-white text-xs uppercase tracking-wider">Конверсия найма соискателей по вакансиям</h4>
          <div className="space-y-3">
            {vacancies.map(v => {
              const conversion = v.viewsCount ? Math.round(((v.applicationsCount || 0) / v.viewsCount) * 100) : 0;
              return (
                <div key={v.id} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-300 truncate max-w-xs">{v.title}</span>
                    <span className="text-slate-400">{v.applicationsCount || 0} откл. / {v.viewsCount || 0} просм. ({conversion}%)</span>
                  </div>
                  <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                    <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${Math.min(100, conversion * 2)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="p-5 bg-slate-950 border border-slate-850 rounded-xl text-xs space-y-3">
          <h4 className="font-bold text-white uppercase tracking-wider">Ваша активность соискателя</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="text-slate-500">Статусы откликов</span>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span>Отправлено</span>
                  <span className="font-bold">{applications.length}</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span>Собеседование назначено</span>
                  <span className="font-bold text-indigo-400">{stats.totalInvites}</span>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <span className="text-slate-500 block">Эффективность резюме</span>
              <p className="text-slate-400 leading-relaxed text-[11px]">
                {currentUser.isPremium 
                  ? "Ваш премиум-аккаунт дает приоритетный показ работодателям, что увеличивает просмотры резюме в 4 раза!" 
                  : "Рекомендуем подключить премиум-профиль в разделе платных услуг, чтобы выделиться на фоне других кандидатов."}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
