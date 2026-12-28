import { useCallback, useState, type DragEventHandler } from "react";
import Piece from './Piece'
import { Color } from "../Types";
import { Vibrations, classes, parseDragData } from "../Utils";

type PointProps = {
    pieces: number,
    move: (from: number | Color, to: number) => void,
    position: number,
    selected: number | null,
    onSelect: (position: number | null) => void,
    onPiecePointerUp: (position: number, enabled: boolean, valid: boolean) => void,
    enabled: boolean,
    valid: boolean,
    ghosts?: number,
    ghostHit?: number,
    moved?: number
}

export default function Point({ pieces, move, position, onSelect, onPiecePointerUp, selected, enabled, valid, ghosts = 0, ghostHit = 0, moved = 0 }: PointProps) {
    const [dragging, setDragging] = useState(false);
    const [dragOver, setDragOver] = useState(false);

    const color = pieces > 0 ? Color.White : Color.Black;
    const ghostColor = ghosts > 0 ? Color.White : Color.Black;
    
    const onDragOver: DragEventHandler = useCallback((event) => { 
        event.preventDefault();
        if (valid && !dragOver) {
            setDragOver(true);
            navigator.vibrate?.(Vibrations.Up);
        }
    }, [valid, dragOver])
    
    const onDragEnter: DragEventHandler = useCallback(() => {
        if (valid && !dragOver) {
            setDragOver(true);
            navigator.vibrate?.(Vibrations.Up);
        }
    }, [valid, dragOver]);
    
    const onDragLeave: DragEventHandler = useCallback((event) => {
        event.preventDefault();
        if (valid && dragOver && (!event.relatedTarget || !event.currentTarget.contains(event.relatedTarget as Node))) {
            setDragOver(false);
        }
    }, [valid, dragOver]);
    
    const onDrop: DragEventHandler = useCallback((event) => {
        event.preventDefault();
        setDragOver(false);
        const from = parseDragData(event.dataTransfer?.getData("text"))
        return move(from, position)
    }, [move, position])

    const onPointerUp = useCallback(() => {
        if (dragging) return;
        onPiecePointerUp(position, enabled, valid)
    }, [position, dragging, enabled, valid, onPiecePointerUp])
    
    return <div className={classes('point', { valid, selected: selected === position, dragOver })} 
        onPointerUp={onPointerUp}
        onDragOver={onDragOver}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
    >
        {Array.from({ length: Math.abs(pieces) }, (_, index) => 
            <Piece 
                key={index} 
                color={color} 
                position={position}
                onSelect={onSelect} 
                onPointerUp={() => onPointerUp()}
                onDraggingChange={isDragging => {
                    setDragging(isDragging);
                    if (!isDragging) setDragOver(false);
                }}
                enabled={enabled}
                moved={index >= Math.abs(pieces) - Math.abs(moved)}
                dragging={dragging && index === Math.abs(pieces) - 1}
            />
        )}
        {Array.from({ length: Math.abs(ghosts) }, (_, index) => 
            <Piece key={index} color={ghostColor} ghost />
        )}
        {!!ghostHit && <Piece color={ghostHit > 0 ? Color.White : Color.Black} ghost /> || null}
    </div>
}