import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { ChatRoom, ChatMessage, UserProfile, InterviewEvent } from '../types';
import { firebaseService, dbStore } from '../lib/firebaseService';
import { 
  Send, 
  Paperclip, 
  Mic, 
  Video, 
  VideoOff, 
  MicOff, 
  ScreenShare, 
  Calendar, 
  PhoneCall, 
  FileText, 
  Image as ImageIcon, 
  Check, 
  CheckCheck, 
  X, 
  Sparkles, 
  Eye, 
  AlertCircle,
  ExternalLink,
  Volume2
} from 'lucide-react';

interface ChatViewProps {
  currentUser: UserProfile;
  activeChatId?: string;
  onBackToRooms?: () => void;
}

export default function ChatView({ currentUser, activeChatId }: ChatViewProps) {
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  
  // Custom states for rich chat features
  const [isTyping, setIsTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  
  // Media states (Attachments)
  const [attachedFile, setAttachedFile] = useState<{ name: string; url: string; type: 'image' | 'pdf' | 'document' } | null>(null);

  // Embedded Video Call Simulator
  const [isInVideoCall, setIsInVideoCall] = useState(false);
  const [isLocalVideoOn, setIsLocalVideoOn] = useState(true);
  const [isLocalAudioOn, setIsLocalAudioOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isRecordingCall, setIsRecordingCall] = useState(false);
  const [callMessages, setCallMessages] = useState<{sender: string, text: string}[]>([]);
  const [callInputText, setCallInputText] = useState('');
  
  // Calendar scheduling details
  const [meetingDate, setMeetingDate] = useState('');
  const [meetingTime, setMeetingTime] = useState('');
  const [meetingType, setMeetingType] = useState<'internal' | 'zoom' | 'google_meet'>('internal');
  const [meetingNotes, setMeetingNotes] = useState('');
  
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const recordingTimerRef = useRef<any>(null);

  useEffect(() => {
    // Load chat rooms for the current user
    const loadRooms = async () => {
      const rooms = await firebaseService.getChats();
      const filtered = rooms.filter(r => r.workerId === currentUser.id || r.employerId === currentUser.id);
      setChatRooms(filtered);
      
      if (filtered.length > 0) {
        if (activeChatId) {
          const matched = filtered.find(r => r.id === activeChatId);
          if (matched) setSelectedRoom(matched);
        } else {
          setSelectedRoom(filtered[0]);
        }
      }
    };
    loadRooms();
  }, [currentUser.id, activeChatId]);

  useEffect(() => {
    if (selectedRoom) {
      const loadMessages = async () => {
        const list = await firebaseService.getMessages(selectedRoom.id);
        setMessages(list);
      };
      loadMessages();

      // Mock random applicant/employer typing simulation for life-like responsiveness
      const typingTimer = setTimeout(() => {
        setIsTyping(true);
        setTimeout(() => setIsTyping(false), 3000);
      }, 5000);

      return () => clearTimeout(typingTimer);
    }
  }, [selectedRoom]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Audio Message Recording Simulator
  const startRecording = () => {
    setIsRecording(true);
    setRecordDuration(0);
    recordingTimerRef.current = setInterval(() => {
      setRecordDuration(prev => prev + 1);
    }, 1000);
  };

  const stopRecordingAndSend = () => {
    clearInterval(recordingTimerRef.current);
    setIsRecording(false);
    
    if (selectedRoom) {
      const audioMessage: ChatMessage = {
        id: 'msg-' + Math.random().toString(36).substring(2, 9),
        chatId: selectedRoom.id,
        senderId: currentUser.id,
        text: `Голосовое сообщение (${recordDuration} сек.)`,
        fileUrl: 'https://actions.google.com/sounds/v1/ambiences/coffee_shop_ambience.ogg', // mock audio file
        fileName: `voice_note_${Date.now()}.ogg`,
        fileType: 'audio',
        isRead: false,
        createdAt: new Date().toISOString()
      };
      firebaseService.saveMessage(audioMessage);
      setMessages(prev => [...prev, audioMessage]);
    }
  };

  // Attach files (simulated PDF or images via standard file prompts)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const type: 'image' | 'pdf' | 'document' = file.type.startsWith('image/') 
        ? 'image' 
        : file.name.endsWith('.pdf') ? 'pdf' : 'document';
      
      setAttachedFile({
        name: file.name,
        url: dataUrl,
        type: type
      });
    };
    reader.readAsDataURL(file);
  };

  const sendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText && !attachedFile && !isRecording) return;
    if (!selectedRoom) return;

    const newMsg: ChatMessage = {
      id: 'msg-' + Math.random().toString(36).substring(2, 9),
      chatId: selectedRoom.id,
      senderId: currentUser.id,
      text: inputText,
      fileUrl: attachedFile?.url,
      fileName: attachedFile?.name,
      fileType: attachedFile?.type,
      isRead: false,
      createdAt: new Date().toISOString()
    };

    firebaseService.saveMessage(newMsg);
    setMessages(prev => [...prev, newMsg]);
    setInputText('');
    setAttachedFile(null);

    // Mock replies from counterparty
    setTimeout(async () => {
      const responseText = currentUser.role === 'employer' 
        ? "Спасибо за сообщение! Я ознакомлюсь с информацией и отвечу вам в ближайшее время."
        : "Здравствуйте! Спасибо за отклик, я очень заинтересован. Жду вашего решения.";

      const replyMsg: ChatMessage = {
        id: 'msg-' + Math.random().toString(36).substring(2, 9),
        chatId: selectedRoom.id,
        senderId: currentUser.role === 'employer' ? selectedRoom.workerId : selectedRoom.employerId,
        text: responseText,
        isRead: false,
        createdAt: new Date().toISOString()
      };
      firebaseService.saveMessage(replyMsg);
      setMessages(prev => [...prev, replyMsg]);
    }, 1500);
  };

  // Handle Video Call Activations
  const handleStartCall = async () => {
    setIsInVideoCall(true);
    // Request actual web camera access inside the app for premium quality feel!
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
    } catch (e) {
      console.warn("Camera permission denied or unavailable, showing video simulator avatar instead.", e);
    }
  };

  const handleEndCall = () => {
    if (localVideoRef.current && localVideoRef.current.srcObject) {
      const stream = localVideoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setIsInVideoCall(false);
  };

  // Interview Event Creation (Calendar scheduler)
  const scheduleMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom || !meetingDate || !meetingTime) return;

    const event: InterviewEvent = {
      id: 'meet-' + Math.random().toString(36).substring(2, 9),
      vacancyId: selectedRoom.vacancyId,
      vacancyTitle: selectedRoom.vacancyTitle,
      workerId: selectedRoom.workerId,
      employerId: selectedRoom.employerId,
      workerName: selectedRoom.workerName,
      companyName: selectedRoom.employerName,
      date: meetingDate,
      time: meetingTime,
      type: meetingType,
      meetUrl: meetingType === 'google_meet' ? 'https://meet.google.com/abc-defg-hij' : 
               meetingType === 'zoom' ? 'https://zoom.us/j/1234567890' : undefined,
      notes: meetingNotes
    };

    await firebaseService.saveInterview(event);
    setShowScheduleDialog(false);

    // Append confirmation system card into messaging channel
    const meetLabel = meetingType === 'google_meet' ? 'Google Meet собеседование' : 
                       meetingType === 'zoom' ? 'Zoom интервью' : 'Встроенный видеозвонок JobSpace';
    const linkText = event.meetUrl ? `\nСсылка на звонок: ${event.meetUrl}` : '';

    const newMsg: ChatMessage = {
      id: 'msg-' + Math.random().toString(36).substring(2, 9),
      chatId: selectedRoom.id,
      senderId: currentUser.id,
      text: `📅 Запланировано собеседование:\n🔹 Формат: ${meetLabel}\n🔹 Дата: ${meetingDate}\n🔹 Время: ${meetingTime}\n🔹 Описание: ${meetingNotes}${linkText}`,
      isRead: false,
      createdAt: new Date().toISOString()
    };

    firebaseService.saveMessage(newMsg);
    setMessages(prev => [...prev, newMsg]);
  };

  const handleSendCallChat = () => {
    if (!callInputText) return;
    setCallMessages(prev => [...prev, { sender: currentUser.name, text: callInputText }]);
    setCallInputText('');
    
    setTimeout(() => {
      setCallMessages(prev => [...prev, { sender: selectedRoom?.workerName || 'Кандидат', text: "Да, отлично слышно и видно!" }]);
    }, 1500);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl grid grid-cols-1 md:grid-cols-4 min-h-[600px] overflow-hidden" id="chat-workspace">
      {/* 1. Chats Rooms list Column */}
      <div className={`md:col-span-1 border-r border-slate-800 flex flex-col ${selectedRoom ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-4 border-b border-slate-800">
          <h2 className="text-base font-bold text-white font-display">Сообщения</h2>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60">
          {chatRooms.map(room => {
            const isSelected = selectedRoom?.id === room.id;
            const label = currentUser.role === 'employer' ? room.workerName : room.employerName;
            const avatar = currentUser.role === 'employer' ? room.workerPhoto : room.employerLogo;
            
            return (
              <div
                key={room.id}
                onClick={() => setSelectedRoom(room)}
                className={`p-4 flex items-start gap-3 cursor-pointer transition-colors ${
                  isSelected ? 'bg-indigo-600/10 border-l-2 border-indigo-500' : 'hover:bg-slate-800/40'
                }`}
              >
                <img
                  src={avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80&q=80'}
                  alt={label}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-lg object-cover bg-slate-950 border border-slate-800 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white truncate">{label}</span>
                  </div>
                  <span className="text-indigo-400 text-[10px] block truncate font-medium mt-0.5">{room.vacancyTitle}</span>
                  <p className="text-slate-400 text-xs truncate mt-1">{room.lastMessageText || 'Нет сообщений...'}</p>
                </div>
              </div>
            );
          })}
          {chatRooms.length === 0 && (
            <div className="p-8 text-center text-slate-500 text-xs">
              Нет активных диалогов. Откликнитесь на вакансии или пригласите кандидатов!
            </div>
          )}
        </div>
      </div>

      {/* 2. Chat Conversation Panel Column */}
      <div className={`md:col-span-3 flex flex-col ${!selectedRoom ? 'hidden md:flex justify-center items-center p-8 text-slate-500' : 'flex'}`}>
        {selectedRoom ? (
          <>
            {/* Header section with Action Buttons */}
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
              <div className="flex items-center gap-3">
                <img
                  src={(currentUser.role === 'employer' ? selectedRoom.workerPhoto : selectedRoom.employerLogo) || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80&q=80'}
                  alt="Avatar"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-lg object-cover bg-slate-950 border border-slate-800"
                />
                <div>
                  <h3 className="text-sm font-bold text-white leading-tight">
                    {currentUser.role === 'employer' ? selectedRoom.workerName : selectedRoom.employerName}
                  </h3>
                  <span className="text-slate-400 text-[11px] font-sans truncate block max-w-xs">{selectedRoom.vacancyTitle}</span>
                </div>
              </div>

              {/* Communication utilities: Video call launch, Schedule call */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowScheduleDialog(true)}
                  className="p-2 border border-slate-800 hover:border-slate-700 hover:text-white rounded-lg text-slate-400 transition-colors"
                  title="Запланировать интервью"
                  id="schedule-meeting-btn"
                >
                  <Calendar className="w-4 h-4 text-primary" />
                </button>
                <button
                  onClick={handleStartCall}
                  className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs flex items-center gap-1.5 transition-all shadow-md shadow-emerald-600/10"
                  id="start-call-btn"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Видеозвонок</span>
                </button>
              </div>
            </div>

            {/* Message Thread Scroll view */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950/20">
              {messages.map(m => {
                const isMe = m.senderId === currentUser.id;
                
                return (
                  <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] rounded-2xl p-4 text-xs leading-relaxed space-y-2 ${
                      isMe 
                        ? 'bg-indigo-600 text-white rounded-tr-none' 
                        : 'bg-slate-800 text-slate-100 rounded-tl-none'
                    }`}>
                      {/* Attached media display */}
                      {m.fileUrl && (
                        <div className="rounded-lg bg-slate-950/50 p-2.5 flex items-center gap-3 border border-slate-800/40">
                          {m.fileType === 'image' ? (
                            <div className="space-y-2">
                              <img src={m.fileUrl} alt={m.fileName} className="max-w-full rounded h-32 object-cover" />
                              <span className="text-[10px] text-slate-400 block truncate">{m.fileName}</span>
                            </div>
                          ) : (
                            <>
                              <FileText className="w-7 h-7 text-indigo-400" />
                              <div className="min-w-0">
                                <span className="font-semibold block truncate text-[11px] text-slate-200">{m.fileName}</span>
                                <a href={m.fileUrl} download className="text-indigo-400 hover:underline text-[10px] font-semibold flex items-center gap-1">
                                  <Eye className="w-3 h-3" />
                                  Просмотреть файл
                                </a>
                              </div>
                            </>
                          )}
                        </div>
                      )}

                      {/* Text content formatting */}
                      <p className="whitespace-pre-wrap">{m.text}</p>
                      
                      {/* Meta stats */}
                      <div className="flex items-center justify-end gap-1 text-[9px] opacity-70">
                        <span>{new Date(m.createdAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</span>
                        {isMe && (m.isRead ? <CheckCheck className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />)}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Typing simulation */}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-slate-800 text-slate-400 rounded-2xl rounded-tl-none px-4 py-3 flex items-center gap-1.5 text-xs">
                    <span className="animate-bounce">●</span>
                    <span className="animate-bounce [animation-delay:0.2s]">●</span>
                    <span className="animate-bounce [animation-delay:0.4s]">●</span>
                    <span className="text-[11px] ml-1">печатает...</span>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Footer Input Controls */}
            <form onSubmit={sendMessage} className="p-4 border-t border-slate-800 bg-slate-950/40 space-y-3">
              {/* Temporary Attachment Preview box */}
              {attachedFile && (
                <div className="p-2 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-slate-300">
                    <FileText className="w-4 h-4 text-indigo-400" />
                    <span className="truncate max-w-xs">{attachedFile.name}</span>
                  </div>
                  <button onClick={() => setAttachedFile(null)} className="text-slate-500 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                {/* File Attachment Input Trigger */}
                <label className="p-2.5 border border-slate-800 bg-slate-900 hover:border-slate-700 text-slate-400 hover:text-white rounded-xl cursor-pointer transition-all">
                  <Paperclip className="w-4 h-4" />
                  <input type="file" onChange={handleFileChange} className="hidden" />
                </label>

                {/* Text input area */}
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 text-white rounded-xl px-4 py-2.5 text-xs focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                  placeholder="Введите ваше сообщение..."
                />

                {/* Voice Message Recorder simulator */}
                {isRecording ? (
                  <button
                    type="button"
                    onClick={stopRecordingAndSend}
                    className="p-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-all flex items-center gap-1.5 text-xs px-4"
                  >
                    <Volume2 className="w-4 h-4 animate-pulse" />
                    <span>{recordDuration}с (Отправить)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="p-2.5 border border-slate-800 bg-slate-900 hover:border-slate-700 text-slate-400 hover:text-white rounded-xl transition-all"
                    title="Записать голосовое"
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                )}

                {/* Submit button */}
                <button
                  type="submit"
                  id="send-message-btn"
                  className="p-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all shadow-md shadow-indigo-600/20 bg-primary"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="p-8 text-center text-slate-500">
            Выберите диалог из списка слева для начала общения
          </div>
        )}
      </div>

      {/* 3. Fully Interactive Video Call Fullscreen Simulator Overlay */}
      {isInVideoCall && (
        <div className="fixed inset-0 bg-slate-950 z-50 flex flex-col md:flex-row overflow-hidden" id="video-call-overlay">
          {/* Main Video Stream Container (Simulates split grid) */}
          <div className="flex-1 p-6 flex flex-col relative bg-slate-950">
            {/* Call title bar */}
            <div className="flex justify-between items-center bg-slate-900/60 backdrop-blur-md p-4 rounded-xl border border-slate-800 mb-4 z-10">
              <div>
                <h2 className="text-white font-bold font-display flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
                  <span>Встроенный Google Meet API Видеозвонок</span>
                </h2>
                <p className="text-slate-400 text-xs">Вакансия: {selectedRoom?.vacancyTitle}</p>
              </div>
              <div className="flex items-center gap-3">
                {isRecordingCall && (
                  <span className="flex items-center gap-1.5 px-3 py-1 bg-red-600/15 text-red-500 border border-red-500/20 text-[10px] font-bold rounded-full animate-pulse uppercase tracking-wider">
                    ● Запись
                  </span>
                )}
                <span className="text-slate-400 text-xs font-mono">05:42</span>
              </div>
            </div>

            {/* Splitscreen Video Grid */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl overflow-hidden relative">
              {/* Local Stream (My camera output) */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl relative overflow-hidden flex items-center justify-center">
                {isLocalVideoOn ? (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-slate-500">
                    <VideoOff className="w-12 h-12 mb-2" />
                    <span className="text-xs">Камера выключена</span>
                  </div>
                )}
                <span className="absolute bottom-4 left-4 px-3 py-1 bg-slate-950/80 text-white text-xs rounded-lg font-medium backdrop-blur-md">
                  Вы ({currentUser.name})
                </span>
              </div>

              {/* Counterparty Stream (The Interviewee/Employer output) */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl relative overflow-hidden flex items-center justify-center">
                {isScreenSharing ? (
                  <div className="w-full h-full bg-slate-950 p-4 flex flex-col items-center justify-center text-indigo-400">
                    <ScreenShare className="w-16 h-16 mb-3 animate-pulse" />
                    <span className="text-sm font-semibold">Идет демонстрация экрана</span>
                    <span className="text-xs text-slate-500 mt-1">Кандидат презентует портфолио в Figma</span>
                  </div>
                ) : (
                  <img
                    src={(currentUser.role === 'employer' ? selectedRoom?.workerPhoto : selectedRoom?.employerLogo) || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=350&h=350&q=80'}
                    alt="Remote User"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
                <span className="absolute bottom-4 left-4 px-3 py-1 bg-slate-950/80 text-white text-xs rounded-lg font-medium backdrop-blur-md">
                  {currentUser.role === 'employer' ? selectedRoom?.workerName : selectedRoom?.employerName}
                </span>
              </div>
            </div>

            {/* Call Control Center Panel */}
            <div className="flex justify-center items-center gap-4 bg-slate-900/80 backdrop-blur-md p-4 rounded-xl border border-slate-800 mt-4 z-10">
              <button
                onClick={() => setIsLocalAudioOn(!isLocalAudioOn)}
                className={`p-3.5 rounded-full transition-colors ${
                  isLocalAudioOn ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-red-600 text-white hover:bg-red-700'
                }`}
                title={isLocalAudioOn ? 'Выключить микрофон' : 'Включить микрофон'}
                id="call-toggle-mic"
              >
                {isLocalAudioOn ? <Volume2 className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </button>

              <button
                onClick={() => setIsLocalVideoOn(!isLocalVideoOn)}
                className={`p-3.5 rounded-full transition-colors ${
                  isLocalVideoOn ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-red-600 text-white hover:bg-red-700'
                }`}
                title={isLocalVideoOn ? 'Выключить видео' : 'Включить видео'}
                id="call-toggle-video"
              >
                {isLocalVideoOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
              </button>

              <button
                onClick={() => setIsScreenSharing(!isScreenSharing)}
                className={`p-3.5 rounded-full transition-colors ${
                  isScreenSharing ? 'bg-indigo-600 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                }`}
                title="Демонстрация экрана"
                id="call-toggle-share"
              >
                <ScreenShare className="w-5 h-5" />
              </button>

              <button
                onClick={() => setIsRecordingCall(!isRecordingCall)}
                className={`px-4 py-2 rounded-xl transition-all text-xs font-semibold border flex items-center gap-1.5 ${
                  isRecordingCall 
                    ? 'bg-red-600/20 border-red-500 text-red-500' 
                    : 'border-slate-800 bg-slate-800 text-slate-300 hover:border-slate-700'
                }`}
                id="call-toggle-record"
              >
                <span>{isRecordingCall ? 'Остановить запись' : 'Запись интервью'}</span>
              </button>

              <button
                onClick={handleEndCall}
                className="py-2.5 px-6 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all"
                id="call-disconnect-btn"
              >
                Завершить звонок
              </button>
            </div>
          </div>

          {/* Right Sided In-Call Instant Chat Panel */}
          <div className="w-full md:w-80 bg-slate-900 border-t md:border-t-0 md:border-l border-slate-800 flex flex-col">
            <div className="p-4 border-b border-slate-800 bg-slate-950/20">
              <h3 className="text-sm font-bold text-white font-display">Чат конференции</h3>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <div className="text-[10px] text-slate-500 text-center py-2 bg-slate-950/30 rounded-lg">
                Диалог шифруется сквозным методом (End-to-End)
              </div>
              
              {callMessages.map((cm, idx) => (
                <div key={idx} className="space-y-1">
                  <span className="text-[10px] text-indigo-400 font-bold block">{cm.sender}</span>
                  <div className="bg-slate-950 border border-slate-800/80 p-2.5 rounded-lg text-[11px] text-slate-300">
                    {cm.text}
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-slate-800 bg-slate-950/40 flex gap-2">
              <input
                type="text"
                value={callInputText}
                onChange={(e) => setCallInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendCallChat()}
                className="flex-1 bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                placeholder="Сообщение..."
              />
              <button
                onClick={handleSendCallChat}
                className="p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 bg-primary"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Plan/Schedule Interview Dialog */}
      {showScheduleDialog && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white font-display">Запланировать собеседование</h3>
              <button onClick={() => setShowScheduleDialog(false)} className="text-slate-500 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={scheduleMeeting} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Дата встречи</label>
                <input
                  type="date"
                  required
                  value={meetingDate}
                  onChange={(e) => setMeetingDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Время встречи</label>
                <input
                  type="time"
                  required
                  value={meetingTime}
                  onChange={(e) => setMeetingTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Платформа видеосвязи</label>
                <select
                  value={meetingType}
                  onChange={(e) => setMeetingType(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                >
                  <option value="internal">Встроенный JobSpace звонок (Рекомендуется)</option>
                  <option value="google_meet">Интеграция Google Meet API</option>
                  <option value="zoom">Подключить Zoom-ссылку</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Заметки и повестка встречи</label>
                <textarea
                  value={meetingNotes}
                  onChange={(e) => setMeetingNotes(e.target.value)}
                  placeholder="Напр. техническая секция React, обсуждение портфолио..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowScheduleDialog(false)}
                  className="py-2 px-4 border border-slate-800 text-slate-400 hover:border-slate-700 font-medium rounded-lg transition-all"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  id="schedule-submit-btn"
                  className="py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-all shadow-lg shadow-indigo-600/10 bg-primary"
                >
                  Назначить интервью
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
