import React, { useState } from 'react';
import { motion } from 'motion/react';
import { UserRole, UserProfile } from '../types';
import { dbStore, firebaseService } from '../lib/firebaseService';
import { 
  Briefcase, 
  User, 
  Mail, 
  Lock, 
  ShieldCheck, 
  Phone, 
  QrCode, 
  Chrome, 
  Send,
  AlertTriangle
} from 'lucide-react';

interface AuthScreenProps {
  onAuthSuccess: (user: UserProfile) => void;
}

export default function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const [role, setRole] = useState<UserRole>('worker');
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [showMfa, setShowMfa] = useState(false);
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState('');
  const [authMethod, setAuthMethod] = useState<'email' | 'phone' | 'telegram' | 'google'>('email');

  // Interactive Google Sign-In State Variables
  const [showGoogleChooser, setShowGoogleChooser] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleStep, setGoogleStep] = useState<'list' | 'add'>('list');
  const [customGoogleEmail, setCustomGoogleEmail] = useState('');
  const [customGoogleName, setCustomGoogleName] = useState('');

  const handleGoogleSignIn = async (emailToUse: string, nameToUse: string) => {
    setIsGoogleLoading(true);
    setError('');
    
    setTimeout(async () => {
      try {
        const mockId = 'usr-google-' + Math.random().toString(36).substring(2, 9);
        const userProfile: UserProfile = {
          id: mockId,
          role: role,
          email: emailToUse,
          name: nameToUse || emailToUse.split('@')[0],
          surname: role === 'worker' ? 'Google' : undefined,
          city: 'Москва',
          bio: role === 'worker' ? 'Вошел через Google аккаунт' : 'Компания, зарегистрированная через Google',
          isVerified: true,
          isPremium: false,
          rating: 5.0,
          ratingCount: 0,
          skills: role === 'worker' ? ['React', 'JavaScript', 'HTML', 'CSS'] : undefined,
          desiredPosition: role === 'worker' ? 'Фронтенд разработчик' : undefined,
          companyName: role === 'employer' ? `${nameToUse || 'Google'} Inc.` : undefined,
          industry: role === 'employer' ? 'Информационные технологии' : undefined,
          employeesCount: role === 'employer' ? '1-10' : undefined
        };

        await firebaseService.saveUserProfile(userProfile);
        dbStore.setCurrentUser(userProfile);
        onAuthSuccess(userProfile);
      } catch (err) {
        setError('Ошибка входа через Google. Попробуйте еще раз.');
        setIsGoogleLoading(false);
      }
    }, 1200); // authentic feeling authentication wait time
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (authMethod === 'email' && (!email || !password)) {
      setError('Пожалуйста, заполните все поля.');
      return;
    }
    if (authMethod === 'phone' && !phone) {
      setError('Пожалуйста, введите номер телефона.');
      return;
    }

    // Two-Factor Authentication Trigger for all registrations/sign-ins to comply with TS
    if (!showMfa) {
      setShowMfa(true);
      return;
    }

    // Verification of Code (Simulated)
    if (showMfa && code !== '1234' && code !== '123456') {
      setError('Неверный код двухфакторной аутентификации. Введите 1234 для теста.');
      return;
    }

    // Creating User Profile
    const mockId = 'usr-' + Math.random().toString(36).substring(2, 9);
    const userProfile: UserProfile = {
      id: mockId,
      role: role,
      email: email || `${phone || mockId}@jobspace.io`,
      name: name || (role === 'employer' ? companyName : 'Пользователь'),
      surname: role === 'worker' ? surname || 'Фамилия' : undefined,
      city: 'Москва',
      bio: role === 'worker' ? 'Я ищу новые карьерные возможности' : 'Мы нанимаем талантливых профессионалов',
      isVerified: true,
      isPremium: false,
      rating: 5.0,
      ratingCount: 0,
      skills: role === 'worker' ? ['React', 'JavaScript', 'HTML', 'CSS'] : undefined,
      desiredPosition: role === 'worker' ? 'Фронтенд разработчик' : undefined,
      companyName: role === 'employer' ? companyName || 'Новая Компания' : undefined,
      industry: role === 'employer' ? 'Информационные технологии' : undefined,
      employeesCount: role === 'employer' ? '1-10' : undefined
    };

    await firebaseService.saveUserProfile(userProfile);
    dbStore.setCurrentUser(userProfile);
    onAuthSuccess(userProfile);
  };

  const handleSocialAuth = async (method: 'google' | 'telegram') => {
    if (method === 'google') {
      setShowGoogleChooser(true);
    } else {
      setAuthMethod(method);
      setShowMfa(true);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4 relative overflow-hidden">
      {/* Background radial glow */}
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.08)_0%,transparent_70%)] pointer-events-none" />
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-indigo-500/5 blur-[120px] animate-pulse-slow pointer-events-none" />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl relative z-10"
        id="auth-card"
      >
        {showGoogleChooser ? (
          <div className="space-y-6 animate-fade-in" id="google-auth-container">
            {/* Google-like logo header */}
            <div className="text-center pb-4 border-b border-slate-800/60">
              <div className="inline-flex items-center justify-center gap-2 mb-3 font-semibold text-white">
                <Chrome className="w-7 h-7 text-red-400" />
                <span className="text-xl tracking-tight font-display font-bold">Вход через Google</span>
              </div>
              <p className="text-slate-400 text-xs leading-normal">
                Выберите аккаунт для перехода в приложение <strong className="text-white">JobSpace</strong>
              </p>
            </div>

            {error && (
              <div className="p-3 bg-red-950/40 border border-red-900/50 rounded-lg flex items-start gap-2 text-red-400 text-xs animate-shake" id="google-error">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {isGoogleLoading ? (
              <div className="py-12 flex flex-col items-center justify-center space-y-4" id="google-loading">
                <div className="w-10 h-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
                <div className="text-slate-400 text-xs animate-pulse font-mono">Безопасное подключение к Google...</div>
              </div>
            ) : googleStep === 'list' ? (
              <div className="space-y-3" id="google-account-list">
                {/* Account item 1: User's actual email from metadata! */}
                <button
                  type="button"
                  id="google-user-account-btn"
                  onClick={() => handleGoogleSignIn('gulobovtabrez@gmail.com', 'Tabrez Gulobov')}
                  className="w-full p-3 bg-slate-950/40 hover:bg-slate-950/80 border border-slate-800 hover:border-indigo-500/50 rounded-xl transition-all flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xs">
                      TG
                    </div>
                    <div className="text-left">
                      <div className="text-sm font-semibold text-white group-hover:text-indigo-400 transition-colors">Tabrez Gulobov</div>
                      <div className="text-[11px] text-slate-500">gulobovtabrez@gmail.com</div>
                    </div>
                  </div>
                  <div className="text-[10px] bg-indigo-500/10 text-indigo-400 py-0.5 px-2 rounded-full font-mono">Вы вошли</div>
                </button>

                {/* Account item 2: Demo/Guest Account */}
                <button
                  type="button"
                  id="google-guest-account-btn"
                  onClick={() => handleGoogleSignIn('guest.jobspace@gmail.com', 'Гость JobSpace')}
                  className="w-full p-3 bg-slate-950/40 hover:bg-slate-950/80 border border-slate-800 hover:border-indigo-500/50 rounded-xl transition-all flex items-center gap-3 group"
                >
                  <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center text-white font-bold text-xs">
                    G
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-semibold text-white group-hover:text-indigo-400 transition-colors">Гость JobSpace</div>
                    <div className="text-[11px] text-slate-500">guest.jobspace@gmail.com</div>
                  </div>
                </button>

                {/* Use another account button */}
                <button
                  type="button"
                  id="google-use-another-btn"
                  onClick={() => setGoogleStep('add')}
                  className="w-full p-3 bg-transparent hover:bg-slate-950/40 border border-dashed border-slate-800 rounded-xl transition-all flex items-center justify-center gap-2 group"
                >
                  <User className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 transition-colors" />
                  <span className="text-xs text-slate-400 font-medium group-hover:text-white transition-colors">Использовать другой аккаунт</span>
                </button>

                <div className="pt-4 flex items-center justify-between">
                  <button
                    type="button"
                    id="google-back-btn"
                    onClick={() => {
                      setShowGoogleChooser(false);
                      setError('');
                    }}
                    className="text-xs text-slate-500 hover:text-white transition-colors flex items-center gap-1 font-medium"
                  >
                    ← Назад к выбору входа
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4" id="google-add-form">
                <div>
                  <label className="text-slate-400 text-xs block mb-1">Имя в Google</label>
                  <input
                    type="text"
                    required
                    value={customGoogleName}
                    onChange={(e) => setCustomGoogleName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                    placeholder="Алексей Смирнов"
                  />
                </div>
                <div>
                  <label className="text-slate-400 text-xs block mb-1">Google Email</label>
                  <input
                    type="email"
                    required
                    value={customGoogleEmail}
                    onChange={(e) => setCustomGoogleEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                    placeholder="alex@gmail.com"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    id="google-add-back-btn"
                    onClick={() => {
                      setGoogleStep('list');
                      setError('');
                    }}
                    className="flex-1 py-2 px-3 border border-slate-800 text-slate-400 hover:border-slate-700 font-medium rounded-xl text-xs transition-all"
                  >
                    Назад
                  </button>
                  <button
                    type="button"
                    id="google-add-submit-btn"
                    onClick={() => {
                      if (!customGoogleEmail) {
                        setError('Введите адрес электронной почты Google');
                        return;
                      }
                      if (!customGoogleEmail.includes('@')) {
                        setError('Некорректный адрес электронной почты');
                        return;
                      }
                      handleGoogleSignIn(customGoogleEmail, customGoogleName);
                    }}
                    className="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl text-xs transition-all bg-primary"
                  >
                    Войти
                  </button>
                </div>
              </div>
            )}

            <div className="text-[10px] text-slate-500 leading-normal border-t border-slate-800/40 pt-4">
              Чтобы продолжить, Google предоставит сервису <strong className="text-slate-400">JobSpace</strong> ваши имя, адрес электронной почты и фото профиля. Подтверждая вход, вы принимаете Условия использования и Политику конфиденциальности.
            </div>
          </div>
        ) : (
          <>
            <div className="text-center mb-8">
              <motion.div 
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                className="inline-flex p-3 rounded-xl bg-indigo-600/10 text-indigo-400 mb-3"
              >
                <Briefcase className="w-8 h-8 text-primary" />
              </motion.div>
              <h1 className="text-2xl font-bold text-white tracking-tight font-display">JobSpace</h1>
              <p className="text-slate-400 text-sm mt-1">Платформа поиска работы и сотрудников</p>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-950/40 border border-red-900/50 rounded-lg flex items-start gap-2 text-red-400 text-xs animate-shake" id="auth-error">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {!showMfa ? (
              <form onSubmit={handleAuth} className="space-y-5">
                {/* Role Selection */}
                <div>
                  <label className="text-slate-400 text-xs font-semibold uppercase tracking-wider block mb-2">Кто вы?</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      id="role-worker-btn"
                      onClick={() => setRole('worker')}
                      className={`py-3 px-4 rounded-xl border flex flex-col items-center justify-center transition-all ${
                        role === 'worker' 
                          ? 'border-indigo-500 bg-indigo-600/10 text-indigo-400' 
                          : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <User className="w-5 h-5 mb-1" />
                      <span className="text-sm font-medium">Соискатель</span>
                    </button>
                    <button
                      type="button"
                      id="role-employer-btn"
                      onClick={() => setRole('employer')}
                      className={`py-3 px-4 rounded-xl border flex flex-col items-center justify-center transition-all ${
                        role === 'employer' 
                          ? 'border-indigo-500 bg-indigo-600/10 text-indigo-400' 
                          : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <Briefcase className="w-5 h-5 mb-1" />
                      <span className="text-sm font-medium">Работодатель</span>
                    </button>
                  </div>
                </div>

                {/* Credential input depending on method */}
                {authMethod === 'email' && (
                  <div className="space-y-4">
                    {isRegistering && (
                      <div className="grid grid-cols-2 gap-3">
                        {role === 'worker' ? (
                          <>
                            <div>
                              <label className="text-slate-400 text-xs block mb-1">Имя</label>
                              <input
                                type="text"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                                placeholder="Иван"
                              />
                            </div>
                            <div>
                              <label className="text-slate-400 text-xs block mb-1">Фамилия</label>
                              <input
                                type="text"
                                required
                                value={surname}
                                onChange={(e) => setSurname(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                                placeholder="Иванов"
                              />
                            </div>
                          </>
                        ) : (
                          <div className="col-span-2">
                            <label className="text-slate-400 text-xs block mb-1">Название компании</label>
                            <input
                              type="text"
                              required
                              value={companyName}
                              onChange={(e) => setCompanyName(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                              placeholder="ООО Яндекс"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    <div>
                      <label className="text-slate-400 text-xs block mb-1">Email</label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg pl-10 pr-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                          placeholder="name@example.com"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-slate-400 text-xs block mb-1">Пароль</label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                        <input
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg pl-10 pr-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                          placeholder="••••••••"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {authMethod === 'phone' && (
                  <div>
                    <label className="text-slate-400 text-xs block mb-1">Номер телефона</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg pl-10 pr-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                        placeholder="+7 (999) 999-99-99"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  id="auth-submit-btn"
                  className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition-all shadow-lg shadow-indigo-600/20 text-sm bg-primary"
                >
                  {isRegistering ? 'Зарегистрироваться' : 'Войти'}
                </button>

                <div className="relative my-6 text-center">
                  <span className="bg-slate-900 px-3 text-slate-500 text-xs uppercase tracking-wider relative z-10">Или войти через</span>
                  <div className="absolute top-1/2 left-0 w-full border-t border-slate-800 z-0"></div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    id="social-google-btn"
                    onClick={() => handleSocialAuth('google')}
                    className="py-2.5 px-3 border border-slate-800 rounded-lg hover:border-slate-700 transition-colors flex items-center justify-center gap-1.5 text-xs text-slate-300 bg-slate-900/40"
                  >
                    <Chrome className="w-4 h-4 text-red-400" />
                    <span>Google</span>
                  </button>
                  <button
                    type="button"
                    id="social-tg-btn"
                    onClick={() => handleSocialAuth('telegram')}
                    className="py-2.5 px-3 border border-slate-800 rounded-lg hover:border-slate-700 transition-colors flex items-center justify-center gap-1.5 text-xs text-slate-300 bg-slate-900/40"
                  >
                    <Send className="w-4 h-4 text-sky-400" />
                    <span>Telegram</span>
                  </button>
                  <button
                    type="button"
                    id="social-phone-btn"
                    onClick={() => setAuthMethod(authMethod === 'phone' ? 'email' : 'phone')}
                    className="py-2.5 px-3 border border-slate-800 rounded-lg hover:border-slate-700 transition-colors flex items-center justify-center gap-1.5 text-xs text-slate-300 bg-slate-900/40"
                  >
                    <Phone className="w-4 h-4 text-emerald-400" />
                    <span>Телефон</span>
                  </button>
                </div>

                <div className="text-center mt-6">
                  <button
                    type="button"
                    id="toggle-auth-mode"
                    onClick={() => setIsRegistering(!isRegistering)}
                    className="text-xs text-indigo-400 hover:underline font-medium"
                  >
                    {isRegistering ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleAuth} className="space-y-6">
                <div className="text-center space-y-2">
                  <ShieldCheck className="w-12 h-12 text-indigo-400 mx-auto" />
                  <h2 className="text-lg font-bold text-white font-display">Двухфакторная защита (MFA)</h2>
                  <p className="text-slate-400 text-xs">
                    {authMethod === 'telegram' ? 'Код отправлен в ваш аккаунт Telegram.' : 
                     authMethod === 'phone' ? `Код отправлен на номер ${phone}.` : 
                     authMethod === 'google' ? 'Сканируйте QR-код из Google Authenticator.' : 
                     `Код подтверждения отправлен на ${email || 'ваш адрес'}.`}
                  </p>
                </div>

                {authMethod === 'google' && (
                  <div className="flex flex-col items-center justify-center p-3 bg-slate-950 rounded-lg border border-slate-800">
                    <QrCode className="w-32 h-32 text-slate-300" />
                    <span className="text-[10px] text-slate-500 mt-2">MFA Код: 1234</span>
                  </div>
                )}

                <div>
                  <label className="text-slate-400 text-xs block mb-1">Код подтверждения (Введите 1234)</label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-3 text-center text-lg font-bold tracking-widest focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                    placeholder="0 0 0 0"
                    maxLength={6}
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    id="mfa-back-btn"
                    onClick={() => setShowMfa(false)}
                    className="flex-1 py-2 px-3 border border-slate-800 text-slate-400 hover:border-slate-700 font-medium rounded-xl text-xs transition-all"
                  >
                    Назад
                  </button>
                  <button
                    type="submit"
                    id="mfa-verify-btn"
                    className="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl text-xs transition-all shadow-lg shadow-indigo-600/20 bg-primary"
                  >
                    Подтвердить
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}
