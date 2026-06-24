import React, { useState } from 'react';
import { motion } from 'motion/react';
import { UserProfile, Vacancy } from '../types';
import { firebaseService, dbStore } from '../lib/firebaseService';
import { 
  Sparkles, 
  Crown, 
  Flame, 
  Layers, 
  Check, 
  Coins, 
  Maximize2, 
  ArrowUp,
  Image as ImageIcon,
  Loader2,
  Download
} from 'lucide-react';

interface PaidFeaturesProps {
  currentUser: UserProfile;
  onUpdateProfile: (updated: UserProfile) => void;
}

export default function PaidFeatures({ currentUser, onUpdateProfile }: PaidFeaturesProps) {
  const [profile, setProfile] = useState<UserProfile>({ ...currentUser });
  const [imgPrompt, setImgPrompt] = useState('');
  const [imgSize, setImgSize] = useState<'1K' | '2K' | '4K'>('1K');
  const [generatedImg, setGeneratedImg] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [paymentStep, setPaymentStep] = useState(false);
  const [activeFeature, setActiveFeature] = useState<{title: string, price: number} | null>(null);

  const handlePurchasePremium = async () => {
    setActiveFeature({ title: "Премиум-профиль навсегда", price: 1490 });
    setPaymentStep(true);
  };

  const handleBoostListing = () => {
    setActiveFeature({ title: "Поднятие резюме/вакансии в поиске", price: 290 });
    setPaymentStep(true);
  };

  const confirmPayment = async () => {
    const updated = { ...profile, isPremium: true };
    await firebaseService.saveUserProfile(updated);
    onUpdateProfile(updated);
    setProfile(updated);
    setPaymentStep(false);
    setActiveFeature(null);
    alert("Оплата прошла успешно! Спасибо, премиум-функции активированы!");
  };

  // Generate customized promotional brand graphics using Gemini Imagen
  const handleGenerateAsset = async () => {
    if (!imgPrompt) return;
    setIsGenerating(true);
    setGeneratedImg('');
    try {
      const response = await fetch('/api/ai/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: imgPrompt, size: imgSize })
      });
      const data = await response.json();
      if (data.success && data.imageUrl) {
        setGeneratedImg(data.imageUrl);
      }
    } catch (e) {
      console.error(e);
      alert("Не удалось сгенерировать изображение. Попробуйте еще раз.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 md:p-8 space-y-8 text-xs text-slate-300" id="paid-services-panel">
      
      {/* 1. Pricing / Premium packages cards */}
      <div className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Crown className="w-5 h-5 text-yellow-500" />
          <h2 className="text-base font-bold text-white font-display">Платные услуги для продвижения</h2>
        </div>
        <p className="text-slate-400">Повысьте видимость вашего профиля или вакансии, чтобы находить идеальные совпадения в несколько раз быстрее!</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {/* Package 1: Resume/Vacancy Highlight */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="p-2 bg-indigo-500/10 text-indigo-400 w-fit rounded-lg">
                <Flame className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-bold text-sm text-white">Выделение цветом</h3>
              <p className="text-slate-400 leading-relaxed text-[11px]">Ваша вакансия или резюме выделяется яркой рамкой и мягким свечением в поисковой выдаче.</p>
            </div>
            <div className="space-y-2">
              <div className="text-lg font-bold text-white">190 RUB <span className="text-slate-500 text-xs font-normal">/ 7 дней</span></div>
              <button onClick={handleBoostListing} className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-all bg-primary">Активировать</button>
            </div>
          </div>

          {/* Package 2: Top Search Boost */}
          <div className="bg-slate-950 border border-indigo-500/30 rounded-xl p-5 space-y-4 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-2 right-2 bg-indigo-600/15 border border-indigo-500/35 text-indigo-400 text-[8px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider">Популярно</div>
            <div className="space-y-2">
              <div className="p-2 bg-amber-500/10 text-amber-500 w-fit rounded-lg">
                <ArrowUp className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm text-white">Поднятие в ТОП</h3>
              <p className="text-slate-400 leading-relaxed text-[11px]">Автоматический подъем карточки на первую страницу поиска ежедневно в течение недели.</p>
            </div>
            <div className="space-y-2">
              <div className="text-lg font-bold text-white">290 RUB <span className="text-slate-500 text-xs font-normal">/ 7 дней</span></div>
              <button onClick={handleBoostListing} className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-all bg-primary">Активировать</button>
            </div>
          </div>

          {/* Package 3: Premium Badge */}
          <div className={`border rounded-xl p-5 space-y-4 flex flex-col justify-between transition-all ${
            profile.isPremium 
              ? 'border-emerald-500/40 bg-emerald-950/5' 
              : 'border-slate-800 bg-slate-950 hover:border-slate-700'
          }`}>
            <div className="space-y-2">
              <div className="p-2 bg-yellow-500/10 text-yellow-500 w-fit rounded-lg">
                <Crown className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm text-white">Премиум статус</h3>
              <p className="text-slate-400 leading-relaxed text-[11px]">Золотая корона в профиле, приоритетный показ работодателям, безлимитные отклики и чаты.</p>
            </div>
            <div className="space-y-2">
              {profile.isPremium ? (
                <div className="py-2 px-3 bg-emerald-500/10 text-emerald-400 font-bold rounded-lg text-center flex items-center justify-center gap-1.5">
                  <Check className="w-4 h-4" />
                  Уже активирован
                </div>
              ) : (
                <>
                  <div className="text-lg font-bold text-white">1,490 RUB <span className="text-slate-500 text-xs font-normal">/ навсегда</span></div>
                  <button onClick={handlePurchasePremium} className="w-full py-2 bg-yellow-500 hover:bg-yellow-600 text-slate-950 font-bold rounded-lg transition-all">Купить Premium</button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. AI Generative asset section (Imagen integration) */}
      <div className="bg-slate-950/60 p-6 border border-slate-800 rounded-2xl space-y-5">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-5 h-5 text-indigo-400" />
          <h3 className="font-bold text-sm text-white font-display">ИИ-Студия брендинга (Imagen 3.0)</h3>
        </div>
        <p className="text-slate-400 leading-relaxed">
          Создайте уникальный логотип компании, обложку для вакансии или брендированный аватар профиля с помощью генеративной модели Gemini. Выберите разрешение до 4K!
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          {/* Left panel inputs */}
          <div className="space-y-4">
            <div>
              <label className="text-slate-500 block mb-1">Текстовый промпт для генерации</label>
              <textarea
                value={imgPrompt}
                onChange={(e) => setImgPrompt(e.target.value)}
                placeholder="Напр. Минималистичный векторный логотип финтех стартапа с буквой J, футуристичный неоновый дизайн на темном фоне..."
                rows={4}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-3 text-xs outline-none focus:border-indigo-500"
              />
            </div>

            {/* Quality resolution settings */}
            <div>
              <label className="text-slate-500 block mb-1">Разрешение изображения (Размер)</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: '1K', label: '1K HD (1024x1024)' },
                  { id: '2K', label: '2K UHD (1440x1440)' },
                  { id: '4K', label: '4K PRO (2160x2160)' }
                ].map(size => (
                  <button
                    key={size.id}
                    onClick={() => setImgSize(size.id as any)}
                    className={`py-2 px-1 rounded-lg border text-center transition-all ${
                      imgSize === size.id 
                        ? 'border-indigo-500 bg-indigo-600/10 text-indigo-400 font-bold' 
                        : 'border-slate-850 bg-slate-950 hover:border-slate-700 text-slate-400'
                    }`}
                  >
                    {size.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleGenerateAsset}
              disabled={isGenerating || !imgPrompt}
              id="generate-image-btn"
              className="py-2.5 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-xs transition-all flex items-center gap-2 disabled:opacity-50 bg-primary"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Генерация...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Сгенерировать бренд-арт</span>
                </>
              )}
            </button>
          </div>

          {/* Right panel output showcase */}
          <div className="bg-slate-950 border border-slate-850 rounded-xl p-4 flex flex-col items-center justify-center min-h-[250px] relative">
            {generatedImg ? (
              <div className="space-y-4 w-full flex flex-col items-center">
                <img
                  src={generatedImg}
                  alt="Generated Asset"
                  referrerPolicy="no-referrer"
                  className="max-h-60 rounded-xl object-contain bg-slate-900 border border-slate-800"
                />
                <div className="flex gap-2 w-full">
                  <a
                    href={generatedImg}
                    download={`jobspace_branding_${imgSize}.png`}
                    className="flex-1 py-2 border border-slate-800 hover:border-slate-700 hover:text-white rounded-lg flex items-center justify-center gap-1.5 font-semibold transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Скачать ({imgSize})
                  </a>
                </div>
              </div>
            ) : (
              <div className="text-center text-slate-600 space-y-2">
                <ImageIcon className="w-10 h-10 mx-auto opacity-40" />
                <p className="text-[11px] font-medium">Сгенерированное изображение появится здесь</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. Safe Checkout Modal */}
      {paymentStep && activeFeature && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-5"
          >
            <div className="text-center space-y-2">
              <Crown className="w-12 h-12 text-yellow-500 mx-auto" />
              <h3 className="text-lg font-bold text-white font-display">Безопасная оплата услуг</h3>
              <p className="text-slate-400 text-xs">Платформа гарантирует 100% безопасность транзакции.</p>
            </div>

            <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex justify-between items-center text-xs">
              <span className="text-slate-400">{activeFeature.title}</span>
              <span className="text-white font-bold">{activeFeature.price} RUB</span>
            </div>

            {/* Cards Detail simulation */}
            <div className="space-y-3">
              <div>
                <label className="text-slate-500 block mb-1">Номер карты</label>
                <input
                  type="text"
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 text-center font-mono text-sm outline-none"
                  placeholder="4276 •••• •••• ••••"
                  defaultValue="4276 5500 1234 5678"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-500 block mb-1">Срок действия</label>
                  <input
                    type="text"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 text-center font-mono text-xs outline-none"
                    placeholder="ММ/ГГ"
                    defaultValue="12/28"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">CVC / CVV</label>
                  <input
                    type="password"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 text-center font-mono text-xs outline-none"
                    placeholder="•••"
                    defaultValue="123"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setPaymentStep(false)}
                className="flex-1 py-2 border border-slate-800 text-slate-400 hover:border-slate-700 font-medium rounded-lg transition-all"
              >
                Отмена
              </button>
              <button
                onClick={confirmPayment}
                className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-all shadow-lg shadow-indigo-600/25 bg-primary"
              >
                Оплатить {activeFeature.price} ₽
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
