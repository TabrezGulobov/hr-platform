import React, { useState } from 'react';
import { motion } from 'motion/react';
import { UserProfile, Vacancy } from '../types';
import { firebaseService, dbStore } from '../lib/firebaseService';
import { 
  User, 
  Briefcase, 
  Sparkles, 
  Plus, 
  Trash2, 
  Check, 
  MapPin, 
  DollarSign, 
  Link as LinkIcon, 
  Upload, 
  FileText, 
  Building, 
  Award,
  BookOpen,
  Image as ImageIcon,
  X
} from 'lucide-react';

interface UserProfileViewProps {
  currentUser: UserProfile;
  onUpdateProfile: (updated: UserProfile) => void;
}

export default function UserProfileView({ currentUser, onUpdateProfile }: UserProfileViewProps) {
  const [profile, setProfile] = useState<UserProfile>({ ...currentUser });
  const [newSkill, setNewSkill] = useState('');
  const [newLang, setNewLang] = useState('');
  const [newPortfolioUrl, setNewPortfolioUrl] = useState('');
  const [activeTab, setActiveTab] = useState<'info' | 'ai_assistant' | 'style'>('info');

  // AI assistant states
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Styling palette state
  const [colorTheme, setColorTheme] = useState(() => {
    return localStorage.getItem('jobspace_theme_color') || 'default';
  });

  const handleSave = async () => {
    await firebaseService.saveUserProfile(profile);
    onUpdateProfile(profile);
    alert("Профиль успешно сохранен!");
  };

  const handleAddSkill = () => {
    if (!newSkill) return;
    const skills = [...(profile.skills || [])];
    if (!skills.includes(newSkill)) {
      skills.push(newSkill);
      setProfile({ ...profile, skills });
    }
    setNewSkill('');
  };

  const handleRemoveSkill = (skill: string) => {
    const skills = (profile.skills || []).filter(s => s !== skill);
    setProfile({ ...profile, skills });
  };

  const handleAddLang = () => {
    if (!newLang) return;
    const languages = [...(profile.languages || [])];
    if (!languages.includes(newLang)) {
      languages.push(newLang);
      setProfile({ ...profile, languages });
    }
    setNewLang('');
  };

  const handleRemoveLang = (lang: string) => {
    const languages = (profile.languages || []).filter(l => l !== lang);
    setProfile({ ...profile, languages });
  };

  const handleAddPortfolio = () => {
    if (!newPortfolioUrl) return;
    const portfolioUrls = [...(profile.portfolioUrls || [])];
    if (!portfolioUrls.includes(newPortfolioUrl)) {
      portfolioUrls.push(newPortfolioUrl);
      setProfile({ ...profile, portfolioUrls });
    }
    setNewPortfolioUrl('');
  };

  const handleRemovePortfolio = (url: string) => {
    const portfolioUrls = (profile.portfolioUrls || []).filter(u => u !== url);
    setProfile({ ...profile, portfolioUrls });
  };

  // Handle resume file attachment (Simulated upload storing as Base64 dataURL)
  const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setProfile({
        ...profile,
        resumeFile: {
          name: file.name,
          url: dataUrl,
          uploadedAt: new Date().toLocaleDateString('ru-RU')
        }
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveResume = () => {
    setProfile({
      ...profile,
      resumeFile: undefined
    });
  };

  // Dynamic palette selector
  const changePalette = (themeName: string) => {
    setColorTheme(themeName);
    localStorage.setItem('jobspace_theme_color', themeName);
    
    // Toggle corresponding classes on document root
    const root = document.documentElement;
    root.className = ''; // reset classes
    if (themeName !== 'default') {
      root.classList.add(`theme-${themeName}`);
    }
  };

  // AI Resume or Job Description Generator
  const runAiAssistant = async () => {
    if (!aiPrompt) return;
    setIsAiLoading(true);
    setAiResponse('');
    try {
      const response = await fetch('/api/ai/assistant/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, prompt: aiPrompt })
      });
      const data = await response.json();
      if (data.success) {
        setAiResponse(data.text);
      }
    } catch (e) {
      console.error(e);
      setAiResponse("Произошла ошибка при обращении к ИИ. Попробуйте еще раз.");
    } finally {
      setIsAiLoading(false);
    }
  };

  // Apply AI suggestions directly into profile
  const applyAiBio = () => {
    if (!aiResponse) return;
    // Extract paragraph from AI response or just assign it
    setProfile({
      ...profile,
      bio: aiResponse.substring(0, 500) // truncate to reasonable bio limit
    });
    alert("Текст ИИ успешно скопирован в раздел 'О себе'!");
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 md:p-8" id="profile-container">
      {/* Sub tabs controller */}
      <div className="flex border-b border-slate-800 mb-6 gap-6">
        <button
          onClick={() => setActiveTab('info')}
          className={`pb-3 text-sm font-semibold transition-all ${
            activeTab === 'info' ? 'text-indigo-400 border-b-2 border-indigo-500' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Основная информация
        </button>
        <button
          onClick={() => setActiveTab('ai_assistant')}
          className={`pb-3 text-sm font-semibold transition-all flex items-center gap-1.5 ${
            activeTab === 'ai_assistant' ? 'text-indigo-400 border-b-2 border-indigo-500' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-4 h-4 text-indigo-400" />
          <span>AI-Помощник</span>
        </button>
        <button
          onClick={() => setActiveTab('style')}
          className={`pb-3 text-sm font-semibold transition-all ${
            activeTab === 'style' ? 'text-indigo-400 border-b-2 border-indigo-500' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Цветовая палитра
        </button>
      </div>

      {activeTab === 'info' && (
        <div className="space-y-6 text-xs text-slate-300">
          {/* Avatar and Basic Details */}
          <div className="flex flex-col sm:flex-row gap-6 items-center border-b border-slate-800/60 pb-6">
            <img
              src={profile.photoUrl || (profile.role === 'employer' ? profile.logoUrl : '') || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80'}
              alt={profile.name}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-2xl object-cover bg-slate-950 border border-slate-800"
            />
            <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-slate-500 block mb-1">Имя / Компания</label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                />
              </div>
              {profile.role === 'worker' && (
                <div>
                  <label className="text-slate-500 block mb-1">Фамилия</label>
                  <input
                    type="text"
                    value={profile.surname || ''}
                    onChange={(e) => setProfile({ ...profile, surname: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                  />
                </div>
              )}
              <div>
                <label className="text-slate-500 block mb-1">Город</label>
                <input
                  type="text"
                  value={profile.city || ''}
                  onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                />
              </div>
              {profile.role === 'worker' && (
                <div>
                  <label className="text-slate-500 block mb-1">Возраст</label>
                  <input
                    type="number"
                    value={profile.age || ''}
                    onChange={(e) => setProfile({ ...profile, age: parseInt(e.target.value) || undefined })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Role specific forms */}
          {profile.role === 'worker' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Job preferences */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-indigo-400" />
                  <span>Пожелания к работе</span>
                </h3>

                <div>
                  <label className="text-slate-500 block mb-1">Желаемая должность</label>
                  <input
                    type="text"
                    value={profile.desiredPosition || ''}
                    onChange={(e) => setProfile({ ...profile, desiredPosition: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                    placeholder="Напр. Senior React Developer"
                  />
                </div>

                <div>
                  <label className="text-slate-500 block mb-1">Зарплатные ожидания (RUB/месяц)</label>
                  <input
                    type="number"
                    value={profile.salaryExpectation || ''}
                    onChange={(e) => setProfile({ ...profile, salaryExpectation: parseInt(e.target.value) || undefined })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                    placeholder="150000"
                  />
                </div>

                <div>
                  <label className="text-slate-500 block mb-1">График работы / Формат</label>
                  <input
                    type="text"
                    value={profile.schedule || ''}
                    onChange={(e) => setProfile({ ...profile, schedule: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                    placeholder="Удаленно, гибкий график"
                  />
                </div>

                <div>
                  <label className="text-slate-500 block mb-1">О себе / Описание опыта</label>
                  <textarea
                    value={profile.bio || ''}
                    onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                    rows={4}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                    placeholder="Опишите ваши ключевые проекты, стек технологий и достижения..."
                  />
                </div>

                <div>
                  <label className="text-slate-500 block mb-1">Образование</label>
                  <input
                    type="text"
                    value={profile.education || ''}
                    onChange={(e) => setProfile({ ...profile, education: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                    placeholder="Напр. МГТУ им. Баумана, Бакалавр ИТ"
                  />
                </div>
              </div>

              {/* Skills, Language and files uploads */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-indigo-400" />
                  <span>Навыки, Языки и Документы</span>
                </h3>

                {/* Resume PDF Attachment section */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
                  <label className="text-slate-400 block mb-1.5 font-bold">Резюме в формате PDF/DOCX</label>
                  {profile.resumeFile ? (
                    <div className="flex items-center justify-between p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
                      <div className="flex items-center gap-2">
                        <FileText className="w-5 h-5 text-indigo-400" />
                        <div className="min-w-0">
                          <span className="font-semibold block truncate text-[11px] text-slate-200">{profile.resumeFile.name}</span>
                          <span className="text-[9px] text-slate-500 block">Загружено: {profile.resumeFile.uploadedAt}</span>
                        </div>
                      </div>
                      <button onClick={handleRemoveResume} className="p-1.5 hover:bg-slate-800 text-slate-500 hover:text-red-400 rounded-lg">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center border border-dashed border-slate-800 rounded-lg p-6 hover:border-indigo-500/50 cursor-pointer bg-slate-900/40 hover:bg-slate-900/60 transition-all">
                      <Upload className="w-6 h-6 text-slate-500 mb-2" />
                      <span className="text-[11px] text-slate-300 font-medium">Загрузить файл резюме</span>
                      <span className="text-[9px] text-slate-500 mt-0.5">Поддержка PDF, Изображений, DOCX</span>
                      <input type="file" onChange={handleResumeUpload} className="hidden" />
                    </label>
                  )}
                </div>

                {/* Skills manager */}
                <div>
                  <label className="text-slate-500 block mb-1">Профессиональные навыки</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddSkill()}
                      className="flex-1 bg-slate-950 border border-slate-800 text-white rounded-lg p-2 outline-none focus:border-indigo-500"
                      placeholder="Напр. TypeScript"
                    />
                    <button onClick={handleAddSkill} className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg">
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.skills?.map(skill => (
                      <span key={skill} className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-950 text-slate-300 rounded border border-slate-800">
                        <span>{skill}</span>
                        <X className="w-3 h-3 text-slate-500 hover:text-red-400 cursor-pointer" onClick={() => handleRemoveSkill(skill)} />
                      </span>
                    ))}
                  </div>
                </div>

                {/* Languages manager */}
                <div>
                  <label className="text-slate-500 block mb-1">Языки</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={newLang}
                      onChange={(e) => setNewLang(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddLang()}
                      className="flex-1 bg-slate-950 border border-slate-800 text-white rounded-lg p-2 outline-none focus:border-indigo-500"
                      placeholder="Напр. Английский (B2)"
                    />
                    <button onClick={handleAddLang} className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg">
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.languages?.map(lang => (
                      <span key={lang} className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-950 text-slate-300 rounded border border-slate-800">
                        <span>{lang}</span>
                        <X className="w-3 h-3 text-slate-500 hover:text-red-400 cursor-pointer" onClick={() => handleRemoveLang(lang)} />
                      </span>
                    ))}
                  </div>
                </div>

                {/* Portfolio URLs */}
                <div>
                  <label className="text-slate-500 block mb-1">Портфолио и ссылки</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={newPortfolioUrl}
                      onChange={(e) => setNewPortfolioUrl(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddPortfolio()}
                      className="flex-1 bg-slate-950 border border-slate-800 text-white rounded-lg p-2 outline-none focus:border-indigo-500"
                      placeholder="Напр. https://github.com/profile"
                    />
                    <button onClick={handleAddPortfolio} className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg">
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {profile.portfolioUrls?.map(url => (
                      <div key={url} className="flex items-center justify-between p-2 bg-slate-950 border border-slate-800/60 rounded">
                        <span className="text-[11px] truncate text-indigo-400 flex items-center gap-1">
                          <LinkIcon className="w-3 h-3 text-slate-500" />
                          {url}
                        </span>
                        <Trash2 className="w-3.5 h-3.5 text-slate-500 hover:text-red-400 cursor-pointer" onClick={() => handleRemovePortfolio(url)} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            // Employer Profile Details Form
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Building className="w-4 h-4 text-indigo-400" />
                  <span>Профиль Компании</span>
                </h3>

                <div>
                  <label className="text-slate-500 block mb-1">Сайт компании</label>
                  <input
                    type="text"
                    value={profile.website || ''}
                    onChange={(e) => setProfile({ ...profile, website: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                    placeholder="https://company.ru"
                  />
                </div>

                <div>
                  <label className="text-slate-500 block mb-1">Отрасль деятельности</label>
                  <input
                    type="text"
                    value={profile.industry || ''}
                    onChange={(e) => setProfile({ ...profile, industry: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                    placeholder="Разработка ПО, Финансы, Маркетинг..."
                  />
                </div>

                <div>
                  <label className="text-slate-500 block mb-1">Количество сотрудников</label>
                  <input
                    type="text"
                    value={profile.employeesCount || ''}
                    onChange={(e) => setProfile({ ...profile, employeesCount: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                    placeholder="Напр. 50 - 100"
                  />
                </div>

                <div>
                  <label className="text-slate-500 block mb-1">Фактический адрес компании</label>
                  <input
                    type="text"
                    value={profile.address || ''}
                    onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                    placeholder="Москва, ул. Пушкина, д. 10"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Building className="w-4 h-4 text-indigo-400" />
                  <span>Контакты и Описание</span>
                </h3>

                <div>
                  <label className="text-slate-500 block mb-1">Контактные данные (Email, телефон)</label>
                  <input
                    type="text"
                    value={profile.contacts || ''}
                    onChange={(e) => setProfile({ ...profile, contacts: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                    placeholder="hr@company.ru, +7 (999) 999-99-99"
                  />
                </div>

                <div>
                  <label className="text-slate-500 block mb-1">Описание компании</label>
                  <textarea
                    value={profile.companyDescription || ''}
                    onChange={(e) => setProfile({ ...profile, companyDescription: e.target.value })}
                    rows={6}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                    placeholder="Расскажите о миссии компании, корпоративной культуре и проектах..."
                  />
                </div>
              </div>
            </div>
          )}

          {/* Action Footer */}
          <div className="flex justify-end pt-4 border-t border-slate-800/60">
            <button
              onClick={handleSave}
              id="save-profile-btn"
              className="py-2.5 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-all shadow-md shadow-indigo-600/10 text-xs bg-primary"
            >
              Сохранить изменения
            </button>
          </div>
        </div>
      )}

      {/* AI Assistant tab */}
      {activeTab === 'ai_assistant' && (
        <div className="space-y-6">
          <div className="bg-slate-950/60 p-5 border border-slate-800 rounded-xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5 font-display">
              <Sparkles className="text-indigo-400 w-5 h-5 animate-pulse" />
              <span>ИИ-помощник карьерного составления</span>
            </h3>
            <p className="text-slate-400 text-xs leading-relaxed">
              Напишите в поле ниже, что вы хотите добавить в свое резюме или вакансию, и наш ИИ напишет красивый, структурированный и готовый к публикации текст!
            </p>

            <div className="space-y-1.5">
              <label className="text-slate-400 text-[10px] uppercase tracking-wider block">Опишите запрос ассистенту</label>
              <textarea
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder={profile.role === 'worker' 
                  ? "Напиши привлекательное описание о себе для Frontend разработчика с 3 годами коммерческого опыта на React и Redux, упомянув участие в финтех-проектах."
                  : "Составь красивое описание обязанностей и требований для вакансии Python Automation QA Engineer."}
                rows={3}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-3 text-xs outline-none focus:border-indigo-500"
              />
            </div>

            <button
              onClick={runAiAssistant}
              disabled={isAiLoading || !aiPrompt}
              id="run-ai-assistant-btn"
              className="py-2 px-5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-xs transition-all flex items-center gap-1.5 disabled:opacity-50 bg-primary"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isAiLoading ? 'animate-spin' : ''}`} />
              <span>Сгенерировать</span>
            </button>
          </div>

          {/* AI generated text output board */}
          {aiResponse && (
            <div className="bg-indigo-950/15 border border-indigo-500/15 p-5 rounded-xl space-y-4 animate-fadeIn">
              <span className="text-indigo-300 text-[10px] font-bold uppercase tracking-wider block">Рекомендация ИИ-HR</span>
              <p className="text-slate-300 text-xs leading-relaxed whitespace-pre-wrap">{aiResponse}</p>
              
              {profile.role === 'worker' && (
                <button
                  onClick={applyAiBio}
                  className="py-1.5 px-4 bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 rounded-lg text-xs font-semibold hover:bg-indigo-500/35 transition-all"
                >
                  Применить в раздел "О себе"
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Style settings tab */}
      {activeTab === 'style' && (
        <div className="space-y-6">
          <div className="bg-slate-950/60 p-5 border border-slate-800 rounded-xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5 font-display">
              <ImageIcon className="text-indigo-400 w-5 h-5" />
              <span>Настройка цветовой палитры приложения</span>
            </h3>
            <p className="text-slate-400 text-xs">
              Персонализируйте внешний вид вашей платформы! Выберите цвет акцента, который будет применяться к кнопкам, активным вкладкам и элементам управления в реальном времени.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { id: 'default', label: 'Indigo Purple (Дефолт)', color: 'bg-indigo-500' },
                { id: 'blue', label: 'Cobalt Blue', color: 'bg-blue-500' },
                { id: 'emerald', label: 'Emerald Green', color: 'bg-emerald-500' },
                { id: 'amber', label: 'Amber Gold', color: 'bg-amber-500' },
                { id: 'rose', label: 'Coral Rose', color: 'bg-rose-500' },
                { id: 'purple', label: 'Vibrant Purple', color: 'bg-purple-500' },
                { id: 'cyan', label: 'Cyber Cyan', color: 'bg-cyan-500' }
              ].map(theme => (
                <button
                  key={theme.id}
                  onClick={() => changePalette(theme.id)}
                  className={`p-3 rounded-xl border flex items-center gap-3 transition-all ${
                    colorTheme === theme.id 
                      ? 'border-indigo-500 bg-indigo-600/10' 
                      : 'border-slate-800 bg-slate-900/40 hover:border-slate-700'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full ${theme.color} shrink-0`} />
                  <span className="text-xs font-medium text-slate-200">{theme.label}</span>
                  {colorTheme === theme.id && <Check className="w-3.5 h-3.5 text-indigo-400 ml-auto" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
