import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { UserProfile, Vacancy } from '../types';
import { firebaseService, dbStore } from '../lib/firebaseService';
import { 
  Search, 
  MapPin, 
  DollarSign, 
  Briefcase, 
  Layers, 
  Star, 
  Sparkles, 
  CheckCircle,
  FileText,
  MessageSquare,
  Bookmark,
  GraduationCap
} from 'lucide-react';

interface CandidateSearchProps {
  currentUser: UserProfile;
  onInvite: (candidate: UserProfile, vacancyId: string, message: string) => void;
  favorites: string[];
  onToggleFavorite: (targetId: string) => void;
}

export default function CandidateSearch({ currentUser, onInvite, favorites, onToggleFavorite }: CandidateSearchProps) {
  const [candidates, setCandidates] = useState<UserProfile[]>([]);
  const [vacancies, setVacancies] = useState<Vacancy[]>([]);
  const [selectedVacancyId, setSelectedVacancyId] = useState('');
  
  // Search Filters
  const [search, setSearch] = useState('');
  const [skillsFilter, setSkillsFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [maxSalary, setMaxSalary] = useState('');
  const [experienceFilter, setExperienceFilter] = useState('all');
  const [educationFilter, setEducationFilter] = useState('all');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiRecommendations, setAiRecommendations] = useState<Record<string, { score: number, reasons: string[] }>>({});
  
  // Invite dialog
  const [selectedCandidate, setSelectedCandidate] = useState<UserProfile | null>(null);
  const [inviteVacancyId, setInviteVacancyId] = useState('');
  const [inviteMessage, setInviteMessage] = useState('');
  const [invitedMap, setInvitedMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // Load candidates and employer vacancies
    const load = async () => {
      const allUsers = dbStore.getUsers();
      // Filter for worker profiles
      const workers = allUsers.filter(u => u.role === 'worker');
      setCandidates(workers);

      const allVacancies = await firebaseService.getVacancies();
      const myVacancies = allVacancies.filter(v => v.employerId === currentUser.id);
      setVacancies(myVacancies);
      if (myVacancies.length > 0) {
        setSelectedVacancyId(myVacancies[0].id);
      }
    };
    load();
  }, [currentUser.id]);

  // Request AI matching analysis for candidates based on chosen vacancy
  const handleGetAiRecommendations = async () => {
    if (!selectedVacancyId) {
      alert("Сначала опубликуйте хотя бы одну вакансию, чтобы запустить AI-подбор кандидатов!");
      return;
    }
    const currentVacancy = vacancies.find(v => v.id === selectedVacancyId);
    if (!currentVacancy) return;

    setIsAiLoading(true);
    try {
      const response = await fetch('/api/ai/recommend-candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vacancy: currentVacancy, candidates })
      });
      const data = await response.json();
      if (data.success && data.recommendations) {
        const mapped: Record<string, { score: number, reasons: string[] }> = {};
        data.recommendations.forEach((item: any) => {
          mapped[item.candidateId] = {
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

  const handleInviteClick = (candidate: UserProfile) => {
    setSelectedCandidate(candidate);
    if (vacancies.length > 0) {
      setInviteVacancyId(vacancies[0].id);
      setInviteMessage(`Здравствуйте, ${candidate.name}!\n\nОзнакомились с вашим резюме. Хотели бы пригласить вас пройти собеседование на вакансию "${vacancies[0].title}". Давайте выберем удобное время!`);
    } else {
      setInviteMessage(`Здравствуйте, ${candidate.name}!\n\nОзнакомились с вашим резюме. Очень заинтересованы в сотрудничестве!`);
    }
  };

  const submitInvite = () => {
    if (selectedCandidate) {
      onInvite(selectedCandidate, inviteVacancyId, inviteMessage);
      setInvitedMap(prev => ({ ...prev, [selectedCandidate.id]: true }));
      setSelectedCandidate(null);
    }
  };

  // Filter candidates
  const filteredCandidates = candidates.filter(c => {
    if (search && !c.name.toLowerCase().includes(search.toLowerCase()) && !(c.desiredPosition || '').toLowerCase().includes(search.toLowerCase())) return false;
    if (cityFilter && !(c.city || '').toLowerCase().includes(cityFilter.toLowerCase())) return false;
    if (maxSalary && c.salaryExpectation && c.salaryExpectation > parseInt(maxSalary)) return false;
    
    // Skills tag match
    if (skillsFilter) {
      const inputSkill = skillsFilter.toLowerCase();
      const hasSkill = c.skills?.some(s => s.toLowerCase().includes(inputSkill));
      if (!hasSkill) return false;
    }

    // Education match
    if (educationFilter !== 'all' && !(c.education || '').toLowerCase().includes(educationFilter.toLowerCase())) return false;

    return true;
  });

  return (
    <div className="space-y-6">
      {/* Search Filter Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-md" id="candidate-search-container">
        <div className="flex flex-col md:flex-row gap-4 mb-4">
          <div className="flex-1 relative">
            <Search className="w-5 h-5 text-slate-500 absolute left-3 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg pl-10 pr-4 py-3 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
              placeholder="Поиск кандидатов по имени или желаемой должности..."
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
        </div>

        {/* Filters Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-800/60">
          <div>
            <label className="text-slate-500 text-[10px] uppercase tracking-wider block mb-1">Ключевой навык</label>
            <input
              type="text"
              value={skillsFilter}
              onChange={(e) => setSkillsFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
              placeholder="Напр. React..."
            />
          </div>

          <div>
            <label className="text-slate-500 text-[10px] uppercase tracking-wider block mb-1">Зарплата до, RUB</label>
            <input
              type="number"
              value={maxSalary}
              onChange={(e) => setMaxSalary(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
              placeholder="Сумма..."
            />
          </div>

          <div>
            <label className="text-slate-500 text-[10px] uppercase tracking-wider block mb-1">Образование</label>
            <select
              value={educationFilter}
              onChange={(e) => setEducationFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
            >
              <option value="all">Все уровни</option>
              <option value="высшее">Высшее</option>
              <option value="бакалавр">Бакалавриат</option>
              <option value="магистр">Магистратура</option>
              <option value="среднее">Среднее / Колледж</option>
            </select>
          </div>

          {/* AI Matching control tied to specific vacancy selection */}
          <div>
            <label className="text-slate-500 text-[10px] uppercase tracking-wider block mb-1">Подбор под вакансию</label>
            <select
              value={selectedVacancyId}
              onChange={(e) => setSelectedVacancyId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
            >
              {vacancies.length === 0 ? (
                <option value="">Нет вакансий</option>
              ) : (
                vacancies.map(v => (
                  <option key={v.id} value={v.id}>{v.title}</option>
                ))
              )}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-800/60">
          <span className="text-xs text-slate-400">Найдено кандидатов: <span className="text-white font-semibold">{filteredCandidates.length}</span></span>
          <button
            onClick={handleGetAiRecommendations}
            disabled={isAiLoading || vacancies.length === 0}
            id="ai-candidate-match-btn"
            className="py-1.5 px-4 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 border border-indigo-500/30 font-semibold rounded-lg text-xs flex items-center gap-1.5 transition-all disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isAiLoading ? 'animate-spin' : ''}`} />
            <span>AI Кастинг резюме</span>
          </button>
        </div>
      </div>

      {/* Candidate Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredCandidates.map((candidate) => {
          const isFav = favorites.includes(candidate.id);
          const hasInvited = invitedMap[candidate.id];
          const aiMatch = aiRecommendations[candidate.id];

          return (
            <motion.div
              key={candidate.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`p-6 bg-slate-900 rounded-xl border transition-all ${
                candidate.isPremium 
                  ? 'border-indigo-500/40 shadow-md shadow-indigo-600/5' 
                  : 'border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex gap-4">
                  {/* Candidate Avatar */}
                  <img
                    src={candidate.photoUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80'}
                    alt={candidate.name}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-xl object-cover bg-slate-950 border border-slate-800"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-white tracking-tight">
                        {candidate.name} {candidate.surname || ''}
                      </h3>
                      {candidate.isVerified && (
                        <span className="px-1.5 py-0.5 bg-blue-500/10 text-blue-400 text-[10px] rounded-md font-medium border border-blue-500/20">
                          ✓ Верифицирован
                        </span>
                      )}
                    </div>
                    
                    <p className="text-indigo-400 font-medium text-xs mt-1">{candidate.desiredPosition || 'Специалист'}</p>
                    
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-2">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {candidate.city || 'Москва'}
                      </span>
                      {candidate.age && (
                        <span>{candidate.age} лет</span>
                      )}
                      {candidate.rating && (
                        <span className="flex items-center gap-1 text-amber-400">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {candidate.rating}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Favorite Bookmark */}
                <button
                  onClick={() => onToggleFavorite(candidate.id)}
                  className={`p-2 rounded-lg border transition-all ${
                    isFav 
                      ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400' 
                      : 'border-slate-800 text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isFav ? 'fill-yellow-400' : ''}`} />
                </button>
              </div>

              {/* Bio Teaser */}
              {candidate.bio && (
                <p className="text-slate-300 text-xs mt-4 leading-relaxed line-clamp-2">
                  {candidate.bio}
                </p>
              )}

              {/* Brief Work Experience */}
              {candidate.experience && (
                <div className="mt-3.5 pt-3.5 border-t border-slate-800/50">
                  <span className="text-[10px] uppercase tracking-wider text-slate-500 block">Опыт работы</span>
                  <p className="text-slate-300 text-xs mt-1 leading-relaxed line-clamp-2">{candidate.experience}</p>
                </div>
              )}

              {/* Skills Tags */}
              <div className="flex flex-wrap gap-1 mt-4">
                {candidate.skills?.slice(0, 5).map((skill, index) => (
                  <span key={index} className="px-2 py-0.5 bg-slate-950 text-slate-400 text-[10px] rounded-md border border-slate-800/60">
                    {skill}
                  </span>
                ))}
                {(candidate.skills?.length || 0) > 5 && (
                  <span className="text-[10px] text-slate-500 px-2 py-0.5">+{candidate.skills!.length - 5}</span>
                )}
              </div>

              {/* Desired Salary */}
              <div className="flex justify-between items-center mt-5 pt-4 border-t border-slate-800/40">
                <div className="text-xs text-slate-400">
                  Ожидания: <span className="text-emerald-400 font-semibold">{candidate.salaryExpectation ? `${candidate.salaryExpectation.toLocaleString()} RUB` : 'Договорная'}</span>
                </div>
                {hasInvited ? (
                  <span className="inline-flex items-center gap-1 text-xs text-indigo-400 font-medium">
                    <CheckCircle className="w-4 h-4 text-primary" />
                    Приглашение отправлено
                  </span>
                ) : (
                  <button
                    onClick={() => handleInviteClick(candidate)}
                    className="py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-all shadow-md shadow-indigo-600/10 bg-primary"
                  >
                    Пригласить
                  </button>
                )}
              </div>

              {/* AI Recommendations */}
              {aiMatch && (
                <div className="mt-4 p-3 bg-indigo-950/20 border border-indigo-500/15 rounded-lg flex items-start gap-2.5 text-indigo-300 text-xs">
                  <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-indigo-400" />
                  <div>
                    <div className="font-semibold flex items-center gap-1.5">
                      Совпадение с вакансией: <span className="text-indigo-400 text-sm">{aiMatch.score}%</span>
                    </div>
                    <ul className="list-disc pl-4 mt-1 space-y-0.5 opacity-90">
                      {aiMatch.reasons.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </motion.div>
          );
        })}

        {filteredCandidates.length === 0 && (
          <div className="col-span-full text-center py-12 bg-slate-900 border border-slate-800 rounded-xl">
            <GraduationCap className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-white font-medium">Кандидаты не найдены</h3>
            <p className="text-slate-400 text-sm mt-1 font-sans">Попробуйте изменить параметры поиска или ключевые навыки</p>
          </div>
        )}
      </div>

      {/* Invite Candidates Slide-over Modal */}
      {selectedCandidate && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4"
          >
            <div>
              <h2 className="text-xl font-bold text-white font-display">Приглашение кандидата</h2>
              <p className="text-slate-400 text-xs mt-0.5">Кандидат: <span className="text-indigo-400 font-semibold">{selectedCandidate.name} {selectedCandidate.surname}</span></p>
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-400 text-xs block font-medium">Выберите вакансию, на которую приглашаете</label>
              <select
                value={inviteVacancyId}
                onChange={(e) => setInviteVacancyId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 text-xs outline-none focus:border-indigo-500"
              >
                {vacancies.map(v => (
                  <option key={v.id} value={v.id}>{v.title}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-400 text-xs block font-medium">Сопроводительное письмо-приглашение</label>
              <textarea
                value={inviteMessage}
                onChange={(e) => setInviteMessage(e.target.value)}
                rows={5}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-3 text-xs focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setSelectedCandidate(null)}
                className="py-2 px-4 border border-slate-800 text-slate-400 hover:border-slate-700 font-medium rounded-lg text-xs transition-all"
              >
                Отмена
              </button>
              <button
                onClick={submitInvite}
                className="py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-xs transition-all shadow-lg shadow-indigo-600/10 bg-primary"
              >
                Отправить приглашение
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
