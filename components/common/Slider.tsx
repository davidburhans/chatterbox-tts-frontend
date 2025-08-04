
import React from 'react';

interface SliderProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  value: number | string;
}

export const Slider: React.FC<SliderProps> = ({ label, value, ...props }) => {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
      <div className="flex items-center space-x-4">
        <input
          type="range"
          className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer"
          value={value}
          {...props}
        />
        <span className="text-sm text-gray-400 w-12 text-center bg-gray-700 rounded-md py-1">{value}</span>
      </div>
    </div>
  );
};
