
import React, { useState, useEffect } from 'react';
import { useStore } from './state/store';
import type { View, Notification } from './types';
import { TtsGenerator } from './components/TtsGenerator';
import { FileManager } from './components/FileManager';
import { Settings } from './components/Settings';
import { SparklesIcon, UploadIcon, CogIcon, XCircleIcon } from './components/icons';

const NotificationToast: React.FC<{ notification: Notification; onDismiss: () => void; }> = ({ notification, onDismiss }) => {
    const baseClasses = 'mt-4 mr-4 p-4 rounded-lg shadow-lg text-white flex items-start';
    const variantClasses = {
        success: 'bg-green-600',
        error: 'bg-red-600',
        info: 'bg-blue-600',
    };

    return (
        <div className={`${baseClasses} ${variantClasses[notification.type]}`}>
            <div className="flex-grow">{notification.message}</div>
            <button onClick={onDismiss} className="ml-4 -mr-1 p-1 rounded-full hover:bg-white/20">
                <XCircleIcon className="w-5 h-5"/>
            </button>
        </div>
    );
};

const App: React.FC = () => {
    const [view, setView] = useState<View>('tts');
    const { fetchReferenceFiles, fetchPredefinedVoices, fetchInitialData, notifications, removeNotification } = useStore();

    useEffect(() => {
        // Fetch initial data for the entire app
        fetchReferenceFiles();
        fetchPredefinedVoices();
        fetchInitialData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const navItems = [
        { id: 'tts', label: 'TTS Generation', icon: <SparklesIcon /> },
        { id: 'files', label: 'File Management', icon: <UploadIcon /> },
        { id: 'settings', label: 'Settings', icon: <CogIcon /> },
    ];

    return (
        <div className="h-full flex flex-col bg-gray-900">
            <header className="bg-gray-800 shadow-md z-10">
                <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center">
                            <div className="flex-shrink-0 text-white font-bold text-xl">
                                Chatterbox
                            </div>
                            <div className="hidden md:block">
                                <div className="ml-10 flex items-baseline space-x-4">
                                    {navItems.map((item) => (
                                        <button
                                            key={item.id}
                                            onClick={() => setView(item.id as View)}
                                            className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                                                view === item.id
                                                ? 'bg-indigo-600 text-white'
                                                : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                                            }`}
                                        >
                                            {React.cloneElement(item.icon, { className: 'w-5 h-5' })}
                                            <span>{item.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </nav>
            </header>
            <main className="flex-grow overflow-y-auto">
                {view === 'tts' && <TtsGenerator />}
                {view === 'files' && <FileManager />}
                {view === 'settings' && <Settings />}
            </main>
            {/* Mobile Nav */}
            <nav className="md:hidden bg-gray-800 border-t border-gray-700">
                <div className="flex justify-around">
                     {navItems.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => setView(item.id as View)}
                            className={`flex-1 flex flex-col items-center justify-center py-2 text-xs font-medium transition-colors ${
                                view === item.id
                                ? 'text-indigo-400'
                                : 'text-gray-400 hover:text-white'
                            }`}
                        >
                            {React.cloneElement(item.icon, { className: 'w-6 h-6 mb-1' })}
                            <span>{item.label}</span>
                        </button>
                    ))}
                </div>
            </nav>
            {/* Notification Container */}
            <div className="fixed top-4 right-0 z-50">
                {notifications.map((n) => (
                    <NotificationToast key={n.id} notification={n} onDismiss={() => removeNotification(n.id)} />
                ))}
            </div>
        </div>
    );
};

export default App;
