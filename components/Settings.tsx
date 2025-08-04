import React, { useState, useEffect } from 'react';
import { useStore } from '../state/store';
import { saveSettings, resetSettings, restartServer } from '../services/api';
import type { AppSettings, PartialAppSettings } from '../types';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Input } from './common/Input';
import { Slider } from './common/Slider';
import { Toggle } from './common/Toggle';
import { Modal } from './common/Modal';
import { CogIcon } from './icons';

// Using a simple deep-equal function as a robust library is not available.
const isEqual = (obj1: any, obj2: any): boolean => {
    // For this app's settings structure, JSON.stringify is a sufficient comparison method.
    try {
        return JSON.stringify(obj1) === JSON.stringify(obj2);
    } catch {
        return false;
    }
};

export const Settings: React.FC = () => {
  const { settings: initialSettings, fetchInitialData, addNotification } = useStore();
  const [currentSettings, setCurrentSettings] = useState<AppSettings | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [showConfirm, setShowConfirm] = useState<'reset' | 'restart' | null>(null);

  useEffect(() => {
    // Deep copy to prevent mutating the store state directly.
    setCurrentSettings(initialSettings ? JSON.parse(JSON.stringify(initialSettings)) : null);
  }, [initialSettings]);

  useEffect(() => {
    if (initialSettings && currentSettings) {
      setIsDirty(!isEqual(initialSettings, currentSettings));
    } else {
      setIsDirty(false);
    }
  }, [initialSettings, currentSettings]);

  const handleUpdate = <T extends keyof AppSettings, K extends keyof AppSettings[T]>(
    section: T,
    key: K,
    value: AppSettings[T][K]
  ) => {
    setCurrentSettings(prev => {
        if (!prev) return null;
        return {
            ...prev,
            [section]: {
                ...prev[section],
                [key]: value,
            },
        };
    });
  };

  const handleSave = async () => {
    if (!currentSettings || !initialSettings) return;
    setIsLoading(true);

    // Create a partial settings object with only the changed values
    const changes: PartialAppSettings = {};
    (Object.keys(currentSettings) as Array<keyof AppSettings>).forEach(section => {
        const initialSection = initialSettings[section];
        const currentSection = currentSettings[section];

        if (!isEqual(initialSection, currentSection)) {
            const sectionChanges: { [key: string]: any } = {};
            // Iterate over the keys of the current section
            Object.keys(currentSection).forEach(key => {
                // Cast to 'any' to dynamically access properties on the union type
                const initialValue = (initialSection as any)[key];
                const currentValue = (currentSection as any)[key];

                if (!isEqual(initialValue, currentValue)) {
                    sectionChanges[key] = currentValue;
                }
            });

            if (Object.keys(sectionChanges).length > 0) {
                changes[section] = sectionChanges;
            }
        }
    });

    try {
      const response = await saveSettings(changes);
      addNotification({ message: response.message, type: 'success' });
      if (response.restart_needed) {
          addNotification({ message: "A server restart is recommended for changes to take full effect.", type: 'info', duration: 10000 });
      }
      await fetchInitialData(); // Re-fetch to sync state with server
    } catch (error) {
      addNotification({ message: `Failed to save settings: ${error instanceof Error ? error.message : 'Unknown error'}`, type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!showConfirm) return;
    setIsLoading(true);
    const action = showConfirm;
    setShowConfirm(null);

    try {
        const response = action === 'reset' ? await resetSettings() : await restartServer();
        addNotification({ message: response.message, type: 'success' });
        await fetchInitialData();
    } catch(error) {
        addNotification({ message: `Operation failed: ${error instanceof Error ? error.message : 'Unknown error'}`, type: 'error' });
    } finally {
        setIsLoading(false);
    }
  };

  if (!currentSettings) {
    return <div className="p-8 text-center">Loading settings...</div>;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-8">
      <h1 className="text-3xl font-bold text-white">Application Settings</h1>
      <Card title="Audio Processing Defaults" titleIcon={<CogIcon className="w-6 h-6 text-indigo-400" />}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Toggle label="Split Text" enabled={currentSettings.audio_processing.split_text} onChange={val => handleUpdate('audio_processing', 'split_text', val)} />
            <Slider label="Chunk Size" min="50" max="500" value={currentSettings.audio_processing.chunk_size} onChange={e => handleUpdate('audio_processing', 'chunk_size', parseInt(e.target.value))} />
            <Slider label="Temperature" min="0" max="1.5" step="0.05" value={currentSettings.audio_processing.temperature} onChange={e => handleUpdate('audio_processing', 'temperature', parseFloat(e.target.value))} />
            <Slider label="Exaggeration" min="0" max="2" step="0.05" value={currentSettings.audio_processing.exaggeration} onChange={e => handleUpdate('audio_processing', 'exaggeration', parseFloat(e.target.value))} />
            <Slider label="CFG Weight" min="1" max="10" step="0.5" value={currentSettings.audio_processing.cfg_weight} onChange={e => handleUpdate('audio_processing', 'cfg_weight', parseFloat(e.target.value))} />
            <Slider label="Speed Factor" min="0.5" max="2" step="0.1" value={currentSettings.audio_processing.speed_factor} onChange={e => handleUpdate('audio_processing', 'speed_factor', parseFloat(e.target.value))} />
        </div>
      </Card>

      <Card title="Model Settings">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input label="Language" value={currentSettings.model.language} onChange={e => handleUpdate('model', 'language', e.target.value)} />
          </div>
      </Card>
      
      <div className="flex justify-end items-center space-x-4 pt-4 border-t border-gray-700">
          <Button variant="danger" onClick={() => setShowConfirm('reset')} isLoading={isLoading}>Reset to Defaults</Button>
          <Button variant="secondary" onClick={() => setShowConfirm('restart')} isLoading={isLoading}>Restart Server</Button>
          <Button onClick={handleSave} isLoading={isLoading} disabled={!isDirty}>Save Settings</Button>
      </div>

      <Modal 
        isOpen={!!showConfirm} 
        onClose={() => setShowConfirm(null)}
        title={`Confirm ${showConfirm === 'reset' ? 'Reset' : 'Restart'}`}
      >
        <div className="space-y-4">
            <p className="text-gray-300">
                {showConfirm === 'reset' 
                    ? 'Are you sure you want to reset all settings to their default values? This cannot be undone.' 
                    : 'Are you sure you want to restart the server? This will interrupt any ongoing tasks.'}
            </p>
            <div className="flex justify-end space-x-2">
                <Button variant="secondary" onClick={() => setShowConfirm(null)}>Cancel</Button>
                <Button variant={showConfirm === 'reset' ? 'danger' : 'primary'} onClick={handleConfirmAction}>Confirm</Button>
            </div>
        </div>
      </Modal>

    </div>
  );
};