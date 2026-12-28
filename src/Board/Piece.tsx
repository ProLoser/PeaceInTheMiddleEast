import { useCallback, useRef, type DragEventHandler } from "react";
import black from './images/piece-black-2.png';
import white from './images/piece-white-2.png';
import './Piece.css'
import { Color } from "../Types";
import { Vibrations, classes } from "../Utils";

const IMAGES = { black, white }

type PieceProps = {
    color: Color,
    position?: number,
    onSelect?: (position: number|null) => void,
    enabled?: boolean,
    ghost?: boolean,
    moved?: boolean,
    dragging?: boolean,
    onPointerUp?: () => void,
    onDraggingChange?: (dragging: boolean) => void
}


export default function Piece({ color, position, onSelect, enabled = false, ghost = false, moved = false, dragging = false, onPointerUp, onDraggingChange }: PieceProps) {
    const draggingFrame = useRef<number>();
    const isDragging = useRef(false);

    const onDragStart: DragEventHandler = useCallback(event => {
        if (!enabled || position === undefined) return event.preventDefault();
        isDragging.current = true;
        navigator.vibrate?.(Vibrations.Up)
        const imgEl = (event.currentTarget as HTMLElement).querySelector('img');
        if (imgEl) event.dataTransfer?.setDragImage(imgEl, 50, 50);
        event.dataTransfer?.setData('text', position === -1 ? color : position.toString())
        onSelect?.(position)
        if (position !== -1) {
            draggingFrame.current = requestAnimationFrame(() => {
                draggingFrame.current = undefined;
                onDraggingChange?.(true);
            });
        }
    }, [position, color, onSelect, enabled, onDraggingChange]);

    const onDragEnd = useCallback(() => {
        isDragging.current = false;
        if (draggingFrame.current !== undefined) cancelAnimationFrame(draggingFrame.current);
        draggingFrame.current = undefined;
        onDraggingChange?.(false)
        onSelect?.(null)
    }, [onSelect, onDraggingChange]);
    
    return <div className={classes('piece', color, { ghost, moved, dragging })} draggable={enabled && position !== undefined} onPointerUp={event => {
        if (isDragging.current) {
            event.stopPropagation();
            return;
        }
        if (!enabled || !onPointerUp) return;
        onPointerUp();
        event.stopPropagation();
    }} onDragStart={onDragStart} onDragEnd={onDragEnd}>
        <img src={IMAGES[color]} onContextMenu={event => event.preventDefault()} draggable={false} />
    </div>
}