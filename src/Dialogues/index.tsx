import React, { useEffect, createContext, useState, useCallback, useMemo, useRef } from 'react';
import Friends from './Friends';
import Chat from './Chat';
import Profile from './Profile';
import Login from './Login';
import './Dialogues.css';
import Gameover from './Gameover';
import { Modal, type User, type SnapshotOrNullType } from '../Types';

export type DialogContextType = {
  state: string | boolean;
  toggle: (value?: string | boolean) => void;
  dialog: React.ReactNode;
};

export const DialogContext = createContext<DialogContextType | undefined>(undefined);

interface DialoguesProps {
  user: SnapshotOrNullType;
  signedIn: boolean | null;
  previewFriends?: boolean;
  friend: User | undefined;
  load: (friendId?: string | false, authUser?: string) => void;
  reset: () => boolean;
  rollDice: () => void;
  offlineStarted: boolean;
  autoOpenedMatch: number;
  chats: SnapshotOrNullType;
  gameover: User | undefined;
  children: React.ReactNode
}

export default function Dialogues({ user, signedIn, previewFriends = false, friend, load, reset, rollDice, offlineStarted, autoOpenedMatch, chats, gameover, children }: DialoguesProps) {
  const [state, setState] = useState<string | boolean>(previewFriends ? Modal.Friends : false);
  const [lastDialog, setLastDialog] = useState<Modal>(Modal.Friends);
  const interacted = useRef(false);
  const initialized = useRef(false);
  const toggle = useCallback((value?: string | boolean) => {
    if (value === undefined) {
      setState(state => state ? false : lastDialog);
    } else if (typeof value === 'string') {
      setState(value);
      setLastDialog(value as Modal);
    } else {
      setState(value);
    }
  }, [lastDialog]);

  useEffect(() => {
    const markInteraction = () => { interacted.current = true; };
    document.addEventListener('pointerdown', markInteraction);
    document.addEventListener('keydown', markInteraction);
    return () => {
      document.removeEventListener('pointerdown', markInteraction);
      document.removeEventListener('keydown', markInteraction);
    };
  }, []);

  useEffect(() => {
    if (signedIn === null || initialized.current) return;
    initialized.current = true;
    if (!signedIn && !interacted.current) setState(Modal.Friends);
  }, [signedIn]);

  useEffect(() => {
    if (autoOpenedMatch) setState(false);
  }, [autoOpenedMatch]);

  const isOpen = (friend && !user) || !!state || !!gameover;

  useEffect(() => {
    const handleClickOutside = (event: PointerEvent) => {
      if ((event.target as Element).closest('dialog')) return;
      toggle(false);
    };

    if (isOpen) {
      document.addEventListener('pointerup', handleClickOutside);
    }

    return () => {
      document.removeEventListener('pointerup', handleClickOutside);
    };
  }, [isOpen, toggle]);

  const dialog = useMemo(() => (
      <dialog onCancel={() => toggle(false)} open={isOpen}>
        <div className="dialog-content">
        {previewFriends ? (
          <Friends user={{ key: 'preview', val: () => ({ name: 'Preview Player' }) }} load={load} reset={reset} preview />
        ) : user ? (
          state === 'friends' ? (
            <Friends user={user} load={load} reset={reset} friend={friend} />
          ) : state === 'profile' ? (
            <Profile user={user} />
          ) : state === 'chat' ? (
            <Chat chats={chats} user={user} />
          ) : gameover ? (
            <Gameover user={gameover} reset={reset} winner={user?.key === gameover.uid} />
          ) : null
        ) : (
          <Login reset={reset} rollDice={rollDice} offlineStarted={offlineStarted} friend={friend} load={load} />
        )}
        </div>
      </dialog>
  ), [isOpen, user, state, load, reset, rollDice, offlineStarted, friend, chats, gameover, toggle, previewFriends]);
  const value = useMemo(() => ({ state, toggle, dialog }), [state, toggle, dialog]);

  return (
    <DialogContext.Provider value={value}>
      {children}
    </DialogContext.Provider>
  );
}
