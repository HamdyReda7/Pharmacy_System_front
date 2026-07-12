import { createContext, useEffect, useState } from "react";

export const LanguageContext = createContext();

export default function LanguageProvider({ children }) {
    // اللغة الافتراضية أو اللغة المحفوظة
    const [language, setLanguage] = useState(() => {
        return localStorage.getItem("language") || "en";
    });

    // تغيير اللغة
    const toggleLanguage = () => {
        setLanguage((prev) => (prev === "en" ? "ar" : "en"));
    };

    // عند تغيير اللغة
    useEffect(() => {
        // حفظ اللغة
        localStorage.setItem("language", language);

        // تغيير لغة الصفحة
        document.documentElement.lang = language;

        // تغيير الاتجاه
        document.documentElement.dir =
            language === "ar" ? "rtl" : "ltr";
    }, [language]);

    return (
        <LanguageContext.Provider
            value={{
                language,
                setLanguage,
                toggleLanguage,
            }}
        >
            {children}
        </LanguageContext.Provider>
    );
}