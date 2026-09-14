import { useEffect, useRef } from "react";
import StartableEvent from "./startable";

/**
 * useOnStart
 * 
 * Hook arquitectónico diseñado para capturar el estado de inicialización de elementos
 * que heredan de StartableEvent. Ejecuta una función de inicialización específica
 * una vez que todos los objetivos proporcionados están listos.
 * 
 * @param targets Uno o varios servicios/elementos que extienden StartableEvent.
 * @param action Función de inicialización a ejecutar.
 */
export function useOnStart(
    targets: StartableEvent | StartableEvent[],
    action: () => void
): void {
    const isStarted = useRef(false);
    const actionRef = useRef(action);

    // Sincronizar la referencia de la acción sin disparar el efecto
    actionRef.current = action;

    useEffect(() => {
        const targetArray = Array.isArray(targets) ? targets : [targets];

        const handleStartCapture = () => {
            const allReady = targetArray.every(target => target.isReady());

            if (allReady && !isStarted.current) {
                isStarted.current = true;
                actionRef.current();
            }
        };

        targetArray.forEach(target => {
            target.onReady(handleStartCapture);
        });

        // NOTA: No reseteamos isStarted.current en el cleanup si las dependencias cambian,
        // a menos que cambien los targets. Esto evita bucles si action no es estable.
        return () => {
            // isStarted.current = false; // Solo se resetea si el componente se desmonta (pero useRef persiste)
        };
    }, [targets]); // action removido de dependencias
}
