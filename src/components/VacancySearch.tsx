import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Vacancy, UserProfile, Application } from '../types';
import { firebaseService, dbStore } from '../lib/firebaseService';
import { 
  Search, 
  MapPin, 
  DollarSign, 
  Briefcase, 
  Layers, 
  Star, 
  ArrowUpDown, 
  Compass, 
  Sparkles, 
  CheckCircle,
  FileText,
  Clock,
  ThumbsUp
} from 'lucide-react';

interface VacancySearchProps {
  currentUser: UserProfile;
  onApply: (vacancy: Vacancy, coverLetter: string) => void;
  favorites: string[];
  onToggleFavorite: (targetId: string) => void;
}

export default function VacancySearch({ currentUser, onApply, favorites, onToggleFavorite }: VacancySearchProps) {
  const [vacancies, setVacancies] = useState<Vacancy[]>([]);
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [formatFilter, setFormatFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [minSalary, setMinSalary] = useState('');
  const [experienceFilter, setExperienceFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'date' | 'salary_desc' | 'salary_asc'>('date');
  const [aiRecommendations, setAiRecommendations] = useState<Record<string, { score: number, reasons: string[] }>>({});
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [selectedVacancy, setSelectedVacancy] = useState<Vacancy | null>(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [hasAppliedMap, setHasAppliedMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // Load initial vacancies
    const load = async () => {
      const list = await firebaseService.getVacancies();
      setVacancies(list);

      // Check current apps
      const apps = await firebaseService.getApplications();
      const mapped: Record<string, boolean> = {};
      apps.forEach((a: Application) => {
        if (a.workerId === currentUser.id) {
          mapped[a.vacancyId] = true;
        }
      });
      setHasAppliedMap(mapped);
    };
    load();
  }, [currentUser.id]);

  // Request AI Match Scores for all vacancies
  const handleGetAiRecommendations = async () => {
    setIsAiLoading(true);
    try {
      const response = await fetch('/api/ai/recommend-vacancies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: currentUser, vacancies })
      });
      const data = await response.json();
      if (data.success && data.recommendations) {
        const mapped: Record<string, { score: number, reasons: string[] }> = {};
        data.recommendations.forEach((item: any) => {
          mapped[item.vacancyId] = {
            score: item.score,
            reasons: item.reasons
          };
        });
        setAiRecommendations(mapped);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleApplyClick = (vacancy: Vacancy) => {
    setSelectedVacancy(vacancy);
    setCoverLetter(`Здравствуйте!\n\nМеня заинтересовала вакансия "${vacancy.title}". Буду рад обсудить возможности сотрудничества.\n\nС уважением, ${currentUser.name} ${currentUser.surname || ''}`);
  };

  const submitApplication = () => {
    if (selectedVacancy) {
      onApply(selectedVacancy, coverLetter);
      setHasAppliedMap(prev => ({ ...prev, [selectedVacancy.id]: true }));
      setSelectedVacancy(null);
    }
  };

  // Filter and Sort Vacancies
  const filteredVacancies = vacancies.filter(v => {
    if (search && !v.title.toLowerCase().includes(search.toLowerCase()) && !v.companyName.toLowerCase().includes(search.toLowerCase())) return false;
    if (cityFilter && !v.city.toLowerCase().includes(cityFilter.toLowerCase())) return false;
    if (formatFilter !== 'all' && v.workFormat !== formatFilter) return false;
    if (typeFilter !== 'all' && v.typeOfEmployment !== typeFilter) return false;
    if (minSalary && v.salaryTo && v.salaryTo < parseInt(minSalary)) return false;
    if (experienceFilter !== 'all' && v.experienceRequired !== experienceFilter) return false;
    return true;
  }).sort((a, b) => {
    if (sortBy === 'salary_desc') {
      return (b.salaryTo || 0) - (a.salaryTo || 0);
    }
    if (sortBy === 'salary_asc') {
      return (a.salaryTo || 0) - (b.salaryTo || 0);
    }
    // Date sorting (most recent first)
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <div className="space-y-6">
      {/* Search and Quick Filters Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-md" id="vacancy-search-container">
        <div className="flex flex-col md:flex-row gap-4 mb-4">
          <div className="flex-1 relative">
            <Search className="w-5 h-5 text-slate-500 absolute left-3 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg pl-10 pr-4 py-3 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
              placeholder="Поиск вакансий по должности, компании или навыкам..."
            />
          </div>
          <div className="w-full md:w-48 relative">
            <MapPin className="w-5 h-5 text-slate-500 absolute left-3 top-3.5" />
            <input
              type="text"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg pl-10 pr-4 py-3 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
              placeholder="Город..."
            />
          </div>
          <button
            onClick={handleGetAiRecommendations}
            disabled={isAiLoading}
            id="ai-match-btn"
            className="py-3 px-5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 border border-indigo-500/30 font-medium rounded-lg text-sm flex items-center justify-center gap-2 transition-all shrink-0"
          >
            <Sparkles className={`w-4 h-4 ${isAiLoading ? 'animate-spin' : ''}`} />
            <span>AI Мэтчинг</span>
          </button>
        </div>

        {/* Detailed Filters Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-800/60">
          <div>
            <label className="text-slate-500 text-[10px] uppercase tracking-wider block mb-1">Формат работы</label>
            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
            >
              <option value="all">Все форматы</option>
              <option value="remote">Удаленно</option>
              <option value="office">Офис</option>
              <option value="hybrid">Гибрид</option>
            </select>
          </div>

          <div>
            <label className="text-slate-500 text-[10px] uppercase tracking-wider block mb-1">Занятость</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
            >
              <option value="all">Все типы</option>
              <option value="full">Полная занятость</option>
              <option value="part">Частичная</option>
              <option value="project">Проектная</option>
              <option value="internship">Стажировка</option>
              <option value="freelance">Фриланс</option>
            </select>
          </div>

          <div>
            <label className="text-slate-500 text-[10px] uppercase tracking-wider block mb-1">Опыт работы</label>
            <select
              value={experienceFilter}
              onChange={(e) => setExperienceFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
            >
              <option value="all">Любой опыт</option>
              <option value="no">Без опыта</option>
              <option value="1-3">1 - 3 года</option>
              <option value="3-6">3 - 6 лет</option>
              <option value="6+">Более 6 лет</option>
            </select>
          </div>

          <div>
            <label className="text-slate-500 text-[10px] uppercase tracking-wider block mb-1">Зарплата от, RUB</label>
            <input
              type="number"
              value={minSalary}
              onChange={(e) => setMinSalary(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
              placeholder="Сумма..."
            />
          </div>
        </div>

        {/* Sorting Controller */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-800/60">
          <span className="text-xs text-slate-400">Найдено вакансий: <span className="text-white font-semibold">{filteredVacancies.length}</span></span>
          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-xs text-slate-300 outline-none cursor-pointer"
            >
              <option value="date" className="bg-slate-950">Сначала новые</option>
              <option value="salary_desc" className="bg-slate-950">Зарплата: по убыванию</option>
              <option value="salary_asc" className="bg-slate-950">Зарплата: по возрастанию</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Vacancies List */}
      <div className="space-y-4">
        {filteredVacancies.map((vacancy) => {
          const hasApplied = hasAppliedMap[vacancy.id];
          const isFav = favorites.includes(vacancy.id);
          const aiMatch = aiRecommendations[vacancy.id];

          return (
            <motion.div
              key={vacancy.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-6 bg-slate-900 rounded-xl border transition-all ${
                vacancy.isHighlighted 
                  ? 'border-indigo-500/40 shadow-md shadow-indigo-600/5' 
                  : 'border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex gap-4">
                  {/* Company Logo */}
                  <img
                    src={vacancy.companyLogoUrl || 'https://images.unsplash.com/photo-1549923333-f1aaec4398e2?auto=format&fit=crop&w=80&h=80&q=80'}
                    alt={vacancy.companyName}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-950 border border-slate-800"
                  />
                  <div>
                    {/* Job Title and Badge */}
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-white tracking-tight hover:text-indigo-400 transition-colors cursor-pointer">
                        {vacancy.title}
                      </h3>
                      {vacancy.isPremium && (
                        <span className="px-2 py-0.5 bg-yellow-500/10 text-yellow-500 text-[10px] font-semibold tracking-wider uppercase rounded-md border border-yellow-500/20">
                          Премиум
                        </span>
                      )}
                    </div>

                    <p className="text-slate-400 text-sm mt-0.5 font-medium">{vacancy.companyName}</p>
                    
                    {/* Meta Indicators */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 mt-2.5">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {vacancy.city}
                      </span>
                      <span className="flex items-center gap-1 uppercase">
                        <Briefcase className="w-3.5 h-3.5" />
                        {vacancy.workFormat}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {vacancy.typeOfEmployment === 'full' ? 'Полная занятость' : 
                         vacancy.typeOfEmployment === 'part' ? 'Частичная занятость' : 
                         vacancy.typeOfEmployment === 'project' ? 'Проектная работа' : 
                         vacancy.typeOfEmployment === 'internship' ? 'Стажировка' : 'Фриланс'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5" />
                        Опыт: {vacancy.experienceRequired === 'no' ? 'без опыта' : `${vacancy.experienceRequired} года`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Salary display and actions */}
                <div className="text-right">
                  <div className="text-emerald-400 font-semibold text-lg flex items-center justify-end">
                    <DollarSign className="w-4 h-4" />
                    {vacancy.salaryFrom ? `${vacancy.salaryFrom.toLocaleString()} — ` : ''}
                    {vacancy.salaryTo ? `${vacancy.salaryTo.toLocaleString()} ` : 'договорная '}
                    <span className="text-xs text-slate-500 ml-1">{vacancy.currency}</span>
                  </div>
                  
                  {/* Favorite Toggle */}
                  <button
                    onClick={() => onToggleFavorite(vacancy.id)}
                    className={`mt-3 inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border transition-all ${
                      isFav 
                        ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400' 
                        : 'border-slate-800 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-yellow-400 text-yellow-400' : ''}`} />
                    <span>{isFav ? 'В избранном' : 'В избранное'}</span>
                  </button>
                </div>
              </div>

              {/* Vacancy Description Teaser */}
              <p className="text-slate-300 text-xs leading-relaxed mt-4 line-clamp-3">
                {vacancy.description}
              </p>

              {/* Required Skills Tags */}
              <div className="flex flex-wrap gap-1.5 mt-4">
                {vacancy.skills.map((skill, index) => (
                  <span key={index} className="px-2.5 py-1 bg-slate-950 text-slate-400 text-[11px] rounded-md border border-slate-800/80">
                    {skill}
                  </span>
                ))}
              </div>

              {/* AI matching reason banner */}
              {aiMatch && (
                <div className="mt-4 p-3 bg-indigo-950/20 border border-indigo-500/15 rounded-lg flex items-start gap-2.5 text-indigo-300 text-xs">
                  <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-indigo-400" />
                  <div>
                    <div className="font-semibold flex items-center gap-1.5">
                      Соответствие профилю: <span className="text-indigo-400 text-sm">{aiMatch.score}%</span>
                    </div>
                    <ul className="list-disc pl-4 mt-1 space-y-0.5 opacity-90">
                      {aiMatch.reasons.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Action Apply button */}
              <div className="flex justify-between items-center mt-5 pt-4 border-t border-slate-800/40">
                <span className="text-[11px] text-slate-500">Опубликовано: {new Date(vacancy.createdAt).toLocaleDateString('ru-RU')}</span>
                {hasApplied ? (
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-medium">
                    <CheckCircle className="w-4 h-4" />
                    Вы уже откликнулись
                  </span>
                ) : (
                  <button
                    onClick={() => handleApplyClick(vacancy)}
                    className="py-2 px-5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-all shadow-md shadow-indigo-600/10 bg-primary"
                  >
                    Откликнуться
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}

        {filteredVacancies.length === 0 && (
          <div className="text-center py-12 bg-slate-900 border border-slate-800 rounded-xl">
            <Compass className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-white font-medium">Ничего не найдено</h3>
            <p className="text-slate-400 text-sm mt-1">Попробуйте изменить параметры поиска или фильтры</p>
          </div>
        )}
      </div>

      {/* Slide-over Application Cover Letter Drawer */}
      {selectedVacancy && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4"
          >
            <div>
              <h2 className="text-xl font-bold text-white font-display">Сопроводительное письмо</h2>
              <p className="text-slate-400 text-xs mt-0.5">К вакансии: <span className="text-indigo-400 font-semibold">{selectedVacancy.title}</span> ({selectedVacancy.companyName})</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-400 text-xs block font-medium">Напишите сообщение работодателю</label>
              <textarea
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                rows={6}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-3 text-xs focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setSelectedVacancy(null)}
                className="py-2 px-4 border border-slate-800 text-slate-400 hover:border-slate-700 font-medium rounded-lg text-xs transition-all"
              >
                Отмена
              </button>
              <button
                onClick={submitApplication}
                className="py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-xs transition-all shadow-lg shadow-indigo-600/10 bg-primary"
              >
                Отправить отклик
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
