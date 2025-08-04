export type VoiceMode = 'predefined' | 'clone';
export type OutputFormat = 'wav' | 'opus' | 'mp3';
export type View = 'tts' | 'files' | 'settings';

export interface CustomTTSRequest {
  text: string;
  voice_mode?: VoiceMode;
  predefined_voice_id?: string | null;
  reference_audio_filename?: string | null;
  output_format?: OutputFormat;
  split_text?: boolean;
  chunk_size?: number;
  temperature?: number;
  exaggeration?: number;
  cfg_weight?: number;
  seed?: number;
  speed_factor?: number;
  language?: string;
}

export interface UpdateStatusResponse {
  message: string;
  restart_needed?: boolean;
}

export interface PredefinedVoice {
  name: string;
  filename: string;
}

// NOTE: This is a mocked structure due to a gap in the OpenAPI spec.
// It's based on the available TTS parameters and logical groupings.
export interface AppSettings {
  model: {
    language: string;
    // Assuming other model-related settings might exist
  };
  audio_processing: {
    split_text: boolean;
    chunk_size: number;
    temperature: number;
    exaggeration: number;
    cfg_weight: number;
    speed_factor: number;
  };
  paths: {
      reference_audio: string;
      predefined_voices: string;
  };
}

export const DEFAULT_SETTINGS: AppSettings = {
  model: {
    language: "en",
  },
  audio_processing: {
    split_text: true,
    chunk_size: 120,
    temperature: 0.7,
    exaggeration: 1.1,
    cfg_weight: 4,
    speed_factor: 1.0,
  },
  paths: {
    reference_audio: "reference_audio/",
    predefined_voices: "predefined_voices/",
  },
};

export type PartialAppSettings = {
    [P in keyof AppSettings]?: Partial<AppSettings[P]>;
};

export interface Notification {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
  duration?: number;
}