import { useTranslation } from "react-i18next";
import { Languages } from "lucide-react";
import { clsx } from "clsx";

const LanguageSwitcher = () => {
    const { i18n } = useTranslation();

    const toggleLanguage = () => {
        const newLang = i18n.language === 'en' ? 'zh' : 'en';
        i18n.changeLanguage(newLang);
    };

    return (
        <div className="px-4 py-3 border-t border-[#e5e5e5]">
            <button
                onClick={toggleLanguage}
                className={clsx(
                    "flex items-center w-full px-2 py-1.5 rounded-md text-[13px] transition-colors",
                    "text-gray-600 hover:bg-gray-200"
                )}
            >
                <Languages size={14} className="mr-2 text-gray-500" />
                <span className="flex-1 text-left">
                    {i18n.language === 'en' ? 'English' : '中文'}
                </span>
                <span className="text-xs text-gray-400">
                    {i18n.language === 'en' ? 'EN' : 'ZH'}
                </span>
            </button>
        </div>
    );
};

export default LanguageSwitcher;
