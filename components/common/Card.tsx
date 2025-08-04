
import React from 'react';

interface CardProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
  titleIcon?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ title, children, className = '', titleIcon }) => {
  return (
    <div className={`bg-gray-800 shadow-lg rounded-lg overflow-hidden ${className}`}>
      {title && (
        <div className="px-4 py-4 sm:px-6 border-b border-gray-700 flex items-center space-x-2">
          {titleIcon}
          <h3 className="text-lg leading-6 font-medium text-white">{title}</h3>
        </div>
      )}
      <div className="p-4 sm:p-6">{children}</div>
    </div>
  );
};
