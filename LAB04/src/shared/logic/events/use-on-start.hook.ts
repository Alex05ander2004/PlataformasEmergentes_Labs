import { useEffect, useRef } from "react";
import StartableEvent from "./startable";
 
export function useOnStart(
    targets: StartableEvent | StartableEvent[],
    action: () => void
): void {
    const isStarted = useRef(false);
    const actionRef = useRef(action);
 
    useEffect(() => {
        actionRef.current = action;
    });
 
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
    }, [targets]);
}