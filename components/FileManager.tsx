
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useStore } from '../state/store';
import { uploadFiles } from '../services/api';
import { useRecorder } from '../hooks/useRecorder';
import { trimAudioBlob } from '../lib/audioUtils';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Modal } from './common/Modal';
import { Input } from './common/Input';
import { Slider } from './common/Slider';
import { MicrophoneIcon, StopIcon, FolderIcon, UploadIcon, XCircleIcon } from './icons';

interface FileUploaderProps {
  onUpload: (files: File[]) => void;
  uploading: boolean;
  title: string;
}

const FileUploader: React.FC<FileUploaderProps> = ({ onUpload, uploading, title }) => {
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragOver(true);
    } else if (e.type === "dragleave") {
      setDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUpload(Array.from(e.dataTransfer.files));
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onUpload(Array.from(e.target.files));
    }
  };

  return (
    <div
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={handleClick}
      className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors duration-300 ${dragOver ? 'border-indigo-500 bg-gray-700' : 'border-gray-600 hover:border-indigo-500'}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".wav,.mp3"
        className="hidden"
        onChange={handleFileChange}
      />
      <UploadIcon className="mx-auto h-12 w-12 text-gray-400"/>
      <p className="mt-2 text-sm text-gray-400">{title}</p>
      <p className="text-xs text-gray-500">Drag & drop or click to upload .wav or .mp3 files</p>
      {uploading && <p className="mt-2 text-sm text-indigo-400">Uploading...</p>}
    </div>
  );
};

const RecordingModalContent: React.FC<{onClose: () => void}> = ({onClose}) => {
    const { status, audioBlob, error, startRecording, stopRecording, resetRecording, duration } = useRecorder();
    const [fileName, setFileName] = useState(`recording-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.wav`);
    const [isUploading, setIsUploading] = useState(false);
    const { addNotification, fetchReferenceFiles } = useStore();

    const [trimStart, setTrimStart] = useState(0);
    const [trimEnd, setTrimEnd] = useState(0);
    const [audioDuration, setAudioDuration] = useState(0);
    const audioRef = useRef<HTMLAudioElement>(null);
    const audioUrl = audioBlob ? URL.createObjectURL(audioBlob) : null;
    
    useEffect(() => {
        if (status === 'idle') {
            setTrimStart(0);
            setTrimEnd(0);
            setAudioDuration(0);
            setFileName(`recording-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.wav`)
        }
    }, [status]);
    
    useEffect(() => {
        if (audioBlob && audioRef.current) {
            const audio = audioRef.current;
            const handleMetadata = () => {
                const dur = audio.duration;
                if (isFinite(dur)) {
                    setAudioDuration(dur);
                    setTrimEnd(dur);
                }
            };
            audio.addEventListener('loadedmetadata', handleMetadata);
            return () => {
                audio.removeEventListener('loadedmetadata', handleMetadata);
            };
        }
    }, [audioBlob]);

    const handlePreviewTrim = () => {
        if (audioRef.current) {
            audioRef.current.currentTime = trimStart;
            audioRef.current.play();
            const previewDuration = (trimEnd - trimStart) * 1000;
            if (previewDuration > 0) {
                setTimeout(() => {
                    if(audioRef.current) audioRef.current.pause();
                }, previewDuration);
            }
        }
    };
    
    const handleSave = async () => {
        if (!audioBlob || !fileName.trim()) {
            addNotification({message: "No recording or filename available.", type: 'error'});
            return;
        }
        if (trimEnd <= trimStart) {
            addNotification({message: "Trim end time must be after start time.", type: 'error'});
            return;
        }
        setIsUploading(true);
        try {
            const trimmedBlob = await trimAudioBlob(audioBlob, trimStart, trimEnd);
            const file = new File([trimmedBlob], fileName, { type: 'audio/wav' });
            await uploadFiles([file], '/upload_reference');
            addNotification({message: `Successfully uploaded ${fileName}`, type: 'success'});
            await fetchReferenceFiles();
            onClose();
        } catch(e) {
            addNotification({message: `Upload failed: ${e instanceof Error ? e.message : 'Unknown error'}`, type: 'error'});
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="space-y-4">
            {error && <div className="bg-red-900/50 text-red-300 p-3 rounded-md text-sm">{error}</div>}
            
            {status !== 'recording' && status !== 'stopped' && (
                <Button onClick={startRecording} disabled={status === 'permission-requested'} icon={<MicrophoneIcon className="w-5 h-5 mr-2" />}>
                    {status === 'permission-requested' ? 'Waiting for permission...' : 'Start Recording'}
                </Button>
            )}

            {status === 'recording' && (
                <div className="flex flex-col items-center space-y-3">
                     <div className={`flex items-center space-x-2 transition-colors ${duration > 25 ? 'text-yellow-400' : 'text-green-400'}`}>
                        <span className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                        </span>
                        <span>Recording... {duration}s / 30s</span>
                    </div>
                    <Button onClick={stopRecording} variant="danger" icon={<StopIcon className="w-5 h-5 mr-2" />}>Stop Recording</Button>
                </div>
            )}
            
            {status === 'stopped' && audioUrl && (
                <div className="space-y-4">
                    <p className="text-gray-300">Preview, trim, and save your sample.</p>
                    <audio ref={audioRef} controls src={audioUrl} className="w-full"></audio>

                    {audioDuration > 0 && (
                        <div className="space-y-4 pt-4 border-t border-gray-700">
                            <h4 className="font-semibold text-white">Trim Audio</h4>
                            <Slider
                                label={`Start: ${trimStart.toFixed(1)}s`}
                                value={trimStart}
                                max={audioDuration}
                                step="0.1"
                                onChange={e => setTrimStart(Math.min(parseFloat(e.target.value), trimEnd))}
                            />
                            <Slider
                                label={`End: ${trimEnd.toFixed(1)}s`}
                                value={trimEnd}
                                max={audioDuration}
                                step="0.1"
                                onChange={e => setTrimEnd(Math.max(parseFloat(e.target.value), trimStart))}
                            />
                            <p className="text-sm text-gray-400">
                                Trimmed duration: <span className="font-medium text-white">{(trimEnd - trimStart).toFixed(1)}s</span>
                            </p>
                            <Button variant="secondary" onClick={handlePreviewTrim}>Preview Trim</Button>
                        </div>
                    )}
                    
                    <Input label="Filename" value={fileName} onChange={e => setFileName(e.target.value)} />
                    <div className="flex justify-end space-x-2 pt-4">
                        <Button variant="secondary" onClick={resetRecording}>Record Again</Button>
                        <Button onClick={handleSave} isLoading={isUploading}>Save & Upload</Button>
                    </div>
                </div>
            )}
        </div>
    );
};

export const FileManager: React.FC = () => {
    const { referenceFiles, predefinedVoices, fetchReferenceFiles, fetchPredefinedVoices, addNotification } = useStore();
    const [uploadingRef, setUploadingRef] = useState(false);
    const [uploadingPre, setUploadingPre] = useState(false);
    const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);

    const handleUpload = useCallback(async (files: File[], type: 'reference' | 'predefined') => {
        if (type === 'reference') setUploadingRef(true);
        else setUploadingPre(true);
        
        try {
            await uploadFiles(files, type === 'reference' ? '/upload_reference' : '/upload_predefined_voice');
            addNotification({message: 'Files uploaded successfully!', type: 'success'});
            if (type === 'reference') await fetchReferenceFiles();
            else await fetchPredefinedVoices();
        } catch (error) {
            addNotification({message: `Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`, type: 'error'});
        } finally {
            if (type === 'reference') setUploadingRef(false);
            else setUploadingPre(false);
        }
    }, [addNotification, fetchReferenceFiles, fetchPredefinedVoices]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card title="Reference Audio" titleIcon={<FolderIcon className="w-6 h-6 text-indigo-400" />}>
            <div className="space-y-4">
                <FileUploader onUpload={(files) => handleUpload(files, 'reference')} uploading={uploadingRef} title="Upload Reference Audio" />
                <Button variant="secondary" onClick={() => setIsRecordModalOpen(true)} className="w-full" icon={<MicrophoneIcon className="w-5 h-5 mr-2" />}>
                    Record a Sample
                </Button>
                <div className="max-h-60 overflow-y-auto space-y-2 pr-2">
                    {referenceFiles.map(file => (
                        <div key={file} className="bg-gray-700 p-2 rounded-md text-sm text-gray-300">{file}</div>
                    ))}
                </div>
            </div>
        </Card>
        <Card title="Predefined Voices" titleIcon={<FolderIcon className="w-6 h-6 text-indigo-400" />}>
            <div className="space-y-4">
                <FileUploader onUpload={(files) => handleUpload(files, 'predefined')} uploading={uploadingPre} title="Upload Predefined Voice"/>
                <div className="max-h-60 overflow-y-auto space-y-2 pr-2">
                    {predefinedVoices.map(voice => (
                        <div key={voice.filename} className="bg-gray-700 p-2 rounded-md text-sm text-gray-300 flex justify-between">
                            <span>{voice.name}</span>
                            <span className="text-gray-500">{voice.filename}</span>
                        </div>
                    ))}
                </div>
            </div>
        </Card>
      </div>

        <Modal isOpen={isRecordModalOpen} onClose={() => setIsRecordModalOpen(false)} title="Record Audio Sample">
            <RecordingModalContent onClose={() => setIsRecordModalOpen(false)} />
        </Modal>
    </div>
  );
};
