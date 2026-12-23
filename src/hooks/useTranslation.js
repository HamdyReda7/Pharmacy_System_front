import { useCallback, useContext } from "react";
import { LanguageContext } from "../context/LanguageContext";
import { translations } from "../locales";

export default function useTranslation() {
    const { language, setLanguage, toggleLanguage } =
        useContext(LanguageContext);

    // القاموس الحالي (عربي أو إنجليزي)
    const dictionary = translations[language];

    // دالة الترجمة
    const t = useCallback(
        (key) => {
            if (!key) return "";
            const value = key.split(".").reduce((acc, part) => {
                return acc && acc[part] !== undefined ? acc[part] : null;
            }, dictionary);
            return value !== null ? value : key;
        },
        [dictionary]
    );

    return {
        language,
        setLanguage,
        toggleLanguage,
        t,
    };
}