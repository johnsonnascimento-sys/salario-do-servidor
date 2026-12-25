import { useEffect, useRef, useState } from 'react';

/** Alterna entre os campos e o editor da base, devolvendo o foco ao botão que o abriu. */
export function useAlimonyEditor() {
    const [isEditing, setEditing] = useState(false);
    const customizeRef = useRef<HTMLButtonElement>(null);
    const restoreFocus = useRef(false);

    useEffect(() => {
        if (isEditing || !restoreFocus.current) return;
        restoreFocus.current = false;
        customizeRef.current?.focus();
    }, [isEditing]);

    return {
        isEditing,
        customizeRef,
        open: () => setEditing(true),
        close: () => {
            restoreFocus.current = true;
            setEditing(false);
        },
    };
}
