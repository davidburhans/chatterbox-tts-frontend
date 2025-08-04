
import React, { useState, useEffect, useMemo } from 'react';
import { useStore } from '../state/store';
import { generateTts } from '../services/api';
import type { VoiceMode, CustomTTSRequest } from '../types';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Select } from './common/Select';
import { Slider } from './common/Slider';
import { Toggle } from './common/Toggle';
import { Input } from './common/Input';
import { SparklesIcon, PlayIcon, DownloadIcon } from './icons';

export const TtsGenerator: React.FC = () => {
    const { predefinedVoices, referenceFiles, settings, addNotification } = useStore();
    const [text, setText] = useState('Hello world! This is a test of the Chatterbox TTS system.');
    const [voiceMode, setVoiceMode] = useState<VoiceMode>('predefined');
    const [selectedPredefined, setSelectedPredefined] = useState('');
    const [selectedClone, setSelectedClone] = useState('');
    const [generatedAudioUrl, setGeneratedAudioUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [showAdvanced, setShowAdvanced] = useState(false);

    const [advancedSettings, setAdvancedSettings] = useState({
        split_text: true,
        chunk_size: 120,
        temperature: 0.7,
        exaggeration: 1.1,
        cfg_weight: 4,
        speed_factor: 1.0,
        seed: ''
    });

    useEffect(() => {
        // When global settings load, update the local advanced settings.
        // Preserve local state (like the seed) by merging.
        if (settings?.audio_processing) {
            setAdvancedSettings(prev => ({
                ...prev, // Keep local values like seed
                ...settings.audio_processing, // Apply server-side defaults
            }));
        }
    }, [settings]);

    useEffect(() => {
        if (predefinedVoices.length > 0) {
            setSelectedPredefined(predefinedVoices[0].filename);
        }
    }, [predefinedVoices]);

    useEffect(() => {
        if (referenceFiles.length > 0) {
            setSelectedClone(referenceFiles[0]);
        }
    }, [referenceFiles]);

    const handleGenerate = async () => {
        if (!text.trim()) {
            addNotification({ message: 'Text input cannot be empty.', type: 'error' });
            return;
        }
        setIsLoading(true);
        setGeneratedAudioUrl(null);
        
        const requestBody: CustomTTSRequest = {
            text,
            voice_mode: voiceMode,
            ...advancedSettings,
            seed: advancedSettings.seed ? parseInt(advancedSettings.seed, 10) : undefined,
        };

        if (voiceMode === 'predefined') {
            if (!selectedPredefined) {
                addNotification({ message: 'Please select a predefined voice.', type: 'error' });
                setIsLoading(false);
                return;
            }
            requestBody.predefined_voice_id = selectedPredefined;
        } else {
            if (!selectedClone) {
                addNotification({ message: 'Please select a reference audio for cloning.', type: 'error' });
                setIsLoading(false);
                return;
            }
            requestBody.reference_audio_filename = selectedClone;
        }

        try {
            const audioBlob = await generateTts(requestBody);
            const url = URL.createObjectURL(audioBlob);
            setGeneratedAudioUrl(url);
            addNotification({ message: 'Speech generated successfully!', type: 'success' });
        } catch (error) {
            console.error('TTS Generation Error:', error);
            addNotification({ message: `Generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`, type: 'error' });
        } finally {
            setIsLoading(false);
        }
    };

    const voiceOptions = useMemo(() => {
        return voiceMode === 'predefined' ? predefinedVoices : referenceFiles.map(f => ({ name: f, filename: f }));
    }, [voiceMode, predefinedVoices, referenceFiles]);

    const handleSettingChange = (key: keyof typeof advancedSettings, value: any) => {
        setAdvancedSettings(prev => ({ ...prev, [key]: value }));
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 p-4 sm:p-6 lg:p-8">
            <div className="lg:col-span-2 space-y-6">
                <Card title="Text-to-Speech" titleIcon={<SparklesIcon className="w-6 h-6 text-indigo-400" />}>
                    <div className="space-y-4">
                        <textarea
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            placeholder="Enter text to synthesize..."
                            className="w-full h-48 p-3 bg-gray-700 border border-gray-600 rounded-md focus:ring-indigo-500 focus:border-indigo-500 transition"
                        />
                        <div className="flex justify-between items-center">
                            <Button
                                onClick={handleGenerate}
                                isLoading={isLoading}
                                icon={<PlayIcon className="w-5 h-5 mr-2" />}
                            >
                                Generate Speech
                            </Button>
                            {generatedAudioUrl && (
                                <div className="flex items-center gap-4">
                                    <audio controls src={generatedAudioUrl} className="h-10"></audio>
                                    <a href={generatedAudioUrl} download="chatterbox_tts.wav">
                                        <Button variant="secondary" icon={<DownloadIcon className="w-5 h-5 mr-2" />}>
                                            Download
                                        </Button>
                                    </a>
                                </div>
                            )}
                        </div>
                    </div>
                </Card>
            </div>
            <div className="space-y-6">
                <Card title="Voice Configuration">
                    <div className="space-y-4">
                        <div className="flex space-x-2 bg-gray-700 p-1 rounded-md">
                            <button onClick={() => setVoiceMode('predefined')} className={`w-full py-2 text-sm rounded ${voiceMode === 'predefined' ? 'bg-indigo-600 text-white' : 'hover:bg-gray-600'}`}>Predefined</button>
                            <button onClick={() => setVoiceMode('clone')} className={`w-full py-2 text-sm rounded ${voiceMode === 'clone' ? 'bg-indigo-600 text-white' : 'hover:bg-gray-600'}`}>Clone</button>
                        </div>
                        <Select 
                            label={voiceMode === 'predefined' ? "Predefined Voice" : "Reference Audio"}
                            value={voiceMode === 'predefined' ? selectedPredefined : selectedClone}
                            onChange={(e) => voiceMode === 'predefined' ? setSelectedPredefined(e.target.value) : setSelectedClone(e.target.value)}
                        >
                            {voiceOptions.length > 0 ? (
                                voiceOptions.map(opt => <option key={opt.filename} value={opt.filename}>{opt.name}</option>)
                            ) : (
                                <option disabled>No voices available</option>
                            )}
                        </Select>
                    </div>
                </Card>
                <Card title="Advanced Settings">
                     <div className="space-y-4">
                        <button onClick={() => setShowAdvanced(!showAdvanced)} className="text-indigo-400 text-sm hover:underline w-full text-left">
                            {showAdvanced ? 'Hide' : 'Show'} Advanced Settings
                        </button>
                        {showAdvanced && (
                            <div className="space-y-4 pt-4 border-t border-gray-700">
                                <Toggle label="Split Text" enabled={advancedSettings.split_text} onChange={(val) => handleSettingChange('split_text', val)} />
                                <Slider label="Chunk Size" min="50" max="500" value={advancedSettings.chunk_size} onChange={(e) => handleSettingChange('chunk_size', parseInt(e.target.value))} />
                                <Slider label="Temperature" min="0" max="1.5" step="0.05" value={advancedSettings.temperature} onChange={(e) => handleSettingChange('temperature', parseFloat(e.target.value))} />
                                <Slider label="Exaggeration" min="0" max="2" step="0.05" value={advancedSettings.exaggeration} onChange={(e) => handleSettingChange('exaggeration', parseFloat(e.target.value))} />
                                <Slider label="CFG Weight" min="1" max="10" step="0.5" value={advancedSettings.cfg_weight} onChange={(e) => handleSettingChange('cfg_weight', parseFloat(e.target.value))} />
                                <Slider label="Speed Factor" min="0.5" max="2" step="0.1" value={advancedSettings.speed_factor} onChange={(e) => handleSettingChange('speed_factor', parseFloat(e.target.value))} />
                                <Input label="Seed (Optional)" type="number" placeholder="Enter a number" value={advancedSettings.seed} onChange={(e) => handleSettingChange('seed', e.target.value)} />
                            </div>
                        )}
                    </div>
                </Card>
            </div>
        </div>
    );
};