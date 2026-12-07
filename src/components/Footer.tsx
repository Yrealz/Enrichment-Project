import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="relative z-30 w-full bg-white border-t border-[#DDE3E8] py-6 mt-auto">
      <div className="max-w-[1280px] mx-auto px-4 md:px-8 text-center">
        <p className="font-body-sm text-xs text-[#536161]">
          SurveiKit · Alat bantu riset untuk mahasiswa
        </p>
      </div>
    </footer>
  );
};
